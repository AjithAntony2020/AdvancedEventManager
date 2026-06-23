import type { LoaderFunctionArgs } from 'react-router-dom'
import { eventsApi } from '../events/api'

export const bookingLoader = async ({ params }: LoaderFunctionArgs) => {
  const eventId = params.eventId
  if (!eventId) {
    throw new Response('Event id is required', { status: 400 })
  }

  const event = await eventsApi.getEventById(eventId)
  if (!event) {
    throw new Response('Event not found', { status: 404 })
  }

  return { event }
}
