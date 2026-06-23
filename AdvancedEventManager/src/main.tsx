import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Provider } from 'react-redux'
import {
  RouterProvider,
  createBrowserRouter,
  Navigate,
} from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import RouteErrorPage from './RouteErrorPage'
import EventsPage from './features/events/EventsPage'
import EventDetailsPage from './features/events/EventDetailsPage'
import { eventDetailsLoader } from './features/events/detailLoader'
import { eventsLoader } from './features/events/loader'
import BookingPage from './features/bookings/BookingPage'
import { bookingLoader } from './features/bookings/loader'
import { bookingAction } from './features/bookings/action'
import MyBookingsPage from './features/bookings/MyBookingsPage'
import { myBookingsLoader } from './features/bookings/myBookingsLoader'
import { myBookingsAction } from './features/bookings/myBookingsAction'
import CreateEventPage from './features/createEvent/CreateEventPage'
import { createEventAction } from './features/createEvent/createEventAction'
import { store } from './app/store'
import { ThemeProvider } from './contexts/ThemeContext'
import { AuthProvider } from './contexts/AuthContext'
import { rootLoader } from './rootData'

const queryClient = new QueryClient()
const router = createBrowserRouter([
  {
    id: 'root',
    path: '/',
    element: <App />,
    loader: rootLoader,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to="/events" replace /> },
      {
        path: 'events',
        element: <EventsPage />,
        loader: eventsLoader,
        errorElement: <RouteErrorPage />,
      },
      {
        path: 'events/:id',
        element: <EventDetailsPage />,
        loader: eventDetailsLoader,
        errorElement: <RouteErrorPage />,
      },
      {
        path: 'book/:eventId',
        element: <BookingPage />,
        loader: bookingLoader,
        action: bookingAction,
        errorElement: <RouteErrorPage />,
      },
      {
        path: 'my-bookings',
        element: <MyBookingsPage />,
        loader: myBookingsLoader,
        action: myBookingsAction,
        errorElement: <RouteErrorPage />,
      },
      {
        path: 'create-event',
        element: <CreateEventPage />,
        action: createEventAction,
        errorElement: <RouteErrorPage />,
      },
      { path: '*', element: <Navigate to="/events" replace /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider>
        <AuthProvider>
          <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
            <ReactQueryDevtools initialIsOpen={false} />
          </QueryClientProvider>
        </AuthProvider>
      </ThemeProvider>
    </Provider>
  </StrictMode>,
)
