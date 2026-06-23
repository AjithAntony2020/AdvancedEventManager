import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  useCancelBookingMutation,
  useCancelledBookingsQuery,
  usePastBookingsQuery,
  useUpcomingBookingsQuery,
} from './queries'
import type { BookingFilter } from './types'

const USER_ID = 'user1'

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value)

export default function MyBookingsPage() {
  const [filter, setFilter] = useState<BookingFilter>('upcoming')

  const upcomingQuery = useUpcomingBookingsQuery(USER_ID, filter === 'upcoming')
  const pastQuery = usePastBookingsQuery(USER_ID, filter === 'past')
  const cancelledQuery = useCancelledBookingsQuery(USER_ID, filter === 'cancelled')

  const cancelMutation = useCancelBookingMutation(USER_ID)

  const activeQuery = useMemo(() => {
    if (filter === 'past') {
      return pastQuery
    }

    if (filter === 'cancelled') {
      return cancelledQuery
    }

    return upcomingQuery
  }, [filter, upcomingQuery, pastQuery, cancelledQuery])

  const bookings = activeQuery.data ?? []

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

      {activeQuery.isLoading ? <p className="status">Loading bookings...</p> : null}

      {activeQuery.isError ? (
        <p className="status error">Could not load bookings. Please refresh.</p>
      ) : null}

      {!activeQuery.isLoading && !activeQuery.isError && bookings.length === 0 ? (
        <p className="status">No {filter} bookings yet.</p>
      ) : null}

      {!activeQuery.isLoading && !activeQuery.isError && bookings.length > 0 ? (
        <section className="my-bookings-grid" aria-live="polite">
          {bookings.map((booking) => (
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
                  <button
                    type="button"
                    className="danger-button"
                    onClick={() => cancelMutation.mutate(booking.id)}
                    disabled={cancelMutation.isPending}
                  >
                    Cancel booking
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </section>
      ) : null}

      {cancelMutation.isError ? (
        <p className="field-error booking-error">
          {cancelMutation.error instanceof Error
            ? cancelMutation.error.message
            : 'Cancellation failed. Please try again.'}
        </p>
      ) : null}
    </main>
  )
}
