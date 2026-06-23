import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import EventsPage from './features/events/EventsPage'

function App() {
  return (
    <Routes>
      <Route path="/events" element={<EventsPage />} />
      <Route path="*" element={<Navigate to="/events" replace />} />
    </Routes>
  )
}

export default App
