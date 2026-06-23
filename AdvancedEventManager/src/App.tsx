import { Link, Outlet, useNavigation } from 'react-router-dom'
import './App.css'
import { useTheme } from './contexts/ThemeContext'
import { useAuth } from './contexts/AuthContext'

function App() {
  const navigation = useNavigation()
  const { theme, toggleTheme } = useTheme()
  const { user, signInDemo, signOut } = useAuth()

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
        <div className="header-controls">
          <button type="button" className="secondary-button" onClick={toggleTheme}>
            Theme: {theme === 'light' ? 'Light' : 'Dark'}
          </button>
          {user ? (
            <>
              <span className="auth-pill">{user.name}</span>
              <button type="button" className="secondary-button" onClick={signOut}>
                Sign Out
              </button>
            </>
          ) : (
            <button type="button" className="secondary-button" onClick={signInDemo}>
              Sign In Demo
            </button>
          )}
        </div>
        <p>Discovery, booking, and planning in one place</p>
      </header>
      {navigation.state !== 'idle' ? (
        <div className="route-loading" aria-live="polite">
          Loading...
        </div>
      ) : null}
      <Outlet />
    </div>
  )
}

export default App
