import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'

export type ActivityStatus = 'idea' | 'planned' | 'done'

export type PinKind = 'destination' | 'activity' | 'visited'

export type VisitedWith = '' | 'solo' | 'friends' | 'family'

export const VISITED_WITH_LABEL: Record<VisitedWith, string> = {
  '': 'Not set',
  solo: 'Solo',
  friends: 'Friends',
  family: 'Family',
}

export const PIN_KIND_INFO: Record<
  PinKind,
  { label: string; color: string }
> = {
  destination: { label: 'Destination', color: '#ff6b6b' },
  activity: { label: 'Activity', color: '#9775fa' },
  visited: { label: 'Visited', color: '#51cf66' },
}

export interface Pin {
  id: string
  lat: number
  lng: number
  name: string
  notes: string
  kind: PinKind
  color: string
  // Only meaningful for kind: 'visited', but kept on every pin so they
  // survive a kind change and back without re-entering them.
  visitDate: string // ISO date, empty if unset
  visitedWith: VisitedWith
  photos: string[] // compressed data URLs
  createdAt: number
}

export interface Activity {
  id: string
  pinId: string
  title: string
  notes: string
  date: string // ISO date, optional (empty string if unset)
  time: string // HH:MM 24h, optional (empty = untimed)
  endTime: string // HH:MM 24h, optional (empty = no set end time)
  price: string // free-form (e.g. "$40"), optional (empty string if unset)
  district: string // the exact place/district, e.g. "Shibuya", empty if unset
  transportHub: string // nearest public transport hub, e.g. "Shibuya Station", empty if unset
  walkTime: string // free-form walk time from the hub, e.g. "5 min", empty if unset
  parentId: string // id of a category activity (e.g. "Museums"), empty if ungrouped
  isCategory: boolean // a pure grouping header created via the category form
  mustDo: boolean // flagged as a top priority
  status: ActivityStatus
  createdAt: number
}

export interface DayPlanItem {
  id: string
  tripId: string // which trip this item belongs to
  date: string // ISO date (YYYY-MM-DD) this item belongs to
  time: string // HH:MM 24h, optional (empty = untimed, sorts after timed items)
  endTime: string // HH:MM 24h, optional (empty = no set end time)
  title: string
  notes: string
  location: string // free-form text (e.g. a neighborhood/district), empty if unset
  category: string // one of DAY_ITEM_CATEGORIES, empty if unset
  price: string // free-form (e.g. "$40"), empty if unset
  createdAt: number
}

export const DAY_ITEM_CATEGORIES = [
  'Museum',
  'Temple',
  'Nature',
  'Restaurants',
  'Bars',
  'Shopping',
  'Activities',
  'Photo Spots',
  'Travelling',
] as const

export interface Trip {
  id: string
  name: string
  destination: string // free-form, e.g. "Japan"
  tripStart: string // ISO date, empty if unset
  tripEnd: string // ISO date, empty if unset
  budget: number // 0 = no budget set
  currency: string // e.g. "$", "€", "¥"
  createdAt: number
}

export type ChecklistKind = 'packing' | 'pretrip'

export interface ChecklistItem {
  id: string
  tripId: string
  kind: ChecklistKind
  text: string
  checked: boolean
  createdAt: number
}

export interface ExpenseItem {
  id: string
  tripId: string
  description: string
  amount: number
  category: string // free-form, empty if unset
  createdAt: number
}

function dayLocationKey(tripId: string, date: string): string {
  return `${tripId}::${date}`
}

interface TravelState {
  pins: Pin[]
  activities: Activity[]
  trips: Trip[]
  dayPlanItems: DayPlanItem[]
  dayLocations: Record<string, string> // `${tripId}::${date}` -> pinId, the overall place for that day
  checklistItems: ChecklistItem[]
  expenseItems: ExpenseItem[]

  addPin: (pin: Omit<Pin, 'id' | 'createdAt'>) => string
  updatePin: (id: string, patch: Partial<Omit<Pin, 'id'>>) => void
  deletePin: (id: string) => void

  addActivity: (activity: Omit<Activity, 'id' | 'createdAt'>) => string
  updateActivity: (id: string, patch: Partial<Omit<Activity, 'id'>>) => void
  deleteActivity: (id: string) => void

  addTrip: (trip: Omit<Trip, 'id' | 'createdAt'>) => string
  updateTrip: (id: string, patch: Partial<Omit<Trip, 'id'>>) => void
  deleteTrip: (id: string) => void

  addDayPlanItem: (item: Omit<DayPlanItem, 'id' | 'createdAt'>) => string
  updateDayPlanItem: (id: string, patch: Partial<Omit<DayPlanItem, 'id'>>) => void
  deleteDayPlanItem: (id: string) => void

  setDayLocation: (tripId: string, date: string, pinId: string) => void

  addChecklistItem: (item: Omit<ChecklistItem, 'id' | 'createdAt'>) => string
  updateChecklistItem: (id: string, patch: Partial<Omit<ChecklistItem, 'id'>>) => void
  deleteChecklistItem: (id: string) => void

  addExpenseItem: (item: Omit<ExpenseItem, 'id' | 'createdAt'>) => string
  updateExpenseItem: (id: string, patch: Partial<Omit<ExpenseItem, 'id'>>) => void
  deleteExpenseItem: (id: string) => void
}

export const useTravelStore = create<TravelState>()(
  persist(
    (set) => ({
      pins: [],
      activities: [],
      trips: [],
      dayPlanItems: [],
      dayLocations: {},
      checklistItems: [],
      expenseItems: [],

      addPin: (pin) => {
        const id = uuid()
        set((state) => ({
          pins: [...state.pins, { ...pin, id, createdAt: Date.now() }],
        }))
        return id
      },
      updatePin: (id, patch) => {
        set((state) => ({
          pins: state.pins.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        }))
      },
      deletePin: (id) => {
        set((state) => ({
          pins: state.pins.filter((p) => p.id !== id),
          activities: state.activities.filter((a) => a.pinId !== id),
          dayLocations: Object.fromEntries(
            Object.entries(state.dayLocations).filter(([, pinId]) => pinId !== id),
          ),
        }))
      },

      addTrip: (trip) => {
        const id = uuid()
        set((state) => ({
          trips: [...state.trips, { ...trip, id, createdAt: Date.now() }],
        }))
        return id
      },
      updateTrip: (id, patch) => {
        set((state) => ({
          trips: state.trips.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        }))
      },
      deleteTrip: (id) => {
        set((state) => ({
          trips: state.trips.filter((t) => t.id !== id),
          dayPlanItems: state.dayPlanItems.filter((d) => d.tripId !== id),
          dayLocations: Object.fromEntries(
            Object.entries(state.dayLocations).filter(([key]) => !key.startsWith(`${id}::`)),
          ),
          checklistItems: state.checklistItems.filter((c) => c.tripId !== id),
          expenseItems: state.expenseItems.filter((e) => e.tripId !== id),
        }))
      },

      addActivity: (activity) => {
        const id = uuid()
        set((state) => ({
          activities: [
            ...state.activities,
            { ...activity, id, createdAt: Date.now() },
          ],
        }))
        return id
      },
      updateActivity: (id, patch) => {
        set((state) => ({
          activities: state.activities.map((a) =>
            a.id === id ? { ...a, ...patch } : a,
          ),
        }))
      },
      deleteActivity: (id) => {
        set((state) => ({
          activities: state.activities
            .filter((a) => a.id !== id)
            .map((a) => (a.parentId === id ? { ...a, parentId: '' } : a)),
        }))
      },

      addDayPlanItem: (item) => {
        const id = uuid()
        set((state) => ({
          dayPlanItems: [
            ...state.dayPlanItems,
            { ...item, id, createdAt: Date.now() },
          ],
        }))
        return id
      },
      updateDayPlanItem: (id, patch) => {
        set((state) => ({
          dayPlanItems: state.dayPlanItems.map((d) =>
            d.id === id ? { ...d, ...patch } : d,
          ),
        }))
      },
      deleteDayPlanItem: (id) => {
        set((state) => ({
          dayPlanItems: state.dayPlanItems.filter((d) => d.id !== id),
        }))
      },

      setDayLocation: (tripId, date, pinId) => {
        set((state) => {
          const dayLocations = { ...state.dayLocations }
          const key = dayLocationKey(tripId, date)
          if (pinId) dayLocations[key] = pinId
          else delete dayLocations[key]
          return { dayLocations }
        })
      },

      addChecklistItem: (item) => {
        const id = uuid()
        set((state) => ({
          checklistItems: [
            ...state.checklistItems,
            { ...item, id, createdAt: Date.now() },
          ],
        }))
        return id
      },
      updateChecklistItem: (id, patch) => {
        set((state) => ({
          checklistItems: state.checklistItems.map((c) =>
            c.id === id ? { ...c, ...patch } : c,
          ),
        }))
      },
      deleteChecklistItem: (id) => {
        set((state) => ({
          checklistItems: state.checklistItems.filter((c) => c.id !== id),
        }))
      },

      addExpenseItem: (item) => {
        const id = uuid()
        set((state) => ({
          expenseItems: [
            ...state.expenseItems,
            { ...item, id, createdAt: Date.now() },
          ],
        }))
        return id
      },
      updateExpenseItem: (id, patch) => {
        set((state) => ({
          expenseItems: state.expenseItems.map((e) =>
            e.id === id ? { ...e, ...patch } : e,
          ),
        }))
      },
      deleteExpenseItem: (id) => {
        set((state) => ({
          expenseItems: state.expenseItems.filter((e) => e.id !== id),
        }))
      },
    }),
    {
      name: 'travel-journal-storage',
      version: 15,
      migrate: (persisted) => {
        const state = persisted as {
          pins?: Pin[]
          activities?: Activity[]
          wishes?: unknown
          trips?: Trip[]
          dayPlanItems?: (DayPlanItem & { pinId?: string; tripId?: string })[]
          tripStart?: string
          tripEnd?: string
          dayLocations?: Record<string, string>
          checklistItems?: (ChecklistItem & { kind?: ChecklistKind })[]
          expenseItems?: ExpenseItem[]
        }
        if (state.pins) {
          state.pins = state.pins.map((p) => ({
            ...p,
            kind: p.kind ?? 'destination',
            visitDate: p.visitDate ?? '',
            visitedWith: p.visitedWith ?? '',
            photos: p.photos ?? [],
          }))
        }
        if (state.activities) {
          state.activities = state.activities.map((a) => ({
            ...a,
            price: a.price ?? '',
            parentId: a.parentId ?? '',
            isCategory: a.isCategory ?? false,
            time: a.time ?? '',
            endTime: a.endTime ?? '',
            district: a.district ?? '',
            transportHub: a.transportHub ?? '',
            walkTime: a.walkTime ?? '',
            mustDo: a.mustDo ?? false,
          }))
        }
        // The Speculations & Wishes tab was replaced by day planning -
        // drop its old data rather than carrying it forward unused.
        delete state.wishes

        // Day planning used to be a single implicit trip (top-level
        // tripStart/tripEnd + unscoped dayPlanItems/dayLocations). Fold
        // that into a real Trip so existing schedules survive the move to
        // multiple trips, rather than vanishing behind a tripId they never had.
        const hadLegacyTrip =
          !state.trips &&
          ((state.dayPlanItems && state.dayPlanItems.length > 0) ||
            state.tripStart ||
            state.tripEnd)
        const legacyTripId = uuid()

        state.trips = state.trips ?? (hadLegacyTrip ? [{
          id: legacyTripId,
          name: 'My trip',
          destination: '',
          tripStart: state.tripStart ?? '',
          tripEnd: state.tripEnd ?? '',
          budget: 0,
          currency: '$',
          createdAt: Date.now(),
        }] : [])
        state.trips = state.trips.map((t) => ({
          ...t,
          budget: t.budget ?? 0,
          currency: t.currency ?? '$',
        }))

        state.dayPlanItems = (state.dayPlanItems ?? []).map((d) => {
          const { pinId: _pinId, ...rest } = d
          return {
            ...rest,
            tripId: d.tripId ?? legacyTripId,
            endTime: d.endTime ?? '',
            location: d.location ?? '',
            category: d.category ?? '',
            price: d.price ?? '',
          }
        })

        const oldDayLocations = state.dayLocations ?? {}
        const alreadyScoped = Object.keys(oldDayLocations).some((k) => k.includes('::'))
        state.dayLocations = alreadyScoped
          ? oldDayLocations
          : Object.fromEntries(
              Object.entries(oldDayLocations).map(([date, pinId]) => [
                dayLocationKey(legacyTripId, date),
                pinId,
              ]),
            )

        delete state.tripStart
        delete state.tripEnd
        // Existing checklist items predate the packing/pre-trip split -
        // they were all packing items, so default them there rather than
        // losing their kind and having them vanish from both tabs.
        state.checklistItems = (state.checklistItems ?? []).map((c) => ({
          ...c,
          kind: c.kind ?? 'packing',
        }))
        state.expenseItems = state.expenseItems ?? []
        return state
      },
    },
  ),
)
