import { eventsApi } from './api'

export const eventsLoader = async () => {
  const events = await eventsApi.getEvents()
  return { events }
}
