import { useState, type FormEvent } from 'react'
import { ArrowRight, ArrowUpRight, Check, Mountain, Plus, Search } from 'lucide-react'
import type { PlaceGuideData } from '@/components/destination-guide'
import { goodInMonth, monthNames } from '@/lib/seasons'

type HomeDestination = PlaceGuideData & { category: string }

type Props = {
  destinations: HomeDestination[]
  pickedIds: string[]
  onToggle: (id: string) => void
  onNavigate: (path: string) => void
}

const moods = [
  { name: 'Trek & trails', line: 'Meadows, passes and lakes above the tree line', cover: 'kedarkantha' },
  { name: 'Drive & rail', line: 'Toy trains and hill roads with a view', cover: 'darjeeling' },
  { name: 'Culture', line: 'Forts, ghats, temples and old bazaars', cover: 'jaipur' },
  { name: 'Coast', line: 'Islands, cliffs and slow beach towns', cover: 'andaman' },
  { name: 'Nature', line: 'Tea hills, salt flats and tiger country', cover: 'munnar' },
  { name: 'Slow living', line: 'Backwaters and hill towns to stay a while', cover: 'alleppey' },
]

const heroStack = ['ladakh', 'varanasi', 'alleppey']
const searchIdeas = ['Spiti Valley', 'Hampi', 'Goa', 'Kashmir Great Lakes']

const steps = [
  { title: 'Pick a few places', body: 'Add guides to your trip with the plus button. Mix a trek, a city and a quiet stop.' },
  { title: 'Set the shape', body: 'Choose dates, budget, travellers and how you like to get around.' },
  { title: 'Get a first draft', body: 'Himvoya sketches the days between your stops. Change anything you like.' },
]

const byId = (destinations: HomeDestination[], id: string) => destinations.find((destination) => destination.id === id)

export default function HomePage({ destinations, pickedIds, onToggle, onNavigate }: Props) {
  const [search, setSearch] = useState('')
  const thisMonth = new Date().getMonth()
  const india = destinations.filter((destination) => destination.country.toLowerCase().includes('india'))
  const trekCount = india.filter((destination) => destination.category === 'Trek & trails').length
  const inSeason = india.filter((destination) => destination.bestTime && goodInMonth(destination.bestTime, thisMonth)).slice(0, 8)

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = search.trim()
    onNavigate(value ? `#/places?q=${encodeURIComponent(value)}` : '#/places')
  }

  return (
    <div className="home">
      <section className="home-hero">
        <svg className="home-hero-contours" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {Array.from({ length: 14 }, (_, index) => (
            <path key={index} d={`M-50 ${520 - index * 30} C 180 ${430 - index * 34}, 330 ${600 - index * 26}, 560 ${470 - index * 32} S 900 ${330 - index * 22}, 1250 ${420 - index * 30}`} />
          ))}
        </svg>
        <div className="home-hero-copy">
          <p className="home-hero-lede">{india.length} hand-written guides to India, from the high passes to the backwaters</p>
          <h1>Plan India the scenic way.</h1>
          <p className="home-hero-body">Find a trek, a mountain railway or a beach town. Read an honest guide with photos, a map and the live forecast, then turn a few places into a day-by-day plan.</p>
          <form className="home-search" onSubmit={submitSearch} role="search">
            <Search size={19} aria-hidden="true" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Where in India? Try Munnar or Spiti" aria-label="Search Indian destinations" />
            <button type="submit">Search guides</button>
          </form>
          <div className="home-search-ideas">
            <span>Popular:</span>
            {searchIdeas.map((idea) => <a key={idea} href={`#/places?q=${encodeURIComponent(idea)}`}>{idea}</a>)}
          </div>
        </div>
        <div className="home-hero-photos" aria-hidden="true">
          {heroStack.map((id, index) => {
            const place = byId(destinations, id)
            if (!place) return null
            return (
              <figure key={id} className={`hero-photo hero-photo-${index}`}>
                <img src={place.image} alt="" loading={index === 0 ? 'eager' : 'lazy'} />
                <figcaption><strong>{place.city}</strong><span>{place.region.split('·')[0].trim()}</span></figcaption>
              </figure>
            )
          })}
        </div>
        <dl className="home-hero-facts">
          <div><dt>Indian guides</dt><dd>{india.length}</dd></div>
          <div><dt>Mountain treks</dt><dd>{trekCount}</dd></div>
          <div><dt>Verified photos</dt><dd>800+</dd></div>
          <div><dt>Forecast</dt><dd>5-day</dd></div>
        </dl>
      </section>

      <section className="home-moods" aria-labelledby="moods-title">
        <div className="home-section-head">
          <h2 id="moods-title">What kind of trip?</h2>
          <p>Six ways into India. Each opens the guide list already filtered.</p>
        </div>
        <div className="mood-grid">
          {moods.map((mood) => {
            const cover = byId(destinations, mood.cover)
            const count = india.filter((destination) => destination.category === mood.name).length
            return (
              <a key={mood.name} className="mood-tile" data-category={mood.name} href={`#/places?mood=${encodeURIComponent(mood.name)}`}>
                {cover && <img src={cover.image} alt="" loading="lazy" />}
                <span className="mood-tile-copy">
                  <strong>{mood.name}</strong>
                  <span>{mood.line}</span>
                </span>
                <span className="mood-count">{count} places</span>
              </a>
            )
          })}
        </div>
      </section>

      <section className="home-season" aria-labelledby="season-title">
        <div className="home-section-head">
          <h2 id="season-title">Good to go in {monthNames[thisMonth]}</h2>
          <p>Places whose best season includes this month. Always check local conditions before you set out.</p>
          <a className="text-link" href={`#/places?month=${thisMonth}`}>See all {monthNames[thisMonth]} picks <ArrowRight size={15} /></a>
        </div>
        <div className="season-row">
          {inSeason.map((place) => {
            const isPicked = pickedIds.includes(place.id)
            return (
              <article key={place.id} className="season-card" data-category={place.category}>
                <a href={`#/place/${encodeURIComponent(place.id)}`} className="season-card-link">
                  <img src={place.image} alt="" loading="lazy" />
                  <span className="season-card-category">{place.category}</span>
                  <strong>{place.city}</strong>
                  <span className="season-card-note">{place.note}</span>
                </a>
                <button type="button" className={`season-add ${isPicked ? 'is-picked' : ''}`} onClick={() => onToggle(place.id)} aria-pressed={isPicked} aria-label={isPicked ? `Remove ${place.city} from your trip` : `Add ${place.city} to your trip`}>
                  {isPicked ? <Check size={16} /> : <Plus size={16} />}
                </button>
              </article>
            )
          })}
        </div>
      </section>

      <section className="home-steps" aria-labelledby="steps-title">
        <div className="home-section-head">
          <h2 id="steps-title">From a hunch to a plan in three steps</h2>
        </div>
        <ol className="steps-list">
          {steps.map((step) => <li key={step.title}><h3>{step.title}</h3><p>{step.body}</p></li>)}
        </ol>
      </section>

      <section className="home-cta">
        <Mountain size={30} aria-hidden="true" />
        <div>
          <h2>{pickedIds.length ? `You have ${pickedIds.length} place${pickedIds.length === 1 ? '' : 's'} in your trip.` : 'Ready when you are.'}</h2>
          <p>{pickedIds.length ? 'Open the planner to set dates and get a day-by-day draft.' : 'Start with one place you have always wanted to see.'}</p>
        </div>
        <a className="btn-primary" href={pickedIds.length ? '#/planner' : '#/places'}>{pickedIds.length ? 'Open the planner' : 'Browse India guides'}</a>
        <a className="btn-quiet" href="#/world">Look beyond India <ArrowUpRight size={15} /></a>
      </section>
    </div>
  )
}
