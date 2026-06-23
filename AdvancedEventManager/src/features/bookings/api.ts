import type { BookingSummary, BookingSelection, AttendeeInfo } from './types'

const BOOKING_STORAGE_KEY = 'aem-bookings'

const delay = async (ms = 250) => {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

const readStoredBookings = (): BookingSummary[] => {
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

const writeStoredBookings = (bookings: BookingSummary[]) => {
  localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(bookings))
}

const createReferenceNumber = () => `BK-${Math.floor(100000 + Math.random() * 900000)}`

export const bookingsApi = {
  async createBooking(params: {
    eventId: string
    eventTitle: string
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
      eventId: params.eventId,
      eventTitle: params.eventTitle,
      ticketName: params.selection.ticketName,
      quantity: params.selection.quantity,
      totalAmount: params.selection.totalAmount,
      attendee: params.attendee,
      referenceNumber: createReferenceNumber(),
    }

    const bookings = readStoredBookings()
    bookings.unshift(booking)
    writeStoredBookings(bookings)

    return booking
  },
}
