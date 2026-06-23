import type { EventItem } from '../events/types'

export interface BookingSelection {
  ticketId: string
  ticketName: string
  quantity: number
  price: number
  totalAmount: number
}

export interface AttendeeInfo {
  name: string
  email: string
  phone: string
}

export interface BookingSummary {
  id: string
  userId: string
  eventId: string
  eventTitle: string
  eventDate: string
  ticketName: string
  quantity: number
  totalAmount: number
  attendee: AttendeeInfo
  referenceNumber: string
  status: 'confirmed' | 'cancelled'
  bookingDate: string
}

export type BookingFilter = 'upcoming' | 'past' | 'cancelled'

export interface BookingActionErrorMap {
  name?: string
  email?: string
  phone?: string
  ticketId?: string
  quantity?: string
}

export type BookingActionData =
  | {
      intent: 'validate-attendee'
      ok: true
      attendee: AttendeeInfo
      selection: BookingSelection
    }
  | {
      intent: 'validate-attendee'
      ok: false
      errors: BookingActionErrorMap
    }
  | {
      intent: 'confirm-booking'
      ok: true
      booking: BookingSummary
    }
  | {
      intent: 'confirm-booking'
      ok: false
      errors: BookingActionErrorMap & { form?: string }
    }

export interface BookingLoaderData {
  event: EventItem
}

export interface BookingState {
  step: 1 | 2 | 3
  selectedTicketId: string
  quantity: number
  attendee: AttendeeInfo
}
