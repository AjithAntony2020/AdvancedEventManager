import type { LoaderFunctionArgs } from 'react-router-dom'
import { bookingsApi } from './api'

export const myBookingsLoader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url)
  const userId = url.searchParams.get('userId') ?? 'user1'
  const bookings = await bookingsApi.getBookings(userId)
  return { bookings }
}
