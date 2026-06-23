import type { EventItem, ServerData } from './types'

const EVENTS_URL = '/Data/serverData.json'
const CREATED_EVENTS_KEY = 'aem-created-events'

const delay = async (ms = 220) => {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

const readCreatedEvents = (): EventItem[] => {
  const raw = localStorage.getItem(CREATED_EVENTS_KEY)
  if (!raw) {
    return []
  }

  try {
    return JSON.parse(raw) as EventItem[]
  } catch {
    return []
  }
}

const writeCreatedEvents = (events: EventItem[]) => {
  localStorage.setItem(CREATED_EVENTS_KEY, JSON.stringify(events))
}

const nextEventId = (items: EventItem[]) => {
  const max = items.reduce(
    (highest, item) => Math.max(highest, Number(item.id) || 0),
    0,
  )
  return String(max + 1)
}

export const eventsApi = {
  async getEvents() {
    const response = await fetch(EVENTS_URL)
    if (!response.ok) {
      throw new Error('Failed to load events data')
    }

    const payload = (await response.json()) as ServerData
    const created = readCreatedEvents()
    return [...created, ...payload.events]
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
    const allEvents = await this.getEvents()

    const createdEvent: EventItem = {
      id: nextEventId(allEvents),
      title: payload.title,
      description: payload.description,
      category: payload.category,
      date: payload.date,
      time: payload.time,
      location: payload.location,
      image: payload.image,
      organizerName: payload.organizerName,
      ticketTypes: payload.ticketTypes,
      likes: 0,
      featured: false,
    }

    const currentCreated = readCreatedEvents()
    currentCreated.unshift(createdEvent)
    writeCreatedEvents(currentCreated)

    return createdEvent
  },
}
