import { useEffect, useState } from 'react'
import { Backpack, Menu, UserRound, X } from 'lucide-react'

type Props = {
  page: string
  userEmail: string | null
  tripCount: number
}

const links = [
  { label: 'Explore India', href: '#/places', page: 'places' },
  { label: 'Around the world', href: '#/world', page: 'world' },
  { label: 'Trip planner', href: '#/planner', page: 'planner' },
  { label: 'About', href: '#/about', page: 'about' },
]

export default function SiteHeader({ page, userEmail, tripCount }: Props) {
  const activePage = page === 'place' ? 'places' : page
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => { setMenuOpen(false) }, [page])

  useEffect(() => {
    if (!menuOpen) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])

  return (
    <header className={`site-header ${menuOpen ? 'menu-open' : ''}`}>
      <a className="header-brand" href="#/" aria-label="Himvoya home">
        <span className="header-brand-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none">
            <path d="M3 25 12.5 9l5 8.2 3-4.7L29 25H3Z" />
            <path d="m12.5 9 2.6 4.3-2.6-1.2-2.4 1.6L12.5 9Z" />
          </svg>
        </span>
        <span>Himvoya</span>
      </a>
      <nav id="main-navigation" className="header-nav" aria-label="Main navigation">
        {links.map((link) => (
          <a key={link.page} className={activePage === link.page ? 'active' : ''} href={link.href} aria-current={activePage === link.page ? 'page' : undefined}>
            {link.label}
          </a>
        ))}
        <a className="header-nav-account" href={userEmail ? '#/account' : '#/login'}>{userEmail ? 'My account' : 'Sign in'}</a>
      </nav>
      <div className="header-actions">
        <a className="header-trip" href="#/planner" aria-label={`Your trip: ${tripCount} place${tripCount === 1 ? '' : 's'}`}>
          <Backpack size={17} aria-hidden="true" />
          <span>Your trip</span>
          <strong className={tripCount ? 'has-places' : ''}>{tripCount}</strong>
        </a>
        <a className="header-account" href={userEmail ? '#/account' : '#/login'}>
          <UserRound size={16} aria-hidden="true" /><span>{userEmail ? 'Account' : 'Sign in'}</span>
        </a>
        <button className="header-mobile-menu" type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-controls="main-navigation" aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  )
}
