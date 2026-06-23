import type { BookingSummary, BookingSelection, AttendeeInfo } from './types'
import { jsonRequest } from '../../lib/apiClient'

const delay = async (ms = 250) => {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

export const bookingsApi = {
  async getBookings(userId: string) {
    await delay(220)
    return jsonRequest<BookingSummary[]>(
      `/bookings?userId=${encodeURIComponent(userId)}`,
    )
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

    return jsonRequest<BookingSummary>('/bookings', {
      method: 'POST',
      body: JSON.stringify({
        userId: params.userId,
        eventId: params.eventId,
        eventTitle: params.eventTitle,
        eventDate: params.eventDate,
        attendee: params.attendee,
        selection: params.selection,
      }),
    })
  },

  async cancelBooking(bookingId: string, userId: string) {
    await delay(300)
    return jsonRequest<BookingSummary>(`/bookings/${bookingId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        userId,
        status: 'cancelled',
      }),
    })
  },
}
