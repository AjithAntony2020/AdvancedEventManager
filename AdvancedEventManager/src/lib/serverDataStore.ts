import type { BookingSummary } from '../features/bookings/types'
import type { EventItem } from '../features/events/types'

const SERVER_DATA_KEY = 'aem-server-data'
const SOURCE_URL = '/Data/serverData.json'

export interface ServerUser {
  id: string
  name: string
  email: string
  preferences: { theme: 'light' | 'dark' }
  favoriteEvents: string[]
}

export interface ServerDataShape {
  events: EventItem[]
  bookings: BookingSummary[]
  users: ServerUser[]
}

const readServerDataStorage = (): ServerDataShape | null => {
  const raw = localStorage.getItem(SERVER_DATA_KEY)
  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as ServerDataShape
  } catch {
    return null
  }
}

const writeServerDataStorage = (data: ServerDataShape) => {
  localStorage.setItem(SERVER_DATA_KEY, JSON.stringify(data))
}

export const readServerData = async (): Promise<ServerDataShape> => {
  const existing = readServerDataStorage()
  if (existing) {
    return existing
  }

  const response = await fetch(SOURCE_URL)
  if (!response.ok) {
    const empty: ServerDataShape = { events: [], bookings: [], users: [] }
    writeServerDataStorage(empty)
    return empty
  }

  const payload = (await response.json()) as {
    events?: EventItem[]
    bookings?: BookingSummary[]
    users?: ServerUser[]
  }

  const data: ServerDataShape = {
    events: payload.events ?? [],
    bookings: payload.bookings ?? [],
    users: payload.users ?? [],
  }

  writeServerDataStorage(data)
  return data
}

export const updateServerData = async (
  updater: (data: ServerDataShape) => ServerDataShape,
) => {
  const current = await readServerData()
  const next = updater(current)
  writeServerDataStorage(next)
  return next
}
