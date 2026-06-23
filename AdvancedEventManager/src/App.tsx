import { Link, Outlet } from 'react-router-dom'
import './App.css'

function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/events" className="brand-link">
          Advanced Event Manager
        </Link>
        <p>Discovery, booking, and planning in one place</p>
      </header>
      <Outlet />
    </div>
  )
}

export default App
