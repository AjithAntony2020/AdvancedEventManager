import { Await, Link, useLoaderData } from 'react-router-dom'
import { Suspense } from 'react'
import type { EventItem } from './types'

interface ReviewItem {
  author: string
  rating: number
  comment: string
}

interface RecommendationItem {
  id: string
  title: string
  category: string
}

interface EventDetailsLoaderData {
  event: EventItem
  reviews: Promise<ReviewItem[]>
  recommendations: Promise<RecommendationItem[]>
}

const formatCurrency = (value: number) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
}).format(value)

const renderStars = (rating: number) => '★★★★★'.slice(0, rating)

export default function EventDetailsPage() {
  const { event, reviews, recommendations } = useLoaderData() as EventDetailsLoaderData

  const lowestPrice = Math.min(...event.ticketTypes.map((ticket) => ticket.price))

  return (
    <main className="event-details-page">
      <section className="details-hero">
        <Link to="/events" className="back-link">
          ← Back to events
        </Link>
        <div className="details-hero-grid">
          <img src={event.image} alt={event.title} className="details-image" />
          <div className="details-copy">
            <p className="eyebrow">{event.category}</p>
            <h1>{event.title}</h1>
            <p className="hero-copy">{event.description}</p>
            <div className="details-meta">
              <span>{event.date}</span>
              <span>{event.time}</span>
              <span>{event.location}</span>
              <span>{event.organizerName}</span>
            </div>
            <div className="details-actions">
              <p className="price-chip">From {formatCurrency(lowestPrice)}</p>
              <Link to={`/book/${event.id}`} className="book-now-button">
                Book Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="details-section">
        <h2>Ticket types</h2>
        <div className="ticket-list">
          {event.ticketTypes.map((ticket) => (
            <article key={ticket.id} className="ticket-card">
              <div>
                <h3>{ticket.name}</h3>
                <p>{formatCurrency(ticket.price)}</p>
              </div>
              <span>{ticket.available} available</span>
            </article>
          ))}
        </div>
      </section>

      <section className="details-columns">
        <article className="details-section">
          <h2>Reviews</h2>
          <Suspense fallback={<p className="status">Loading reviews...</p>}>
            <Await resolve={reviews}>
              {(resolvedReviews: ReviewItem[]) => (
                <div className="stack-list">
                  {resolvedReviews.map((review) => (
                    <article key={review.author} className="info-card">
                      <div className="review-top">
                        <strong>{review.author}</strong>
                        <span>{renderStars(review.rating)}</span>
                      </div>
                      <p>{review.comment}</p>
                    </article>
                  ))}
                </div>
              )}
            </Await>
          </Suspense>
        </article>

        <article className="details-section">
          <h2>Recommended for you</h2>
          <Suspense fallback={<p className="status">Loading recommendations...</p>}>
            <Await resolve={recommendations}>
              {(resolvedRecommendations: RecommendationItem[]) => (
                <div className="stack-list">
                  {resolvedRecommendations.map((item) => (
                    <article key={item.id} className="info-card">
                      <strong>{item.title}</strong>
                      <p>{item.category}</p>
                    </article>
                  ))}
                </div>
              )}
            </Await>
          </Suspense>
        </article>
      </section>
    </main>
  )
}
