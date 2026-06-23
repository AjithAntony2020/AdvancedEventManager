import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

type TicketType = {
  id: string
  name: string
  price: number
  available: number
}

type EventRecord = {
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

type BookingRecord = {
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
}

type UserRecord = {
  id: string
  name: string
  email: string
  preferences: { theme: 'light' | 'dark' }
  favoriteEvents: string[]
}

type ServerDataFile = {
  events: EventRecord[]
  bookings: BookingRecord[]
  users: UserRecord[]
}

const DATA_FILE = resolve(process.cwd(), 'Data/serverData.json')
const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' }

const readServerDataFile = async (): Promise<ServerDataFile> => {
  const raw = await readFile(DATA_FILE, 'utf8')
  return JSON.parse(raw) as ServerDataFile
}

const writeServerDataFile = async (data: ServerDataFile) => {
  await writeFile(DATA_FILE, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}

const sendJson = (
  res: ServerResponse,
  statusCode: number,
  payload: unknown,
) => {
  res.statusCode = statusCode
  res.setHeader('Content-Type', JSON_HEADERS['Content-Type'])
  res.end(JSON.stringify(payload))
}

const sendText = (res: ServerResponse, statusCode: number, message: string) => {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.end(message)
}

const readRequestBody = async (req: IncomingMessage) => {
  const chunks: Buffer[] = []

  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (!raw) {
    return null
  }

  return JSON.parse(raw) as unknown
}

const nextId = (items: Array<{ id: string }>) => {
  const highest = items.reduce(
    (current, item) => Math.max(current, Number(item.id) || 0),
    0,
  )

  return String(highest + 1)
}

const normalizeBooking = (booking: BookingRecord) => ({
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
})

const handleApiRequest = async (req: IncomingMessage, res: ServerResponse) => {
  const method = req.method ?? ''
  const url = new URL(req.url ?? '', 'http://localhost')
  const path = url.pathname

  if (method === 'GET' && path === '/events') {
    const data = await readServerDataFile()
    sendJson(res, 200, data.events)
    return true
  }

  if (method === 'GET' && path.startsWith('/events/')) {
    const eventId = path.split('/')[2]
    const data = await readServerDataFile()
    const event = data.events.find((item) => item.id === eventId)

    if (!event) {
      sendText(res, 404, 'Event not found')
      return true
    }

    sendJson(res, 200, event)
    return true
  }

  if (method === 'POST' && path === '/events') {
    const body = (await readRequestBody(req)) as Partial<EventRecord> | null
    if (!body) {
      sendText(res, 400, 'Request body is required')
      return true
    }

    const data = await readServerDataFile()
    const created: EventRecord = {
      id: nextId(data.events),
      title: String(body.title ?? '').trim(),
      description: String(body.description ?? '').trim(),
      category: String(body.category ?? '').trim(),
      date: String(body.date ?? '').trim(),
      time: String(body.time ?? '').trim(),
      location: String(body.location ?? '').trim(),
      image: String(body.image ?? '').trim(),
      organizerName: String(body.organizerName ?? '').trim(),
      ticketTypes: Array.isArray(body.ticketTypes)
        ? (body.ticketTypes as TicketType[])
        : [],
      likes: typeof body.likes === 'number' ? body.likes : 0,
      featured: typeof body.featured === 'boolean' ? body.featured : false,
    }

    if (
      !created.title ||
      !created.description ||
      !created.category ||
      !created.date ||
      !created.time ||
      !created.location ||
      !created.image ||
      !created.organizerName ||
      created.ticketTypes.length === 0
    ) {
      sendText(res, 400, 'Invalid event payload')
      return true
    }

    const nextData: ServerDataFile = {
      ...data,
      events: [created, ...data.events],
    }

    await writeServerDataFile(nextData)
    sendJson(res, 201, created)
    return true
  }

  if (method === 'GET' && path === '/bookings') {
    const userId = url.searchParams.get('userId')
    const data = await readServerDataFile()
    const bookings = userId
      ? data.bookings.filter((booking) => booking.userId === userId)
      : data.bookings

    sendJson(res, 200, bookings.map(normalizeBooking))
    return true
  }

  if (method === 'POST' && path === '/bookings') {
    const body = (await readRequestBody(req)) as
      | {
          userId?: string
          eventId?: string
          attendee?: { name?: string; email?: string; phone?: string }
          selection?: {
            ticketId?: string
            ticketName?: string
            quantity?: number
            price?: number
            totalAmount?: number
          }
        }
      | null

    if (!body) {
      sendText(res, 400, 'Request body is required')
      return true
    }

    const userId = String(body.userId ?? '').trim()
    const eventId = String(body.eventId ?? '').trim()
    const attendee = body.attendee ?? {}
    const selection = body.selection ?? {}

    if (!userId || !eventId) {
      sendText(res, 400, 'userId and eventId are required')
      return true
    }

    const data = await readServerDataFile()
    const event = data.events.find((item) => item.id === eventId)
    if (!event) {
      sendText(res, 404, 'Event not found')
      return true
    }

    const ticket = event.ticketTypes.find((item) => item.id === selection.ticketId)
    if (!ticket) {
      sendText(res, 400, 'Invalid ticket selection')
      return true
    }

    const quantity = Number(selection.quantity ?? 0)
    if (!Number.isFinite(quantity) || quantity < 1) {
      sendText(res, 400, 'Quantity must be at least 1')
      return true
    }

    if (ticket.available < quantity) {
      sendText(res, 400, 'Requested quantity exceeds availability')
      return true
    }

    const bookingDate = new Date().toISOString()
    const booking: BookingRecord = {
      id: nextId(data.bookings),
      userId,
      eventId,
      eventTitle: event.title,
      eventDate: event.date,
      tickets: [
        {
          type: String(selection.ticketName ?? ticket.name),
          quantity,
          price: Number(selection.price ?? ticket.price),
        },
      ],
      attendees: [
        {
          name: String(attendee.name ?? '').trim(),
          email: String(attendee.email ?? '').trim(),
          phone: String(attendee.phone ?? '').trim(),
        },
      ],
      totalAmount: Number(selection.totalAmount ?? ticket.price * quantity),
      status: 'confirmed',
      bookingDate,
      referenceNumber: `BK${Date.now().toString().slice(-8)}`,
    }

    const updatedData: ServerDataFile = {
      ...data,
      bookings: [booking, ...data.bookings],
      events: data.events.map((item) =>
        item.id !== eventId
          ? item
          : {
              ...item,
              ticketTypes: item.ticketTypes.map((ticketType) =>
                ticketType.id === ticket.id
                  ? {
                      ...ticketType,
                      available: Math.max(ticketType.available - quantity, 0),
                    }
                  : ticketType,
              ),
            },
      ),
    }

    await writeServerDataFile(updatedData)
    sendJson(res, 201, normalizeBooking(booking))
    return true
  }

  if (method === 'PATCH' && path.startsWith('/bookings/')) {
    const bookingId = path.split('/')[2]
    const body = (await readRequestBody(req)) as Partial<BookingRecord> | null
    if (!body) {
      sendText(res, 400, 'Request body is required')
      return true
    }

    const data = await readServerDataFile()
    const booking = data.bookings.find((item) => item.id === bookingId)
    if (!booking) {
      sendText(res, 404, 'Booking not found')
      return true
    }

    const updatedBooking: BookingRecord = {
      ...booking,
      ...body,
      attendees: Array.isArray(body.attendees)
        ? (body.attendees as BookingRecord['attendees'])
        : booking.attendees,
      tickets: Array.isArray(body.tickets)
        ? (body.tickets as BookingRecord['tickets'])
        : booking.tickets,
      status:
        body.status === 'cancelled' || body.status === 'confirmed'
          ? body.status
          : booking.status,
    }

    await writeServerDataFile({
      ...data,
      bookings: data.bookings.map((item) =>
        item.id === bookingId ? updatedBooking : item,
      ),
    })

    sendJson(res, 200, normalizeBooking(updatedBooking))
    return true
  }

  if (method === 'GET' && path.startsWith('/users/')) {
    const userId = path.split('/')[2]
    const data = await readServerDataFile()
    const user = data.users.find((item) => item.id === userId)

    if (!user) {
      sendText(res, 404, 'User not found')
      return true
    }

    sendJson(res, 200, user)
    return true
  }

  if (method === 'PATCH' && path.startsWith('/users/')) {
    const userId = path.split('/')[2]
    const body = (await readRequestBody(req)) as Partial<UserRecord> | null
    if (!body) {
      sendText(res, 400, 'Request body is required')
      return true
    }

    const data = await readServerDataFile()
    const user = data.users.find((item) => item.id === userId)
    if (!user) {
      sendText(res, 404, 'User not found')
      return true
    }

    const updatedUser: UserRecord = {
      ...user,
      ...body,
      preferences: {
        ...user.preferences,
        ...(body.preferences ?? {}),
      },
      favoriteEvents: Array.isArray(body.favoriteEvents)
        ? body.favoriteEvents
        : user.favoriteEvents,
    }

    await writeServerDataFile({
      ...data,
      users: data.users.map((item) => (item.id === userId ? updatedUser : item)),
    })

    sendJson(res, 200, updatedUser)
    return true
  }

  return false
}

const createMiddleware = () => {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    void (async () => {
      try {
        const handled = await handleApiRequest(req, res)
        if (!handled) {
          next()
        }
      } catch (error) {
        sendText(
          res,
          500,
          error instanceof Error ? error.message : 'API request failed',
        )
      }
    })()
  }
}

const serverDataApiPlugin = (): Plugin => ({
  name: 'server-data-api',
  configureServer(server) {
    server.middlewares.use(createMiddleware())
  },
  configurePreviewServer(server) {
    server.middlewares.use(createMiddleware())
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), serverDataApiPlugin()],
})
