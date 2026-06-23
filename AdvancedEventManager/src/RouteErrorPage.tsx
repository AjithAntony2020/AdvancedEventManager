import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom'

export default function RouteErrorPage() {
  const error = useRouteError()

  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unexpected route error'

  return (
    <main className="error-page">
      <p className="eyebrow">Something went wrong</p>
      <h1>Route Error</h1>
      <p className="hero-copy">{message}</p>
      <Link to="/events" className="primary-button">
        Back to events
      </Link>
    </main>
  )
}
