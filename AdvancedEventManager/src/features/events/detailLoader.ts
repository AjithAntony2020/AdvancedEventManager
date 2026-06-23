import type { LoaderFunctionArgs } from 'react-router'
import { eventsApi } from './api'

export const eventDetailsLoader = async ({ params }: LoaderFunctionArgs) => {
  const eventId = params.id
  if (!eventId) {
    throw new Response('Event id is required', { status: 400 })
  }

  const event = await eventsApi.getEventById(eventId)
  if (!event) {
    throw new Response('Event not found', { status: 404 })
  }

  return {
    event,
    reviews: eventsApi.getReviews(eventId),
    recommendations: eventsApi.getRecommendations(eventId),
  }
}
