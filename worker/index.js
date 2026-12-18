// Himvoya API on Cloudflare Workers + D1.
// Serves /api/* and /health; everything else falls through to the static site in dist/
// (configured as Workers static assets with single-page-application routing).

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30
const AUTH_COOKIE = 'roam_auth'
const PBKDF2_ITERATIONS = 100_000
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const SESSION_PATTERN = /^[a-f\d-]{36}$/i
const TOKEN_PATTERN = /^[a-f\d]{64}$/i
const TRACKED_ROUTES = new Set(['/', '/places', '/place', '/world', '/planner', '/about', '/privacy', '/terms', '/onboarding', '/login', '/register', '/account', '/account-deleted', '/verify-email', '/forgot-password', '/reset-password', '/not-found'])

// Best-effort, per-isolate limits and caches (each Worker instance keeps its own).
const authAttempts = new Map()
const eventAttempts = new Map()
const placeSearchCache = new Map()
const placePhotoCache = new Map()
const weatherCache = new Map()
let lastGeocodingRequestAt = 0
let lastTelemetryPruneAt = 0

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
})

const encoder = new TextEncoder()
const toHex = (buffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
const randomHex = (bytes) => toHex(crypto.getRandomValues(new Uint8Array(bytes)))
const toBase64 = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)))

async function sha256Hex(value) {
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(value)))
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false
  let difference = 0
  for (let index = 0; index < a.length; index += 1) difference |= a.charCodeAt(index) ^ b.charCodeAt(index)
  return difference === 0
}

async function derivePassword(password, salt, iterations = PBKDF2_ITERATIONS) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations }, key, 256)
  return `pbkdf2-sha256$${iterations}$${toBase64(bits)}`
}

async function passwordMatches(password, salt, stored) {
  const [scheme, iterations] = String(stored).split('$')
  if (scheme !== 'pbkdf2-sha256') return false
  const supplied = await derivePassword(password, salt, Number(iterations))
  return constantTimeEqual(supplied, stored)
}

function clientKey(request) {
  return request.headers.get('cf-connecting-ip') || 'unknown'
}

function rateLimit(store, request, windowMs, max, message) {
  const key = clientKey(request)
  const now = Date.now()
  const current = store.get(key)
  const record = !current || now - current.startedAt > windowMs ? { startedAt: now, count: 0 } : current
  record.count += 1
  store.set(key, record)
  if (store.size > 1000) for (const [address, attempt] of store) if (now - attempt.startedAt > windowMs * 2) store.delete(address)
  if (record.count > max) throw new HttpError(429, message)
}
const authRateLimit = (request) => rateLimit(authAttempts, request, 15 * 60 * 1000, 12, 'Too many account attempts. Wait a few minutes and try again.')
const eventRateLimit = (request) => rateLimit(eventAttempts, request, 60_000, 60, 'Please slow down and try again shortly.')

function requireSameOrigin(request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') throw new HttpError(403, 'Cross-site requests are not accepted.')
  const origin = request.headers.get('origin')
  if (!origin) return
  let originHost
  try { originHost = new URL(origin).host.toLowerCase() } catch { throw new HttpError(403, 'Request origin is invalid.') }
  if (originHost !== new URL(request.url).host.toLowerCase()) throw new HttpError(403, 'Request origin did not match this app.')
}

function getCookie(request, name) {
  const match = (request.headers.get('cookie') ?? '').split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))
  return match ? match.slice(name.length + 1) : null
}

const authCookie = (token, maxAgeSeconds) => `${AUTH_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Secure; Max-Age=${maxAgeSeconds}`
const clearCookie = () => authCookie('', 0)

async function readBody(request) {
  const length = Number(request.headers.get('content-length') || 0)
  if (length > 256 * 1024) throw new HttpError(413, 'Request is too large.')
  try { return await request.json() } catch { return {} }
}

function publicAppUrl(request, env) {
  return (env.ROAM_PUBLIC_URL || new URL(request.url).origin).replace(/\/$/, '')
}

function emailConfigured(env) {
  return Boolean(env.RESEND_API_KEY && env.ROAM_EMAIL_FROM)
}

function captchaConfigured(env) {
  return Boolean(env.ROAM_TURNSTILE_SITE_KEY && env.ROAM_TURNSTILE_SECRET_KEY)
}

async function validateCaptcha(request, env, body) {
  if (!captchaConfigured(env)) return
  const token = typeof body?.captchaToken === 'string' ? body.captchaToken : ''
  if (!token || token.length > 2048) throw new HttpError(400, 'Complete the security check and try again.')
  let verification
  try {
    const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: env.ROAM_TURNSTILE_SECRET_KEY, response: token, idempotency_key: crypto.randomUUID(), remoteip: clientKey(request) }),
      signal: AbortSignal.timeout(8000),
    })
    if (!result.ok) throw new Error(`Turnstile returned ${result.status}.`)
    verification = await result.json()
  } catch (error) {
    console.error('[himvoya security] Turnstile verification failed:', error instanceof Error ? error.message : 'unknown error')
    throw new HttpError(503, 'The security check is temporarily unavailable. Please try again shortly.')
  }
  const expectedHostname = new URL(publicAppUrl(request, env)).hostname
  if (verification.success !== true || verification.hostname !== expectedHostname) {
    throw new HttpError(400, 'The security check expired or could not be verified. Complete it again.')
  }
}

async function sendAccountActionEmail(env, email, url, purpose) {
  if (!emailConfigured(env)) return false
  const isVerification = purpose === 'verify_email'
  const subject = isVerification ? 'Verify your Himvoya account' : 'Reset your Himvoya password'
  const action = isVerification ? 'Verify email address' : 'Choose a new password'
  const description = isVerification
    ? 'Confirm this email address to finish setting up your Himvoya account.'
    : 'Use this link to set a new password for your Himvoya account.'
  const result = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.ROAM_EMAIL_FROM,
      to: [email],
      subject,
      html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#142220"><p style="font-size:14px;color:#133f37"><strong>Himvoya</strong></p><h1 style="font-weight:600;color:#133f37">${action}</h1><p>${description}</p><p style="margin:28px 0"><a href="${url}" style="background:#f2c230;color:#0c2b25;padding:13px 20px;border-radius:999px;text-decoration:none;font-weight:600">${action}</a></p><p style="font-size:13px;color:#50605c">This link expires in ${isVerification ? '24 hours' : '1 hour'}. If you did not request it, you can ignore this email.</p></div>`,
    }),
    signal: AbortSignal.timeout(10000),
  })
  if (!result.ok) throw new Error(`Email provider returned ${result.status}.`)
  return true
}

const actionLink = (request, env, page, token) => `${publicAppUrl(request, env)}/#/${page}?token=${encodeURIComponent(token)}`

async function makeAccountToken(db, userId, purpose, ttlMs) {
  const token = randomHex(32)
  await db.batch([
    db.prepare('DELETE FROM account_tokens WHERE user_id = ? AND purpose = ?').bind(userId, purpose),
    db.prepare('INSERT INTO account_tokens (token_hash, user_id, purpose, expires_at) VALUES (?, ?, ?, ?)').bind(await sha256Hex(token), userId, purpose, Date.now() + ttlMs),
  ])
  return token
}

async function getAuthenticatedUser(request, db) {
  const token = getCookie(request, AUTH_COOKIE)
  if (!token || !TOKEN_PATTERN.test(token)) return null
  const tokenHash = await sha256Hex(token)
  const row = await db.prepare(`
    SELECT users.id, users.email, auth_sessions.expires_at
    FROM auth_sessions JOIN users ON users.id = auth_sessions.user_id
    WHERE auth_sessions.token_hash = ?
  `).bind(tokenHash).first()
  if (!row) return null
  if (row.expires_at <= Date.now()) {
    await db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(tokenHash).run()
    return null
  }
  return { id: row.id, email: row.email }
}

async function revokeCurrentSession(request, db) {
  const token = getCookie(request, AUTH_COOKIE)
  if (token && TOKEN_PATTERN.test(token)) await db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run()
}

async function startSession(request, db, userId) {
  const sessionId = request.headers.get('x-roam-session')
  if (sessionId && SESSION_PATTERN.test(sessionId)) {
    const userTrip = await db.prepare('SELECT session_id FROM trips WHERE user_id = ?').bind(userId).first()
    if (!userTrip) await db.prepare('UPDATE trips SET user_id = ?, updated_at = CURRENT_TIMESTAMP WHERE session_id = ? AND user_id IS NULL').bind(userId, sessionId).run()
  }
  await revokeCurrentSession(request, db)
  const token = randomHex(32)
  await db.prepare('INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(await sha256Hex(token), userId, Date.now() + SESSION_TTL_MS).run()
  return authCookie(token, Math.floor(SESSION_TTL_MS / 1000))
}

function readEmail(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!EMAIL_PATTERN.test(email) || email.length > 254) throw new HttpError(400, 'Enter a valid email address.')
  return email
}

async function recordError(db, route, type, message) {
  const routeCandidate = String(route || '/')
  const normalizedRoute = /^\/[a-z0-9/-]{0,79}$/i.test(routeCandidate) ? routeCandidate : '/other'
  const typeCandidate = String(type || 'Error')
  const normalizedType = /^[A-Z][A-Za-z0-9]{0,38}Error$/.test(typeCandidate) ? typeCandidate : 'Error'
  const digest = await sha256Hex(`${normalizedType}\0${String(message || '').slice(0, 500)}`)
  await db.prepare(`
    INSERT INTO error_groups (day, error_hash, route, error_type, count, last_seen)
    VALUES (date('now'), ?, ?, ?, 1, CURRENT_TIMESTAMP)
    ON CONFLICT(day, error_hash, route) DO UPDATE SET count = count + 1, last_seen = CURRENT_TIMESTAMP
  `).bind(digest, normalizedRoute, normalizedType).run()
}

async function pruneTelemetry(db) {
  const now = Date.now()
  if (now - lastTelemetryPruneAt < 6 * 60 * 60 * 1000) return
  lastTelemetryPruneAt = now
  await db.batch([
    db.prepare("DELETE FROM analytics_daily WHERE day < date('now', '-365 days')"),
    db.prepare("DELETE FROM error_groups WHERE day < date('now', '-90 days')"),
  ])
}

function cacheValue(cache, key, value, ttlMs) {
  if (cache.size >= 500) cache.delete(cache.keys().next().value)
  cache.set(key, { value, expiresAt: Date.now() + ttlMs })
}

function readCache(cache, key) {
  const cached = cache.get(key)
  if (!cached) return null
  if (cached.expiresAt <= Date.now()) { cache.delete(key); return null }
  return cached.value
}

const stripMarkup = (value) => String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const cleanQuery = (value) => (value ?? '').trim().replace(/[\u0000-\u001f]/g, '')

// ---------- Route handlers ----------

async function register(request, env) {
  authRateLimit(request)
  const body = await readBody(request)
  const email = readEmail(body)
  const password = typeof body?.password === 'string' ? body.password : ''
  if (password.length < 10 || password.length > 128) throw new HttpError(400, 'Use a password between 10 and 128 characters.')
  await validateCaptcha(request, env, body)
  const db = env.DB
  if (await db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').bind(email).first()) {
    throw new HttpError(409, 'An account with that email already exists.')
  }
  const salt = randomHex(16)
  const id = crypto.randomUUID()
  // Without email delivery there is no way to confirm an address, so accounts start verified.
  const sendsEmail = emailConfigured(env)
  await db.prepare('INSERT INTO users (id, email, password_salt, password_hash, email_verified) VALUES (?, ?, ?, ?, ?)')
    .bind(id, email, salt, await derivePassword(password, salt), sendsEmail ? 0 : 1).run()
  authAttempts.delete(clientKey(request))
  if (!sendsEmail) {
    const cookie = await startSession(request, db, id)
    return json({ verificationRequired: false, email, emailSent: false, user: { id, email } }, 201, { 'set-cookie': cookie })
  }
  const token = await makeAccountToken(db, id, 'verify_email', 1000 * 60 * 60 * 24)
  let emailSent = false
  try { emailSent = await sendAccountActionEmail(env, email, actionLink(request, env, 'verify-email', token), 'verify_email') } catch (error) {
    console.error('[himvoya auth] Verification email could not be sent:', error instanceof Error ? error.message : 'unknown email error')
  }
  return json({ verificationRequired: true, email, emailSent }, 201)
}

async function login(request, env) {
  authRateLimit(request)
  const body = await readBody(request)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (email.length > 254 || password.length > 128) throw new HttpError(400, 'Enter your email and password.')
  await validateCaptcha(request, env, body)
  const db = env.DB
  const user = await db.prepare('SELECT id, email, password_salt, password_hash, email_verified FROM users WHERE email = ? COLLATE NOCASE').bind(email).first()
  if (!user || password.length < 1 || !await passwordMatches(password, user.password_salt, user.password_hash)) {
    throw new HttpError(401, 'Email or password is incorrect.')
  }
  if (!user.email_verified) throw new HttpError(403, 'Verify your email before signing in. You can request a new verification link.')
  const cookie = await startSession(request, db, user.id)
  authAttempts.delete(clientKey(request))
  return json({ user: { id: user.id, email: user.email } }, 200, { 'set-cookie': cookie })
}

async function sendVerification(request, env) {
  authRateLimit(request)
  const body = await readBody(request)
  const email = readEmail(body)
  await validateCaptcha(request, env, body)
  const user = await env.DB.prepare('SELECT id, email, email_verified FROM users WHERE email = ? COLLATE NOCASE').bind(email).first()
  if (user && !user.email_verified && emailConfigured(env)) {
    const token = await makeAccountToken(env.DB, user.id, 'verify_email', 1000 * 60 * 60 * 24)
    try { await sendAccountActionEmail(env, user.email, actionLink(request, env, 'verify-email', token), 'verify_email') } catch (error) {
      console.error('[himvoya auth] Verification email could not be sent:', error instanceof Error ? error.message : 'unknown email error')
    }
  }
  return json({ accepted: true, message: 'If the account needs verification, a new link will be sent.' }, 202)
}

async function confirmVerification(request, env) {
  authRateLimit(request)
  const body = await readBody(request)
  const token = typeof body?.token === 'string' ? body.token : ''
  const invalid = 'This verification link is invalid or expired. Request a new one.'
  if (!TOKEN_PATTERN.test(token)) throw new HttpError(400, invalid)
  const db = env.DB
  const tokenHash = await sha256Hex(token)
  const row = await db.prepare("SELECT user_id, expires_at FROM account_tokens WHERE token_hash = ? AND purpose = 'verify_email'").bind(tokenHash).first()
  if (!row || row.expires_at <= Date.now()) {
    if (row) await db.prepare('DELETE FROM account_tokens WHERE token_hash = ?').bind(tokenHash).run()
    throw new HttpError(400, invalid)
  }
  await db.batch([
    db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').bind(row.user_id),
    db.prepare("DELETE FROM account_tokens WHERE user_id = ? AND purpose = 'verify_email'").bind(row.user_id),
  ])
  const user = await db.prepare('SELECT id, email FROM users WHERE id = ?').bind(row.user_id).first()
  const cookie = await startSession(request, db, user.id)
  return json({ verified: true, user }, 200, { 'set-cookie': cookie })
}

async function requestPasswordReset(request, env) {
  authRateLimit(request)
  const body = await readBody(request)
  const email = readEmail(body)
  await validateCaptcha(request, env, body)
  if (!emailConfigured(env)) throw new HttpError(503, 'Password reset emails are not set up on this site yet. Please contact the site owner.')
  const user = await env.DB.prepare('SELECT id, email FROM users WHERE email = ? COLLATE NOCASE AND email_verified = 1').bind(email).first()
  if (user) {
    const token = await makeAccountToken(env.DB, user.id, 'reset_password', 1000 * 60 * 60)
    try { await sendAccountActionEmail(env, user.email, actionLink(request, env, 'reset-password', token), 'reset_password') } catch (error) {
      console.error('[himvoya auth] Password reset email could not be sent:', error instanceof Error ? error.message : 'unknown email error')
    }
  }
  return json({ accepted: true, message: 'If a verified account matches that address, a password reset link will be sent.' }, 202)
}

async function confirmPasswordReset(request, env) {
  authRateLimit(request)
  const body = await readBody(request)
  const token = typeof body?.token === 'string' ? body.token : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  const invalid = 'This password reset link is invalid or expired. Request a new one.'
  if (!TOKEN_PATTERN.test(token)) throw new HttpError(400, invalid)
  if (password.length < 10 || password.length > 128) throw new HttpError(400, 'Use a password between 10 and 128 characters.')
  const db = env.DB
  const tokenHash = await sha256Hex(token)
  const row = await db.prepare("SELECT user_id, expires_at FROM account_tokens WHERE token_hash = ? AND purpose = 'reset_password'").bind(tokenHash).first()
  if (!row || row.expires_at <= Date.now()) {
    if (row) await db.prepare('DELETE FROM account_tokens WHERE token_hash = ?').bind(tokenHash).run()
    throw new HttpError(400, invalid)
  }
  const salt = randomHex(16)
  await db.batch([
    db.prepare('UPDATE users SET password_salt = ?, password_hash = ? WHERE id = ?').bind(salt, await derivePassword(password, salt), row.user_id),
    db.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(row.user_id),
    db.prepare('DELETE FROM account_tokens WHERE user_id = ?').bind(row.user_id),
  ])
  return json({ reset: true }, 200, { 'set-cookie': clearCookie() })
}

async function deleteAccount(request, env) {
  authRateLimit(request)
  const db = env.DB
  const user = await getAuthenticatedUser(request, db)
  if (!user) throw new HttpError(401, 'Sign in again before deleting this account.')
  const body = await readBody(request)
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!password || password.length > 128) throw new HttpError(400, 'Enter your current password to confirm account deletion.')
  const stored = await db.prepare('SELECT password_salt, password_hash FROM users WHERE id = ?').bind(user.id).first()
  if (!stored || !await passwordMatches(password, stored.password_salt, stored.password_hash)) {
    throw new HttpError(401, 'That password did not match. Your account was not deleted.')
  }
  await db.batch([
    db.prepare('DELETE FROM trips WHERE user_id = ?').bind(user.id),
    db.prepare('DELETE FROM account_tokens WHERE user_id = ?').bind(user.id),
    db.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(user.id),
    db.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
  ])
  return json({ deleted: true }, 200, { 'set-cookie': clearCookie() })
}

async function searchPlaces(url) {
  const query = cleanQuery(url.searchParams.get('q'))
  if (query.length < 2 || query.length > 80) throw new HttpError(400, 'Enter 2 to 80 characters to search places.')
  const cacheKey = query.toLocaleLowerCase()
  const cached = readCache(placeSearchCache, cacheKey)
  if (cached) return json(cached)
  if (Date.now() - lastGeocodingRequestAt < 1000) throw new HttpError(429, 'Wait a moment before searching for another place.')
  lastGeocodingRequestAt = Date.now()
  try {
    const params = new URLSearchParams({ name: query, count: '8', language: 'en', format: 'json' })
    const upstream = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {
      headers: { accept: 'application/json', 'user-agent': 'HimvoyaTravelPlanner/1.0 (worldwide destination search)' },
      signal: AbortSignal.timeout(8000),
    })
    if (!upstream.ok) throw new Error(`Geocoding service returned ${upstream.status}`)
    const payload = await upstream.json()
    const unique = (values) => values.filter(Boolean).filter((value, index, array) => array.indexOf(value) === index)
    const results = (Array.isArray(payload.results) ? payload.results : []).map((place) => ({
      id: `geonames-${place.id}`,
      city: place.name,
      country: place.country || '',
      region: unique([place.admin1, place.admin2, place.country]).join(', '),
      location: unique([place.name, place.admin1, place.country]).join(', '),
      coordinates: { lat: Number(place.latitude), lon: Number(place.longitude) },
      timezone: place.timezone || '',
      population: Number.isFinite(place.population) ? place.population : null,
      elevation: Number.isFinite(place.elevation) ? place.elevation : null,
      featureCode: place.feature_code || '',
    })).filter((place) => place.city && Number.isFinite(place.coordinates.lat) && Number.isFinite(place.coordinates.lon))
    const result = { results, attribution: 'Location data based on GeoNames via Open-Meteo.' }
    cacheValue(placeSearchCache, cacheKey, result, 10 * 60 * 1000)
    return json(result)
  } catch {
    throw new HttpError(502, 'Worldwide place search is temporarily unavailable. Try again in a moment.')
  }
}

async function placePhotos(url) {
  const query = cleanQuery(url.searchParams.get('q'))
  if (query.length < 2 || query.length > 100) throw new HttpError(400, 'Enter a place name to find photos.')
  const cacheKey = query.toLocaleLowerCase()
  const cached = readCache(placePhotoCache, cacheKey)
  if (cached) return json(cached)
  try {
    const params = new URLSearchParams({
      action: 'query', generator: 'search', gsrsearch: `${query} landscape`, gsrnamespace: '6', gsrwhat: 'text', gsrlimit: '6',
      prop: 'imageinfo', iiprop: 'url|user|mime', iiurlwidth: '1400', format: 'json',
    })
    const upstream = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
      headers: { accept: 'application/json', 'user-agent': 'HimvoyaTravelPlanner/1.0 (travel destination image gallery)' },
      signal: AbortSignal.timeout(10000),
    })
    if (!upstream.ok) throw new Error(`Wikimedia Commons returned ${upstream.status}`)
    const payload = await upstream.json()
    const photos = Object.values(payload.query?.pages ?? {}).flatMap((page) => {
      const image = page.imageinfo?.[0]
      if (!image?.thumburl || (image.mime && !/^image\/(jpeg|png|webp|avif)$/i.test(image.mime))) return []
      const title = stripMarkup(page.title).replace(/^File:/i, '')
      return [{
        src: image.thumburl,
        label: `${title} · ${image.user || 'Wikimedia Commons contributor'}`,
        url: `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title.replaceAll(' ', '_'))}`,
      }]
    })
    const result = { photos }
    cacheValue(placePhotoCache, cacheKey, result, 24 * 60 * 60 * 1000)
    return json(result)
  } catch {
    throw new HttpError(502, 'Place photos are temporarily unavailable.')
  }
}

async function placeWeather(url) {
  const latitude = Number(url.searchParams.get('lat'))
  const longitude = Number(url.searchParams.get('lon'))
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new HttpError(400, 'Valid latitude and longitude are required.')
  }
  const cacheKey = `${latitude.toFixed(2)},${longitude.toFixed(2)}`
  const cached = readCache(weatherCache, cacheKey)
  if (cached) return json(cached)
  try {
    const params = new URLSearchParams({
      latitude: String(latitude), longitude: String(longitude),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
      forecast_days: '5', timezone: 'auto',
    })
    const upstream = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
      headers: { accept: 'application/json', 'user-agent': 'HimvoyaTravelPlanner/1.0 (destination weather context)' },
      signal: AbortSignal.timeout(8000),
    })
    if (!upstream.ok) throw new Error(`Forecast service returned ${upstream.status}`)
    const payload = await upstream.json()
    const daily = payload.daily ?? {}
    const forecast = (Array.isArray(daily.time) ? daily.time : []).map((date, index) => ({
      date,
      weatherCode: Number(daily.weather_code?.[index]),
      high: Number(daily.temperature_2m_max?.[index]),
      low: Number(daily.temperature_2m_min?.[index]),
      precipitationChance: Number.isFinite(daily.precipitation_probability_max?.[index]) ? daily.precipitation_probability_max[index] : null,
    })).filter((day) => day.date && Number.isFinite(day.high) && Number.isFinite(day.low))
    const current = payload.current ?? {}
    const finite = (value) => Number.isFinite(value) ? value : null
    const result = {
      timezone: payload.timezone || '',
      current: {
        temperature: finite(current.temperature_2m),
        feelsLike: finite(current.apparent_temperature),
        humidity: finite(current.relative_humidity_2m),
        windSpeed: finite(current.wind_speed_10m),
        weatherCode: finite(current.weather_code),
      },
      forecast,
      attribution: 'Forecast data from Open-Meteo.',
    }
    cacheValue(weatherCache, cacheKey, result, 30 * 60 * 1000)
    return json(result)
  } catch {
    throw new HttpError(502, 'Weather context is temporarily unavailable.')
  }
}

async function health(env) {
  const checkedAt = new Date().toISOString()
  try {
    await env.DB.prepare('SELECT 1').first()
    return json({ status: 'ok', storage: 'd1', database: 'ok', checkedAt })
  } catch (error) {
    console.error('[himvoya api] Health check failed:', error?.name || 'Error')
    return json({ status: 'error', storage: 'd1', database: 'unavailable', checkedAt }, 503)
  }
}

async function adminAnalytics(request, env) {
  authRateLimit(request)
  const expected = env.ROAM_ADMIN_TOKEN
  const supplied = request.headers.get('x-roam-admin-token') || ''
  if (!expected || !constantTimeEqual(await sha256Hex(supplied), await sha256Hex(expected))) {
    throw new HttpError(404, 'Analytics reporting is not enabled.')
  }
  const pageViews = await env.DB.prepare("SELECT day, route, page_views AS views FROM analytics_daily WHERE day >= date('now', '-30 days') ORDER BY day DESC, views DESC").all()
  const errors = await env.DB.prepare("SELECT day, route, error_type AS type, count, last_seen AS lastSeen FROM error_groups WHERE day >= date('now', '-30 days') ORDER BY day DESC, count DESC").all()
  return json({ pageViews: pageViews.results, errors: errors.results })
}

function tripContextSession(request) {
  const sessionId = request.headers.get('x-roam-session')
  if (!sessionId || !SESSION_PATTERN.test(sessionId)) throw new HttpError(400, 'A valid planner session is required.')
  return sessionId
}

async function readTrip(db, user, sessionId) {
  return user
    ? db.prepare('SELECT trip_json, selected_ids_json, updated_at FROM trips WHERE user_id = ?').bind(user.id).first()
    : db.prepare('SELECT trip_json, selected_ids_json, updated_at FROM trips WHERE session_id = ? AND user_id IS NULL').bind(sessionId).first()
}

function validTripPayload(trip, selectedIds) {
  const optionalString = (value, max) => value === undefined || (typeof value === 'string' && value.length <= max)
  const validTrip = trip && typeof trip === 'object'
    && Array.isArray(trip.destinationNames) && trip.destinationNames.every((name) => typeof name === 'string' && name.length <= 100)
    && Array.isArray(trip.itinerary) && trip.itinerary.length <= 31
    && Number.isInteger(trip.days) && trip.days >= 1 && trip.days <= 31
    && Number.isInteger(trip.travelers) && trip.travelers >= 1 && trip.travelers <= 20
    && typeof trip.budget === 'string' && trip.budget.length <= 80
    && optionalString(trip.transport, 80) && optionalString(trip.stayStyle, 80) && optionalString(trip.travelNote, 1000)
    && (trip.routeDestinations === undefined || (Array.isArray(trip.routeDestinations) && trip.routeDestinations.length <= 30))
  const validSelectedIds = Array.isArray(selectedIds) && selectedIds.length <= 30 && selectedIds.every((id) => typeof id === 'string' && id.length <= 100)
  return validTrip && validSelectedIds
}

async function saveTrip(db, user, sessionId, tripJson, selectedJson) {
  if (!user) {
    const existing = await db.prepare('SELECT session_id FROM trips WHERE session_id = ? AND user_id IS NULL').bind(sessionId).first()
    if (existing) {
      await db.prepare('UPDATE trips SET trip_json = ?, selected_ids_json = ?, updated_at = CURRENT_TIMESTAMP WHERE session_id = ? AND user_id IS NULL').bind(tripJson, selectedJson, sessionId).run()
      return true
    }
    if (await db.prepare('SELECT user_id FROM trips WHERE session_id = ?').bind(sessionId).first()) return false
    await db.prepare('INSERT INTO trips (session_id, trip_json, selected_ids_json) VALUES (?, ?, ?)').bind(sessionId, tripJson, selectedJson).run()
    return true
  }
  if (await db.prepare('SELECT session_id FROM trips WHERE user_id = ?').bind(user.id).first()) {
    await db.prepare('UPDATE trips SET trip_json = ?, selected_ids_json = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?').bind(tripJson, selectedJson, user.id).run()
    return true
  }
  if (await db.prepare('SELECT session_id FROM trips WHERE session_id = ? AND user_id IS NULL').bind(sessionId).first()) {
    await db.prepare('UPDATE trips SET user_id = ?, trip_json = ?, selected_ids_json = ?, updated_at = CURRENT_TIMESTAMP WHERE session_id = ? AND user_id IS NULL').bind(user.id, tripJson, selectedJson, sessionId).run()
    return true
  }
  await db.prepare('INSERT INTO trips (session_id, user_id, trip_json, selected_ids_json) VALUES (?, ?, ?, ?)').bind(`user:${user.id}`, user.id, tripJson, selectedJson).run()
  return true
}

async function trips(request, env) {
  requireSameOrigin(request)
  const db = env.DB
  const sessionId = tripContextSession(request)
  const user = await getAuthenticatedUser(request, db)
  if (request.method === 'GET') {
    const row = await readTrip(db, user, sessionId)
    if (!row) return json({ trip: null, selectedIds: [] })
    return json({ trip: JSON.parse(row.trip_json), selectedIds: JSON.parse(row.selected_ids_json), updatedAt: row.updated_at })
  }
  if (request.method === 'PUT') {
    const { trip, selectedIds } = await readBody(request)
    if (!validTripPayload(trip, selectedIds)) throw new HttpError(400, 'The trip details are not in a valid format.')
    if (!await saveTrip(db, user, sessionId, JSON.stringify(trip), JSON.stringify(selectedIds))) {
      throw new HttpError(409, 'Refresh the planner session before saving this trip.')
    }
    const row = await readTrip(db, user, sessionId)
    return json({ trip, selectedIds, updatedAt: row?.updated_at })
  }
  if (request.method === 'DELETE') {
    if (user) await db.prepare('DELETE FROM trips WHERE user_id = ?').bind(user.id).run()
    else await db.prepare('DELETE FROM trips WHERE session_id = ? AND user_id IS NULL').bind(sessionId).run()
    return json({ deleted: true })
  }
  throw new HttpError(405, 'Method not allowed.')
}

async function telemetry(request, env, kind) {
  requireSameOrigin(request)
  eventRateLimit(request)
  await pruneTelemetry(env.DB)
  const body = await readBody(request)
  const route = typeof body?.route === 'string' && TRACKED_ROUTES.has(body.route) ? body.route : '/other'
  if (kind === 'pageview') {
    await env.DB.prepare(`
      INSERT INTO analytics_daily (day, route, page_views) VALUES (date('now'), ?, 1)
      ON CONFLICT(day, route) DO UPDATE SET page_views = page_views + 1
    `).bind(route).run()
  } else {
    await recordError(env.DB, route, typeof body?.type === 'string' ? body.type : 'ClientError', typeof body?.message === 'string' ? body.message : '')
  }
  return json({ recorded: true }, 202)
}

async function routeApi(request, env, url) {
  const { pathname } = url
  const method = request.method
  const route = `${method} ${pathname}`

  if (pathname === '/api/health' || pathname === '/health') return health(env)
  if (route === 'GET /api/public-config') {
    return json({ captchaRequired: captchaConfigured(env), captchaSiteKey: captchaConfigured(env) ? env.ROAM_TURNSTILE_SITE_KEY : null })
  }

  if (pathname.startsWith('/api/auth/')) {
    requireSameOrigin(request)
    switch (route) {
      case 'GET /api/auth/me': return json({ user: await getAuthenticatedUser(request, env.DB) })
      case 'DELETE /api/auth/me': return deleteAccount(request, env)
      case 'POST /api/auth/register': return register(request, env)
      case 'POST /api/auth/login': return login(request, env)
      case 'POST /api/auth/logout':
        await revokeCurrentSession(request, env.DB)
        return json({ loggedOut: true }, 200, { 'set-cookie': clearCookie() })
      case 'POST /api/auth/verification/send': return sendVerification(request, env)
      case 'POST /api/auth/verification/confirm': return confirmVerification(request, env)
      case 'POST /api/auth/password-reset/request': return requestPasswordReset(request, env)
      case 'POST /api/auth/password-reset/confirm': return confirmPasswordReset(request, env)
    }
  }

  switch (route) {
    case 'GET /api/places/search': return searchPlaces(url)
    case 'GET /api/places/photos': return placePhotos(url)
    case 'GET /api/places/weather': return placeWeather(url)
    case 'POST /api/analytics/pageview': return telemetry(request, env, 'pageview')
    case 'POST /api/errors/client': return telemetry(request, env, 'error')
    case 'GET /api/admin/analytics': return adminAnalytics(request, env)
  }
  if (pathname === '/api/trips/current') return trips(request, env)
  throw new HttpError(404, 'API route not found.')
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/') && url.pathname !== '/health') return env.ASSETS.fetch(request)
    try {
      return await routeApi(request, env, url)
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status)
      console.error('[himvoya api] Request failed:', error?.name || 'Error', request.method, url.pathname, error?.message)
      try { await recordError(env.DB, url.pathname, error?.name || 'ServerError', error?.message || 'Unhandled server error') } catch { /* telemetry is best effort */ }
      return json({ error: 'Something went wrong. Please try again.' }, 500)
    }
  },
}
