import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { bookingsApi } from './api'
import type { BookingFilter, BookingSummary } from './types'

export const bookingKeys = {
  all: ['my-bookings'] as const,
  list: (userId: string, filter: BookingFilter) =>
    ['my-bookings', userId, filter] as const,
}

const toIsoDate = (value: string) => {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toISOString().slice(0, 10)
}

const filterBookings = (items: BookingSummary[], filter: BookingFilter) => {
  const today = new Date().toISOString().slice(0, 10)

  if (filter === 'cancelled') {
    return items.filter((booking) => booking.status === 'cancelled')
  }

  if (filter === 'past') {
    return items.filter(
      (booking) =>
        booking.status !== 'cancelled' && toIsoDate(booking.eventDate) < today,
    )
  }

  return items.filter(
    (booking) =>
      booking.status !== 'cancelled' && toIsoDate(booking.eventDate) >= today,
  )
}

export const useUpcomingBookingsQuery = (userId: string, enabled: boolean) =>
  useQuery({
    queryKey: bookingKeys.list(userId, 'upcoming'),
    queryFn: async () => {
      const bookings = await bookingsApi.getBookings(userId)
      return filterBookings(bookings, 'upcoming')
    },
    enabled,
    staleTime: 1000 * 60,
    gcTime: 1000 * 60 * 10,
  })

export const usePastBookingsQuery = (userId: string, enabled: boolean) =>
  useQuery({
    queryKey: bookingKeys.list(userId, 'past'),
    queryFn: async () => {
      const bookings = await bookingsApi.getBookings(userId)
      return filterBookings(bookings, 'past')
    },
    enabled,
    staleTime: 1000 * 60,
    gcTime: 1000 * 60 * 10,
  })

export const useCancelledBookingsQuery = (userId: string, enabled: boolean) =>
  useQuery({
    queryKey: bookingKeys.list(userId, 'cancelled'),
    queryFn: async () => {
      const bookings = await bookingsApi.getBookings(userId)
      return filterBookings(bookings, 'cancelled')
    },
    enabled,
    staleTime: 1000 * 60,
    gcTime: 1000 * 60 * 10,
  })

export const useCancelBookingMutation = (userId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (bookingId: string) => bookingsApi.cancelBooking(bookingId, userId),
    onMutate: async (bookingId) => {
      await queryClient.cancelQueries({ queryKey: bookingKeys.all })

      const previousQueries = queryClient.getQueriesData<BookingSummary[]>({
        queryKey: ['my-bookings', userId],
      })

      for (const [queryKey, data] of previousQueries) {
        if (!data) {
          continue
        }

        const filter = queryKey[2]
        const target = data.find((booking) => booking.id === bookingId)
        if (!target) {
          continue
        }

        if (filter === 'cancelled') {
          queryClient.setQueryData<BookingSummary[]>(queryKey, [
            { ...target, status: 'cancelled' as const },
            ...data,
          ])
          continue
        }

        queryClient.setQueryData<BookingSummary[]>(
          queryKey,
          data.filter((booking) => booking.id !== bookingId),
        )
      }

      return { previousQueries }
    },
    onError: (_error, _bookingId, context) => {
      if (!context?.previousQueries) {
        return
      }

      for (const [queryKey, previousData] of context.previousQueries) {
        queryClient.setQueryData(queryKey, previousData)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-bookings', userId] })
    },
  })
}
