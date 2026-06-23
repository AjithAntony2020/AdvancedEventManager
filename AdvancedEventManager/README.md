# Advanced Event Manager

Advanced Event Manager is a React 19 + TypeScript + Vite application for browsing events, viewing event details, creating events, booking tickets, and managing bookings. The app uses React Router data APIs for loaders and actions, Redux Toolkit for the create-event flow, and TanStack Query for client-side query support.

## Features

- Event discovery at `/events`
- Event details at `/events/:id`
- Ticket booking flow at `/book/:eventId`
- Booking management at `/my-bookings`
- Event creation at `/create-event`
- Theme toggle and demo sign-in experience
- File-backed API endpoints that read and write `Data/serverData.json`

## Tech Stack

- React 19
- TypeScript 6
- Vite 8
- React Router 7
- Redux Toolkit
- TanStack Query
- ESLint

## Requirements

- Node.js 20+ recommended
- npm 10+ recommended

## Setup

1. Install dependencies:

```bash
npm install
```

2. Start the development server:

```bash
npm run dev
```

3. Open the app in your browser. Vite will print the local URL, which is typically:

```text
http://localhost:5173
```

## Available Scripts

```bash
npm run dev
```

Starts the Vite development server and enables the built-in API middleware.

```bash
npm run build
```

Runs the TypeScript build and creates a production bundle in `dist/`.

```bash
npm run preview
```

Serves the production build locally. The preview server also includes the same file-backed API routes.

```bash
npm run lint
```

Runs ESLint across the project.

## Data Storage

Application data is stored in [Data/serverData.json](Data/serverData.json).

That file contains:

- `events`
- `bookings`
- `users`

The Vite middleware in [vite.config.ts](vite.config.ts) exposes API endpoints that read from and write to this file during development and preview.

Important behavior:

- Creating an event updates `events` in `Data/serverData.json`
- Booking a ticket updates `bookings` in `Data/serverData.json`
- Booking a ticket also reduces ticket availability for the selected event
- Cancelling a booking updates the booking status in `Data/serverData.json`

## API Endpoints

The project exposes these endpoints through the Vite server middleware:

- `GET /events`
- `GET /events/:id`
- `POST /events`
- `GET /bookings?userId=user1`
- `POST /bookings`
- `PATCH /bookings/:id`
- `GET /users/:id`
- `PATCH /users/:id`

## Example Request Shapes

Create an event:

```json
{
  "title": "Scale Up Hiring Fair",
  "description": "Meet fast-growing teams and recruiters.",
  "category": "Technology",
  "date": "2026-07-05",
  "time": "18:30",
  "location": "Toronto",
  "image": "https://example.com/event.jpg",
  "organizerName": "Advanced Event Manager Team",
  "ticketTypes": [
    {
      "id": "1",
      "name": "General",
      "price": 49,
      "available": 120
    }
  ],
  "likes": 0,
  "featured": false
}
```

Create a booking:

```json
{
  "userId": "user1",
  "eventId": "7",
  "attendee": {
    "name": "Ajith Antony",
    "email": "ajithantony2021ca@gmail.com",
    "phone": "2268810048"
  },
  "selection": {
    "ticketId": "1",
    "ticketName": "General",
    "quantity": 1,
    "price": 49,
    "totalAmount": 49
  }
}
```

Update a booking status:

```json
{
  "status": "cancelled",
  "userId": "user1"
}
```

Update a user:

```json
{
  "name": "John Doe",
  "preferences": {
    "theme": "dark"
  },
  "favoriteEvents": ["1", "3", "7"]
}
```

## App Routes

- `/events`
- `/events/:id`
- `/book/:eventId`
- `/my-bookings`
- `/create-event`

## Project Notes

- The current root loader resolves the demo user from `GET /users/user1`.
- Route loaders and actions power event loading, booking submission, booking cancellation, and event creation.
- The API layer is implemented inside the Vite config for local development convenience. For deployment beyond local development, move these handlers into a standalone backend service.
