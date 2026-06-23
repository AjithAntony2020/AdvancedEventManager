import type { EventItem } from './types'
import { jsonRequest } from '../../lib/apiClient'

const delay = async (ms = 220) => {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

export const eventsApi = {
  async getEvents() {
    return jsonRequest<EventItem[]>('/events')
  },

  async getEventById(id: string) {
    return jsonRequest<EventItem>(`/events/${id}`).catch(() => null)
  },

  async getReviews(id: string) {
    await delay(700)
    return [
      {
        author: 'Maya Chen',
        rating: 5,
        comment: `Excellent experience at event ${id}. The agenda was well paced and practical.`,
      },
      {
        author: 'Daniel Brooks',
        rating: 4,
        comment: 'Strong speakers, useful takeaways, and smooth registration.',
      },
    ]
  },

  async getRecommendations(id: string) {
    await delay(900)
    const events = await eventsApi.getEvents()
    return events.filter((event) => event.id !== id).slice(0, 3).map((event) => ({
      id: event.id,
      title: event.title,
      category: event.category,
    }))
  },

  async likeEvent(event: EventItem) {
    await delay(180)
    return {
      eventId: event.id,
      likes: event.likes + 1,
    }
  },

  async publishEvent(payload: {
    title: string
    description: string
    category: string
    image: string
    date: string
    time: string
    location: string
    organizerName: string
    ticketTypes: EventItem['ticketTypes']
  }) {
    await delay(350)
    return jsonRequest<EventItem>('/events', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        likes: 0,
        featured: false,
      }),
    })
  },
}
