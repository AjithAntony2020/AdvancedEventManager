import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLikeEventMutation, useEventsQuery } from './queries'
import type { EventFilters, EventItem } from './types'

const initialFilters: EventFilters = {
  search: '',
  category: 'all',
  startDate: '',
  endDate: '',
  minPrice: 0,
  maxPrice: 500,
  sortBy: 'date',
}

const getMinTicketPrice = (event: EventItem) =>
  Math.min(...event.ticketTypes.map((ticket) => ticket.price))

const getMaxTicketPrice = (event: EventItem) =>
  Math.max(...event.ticketTypes.map((ticket) => ticket.price))

export default function EventsPage() {
  const { data: events = [], isLoading, isError } = useEventsQuery()
  const likeMutation = useLikeEventMutation()
  const [filters, setFilters] = useState<EventFilters>(initialFilters)
  const deferredSearch = useDeferredValue(filters.search)

  const categories = useMemo(
    () => ['all', ...new Set(events.map((event) => event.category))],
    [events],
  )

  const visibleEvents = useMemo(() => {
    const searchValue = deferredSearch.trim().toLowerCase()

    return [...events]
      .filter((event) => {
        if (!searchValue) {
          return true
        }
        return (
          event.title.toLowerCase().includes(searchValue) ||
          event.description.toLowerCase().includes(searchValue) ||
          event.location.toLowerCase().includes(searchValue)
        )
      })
      .filter((event) =>
        filters.category === 'all' ? true : event.category === filters.category,
      )
      .filter((event) => {
        if (!filters.startDate) {
          return true
        }
        return event.date >= filters.startDate
      })
      .filter((event) => {
        if (!filters.endDate) {
          return true
        }
        return event.date <= filters.endDate
      })
      .filter((event) => getMinTicketPrice(event) >= filters.minPrice)
      .filter((event) => getMaxTicketPrice(event) <= filters.maxPrice)
      .sort((a, b) => {
        if (filters.sortBy === 'date') {
          return new Date(a.date).getTime() - new Date(b.date).getTime()
        }

        return getMinTicketPrice(a) - getMinTicketPrice(b)
      })
  }, [events, deferredSearch, filters])

  if (isLoading) {
    return <p className="status">Loading events...</p>
  }

  if (isError) {
    return <p className="status error">Could not load events right now.</p>
  }

  return (
    <main className="events-page">
      <section className="events-hero">
        <p className="eyebrow">Events Discovery</p>
        <h1>Find your next event</h1>
        <p className="hero-copy">
          Browse, filter, and sort with non-blocking search powered by deferred
          rendering.
        </p>
      </section>

      <section className="filters-panel" aria-label="Event filters">
        <label>
          Search
          <input
            type="search"
            value={filters.search}
            placeholder="Search title, description, or location"
            onChange={(event) =>
              setFilters((current) => ({ ...current, search: event.target.value }))
            }
          />
        </label>

        <label>
          Category
          <select
            value={filters.category}
            onChange={(event) =>
              setFilters((current) => ({ ...current, category: event.target.value }))
            }
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category === 'all' ? 'All categories' : category}
              </option>
            ))}
          </select>
        </label>

        <label>
          Start date
          <input
            type="date"
            value={filters.startDate}
            onChange={(event) =>
              setFilters((current) => ({ ...current, startDate: event.target.value }))
            }
          />
        </label>

        <label>
          End date
          <input
            type="date"
            value={filters.endDate}
            onChange={(event) =>
              setFilters((current) => ({ ...current, endDate: event.target.value }))
            }
          />
        </label>

        <label>
          Min price
          <input
            type="number"
            min={0}
            value={filters.minPrice}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                minPrice: Number(event.target.value) || 0,
              }))
            }
          />
        </label>

        <label>
          Max price
          <input
            type="number"
            min={0}
            value={filters.maxPrice}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                maxPrice: Number(event.target.value) || 0,
              }))
            }
          />
        </label>

        <label>
          Sort by
          <select
            value={filters.sortBy}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                sortBy: event.target.value as EventFilters['sortBy'],
              }))
            }
          >
            <option value="date">Date</option>
            <option value="price">Price</option>
          </select>
        </label>
      </section>

      <section className="results-head" aria-live="polite">
        <strong>{visibleEvents.length}</strong>
        <span>events found</span>
      </section>

      <section className="events-grid" aria-label="Events listing">
        {visibleEvents.map((event) => (
          <article key={event.id} className="event-card">
            <img src={event.image} alt={event.title} loading="lazy" />
            <div className="event-card-content">
              <p className="event-category">{event.category}</p>
              <h2>{event.title}</h2>
              <p>{event.description}</p>
              <div className="event-meta">
                <span>{event.date}</span>
                <span>{event.time}</span>
                <span>{event.location}</span>
              </div>
              <div className="event-footer">
                <p>
                  From ${getMinTicketPrice(event)}
                  {event.featured ? ' • Featured' : ''}
                </p>
                <div className="event-actions">
                  <button
                    type="button"
                    onClick={() => likeMutation.mutate(event)}
                    disabled={likeMutation.isPending}
                  >
                    Favorite ({event.likes})
                  </button>
                  <Link to={`/events/${event.id}`} className="details-link">
                    Details
                  </Link>
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  )
}
