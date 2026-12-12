import { useEffect, useMemo, useRef, useState } from 'react'
import leadData from './data/leads.json'

const { bestFit, monitor, locations } = leadData
const STORAGE_KEYS = {
  saved: 'wpg-work-index:saved-v1',
  applied: 'wpg-work-index:applied-v1',
}

const views = [
  { id: 'bestFit', label: 'Opportunities', short: 'Roles', icon: 'list' },
  { id: 'monitor', label: 'Verify first', short: 'Verify', icon: 'clock' },
  { id: 'locations', label: 'Employer locations', short: 'Places', icon: 'pin' },
  { id: 'saved', label: 'Shortlist', short: 'Saved', icon: 'bookmark' },
]

function readStoredList(key) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) || '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

function useStoredList(key) {
  const [value, setValue] = useState(() => readStoredList(key))
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // The portal remains usable when browser storage is blocked.
    }
  }, [key, value])
  return [value, setValue]
}

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  }
  const paths = {
    search: <><circle cx="10.8" cy="10.8" r="6.4" /><path d="m16 16 4.1 4.1" /></>,
    list: <><path d="M8 6h12M8 12h12M8 18h12" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" strokeWidth="2.8" /></>,
    clock: <><circle cx="12" cy="12" r="8.6" /><path d="M12 7v5l3.2 2" /></>,
    pin: <><path d="M19 10.2c0 5-7 10.2-7 10.2S5 15.2 5 10.2a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.2" /></>,
    bookmark: <><path d="M6.5 4.8A1.8 1.8 0 0 1 8.3 3h7.4a1.8 1.8 0 0 1 1.8 1.8V21l-6.3-4-6.3 4V4.8Z" /></>,
    arrow: <><path d="M5 12h13M13 6l6 6-6 6" /></>,
    external: <><path d="M13 5h6v6M19 5l-8.5 8.5" /><path d="M18 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>,
    chevron: <path d="m7 10 5 5 5-5" />,
    check: <path d="m5 12.5 4.2 4.2L19.5 6.8" />,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    pinLine: <><path d="M12 21s7-5.2 7-10.2a7 7 0 1 0-14 0C5 15.8 12 21 12 21Z" /><circle cx="12" cy="10.5" r="2.2" /></>,
    briefcase: <><rect x="3.5" y="7" width="17" height="13" rx="1.5" /><path d="M8 7V5.2A1.2 1.2 0 0 1 9.2 4h5.6A1.2 1.2 0 0 1 16 5.2V7M3.5 12h17M10 12v2h4v-2" /></>,
    arrowUp: <><path d="M12 19V5M6 11l6-6 6 6" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" strokeWidth="2.4" /></>,
  }
  return <svg {...common}>{paths[name] || paths.info}</svg>
}

function CountUp({ value }) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setCount(value)
      return undefined
    }
    let frame
    const start = performance.now()
    const duration = 520
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - progress) ** 3
      setCount(Math.round(value * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <>{count}</>
}

function splitStatus(status = '') {
  const sentence = status.split(/(?<=\.)\s/)[0] || status
  return sentence.length > 68 ? `${sentence.slice(0, 65).trimEnd()}…` : sentence
}

function routeLabel(item, type) {
  if (type === 'monitor') return { label: 'Verify first', className: 'status-monitor' }
  const text = item.status.toLowerCase()
  if (text.includes('application pool')) return { label: 'Application pool', className: 'status-pool' }
  if (text.includes('currently hiring')) return { label: 'Contact to confirm', className: 'status-contact' }
  if (text.includes('apply/save') || text.includes('application flow')) return { label: 'Route captured', className: 'status-route' }
  if (text.includes('official') || text.includes('employer')) return { label: 'Check status', className: 'status-check' }
  return { label: 'Verify route', className: 'status-check' }
}

function ScrollTopButton({ visible }) {
  return (
    <button
      className={`scroll-top ${visible ? 'is-visible' : ''}`}
      type="button"
      aria-label="Back to top"
      tabIndex={visible ? 0 : -1}
      onClick={() => {
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
      }}
    >
      <Icon name="arrowUp" size={17} />
    </button>
  )
}

function LeadRow({ item, index, type, expanded, saved, applied, onExpand, onSave, onApplied, notify }) {
  const badge = routeLabel(item, type)
  const priority = type === 'bestFit' ? String(item.priority).padStart(2, '0') : String(index + 1).padStart(2, '0')
  const titleId = `lead-title-${item.id}`
  return (
    <article
      className={`lead-entry ${expanded ? 'is-expanded' : ''} ${applied ? 'is-applied' : ''}`}
      style={{ '--row-delay': `${Math.min(index, 10) * 34}ms` }}
      aria-labelledby={titleId}
    >
      <div className="lead-summary">
        <div className="lead-number" aria-label={type === 'bestFit' ? `Priority ${item.priority}` : `Item ${index + 1}`}>
          <span>{priority}</span>
          <i className={type === 'monitor' ? 'number-tick is-muted' : 'number-tick'} />
        </div>
        <div className="lead-main">
          <div className="lead-name-line">
            <h3 id={titleId}>{item.employer}</h3>
            <span className="lead-divider" aria-hidden="true">/</span>
            <p>{item.role}</p>
          </div>
          <div className="lead-meta">
            <span className="sector-tag">{item.sector}</span>
            <span className="meta-dot" aria-hidden="true" />
            <span className="lead-place"><Icon name="pin" size={13} />{item.location}</span>
          </div>
        </div>
        <div className="lead-status">
          <span className={`status-chip ${badge.className}`}><i />{badge.label}</span>
          <span className="status-summary">{splitStatus(item.status)}</span>
        </div>
        <div className="lead-actions">
          <button
            type="button"
            className={`icon-button save-button ${saved ? 'is-saved' : ''}`}
            aria-label={saved ? `Remove ${item.employer} from shortlist` : `Save ${item.employer} to shortlist`}
            aria-pressed={saved}
            title={saved ? 'Remove from shortlist' : 'Save to shortlist'}
            onClick={() => onSave(item)}
          >
            <Icon name="bookmark" size={18} />
          </button>
          <button
            type="button"
            className="details-button"
            aria-expanded={expanded}
            aria-controls={`details-${item.id}`}
            onClick={() => onExpand(item.id)}
          >
            <span>{expanded ? 'Close' : 'Details'}</span>
            <Icon name="chevron" size={15} />
          </button>
        </div>
      </div>
      {expanded && (
        <div className="lead-details" id={`details-${item.id}`}>
          <div className="detail-block detail-status">
            <span className="detail-label">Status as recorded</span>
            <p>{item.status}</p>
          </div>
          <div className="detail-block">
            <span className="detail-label">Requirements & conditions</span>
            <p>{item.requirements}</p>
          </div>
          {item.fit && (
            <div className="detail-block">
              <span className="detail-label">Transferable fit</span>
              <p>{item.fit}</p>
            </div>
          )}
          <div className="detail-foot">
            <span className="detail-note">Availability can change. Confirm the current posting and site before applying.</span>
            <div className="detail-actions">
              <button className={`applied-button ${applied ? 'is-applied' : ''}`} type="button" onClick={() => onApplied(item)}>
                <Icon name="check" size={15} />{applied ? 'Applied · Undo' : 'Mark applied'}
              </button>
              <a className="primary-action" href={item.url} target="_blank" rel="noreferrer">
                Review employer route <Icon name="external" size={15} />
              </a>
            </div>
          </div>
        </div>
      )}
    </article>
  )
}

function LocationRow({ item, index, expanded, onExpand }) {
  const titleId = `location-title-${item.id}`
  return (
    <article className={`location-entry ${expanded ? 'is-expanded' : ''}`} style={{ '--row-delay': `${Math.min(index, 10) * 28}ms` }} aria-labelledby={titleId}>
      <div className="location-summary">
        <span className="location-index">{String(index + 1).padStart(2, '0')}</span>
        <div className="location-primary">
          <h3 id={titleId}>{item.employer}</h3>
          <span className="sector-tag">{item.sector}</span>
        </div>
        <p className="location-address"><Icon name="pin" size={14} />{item.location}</p>
        <button type="button" className="details-button location-details-button" aria-expanded={expanded} aria-controls={`location-details-${item.id}`} onClick={() => onExpand(item.id)}>
          <span>{expanded ? 'Close' : 'Details'}</span><Icon name="chevron" size={15} />
        </button>
      </div>
      {expanded && (
        <div className="location-details" id={`location-details-${item.id}`}>
          <div className="detail-block">
            <span className="detail-label">Application route / status</span>
            <p>{item.route}</p>
          </div>
          <div className="detail-block">
            <span className="detail-label">Notes</span>
            <p>{item.notes}</p>
          </div>
          <div className="location-link-wrap">
            <a className="primary-action" href={item.url} target="_blank" rel="noreferrer">Open route <Icon name="external" size={15} /></a>
          </div>
        </div>
      )}
    </article>
  )
}

function EmptyState({ title, message, onReset }) {
  return (
    <div className="empty-state">
      <div className="empty-index">—</div>
      <div>
        <p className="eyebrow">NOTHING IN THIS VIEW</p>
        <h3>{title}</h3>
        <p>{message}</p>
        <button className="text-action" type="button" onClick={onReset}>Reset the filters <Icon name="arrow" size={15} /></button>
      </div>
    </div>
  )
}

function App() {
  const [view, setView] = useState('bestFit')
  const [query, setQuery] = useState('')
  const [sector, setSector] = useState('All sectors')
  const [activity, setActivity] = useState('All activity')
  const [sortBy, setSortBy] = useState('priority')
  const [expandedId, setExpandedId] = useState(null)
  const [savedIds, setSavedIds] = useStoredList(STORAGE_KEYS.saved)
  const [appliedIds, setAppliedIds] = useStoredList(STORAGE_KEYS.applied)
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [toast, setToast] = useState('')
  const searchRef = useRef(null)
  const toastTimer = useRef(null)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24)
      setShowScrollTop(window.scrollY > 560)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onKey = (event) => {
      const target = event.target
      const typing = target instanceof HTMLElement && (target.matches('input, textarea, select') || target.isContentEditable)
      if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault()
        searchRef.current?.focus()
      }
      if (event.key === 'Escape') {
        setExpandedId(null)
        setMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const sourceItems = useMemo(() => {
    if (view === 'bestFit') return bestFit.map(item => ({ ...item, recordType: 'bestFit' }))
    if (view === 'monitor') return monitor.map(item => ({ ...item, recordType: 'monitor' }))
    if (view === 'locations') return locations.map(item => ({ ...item, recordType: 'location' }))
    if (view === 'saved') return [...bestFit.map(item => ({ ...item, recordType: 'bestFit' })), ...monitor.map(item => ({ ...item, recordType: 'monitor' }))].filter(item => savedIds.includes(item.id))
    return []
  }, [view, savedIds])

  const sectorOptions = useMemo(() => [...new Set(sourceItems.map(item => item.sector).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [sourceItems])

  const visibleItems = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    const filtered = sourceItems.filter((item) => {
      const searchable = view === 'locations'
        ? [item.employer, item.sector, item.location, item.route, item.notes].join(' ').toLocaleLowerCase()
        : [item.employer, item.role, item.sector, item.location, item.status, item.requirements, item.fit].join(' ').toLocaleLowerCase()
      const matchesQuery = !needle || searchable.includes(needle)
      const matchesSector = sector === 'All sectors' || item.sector === sector
      const isApplied = appliedIds.includes(item.id)
      const matchesActivity = activity === 'All activity' || (activity === 'Not applied' ? !isApplied : isApplied)
      return matchesQuery && matchesSector && (view === 'locations' || matchesActivity)
    })
    if (sortBy === 'employer') return [...filtered].sort((a, b) => a.employer.localeCompare(b.employer))
    if (sortBy === 'area') return [...filtered].sort((a, b) => a.location.localeCompare(b.location))
    if (view === 'bestFit') return [...filtered].sort((a, b) => a.priority - b.priority)
    return filtered
  }, [sourceItems, query, sector, activity, appliedIds, sortBy, view])

  const counts = { bestFit: bestFit.length, monitor: monitor.length, locations: locations.length, saved: savedIds.length }
  const currentView = views.find(item => item.id === view) || views[0]
  const viewCopy = {
    bestFit: { title: 'Best-fit opportunities', description: 'Prioritized leads with experience-fit notes. A listed route is not a guarantee that a vacancy is still open.' },
    monitor: { title: 'Verify before you go', description: 'Useful employer routes that need a current posting or site check before you invest time in an application.' },
    locations: { title: 'Employers across Winnipeg', description: 'A citywide reference of employer locations and application routes. Exact openings vary by site.' },
    saved: { title: 'Your shortlist', description: 'Leads saved in this browser. This shortlist stays on this device and is not sent anywhere.' },
  }[view]

  const notify = (message) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2600)
  }

  const changeView = (nextView) => {
    setView(nextView)
    setExpandedId(null)
    setMenuOpen(false)
    setSector('All sectors')
    setActivity('All activity')
    setSortBy(nextView === 'bestFit' ? 'priority' : 'employer')
    if (window.innerWidth < 720) {
      window.setTimeout(() => document.getElementById('work-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    }
  }

  const toggleSaved = (item) => {
    const wasSaved = savedIds.includes(item.id)
    setSavedIds(current => wasSaved ? current.filter(id => id !== item.id) : [...current, item.id])
    notify(wasSaved ? 'Removed from your shortlist' : 'Saved to your shortlist')
  }

  const toggleApplied = (item) => {
    const wasApplied = appliedIds.includes(item.id)
    setAppliedIds(current => wasApplied ? current.filter(id => id !== item.id) : [...current, item.id])
    notify(wasApplied ? 'Application mark removed' : 'Marked as applied on this device')
  }

  const resetFilters = () => {
    setQuery('')
    setSector('All sectors')
    setActivity('All activity')
    setSortBy(view === 'bestFit' ? 'priority' : 'employer')
    setExpandedId(null)
    notify('Filters cleared')
  }

  const toggleExpanded = (id) => setExpandedId(current => current === id ? null : id)

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to results</a>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="header-inner">
          <a className="brand" href="#top" onClick={() => changeView('bestFit')} aria-label="Winnipeg Work Index home">
            <span className="brand-mark">W</span>
            <span className="brand-wording"><strong>WINNIPEG</strong><small>WORK INDEX</small></span>
          </a>
          <nav className="desktop-nav" aria-label="Primary navigation">
            {views.map(item => (
              <button key={item.id} type="button" className={`nav-link ${view === item.id ? 'is-active' : ''}`} onClick={() => changeView(item.id)} aria-current={view === item.id ? 'page' : undefined}>
                {item.label}{item.id === 'saved' && savedIds.length > 0 && <span className="nav-count">{savedIds.length}</span>}
              </button>
            ))}
          </nav>
          <form className="header-search" role="search" onSubmit={event => { event.preventDefault(); document.getElementById('work-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>
            <Icon name="search" size={17} />
            <input ref={searchRef} value={query} onChange={event => setQuery(event.target.value)} placeholder="Search roles, employers, areas" aria-label="Search roles, employers, and locations" />
            {query ? <button className="search-clear" type="button" aria-label="Clear search" onClick={() => setQuery('')}><Icon name="close" size={14} /></button> : <kbd aria-hidden="true">/</kbd>}
            <button className="search-submit" type="submit" aria-label="Go to matching results"><Icon name="arrow" size={16} /></button>
          </form>
          <button className={`menu-toggle ${menuOpen ? 'is-open' : ''}`} type="button" aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} onClick={() => setMenuOpen(open => !open)}>
            <Icon name={menuOpen ? 'close' : 'menu'} size={20} />
          </button>
        </div>
        <div className={`mobile-menu ${menuOpen ? 'is-open' : ''}`} id="mobile-menu" aria-hidden={!menuOpen}>
          {views.map(item => (
            <button key={item.id} type="button" tabIndex={menuOpen ? 0 : -1} className={`mobile-menu-link ${view === item.id ? 'is-active' : ''}`} onClick={() => changeView(item.id)}>
              <Icon name={item.icon} size={17} />{item.label}<span>{String(counts[item.id]).padStart(2, '0')}</span>
            </button>
          ))}
          <p>Routes are checked before you apply—not live vacancy guarantees.</p>
        </div>
      </header>

      <main id="main-content">
        <section className="hero section-width" id="top" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-number">01</span><span>WINNIPEG · MANITOBA</span></p>
            <h1 id="hero-title">Start with the<br /><em>strongest leads.</em></h1>
            <p className="hero-intro">A considered starting point for retail, grocery, warehouse, hospitality and cleaning work—organized by fit, status and location.</p>
            <div className="hero-actions">
              <button className="primary-button" type="button" onClick={() => { changeView('bestFit'); document.getElementById('work-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>
                Browse 14 best-fit leads <Icon name="arrow" size={17} />
              </button>
              <button className="quiet-button" type="button" onClick={() => { changeView('locations'); document.getElementById('work-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>
                See employer locations
              </button>
            </div>
          </div>
          <aside className="index-panel" aria-label="Search index counts">
            <div className="index-panel-heading"><span>THE SEARCH, AT A GLANCE</span><span>INDEX / 03</span></div>
            <button className="index-stat" type="button" onClick={() => changeView('bestFit')}>
              <span className="stat-index">01</span><span className="stat-label">Best-fit routes</span><strong><CountUp value={bestFit.length} /></strong><Icon name="arrow" size={16} />
            </button>
            <button className="index-stat" type="button" onClick={() => changeView('monitor')}>
              <span className="stat-index">02</span><span className="stat-label">Verify first</span><strong><CountUp value={monitor.length} /></strong><Icon name="arrow" size={16} />
            </button>
            <button className="index-stat" type="button" onClick={() => changeView('locations')}>
              <span className="stat-index">03</span><span className="stat-label">Citywide locations</span><strong><CountUp value={locations.length} /></strong><Icon name="arrow" size={16} />
            </button>
            <div className="index-panel-foot"><span className="amber-mark" /> Status can change. Confirm every route with the employer.</div>
          </aside>
        </section>

        <div className="notice-band section-width" role="note">
          <span className="notice-mark"><Icon name="info" size={16} /></span>
          <p><strong>Before applying:</strong> use these links as a starting point. Some are application pools or employer contacts; check the live posting, location and requirements first.</p>
          <span className="notice-label">CHECK THE SOURCE</span>
        </div>

        <section className="work-section section-width" id="work-list" aria-labelledby="view-title">
          <div className="work-heading">
            <div>
              <p className="eyebrow"><span className="eyebrow-number">02</span><span>YOUR SEARCH DESK</span></p>
              <h2 id="view-title">{viewCopy.title}</h2>
              <p className="work-description">{viewCopy.description}</p>
            </div>
            <div className="result-count" aria-live="polite">
              <span className="result-count-number">{String(visibleItems.length).padStart(2, '0')}</span>
              <span>{visibleItems.length === 1 ? 'result' : 'results'}<br />in this view</span>
            </div>
          </div>

          <div className="view-tabs" role="tablist" aria-label="Job search sections">
            {views.map(item => (
              <button key={item.id} id={`tab-${item.id}`} role="tab" aria-selected={view === item.id} type="button" className={`view-tab ${view === item.id ? 'is-active' : ''}`} onClick={() => changeView(item.id)}>
                <span className="view-tab-label">{item.label}</span><span className="view-tab-count">{String(counts[item.id]).padStart(2, '0')}</span>
              </button>
            ))}
          </div>

          <div className="filter-bar" aria-label="Filter results">
            <div className="filter-select-wrap">
              <label htmlFor="sector-filter">Sector</label>
              <select id="sector-filter" value={sectorOptions.includes(sector) ? sector : 'All sectors'} onChange={event => setSector(event.target.value)}>
                <option>All sectors</option>
                {sectorOptions.map(option => <option key={option}>{option}</option>)}
              </select>
            </div>
            {view !== 'locations' && (
              <div className="filter-select-wrap">
                <label htmlFor="activity-filter">Application progress</label>
                <select id="activity-filter" value={activity} onChange={event => setActivity(event.target.value)}>
                  <option>All activity</option><option>Not applied</option><option>Applied</option>
                </select>
              </div>
            )}
            <div className="filter-select-wrap sort-filter">
              <label htmlFor="sort-filter">Sort</label>
              <select id="sort-filter" value={sortBy} onChange={event => setSortBy(event.target.value)}>
                <option value="priority">Priority order</option><option value="employer">Employer A–Z</option><option value="area">Location A–Z</option>
              </select>
            </div>
            <div className="filter-summary"><span className="filter-dot" />{visibleItems.length} shown</div>
            {(query || sector !== 'All sectors' || activity !== 'All activity' || sortBy !== (view === 'bestFit' ? 'priority' : 'employer')) && (
              <button className="reset-button" type="button" onClick={resetFilters}>Reset filters <Icon name="close" size={13} /></button>
            )}
          </div>

          <div className="list-intro">
            <div className="list-intro-title"><span className="list-intro-bar" /><div><span className="overline">{view === 'locations' ? 'EMPLOYER DIRECTORY' : view === 'saved' ? 'LOCAL SHORTLIST' : view === 'monitor' ? 'STATUS TO VERIFY' : 'PRIORITY ORDER'}</span><strong>{view === 'locations' ? 'Places & routes' : view === 'saved' ? 'Saved leads' : 'Role / employer'}</strong></div></div>
            <span className="list-intro-right">{view === 'locations' ? 'NEIGHBOURHOODS / ROUTES' : 'FIT / STATUS / LOCATION'}</span>
          </div>

          <div className="view-content view-transition" key={view}>
            {visibleItems.length === 0 ? (
              <EmptyState
                title={view === 'saved' && savedIds.length === 0 ? 'Your shortlist is empty.' : 'No matching entries.'}
                message={view === 'saved' && savedIds.length === 0 ? 'Save an opportunity with the bookmark control and it will appear here on this device.' : 'Try another search term or clear the filters to see more routes.'}
                onReset={resetFilters}
              />
            ) : view === 'locations' ? (
              <div className="location-list">
                {visibleItems.map((item, index) => (
                  <LocationRow key={item.id} item={item} index={index} expanded={expandedId === item.id} onExpand={toggleExpanded} />
                ))}
              </div>
            ) : (
              <div className="lead-list">
                {visibleItems.map((item, index) => (
                  <LeadRow
                    key={item.id}
                    item={item}
                    index={index}
                    type={item.recordType}
                    expanded={expandedId === item.id}
                    saved={savedIds.includes(item.id)}
                    applied={appliedIds.includes(item.id)}
                    onExpand={toggleExpanded}
                    onSave={toggleSaved}
                    onApplied={toggleApplied}
                    notify={notify}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="list-endnote">
            <span className="endnote-mark">47</span>
            <p><strong>One city, many routes.</strong> The index combines role-specific leads with employer locations; it is not a live job feed. Always confirm the source, schedule and site before applying.</p>
            <button className="text-action" type="button" onClick={() => changeView('locations')}>Browse the directory <Icon name="arrow" size={15} /></button>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner section-width">
          <div className="footer-brand"><span className="brand-mark small">W</span><span><strong>WINNIPEG WORK INDEX</strong><small>PERSONAL APPLICATION WORKSPACE</small></span></div>
          <p>Routes are provided for research. Open the employer source to verify each vacancy and its current requirements.</p>
          <span className="footer-note">Shortlist and progress marks stay in this browser.</span>
        </div>
      </footer>

      <nav className="mobile-bottom-nav" aria-label="Quick navigation">
        {views.map(item => (
          <button key={item.id} type="button" className={`mobile-nav-item ${view === item.id ? 'is-active' : ''}`} aria-current={view === item.id ? 'page' : undefined} onClick={() => changeView(item.id)}>
            <Icon name={item.icon} size={19} /><span>{item.short}</span>{item.id === 'saved' && savedIds.length > 0 && <i className="mobile-nav-count">{savedIds.length}</i>}
          </button>
        ))}
      </nav>

      <ScrollTopButton visible={showScrollTop} />
      <div className={`toast ${toast ? 'is-visible' : ''}`} role="status" aria-live="polite"><span className="toast-check"><Icon name="check" size={14} /></span>{toast}</div>
    </div>
  )
}

export default App
