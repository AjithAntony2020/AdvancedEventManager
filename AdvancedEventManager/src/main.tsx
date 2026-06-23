import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import {
  RouterProvider,
  createBrowserRouter,
  Navigate,
} from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import EventsPage from './features/events/EventsPage'
import EventDetailsPage from './features/events/EventDetailsPage'
import { eventDetailsLoader } from './features/events/detailLoader'
import BookingPage from './features/bookings/BookingPage'
import { bookingLoader } from './features/bookings/loader'
import { bookingAction } from './features/bookings/action'
import MyBookingsPage from './features/bookings/MyBookingsPage'

const queryClient = new QueryClient()
const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/events" replace /> },
      { path: 'events', element: <EventsPage /> },
      {
        path: 'events/:id',
        element: <EventDetailsPage />,
        loader: eventDetailsLoader,
      },
      {
        path: 'book/:eventId',
        element: <BookingPage />,
        loader: bookingLoader,
        action: bookingAction,
      },
      {
        path: 'my-bookings',
        element: <MyBookingsPage />,
      },
      { path: '*', element: <Navigate to="/events" replace /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>,
)
