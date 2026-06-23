import type { ActionFunctionArgs } from 'react-router-dom'
import { eventsApi } from '../events/api'
import { bookingsApi } from './api'
import type { BookingActionData, BookingActionErrorMap } from './types'

const validateAttendee = (formData: FormData) => {
  const errors: BookingActionErrorMap = {}
  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const phone = String(formData.get('phone') ?? '').trim()

  if (!name) {
    errors.name = 'Name is required.'
  }

  if (!email || !email.includes('@')) {
    errors.email = 'Enter a valid email address.'
  }

  if (!phone || phone.replace(/\D/g, '').length < 10) {
    errors.phone = 'Enter a valid phone number.'
  }

  return {
    attendee: { name, email, phone },
    errors,
  }
}

export const bookingAction = async ({ request, params }: ActionFunctionArgs) => {
  const eventId = params.eventId
  const formData = await request.formData()
  const intent = String(formData.get('intent') ?? 'validate-attendee')
  const ticketId = String(formData.get('ticketId') ?? '')
  const quantity = Number(formData.get('quantity') ?? 0)

  if (!eventId) {
    return {
      intent: 'validate-attendee',
      ok: false,
      errors: { ticketId: 'Missing event id.' },
    } satisfies BookingActionData
  }

  const event = await eventsApi.getEventById(eventId)
  if (!event) {
    return {
      intent: 'validate-attendee',
      ok: false,
      errors: { ticketId: 'Event not found.' },
    } satisfies BookingActionData
  }

  const selectedTicket = event.ticketTypes.find((ticket) => ticket.id === ticketId)
  if (!selectedTicket) {
    return {
      intent: 'validate-attendee',
      ok: false,
      errors: { ticketId: 'Choose a valid ticket type.' },
    } satisfies BookingActionData
  }

  if (!Number.isFinite(quantity) || quantity < 1) {
    return {
      intent: 'validate-attendee',
      ok: false,
      errors: { quantity: 'Select at least one ticket.' },
    } satisfies BookingActionData
  }

  if (quantity > selectedTicket.available) {
    return {
      intent: 'validate-attendee',
      ok: false,
      errors: { quantity: 'Requested quantity exceeds availability.' },
    } satisfies BookingActionData
  }

  const selection = {
    ticketId: selectedTicket.id,
    ticketName: selectedTicket.name,
    quantity,
    price: selectedTicket.price,
    totalAmount: selectedTicket.price * quantity,
  }

  const attendeeResult = validateAttendee(formData)
  if (Object.keys(attendeeResult.errors).length > 0) {
    return {
      intent: 'validate-attendee',
      ok: false,
      errors: attendeeResult.errors,
    } satisfies BookingActionData
  }

  if (intent === 'confirm-booking') {
    const userId = String(formData.get('userId') ?? 'user1')

    try {
      const booking = await bookingsApi.createBooking({
        userId,
        eventId,
        eventTitle: event.title,
        eventDate: event.date,
        attendee: attendeeResult.attendee,
        selection,
      })

      return {
        intent: 'confirm-booking',
        ok: true,
        booking,
      } satisfies BookingActionData
    } catch (error) {
      return {
        intent: 'confirm-booking',
        ok: false,
        errors: {
          form:
            error instanceof Error
              ? error.message
              : 'Booking failed. Please try again.',
        },
      } satisfies BookingActionData
    }
  }

  return {
    intent: 'validate-attendee',
    ok: true,
    attendee: attendeeResult.attendee,
    selection,
  } satisfies BookingActionData
}
