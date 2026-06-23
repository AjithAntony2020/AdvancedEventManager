import { Link, Outlet } from 'react-router-dom'
import './App.css'

function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/events" className="brand-link">
          Advanced Event Manager
        </Link>
        <nav className="top-nav" aria-label="Primary">
          <Link to="/events">Events</Link>
          <Link to="/my-bookings">My Bookings</Link>
          <Link to="/create-event">Create Event</Link>
        </nav>
        <p>Discovery, booking, and planning in one place</p>
      </header>
      <Outlet />
    </div>
  )
}

export default App
