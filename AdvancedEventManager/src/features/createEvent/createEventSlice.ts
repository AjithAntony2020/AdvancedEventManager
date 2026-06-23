import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { eventsApi } from '../events/api'
import type { EventItem, TicketType } from '../events/types'

const DRAFT_STORAGE_KEY = 'aem-create-event-draft'

interface BasicInfo {
  title: string
  description: string
  category: string
  image: string
}

interface ScheduleInfo {
  date: string
  time: string
  location: string
}

interface CreateEventForm {
  basic: BasicInfo
  schedule: ScheduleInfo
  ticketTypes: TicketType[]
}

export interface CreateEventState {
  step: 1 | 2 | 3
  form: CreateEventForm
  publishStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  publishError: string | null
  lastPublishedEventId: string | null
}

const defaultForm: CreateEventForm = {
  basic: {
    title: '',
    description: '',
    category: 'Technology',
    image: '',
  },
  schedule: {
    date: '',
    time: '',
    location: '',
  },
  ticketTypes: [
    {
      id: '1',
      name: 'General',
      price: 49,
      available: 100,
    },
  ],
}

const readDraft = (): CreateEventForm | null => {
  const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as CreateEventForm
  } catch {
    return null
  }
}

export const persistCreateEventDraft = (form: CreateEventForm) => {
  localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form))
}

export const clearCreateEventDraft = () => {
  localStorage.removeItem(DRAFT_STORAGE_KEY)
}

const validateForPublish = (form: CreateEventForm) => {
  if (!form.basic.title.trim()) {
    return 'Title is required.'
  }

  if (!form.basic.description.trim()) {
    return 'Description is required.'
  }

  if (!form.basic.category.trim()) {
    return 'Category is required.'
  }

  if (!form.basic.image.trim()) {
    return 'Image URL is required.'
  }

  if (!form.schedule.date) {
    return 'Event date is required.'
  }

  if (!form.schedule.time) {
    return 'Event time is required.'
  }

  if (!form.schedule.location.trim()) {
    return 'Location is required.'
  }

  if (form.ticketTypes.length === 0) {
    return 'At least one ticket type is required.'
  }

  const invalidTicket = form.ticketTypes.find(
    (ticket) =>
      !ticket.name.trim() ||
      ticket.price < 0 ||
      !Number.isFinite(ticket.price) ||
      ticket.available < 1 ||
      !Number.isFinite(ticket.available),
  )

  if (invalidTicket) {
    return 'Each ticket type requires valid name, price, and availability.'
  }

  return null
}

export const publishEventThunk = createAsyncThunk<
  EventItem,
  void,
  { state: { createEvent: CreateEventState }; rejectValue: string }
>('createEvent/publish', async (_, { getState, rejectWithValue }) => {
  const form = getState().createEvent.form
  const validationError = validateForPublish(form)

  if (validationError) {
    return rejectWithValue(validationError)
  }

  try {
    return await eventsApi.publishEvent({
      title: form.basic.title,
      description: form.basic.description,
      category: form.basic.category,
      image: form.basic.image,
      date: form.schedule.date,
      time: form.schedule.time,
      location: form.schedule.location,
      organizerName: 'Advanced Event Manager Team',
      ticketTypes: form.ticketTypes,
    })
  } catch (error) {
    if (error instanceof Error) {
      return rejectWithValue(error.message)
    }
    return rejectWithValue('Publishing failed. Please try again.')
  }
})

const initialState: CreateEventState = {
  step: 1,
  form: readDraft() ?? defaultForm,
  publishStatus: 'idle',
  publishError: null,
  lastPublishedEventId: null,
}

const createEventSlice = createSlice({
  name: 'createEvent',
  initialState,
  reducers: {
    setBasicField(
      state,
      action: PayloadAction<{ field: keyof BasicInfo; value: string }>,
    ) {
      state.form.basic[action.payload.field] = action.payload.value
    },
    setScheduleField(
      state,
      action: PayloadAction<{ field: keyof ScheduleInfo; value: string }>,
    ) {
      state.form.schedule[action.payload.field] = action.payload.value
    },
    addTicketType(state) {
      state.form.ticketTypes.push({
        id: String(Date.now()),
        name: 'New Ticket',
        price: 25,
        available: 50,
      })
    },
    removeTicketType(state, action: PayloadAction<string>) {
      if (state.form.ticketTypes.length <= 1) {
        return
      }
      state.form.ticketTypes = state.form.ticketTypes.filter(
        (ticket) => ticket.id !== action.payload,
      )
    },
    setTicketField(
      state,
      action: PayloadAction<{
        id: string
        field: 'name' | 'price' | 'available'
        value: string
      }>,
    ) {
      const ticket = state.form.ticketTypes.find(
        (item) => item.id === action.payload.id,
      )
      if (!ticket) {
        return
      }

      if (action.payload.field === 'name') {
        ticket.name = action.payload.value
        return
      }

      const numberValue = Number(action.payload.value)
      if (!Number.isFinite(numberValue)) {
        return
      }

      if (action.payload.field === 'price') {
        ticket.price = numberValue
      } else {
        ticket.available = numberValue
      }
    },
    nextStep(state) {
      state.step = Math.min(3, state.step + 1) as 1 | 2 | 3
      state.publishError = null
    },
    previousStep(state) {
      state.step = Math.max(1, state.step - 1) as 1 | 2 | 3
      state.publishError = null
    },
    goToStep(state, action: PayloadAction<1 | 2 | 3>) {
      state.step = action.payload
      state.publishError = null
    },
    resetCreateEventForm(state) {
      state.step = 1
      state.form = {
        basic: { ...defaultForm.basic },
        schedule: { ...defaultForm.schedule },
        ticketTypes: defaultForm.ticketTypes.map((ticket) => ({ ...ticket })),
      }
      state.publishStatus = 'idle'
      state.publishError = null
      state.lastPublishedEventId = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(publishEventThunk.pending, (state) => {
        state.publishStatus = 'loading'
        state.publishError = null
      })
      .addCase(publishEventThunk.fulfilled, (state, action) => {
        state.publishStatus = 'succeeded'
        state.lastPublishedEventId = action.payload.id
        state.publishError = null
      })
      .addCase(publishEventThunk.rejected, (state, action) => {
        state.publishStatus = 'failed'
        state.publishError = action.payload ?? 'Publishing failed.'
      })
  },
})

export const {
  addTicketType,
  goToStep,
  nextStep,
  previousStep,
  removeTicketType,
  resetCreateEventForm,
  setBasicField,
  setScheduleField,
  setTicketField,
} = createEventSlice.actions

export const createEventReducer = createEventSlice.reducer
export { DRAFT_STORAGE_KEY }
