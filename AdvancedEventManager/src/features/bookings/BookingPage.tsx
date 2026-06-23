import { Form, Link, useActionData, useLoaderData, useNavigation } from 'react-router-dom'
import { useEffect, useId, useMemo, useOptimistic, useReducer, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { bookingsApi } from './api'
import type {
  BookingActionData,
  BookingLoaderData,
  BookingSelection,
  BookingState,
  BookingSummary,
} from './types'

const initialBookingState = (ticketId: string): BookingState => ({
  step: 1,
  selectedTicketId: ticketId,
  quantity: 1,
  attendee: {
    name: '',
    email: '',
    phone: '',
  },
})

type BookingAction =
  | { type: 'select-ticket'; ticketId: string }
  | { type: 'set-quantity'; quantity: number }
  | { type: 'set-attendee-field'; field: keyof BookingState['attendee']; value: string }
  | { type: 'go-to-step'; step: 1 | 2 | 3 }

const reducer = (state: BookingState, action: BookingAction): BookingState => {
  switch (action.type) {
    case 'select-ticket':
      return { ...state, selectedTicketId: action.ticketId }
    case 'set-quantity':
      return { ...state, quantity: action.quantity }
    case 'set-attendee-field':
      return {
        ...state,
        attendee: { ...state.attendee, [action.field]: action.value },
      }
    case 'go-to-step':
      return { ...state, step: action.step }
    default:
      return state
  }
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value)

export default function BookingPage() {
  const { event } = useLoaderData() as BookingLoaderData
  const actionData = useActionData() as BookingActionData | undefined
  const navigation = useNavigation()
  const queryClient = useQueryClient()
  const [state, dispatch] = useReducer(reducer, initialBookingState(event.ticketTypes[0]?.id ?? ''))
  const idBase = useId()
  const quantityId = `${idBase}-quantity`
  const attendeeNameId = `${idBase}-attendee-name`
  const attendeeEmailId = `${idBase}-attendee-email`
  const attendeePhoneId = `${idBase}-attendee-phone`
  const [confirmedBooking, setConfirmedBooking] = useState<BookingSummary | null>(null)
  const [stepError, setStepError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [optimisticBooking, addOptimisticBooking] = useOptimistic(
    confirmedBooking,
    (_current, nextBooking: BookingSummary | null) => nextBooking,
  )

  const selectedTicket = useMemo(
    () => event.ticketTypes.find((ticket) => ticket.id === state.selectedTicketId) ?? event.ticketTypes[0],
    [event.ticketTypes, state.selectedTicketId],
  )

  const totalAmount = (selectedTicket?.price ?? 0) * state.quantity
  const actionErrors = actionData && !actionData.ok ? actionData.errors : undefined
  const progressPercent = Math.round((state.step / 3) * 100)

  const bookingMutation = useMutation({
    mutationFn: bookingsApi.createBooking,
    onMutate: async (payload: {
      userId: string
      eventId: string
      eventTitle: string
      eventDate: string
      attendee: BookingState['attendee']
      selection: BookingSelection
    }) => {
      setSubmitError(null)
      const optimistic: BookingSummary = {
        id: 'optimistic',
        userId: payload.userId,
        eventId: payload.eventId,
        eventTitle: payload.eventTitle,
        eventDate: payload.eventDate,
        ticketName: payload.selection.ticketName,
        quantity: payload.selection.quantity,
        totalAmount: payload.selection.totalAmount,
        attendee: payload.attendee,
        referenceNumber: 'Pending confirmation',
        status: 'confirmed',
        bookingDate: new Date().toISOString(),
      }

      addOptimisticBooking(optimistic)

      await queryClient.cancelQueries({ queryKey: ['bookings', payload.eventId] })
      const previousBookings =
        queryClient.getQueryData<BookingSummary[]>(['bookings', payload.eventId]) ?? []

      queryClient.setQueryData<BookingSummary[]>(
        ['bookings', payload.eventId],
        [optimistic, ...previousBookings],
      )

      return { previousBookings }
    },
    onError: (error, payload, context) => {
      addOptimisticBooking(null)
      queryClient.setQueryData<BookingSummary[]>(
        ['bookings', payload.eventId],
        context?.previousBookings ?? [],
      )
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Booking failed. Please try again.',
      )
    },
    onSuccess: (booking, payload) => {
      setConfirmedBooking(booking)
      queryClient.setQueryData<BookingSummary[]>(
        ['bookings', payload.eventId],
        (current = []) => [booking, ...current.filter((item) => item.id !== 'optimistic')],
      )
    },
  })

  useEffect(() => {
    if (actionData?.intent === 'validate-attendee' && actionData.ok && state.step === 2) {
      setStepError(null)
      dispatch({ type: 'go-to-step', step: 3 })
    }
  }, [actionData, state.step])

  const goToStep2 = () => {
    if (!selectedTicket) {
      setStepError('Select a ticket type to continue.')
      return
    }

    if (state.quantity < 1) {
      setStepError('Quantity must be at least 1.')
      return
    }

    if (state.quantity > selectedTicket.available) {
      setStepError('Selected quantity exceeds available tickets.')
      return
    }

    setStepError(null)
    dispatch({ type: 'go-to-step', step: 2 })
  }

  const handleConfirmBooking = (submitEvent: FormEvent<HTMLFormElement>) => {
    if (!selectedTicket) {
      submitEvent.preventDefault()
      return
    }

    if (!state.attendee.name || !state.attendee.email || !state.attendee.phone) {
      setStepError('Attendee details are required before confirming booking.')
      dispatch({ type: 'go-to-step', step: 2 })
      return
    }

    setStepError(null)

    bookingMutation.mutate({
      userId: 'user1',
      eventId: event.id,
      eventTitle: event.title,
      eventDate: event.date,
      attendee: state.attendee,
      selection: {
        ticketId: selectedTicket.id,
        ticketName: selectedTicket.name,
        quantity: state.quantity,
        price: selectedTicket.price,
        totalAmount,
      },
    })
  }

  if (!selectedTicket) {
    return <p className="status error">No ticket types available for this event.</p>
  }

  return (
    <main className="booking-page">
      <section className="booking-header">
        <Link to={`/events/${event.id}`} className="back-link">
          ← Back to event details
        </Link>
        <p className="eyebrow">Booking flow</p>
        <h1>{event.title}</h1>
        <p className="hero-copy">Complete your booking in three steps.</p>
      </section>

      <ol className="booking-steps" aria-label="Booking progress">
        <li className={state.step >= 1 ? 'active' : ''}>1. Select Tickets</li>
        <li className={state.step >= 2 ? 'active' : ''}>2. Attendee Info</li>
        <li className={state.step >= 3 ? 'active' : ''}>3. Confirmation</li>
      </ol>

      <div className="booking-progress" aria-live="polite">
        <div className="booking-progress-track">
          <div className="booking-progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>
        <span>{progressPercent}% complete</span>
      </div>

      {stepError ? <p className="field-error booking-error">{stepError}</p> : null}

      {state.step === 1 && (
        <section className="booking-panel">
          <div className="booking-panel-header">
            <h2>Select tickets</h2>
            <p>Choose a ticket type and quantity.</p>
          </div>

          <div className="ticket-picker">
            {event.ticketTypes.map((ticket) => (
              <button
                key={ticket.id}
                type="button"
                className={ticket.id === state.selectedTicketId ? 'ticket-option selected' : 'ticket-option'}
                onClick={() => dispatch({ type: 'select-ticket', ticketId: ticket.id })}
              >
                <strong>{ticket.name}</strong>
                <span>{formatCurrency(ticket.price)}</span>
                <small>{ticket.available} available</small>
              </button>
            ))}
          </div>

          <label className="field-inline" htmlFor={quantityId}>
            Quantity
            <input
              id={quantityId}
              type="number"
              min={1}
              max={selectedTicket.available}
              value={state.quantity}
              onChange={(changeEvent) =>
                dispatch({
                  type: 'set-quantity',
                  quantity: Math.max(1, Number(changeEvent.target.value) || 1),
                })
              }
            />
          </label>

          <div className="booking-total">
            <span>Total</span>
            <strong>{formatCurrency(totalAmount)}</strong>
          </div>

          <div className="form-actions">
            <button type="button" className="primary-button" onClick={goToStep2}>
              Next: Attendee Info
            </button>
          </div>
        </section>
      )}

      {state.step === 2 && (
        <section className="booking-panel">
          <div className="booking-panel-header">
            <h2>Attendee information</h2>
            <p>Submit the form to validate your details.</p>
          </div>

          <Form method="post" className="attendee-form">
            <input type="hidden" name="intent" value="validate-attendee" />
            <input type="hidden" name="ticketId" value={state.selectedTicketId} />
            <input type="hidden" name="quantity" value={String(state.quantity)} />
            <input type="hidden" name="eventId" value={event.id} />
            <input type="hidden" name="eventTitle" value={event.title} />

            <label htmlFor={attendeeNameId}>
              Full name
              <input
                id={attendeeNameId}
                name="name"
                type="text"
                value={state.attendee.name}
                onChange={(changeEvent) =>
                  dispatch({ type: 'set-attendee-field', field: 'name', value: changeEvent.target.value })
                }
              />
              {actionErrors?.name ? <span className="field-error">{actionErrors.name}</span> : null}
            </label>

            <label htmlFor={attendeeEmailId}>
              Email
              <input
                id={attendeeEmailId}
                name="email"
                type="email"
                value={state.attendee.email}
                onChange={(changeEvent) =>
                  dispatch({ type: 'set-attendee-field', field: 'email', value: changeEvent.target.value })
                }
              />
              {actionErrors?.email ? <span className="field-error">{actionErrors.email}</span> : null}
            </label>

            <label htmlFor={attendeePhoneId}>
              Phone
              <input
                id={attendeePhoneId}
                name="phone"
                type="tel"
                value={state.attendee.phone}
                onChange={(changeEvent) =>
                  dispatch({ type: 'set-attendee-field', field: 'phone', value: changeEvent.target.value })
                }
              />
              {actionErrors?.phone ? <span className="field-error">{actionErrors.phone}</span> : null}
            </label>

            {actionErrors?.ticketId ? <p className="field-error">{actionErrors.ticketId}</p> : null}
            {actionErrors?.quantity ? <p className="field-error">{actionErrors.quantity}</p> : null}

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setStepError(null)
                  dispatch({ type: 'go-to-step', step: 1 })
                }}
              >
                Back
              </button>
              <button type="submit" className="primary-button" disabled={navigation.state === 'submitting'}>
                Next: Confirmation
              </button>
            </div>
          </Form>
        </section>
      )}

      {state.step === 3 && (
        <section className="booking-panel">
          <div className="booking-panel-header">
            <h2>Confirmation</h2>
            <p>Review your booking before final submission.</p>
          </div>

          <div className="confirmation-summary">
            <div>
              <strong>{event.title}</strong>
              <p>{event.date} at {event.time}</p>
            </div>
            <div>
              <span>{selectedTicket.name}</span>
              <p>{state.quantity} ticket(s) • {formatCurrency(totalAmount)}</p>
            </div>
            <div>
              <span>Attendee</span>
              <p>{state.attendee.name}</p>
              <p>{state.attendee.email}</p>
            </div>
          </div>

          {optimisticBooking ? (
            <div className="optimistic-banner">
              <strong>Processing booking...</strong>
              <p>
                {optimisticBooking.ticketName} for {optimisticBooking.attendee.name} is being confirmed.
              </p>
            </div>
          ) : null}

          {submitError ? <p className="field-error booking-error">{submitError}</p> : null}

          {confirmedBooking ? (
            <div className="success-card">
              <strong>Booking confirmed</strong>
              <p>Reference {confirmedBooking.referenceNumber}</p>
            </div>
          ) : null}

          <form onSubmit={handleConfirmBooking} className="confirm-form">
            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setStepError(null)
                  dispatch({ type: 'go-to-step', step: 2 })
                }}
              >
                Edit attendee info
              </button>
              <button type="submit" className="primary-button" disabled={bookingMutation.isPending}>
                Confirm booking
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
  )
}
