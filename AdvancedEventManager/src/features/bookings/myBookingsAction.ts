import type { ActionFunctionArgs } from 'react-router-dom'
import { bookingsApi } from './api'

export const myBookingsAction = async ({ request }: ActionFunctionArgs) => {
  const formData = await request.formData()
  const intent = String(formData.get('intent') ?? '')

  if (intent !== 'cancel-booking') {
    return { ok: false, error: 'Unsupported action.' }
  }

  const bookingId = String(formData.get('bookingId') ?? '')
  const userId = String(formData.get('userId') ?? 'user1')

  if (!bookingId) {
    return { ok: false, error: 'Missing booking id.' }
  }

  try {
    await bookingsApi.cancelBooking(bookingId, userId)
    return { ok: true, bookingId }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Cancellation failed.',
    }
  }
}
