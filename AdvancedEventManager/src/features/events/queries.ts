import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { eventsApi } from './api'
import type { EventItem } from './types'

export const eventKeys = {
  all: ['events'] as const,
}

export const useEventsQuery = () =>
  useQuery({
    queryKey: eventKeys.all,
    queryFn: eventsApi.getEvents,
    staleTime: 1000 * 60 * 5,
  })

export const useLikeEventMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (event: EventItem) => eventsApi.likeEvent(event),
    onMutate: async (event) => {
      await queryClient.cancelQueries({ queryKey: eventKeys.all })
      const previousEvents = queryClient.getQueryData<EventItem[]>(eventKeys.all)

      queryClient.setQueryData<EventItem[]>(eventKeys.all, (current) => {
        if (!current) {
          return current
        }

        return current.map((item) =>
          item.id === event.id ? { ...item, likes: item.likes + 1 } : item,
        )
      })

      return { previousEvents }
    },
    onError: (_error, _event, context) => {
      if (context?.previousEvents) {
        queryClient.setQueryData(eventKeys.all, context.previousEvents)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: eventKeys.all })
    },
  })
}
