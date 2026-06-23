import { useEffect, useId, useMemo, useState } from 'react'
import { Link, useActionData, useNavigate, useSubmit, useRouteLoaderData } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  addTicketType,
  clearCreateEventDraft,
  nextStep,
  previousStep,
  removeTicketType,
  resetCreateEventForm,
  setBasicField,
  setScheduleField,
  setTicketField,
} from './createEventSlice'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import type { RootLoaderData } from '../../rootData'

const isValidImageUrl = (value: string) => {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value)

export default function CreateEventPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const submit = useSubmit()
  const queryClient = useQueryClient()
  const actionData = useActionData() as
    | { ok: true; created: { id: string } }
    | { ok: false; error: string }
    | undefined
  const rootData = useRouteLoaderData('root') as RootLoaderData
  const { step, form, publishError, publishStatus } = useAppSelector(
    (state) => state.createEvent,
  )
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const idBase = useId()

  const totalPotentialRevenue = useMemo(
    () =>
      form.ticketTypes.reduce(
        (sum, ticket) => sum + ticket.price * ticket.available,
        0,
      ),
    [form.ticketTypes],
  )

  const validateStep = (targetStep: 1 | 2 | 3) => {
    const errors: string[] = []

    if (targetStep === 1) {
      if (!form.basic.title.trim()) {
        errors.push('Title is required.')
      }
      if (!form.basic.description.trim()) {
        errors.push('Description is required.')
      }
      if (!form.basic.category.trim()) {
        errors.push('Category is required.')
      }
      if (!form.basic.image.trim() || !isValidImageUrl(form.basic.image)) {
        errors.push('Provide a valid image URL starting with http:// or https://.')
      }
    }

    if (targetStep === 2) {
      if (!form.schedule.date) {
        errors.push('Date is required.')
      }
      if (!form.schedule.time) {
        errors.push('Time is required.')
      }
      if (!form.schedule.location.trim()) {
        errors.push('Location is required.')
      }

      if (form.ticketTypes.length === 0) {
        errors.push('Add at least one ticket type.')
      }

      const hasInvalidTicket = form.ticketTypes.some(
        (ticket) =>
          !ticket.name.trim() ||
          !Number.isFinite(ticket.price) ||
          ticket.price < 0 ||
          !Number.isFinite(ticket.available) ||
          ticket.available < 1,
      )

      if (hasInvalidTicket) {
        errors.push('All ticket types require valid name, price, and availability.')
      }
    }

    setValidationErrors(errors)
    return errors.length === 0
  }

  const handleNext = () => {
    if (step === 1 && !validateStep(1)) {
      return
    }
    if (step === 2 && !validateStep(2)) {
      return
    }

    setValidationErrors([])
    dispatch(nextStep())
  }

  const handlePublish = async () => {
    const isBasicValid = validateStep(1)
    const isDetailsValid = validateStep(2)

    if (!isBasicValid || !isDetailsValid) {
      return
    }

    const formData = new FormData()
    formData.set('title', form.basic.title)
    formData.set('description', form.basic.description)
    formData.set('category', form.basic.category)
    formData.set('image', form.basic.image)
    formData.set('date', form.schedule.date)
    formData.set('time', form.schedule.time)
    formData.set('location', form.schedule.location)
    formData.set('tickets', JSON.stringify(form.ticketTypes))
    formData.set('authorId', rootData.currentUser.id)
    submit(formData, { method: 'post' })
  }

  useEffect(() => {
    if (!actionData?.ok) {
      return
    }

    clearCreateEventDraft()
    dispatch(resetCreateEventForm())
    void queryClient.invalidateQueries({ queryKey: ['events'] })
    navigate(`/events/${actionData.created.id}`)
  }, [actionData, dispatch, navigate, queryClient])

  return (
    <main className="create-event-page">
      <section className="booking-header">
        <Link to="/events" className="back-link">
          ← Back to events
        </Link>
        <p className="eyebrow">Create Event</p>
        <h1>Publish a new event</h1>
        <p className="hero-copy">
          Build your event in three steps and publish when everything is ready.
        </p>
      </section>

      <ol className="booking-steps" aria-label="Create event progress">
        <li className={step >= 1 ? 'active' : ''}>1. Basic Info</li>
        <li className={step >= 2 ? 'active' : ''}>2. Date, Location, Tickets</li>
        <li className={step >= 3 ? 'active' : ''}>3. Preview & Publish</li>
      </ol>

      {validationErrors.length > 0 ? (
        <section className="booking-panel create-errors">
          <h2>Fix these before continuing</h2>
          <ul>
            {validationErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {publishError ? (
        <p className="field-error booking-error">{publishError}</p>
      ) : null}

      {actionData && !actionData.ok ? (
        <p className="field-error booking-error">{actionData.error}</p>
      ) : null}

      {step === 1 ? (
        <section className="booking-panel">
          <div className="booking-panel-header">
            <h2>Basic information</h2>
            <p>Tell attendees what your event is about.</p>
          </div>

          <label className="field-inline">
            <span>Title</span>
            <input
              id={`${idBase}-title`}
              type="text"
              value={form.basic.title}
              onChange={(event) =>
                dispatch(
                  setBasicField({ field: 'title', value: event.target.value }),
                )
              }
            />
          </label>

          <label className="field-inline">
            <span>Description</span>
            <textarea
              id={`${idBase}-description`}
              className="create-textarea"
              value={form.basic.description}
              onChange={(event) =>
                dispatch(
                  setBasicField({
                    field: 'description',
                    value: event.target.value,
                  }),
                )
              }
            />
          </label>

          <label className="field-inline">
            <span>Category</span>
            <input
              id={`${idBase}-category`}
              type="text"
              value={form.basic.category}
              onChange={(event) =>
                dispatch(
                  setBasicField({ field: 'category', value: event.target.value }),
                )
              }
            />
          </label>

          <label className="field-inline">
            <span>Image URL</span>
            <input
              id={`${idBase}-image`}
              type="url"
              value={form.basic.image}
              onChange={(event) =>
                dispatch(
                  setBasicField({ field: 'image', value: event.target.value }),
                )
              }
            />
          </label>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="booking-panel">
          <div className="booking-panel-header">
            <h2>Date, time, location and tickets</h2>
            <p>Set schedule details and ticket options.</p>
          </div>

          <div className="create-grid-3">
            <label className="field-inline">
              <span>Date</span>
              <input
                id={`${idBase}-date`}
                type="date"
                value={form.schedule.date}
                onChange={(event) =>
                  dispatch(
                    setScheduleField({
                      field: 'date',
                      value: event.target.value,
                    }),
                  )
                }
              />
            </label>

            <label className="field-inline">
              <span>Time</span>
              <input
                id={`${idBase}-time`}
                type="time"
                value={form.schedule.time}
                onChange={(event) =>
                  dispatch(
                    setScheduleField({
                      field: 'time',
                      value: event.target.value,
                    }),
                  )
                }
              />
            </label>

            <label className="field-inline">
              <span>Location</span>
              <input
                id={`${idBase}-location`}
                type="text"
                value={form.schedule.location}
                onChange={(event) =>
                  dispatch(
                    setScheduleField({
                      field: 'location',
                      value: event.target.value,
                    }),
                  )
                }
              />
            </label>
          </div>

          <div className="ticket-picker create-ticket-list">
            {form.ticketTypes.map((ticket) => (
              <article key={ticket.id} className="ticket-option selected">
                <div className="create-ticket-fields">
                  <label>
                    <span>Name</span>
                    <input
                      id={`${idBase}-ticket-${ticket.id}-name`}
                      type="text"
                      value={ticket.name}
                      onChange={(event) =>
                        dispatch(
                          setTicketField({
                            id: ticket.id,
                            field: 'name',
                            value: event.target.value,
                          }),
                        )
                      }
                    />
                  </label>

                  <label>
                    <span>Price</span>
                    <input
                      id={`${idBase}-ticket-${ticket.id}-price`}
                      type="number"
                      min={0}
                      value={ticket.price}
                      onChange={(event) =>
                        dispatch(
                          setTicketField({
                            id: ticket.id,
                            field: 'price',
                            value: event.target.value,
                          }),
                        )
                      }
                    />
                  </label>

                  <label>
                    <span>Available</span>
                    <input
                      id={`${idBase}-ticket-${ticket.id}-available`}
                      type="number"
                      min={1}
                      value={ticket.available}
                      onChange={(event) =>
                        dispatch(
                          setTicketField({
                            id: ticket.id,
                            field: 'available',
                            value: event.target.value,
                          }),
                        )
                      }
                    />
                  </label>
                </div>

                <button
                  type="button"
                  className="danger-button"
                  onClick={() => dispatch(removeTicketType(ticket.id))}
                >
                  Remove
                </button>
              </article>
            ))}
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={() => dispatch(addTicketType())}
          >
            Add Ticket Type
          </button>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="booking-panel">
          <div className="booking-panel-header">
            <h2>Preview and publish</h2>
            <p>Review your event before publishing.</p>
          </div>

          <div className="confirmation-summary">
            <div>
              <strong>{form.basic.title || 'Untitled event'}</strong>
              <p>{form.basic.description || 'No description yet.'}</p>
              <p>{form.basic.category}</p>
            </div>
            <div>
              <p>
                {form.schedule.date || 'No date'} at {form.schedule.time || 'No time'}
              </p>
              <p>{form.schedule.location || 'No location'}</p>
              <p>Potential revenue {formatCurrency(totalPotentialRevenue)}</p>
            </div>
            <div>
              <span>Ticket types</span>
              {form.ticketTypes.map((ticket) => (
                <p key={ticket.id}>
                  {ticket.name}: {formatCurrency(ticket.price)} x {ticket.available}
                </p>
              ))}
            </div>
          </div>

          {form.basic.image ? (
            <img
              src={form.basic.image}
              alt="Event preview"
              className="create-preview-image"
            />
          ) : null}
        </section>
      ) : null}

      <section className="form-actions create-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={() => dispatch(previousStep())}
          disabled={step === 1 || publishStatus === 'loading'}
        >
          Back
        </button>

        {step < 3 ? (
          <button
            type="button"
            className="primary-button"
            onClick={handleNext}
            disabled={publishStatus === 'loading'}
          >
            Next
          </button>
        ) : (
          <button
            type="button"
            className="primary-button"
            onClick={handlePublish}
            disabled={publishStatus === 'loading'}
          >
            {publishStatus === 'loading' ? 'Publishing...' : 'Publish Event'}
          </button>
        )}
      </section>
    </main>
  )
}
