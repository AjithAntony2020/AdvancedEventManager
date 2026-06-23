import type { EventItem, ServerData } from './types'

const EVENTS_URL = '/Data/serverData.json'

const delay = async (ms = 220) => {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

export const eventsApi = {
  async getEvents() {
    const response = await fetch(EVENTS_URL)
    if (!response.ok) {
      throw new Error('Failed to load events data')
    }

    const payload = (await response.json()) as ServerData
    return payload.events
  },

  async getEventById(id: string) {
    const events = await eventsApi.getEvents()
    return events.find((event) => event.id === id) ?? null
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
}
