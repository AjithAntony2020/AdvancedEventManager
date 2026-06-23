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

  async likeEvent(event: EventItem) {
    await delay(180)
    return {
      eventId: event.id,
      likes: event.likes + 1,
    }
  },
}
