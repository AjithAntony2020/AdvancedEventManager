import { useMemo, useState } from 'react'
import { Link, useFetcher, useLoaderData, useRouteLoaderData } from 'react-router-dom'
import type { BookingFilter, BookingSummary } from './types'
import type { RootLoaderData } from '../../rootData'

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value)

export default function MyBookingsPage() {
  const [filter, setFilter] = useState<BookingFilter>('upcoming')
  const fetcher = useFetcher<{ ok: boolean; error?: string }>()
  const rootData = useRouteLoaderData('root') as RootLoaderData
  const { bookings } = useLoaderData() as { bookings: BookingSummary[] }

  const visibleBookings = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10)
    if (filter === 'cancelled') {
      return bookings.filter((booking) => booking.status === 'cancelled')
    }
    if (filter === 'past') {
      return bookings.filter(
        (booking) =>
          booking.status !== 'cancelled' && booking.eventDate.slice(0, 10) < today,
      )
    }
    return bookings.filter(
      (booking) =>
        booking.status !== 'cancelled' && booking.eventDate.slice(0, 10) >= today,
    )
  }, [bookings, filter])

  return (
    <main className="my-bookings-page">
      <section className="booking-header">
        <Link to="/events" className="back-link">
          ← Back to events
        </Link>
        <p className="eyebrow">My Bookings</p>
        <h1>Manage your reservations</h1>
        <p className="hero-copy">
          View upcoming and past events, and cancel active bookings.
        </p>
      </section>

      <section className="bookings-filter-bar" aria-label="Booking filters">
        <button
          type="button"
          className={filter === 'upcoming' ? 'filter-chip active' : 'filter-chip'}
          onClick={() => setFilter('upcoming')}
        >
          Upcoming
        </button>
        <button
          type="button"
          className={filter === 'past' ? 'filter-chip active' : 'filter-chip'}
          onClick={() => setFilter('past')}
        >
          Past
        </button>
        <button
          type="button"
          className={filter === 'cancelled' ? 'filter-chip active' : 'filter-chip'}
          onClick={() => setFilter('cancelled')}
        >
          Cancelled
        </button>
      </section>

      {visibleBookings.length === 0 ? (
        <p className="status">No {filter} bookings yet.</p>
      ) : null}

      {visibleBookings.length > 0 ? (
        <section className="my-bookings-grid" aria-live="polite">
          {visibleBookings.map((booking) => (
            <article key={booking.id} className="my-booking-card">
              <header>
                <h2>{booking.eventTitle}</h2>
                <span className={`booking-status ${booking.status}`}>
                  {booking.status}
                </span>
              </header>

              <div className="booking-card-content">
                <p>{booking.eventDate}</p>
                <p>
                  {booking.ticketName} x {booking.quantity}
                </p>
                <p>{formatCurrency(booking.totalAmount)}</p>
                <p>Reference {booking.referenceNumber}</p>
                <p>Booked by {booking.attendee.name}</p>
              </div>

              <div className="booking-card-actions">
                <Link to={`/events/${booking.eventId}`} className="secondary-button">
                  Event details
                </Link>
                {booking.status !== 'cancelled' ? (
                  <fetcher.Form method="post">
                    <input type="hidden" name="intent" value="cancel-booking" />
                    <input type="hidden" name="bookingId" value={booking.id} />
                    <input
                      type="hidden"
                      name="userId"
                      value={rootData.currentUser.id}
                    />
                    <button
                      type="submit"
                      className="danger-button"
                      disabled={fetcher.state !== 'idle'}
                    >
                      Cancel booking
                    </button>
                  </fetcher.Form>
                ) : null}
              </div>
            </article>
          ))}
        </section>
      ) : null}

      {fetcher.data?.ok === false ? (
        <p className="field-error booking-error">
          {fetcher.data.error ?? 'Cancellation failed. Please try again.'}
        </p>
      ) : null}
    </main>
  )
}
