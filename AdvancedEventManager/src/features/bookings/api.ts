import type { BookingSummary, BookingSelection, AttendeeInfo } from './types'

const BOOKING_STORAGE_KEY = 'aem-bookings'
const SOURCE_URL = '/Data/serverData.json'

const delay = async (ms = 250) => {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

const createReferenceNumber = () => `BK-${Math.floor(100000 + Math.random() * 900000)}`

const readStorage = (): BookingSummary[] => {
  const raw = localStorage.getItem(BOOKING_STORAGE_KEY)
  if (!raw) {
    return []
  }

  try {
    return JSON.parse(raw) as BookingSummary[]
  } catch {
    return []
  }
}

const writeStorage = (bookings: BookingSummary[]) => {
  localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(bookings))
}

const initializeStorage = async () => {
  const existing = readStorage()
  if (existing.length > 0) {
    return existing
  }

  const response = await fetch(SOURCE_URL)
  if (!response.ok) {
    writeStorage([])
    return []
  }

  const payload = (await response.json()) as {
    bookings?: Array<{
      id: string
      userId: string
      eventId: string
      eventTitle: string
      eventDate: string
      tickets: Array<{ type: string; quantity: number; price: number }>
      attendees: Array<{ name: string; email: string; phone: string }>
      totalAmount: number
      status: 'confirmed' | 'cancelled'
      bookingDate: string
      referenceNumber: string
    }>
  }

  const mapped = (payload.bookings ?? []).map((booking) => ({
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    eventTitle: booking.eventTitle,
    eventDate: booking.eventDate,
    ticketName: booking.tickets[0]?.type ?? 'General',
    quantity: booking.tickets[0]?.quantity ?? 1,
    totalAmount: booking.totalAmount,
    attendee: booking.attendees[0] ?? {
      name: 'Unknown',
      email: 'unknown@example.com',
      phone: '',
    },
    referenceNumber: booking.referenceNumber,
    status: booking.status,
    bookingDate: booking.bookingDate,
  }))

  writeStorage(mapped)
  return mapped
}

export const bookingsApi = {
  async getBookings(userId: string) {
    await delay(220)
    const all = await initializeStorage()
    return all.filter((booking) => booking.userId === userId)
  },

  async createBooking(params: {
    userId: string
    eventId: string
    eventTitle: string
    eventDate: string
    attendee: AttendeeInfo
    selection: BookingSelection
  }) {
    await delay(400)

    // Deterministic failure hook to exercise optimistic rollback in UI.
    if (params.attendee.email.endsWith('@fail.test')) {
      throw new Error('Booking could not be completed. Please try again.')
    }

    const booking: BookingSummary = {
      id: String(Date.now()),
      userId: params.userId,
      eventId: params.eventId,
      eventTitle: params.eventTitle,
      eventDate: params.eventDate,
      ticketName: params.selection.ticketName,
      quantity: params.selection.quantity,
      totalAmount: params.selection.totalAmount,
      attendee: params.attendee,
      referenceNumber: createReferenceNumber(),
      status: 'confirmed',
      bookingDate: new Date().toISOString(),
    }

    const bookings = await initializeStorage()
    bookings.unshift(booking)
    writeStorage(bookings)

    return booking
  },

  async cancelBooking(bookingId: string, userId: string) {
    await delay(300)
    const bookings = await initializeStorage()
    const target = bookings.find(
      (booking) => booking.id === bookingId && booking.userId === userId,
    )

    if (!target) {
      throw new Error('Booking not found.')
    }

    target.status = 'cancelled'
    writeStorage(bookings)

    return target
  },
}
