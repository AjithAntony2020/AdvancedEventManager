import type { ActionFunctionArgs } from 'react-router-dom'
import { eventsApi } from '../events/api'

const requireField = (value: FormDataEntryValue | null, label: string) => {
  const normalized = String(value ?? '').trim()
  if (!normalized) {
    throw new Error(`${label} is required.`)
  }
  return normalized
}

export const createEventAction = async ({ request }: ActionFunctionArgs) => {
  const formData = await request.formData()

  try {
    const title = requireField(formData.get('title'), 'Title')
    const description = requireField(formData.get('description'), 'Description')
    const category = requireField(formData.get('category'), 'Category')
    const image = requireField(formData.get('image'), 'Image URL')
    const date = requireField(formData.get('date'), 'Date')
    const time = requireField(formData.get('time'), 'Time')
    const location = requireField(formData.get('location'), 'Location')

    const ticketsRaw = String(formData.get('tickets') ?? '[]')
    const ticketTypes = JSON.parse(ticketsRaw) as Array<{
      id: string
      name: string
      price: number
      available: number
    }>

    if (!Array.isArray(ticketTypes) || ticketTypes.length === 0) {
      throw new Error('At least one ticket type is required.')
    }

    const created = await eventsApi.publishEvent({
      title,
      description,
      category,
      image,
      date,
      time,
      location,
      organizerName: 'Advanced Event Manager Team',
      ticketTypes,
    })

    return { ok: true, created }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Create event failed.',
    }
  }
}
