export interface TicketType {
  id: string
  name: string
  price: number
  available: number
}

export interface EventItem {
  id: string
  title: string
  description: string
  category: string
  date: string
  time: string
  location: string
  image: string
  organizerName: string
  ticketTypes: TicketType[]
  likes: number
  featured: boolean
}

export interface ServerData {
  events: EventItem[]
}

export type SortOption = 'date' | 'price'

export interface EventFilters {
  search: string
  category: string
  startDate: string
  endDate: string
  minPrice: number
  maxPrice: number
  sortBy: SortOption
}
