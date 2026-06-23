import { configureStore } from '@reduxjs/toolkit'
import {
  createEventReducer,
  persistCreateEventDraft,
} from '../features/createEvent/createEventSlice'

export const store = configureStore({
  reducer: {
    createEvent: createEventReducer,
  },
})

if (typeof window !== 'undefined') {
  let previousDraft = store.getState().createEvent.form
  store.subscribe(() => {
    const currentDraft = store.getState().createEvent.form
    if (currentDraft === previousDraft) {
      return
    }

    previousDraft = currentDraft
    persistCreateEventDraft(currentDraft)
  })
}

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
