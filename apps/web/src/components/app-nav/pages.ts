import {
  CalendarCheckIcon,
  HouseIcon,
  ListTodoIcon,
  SettingsIcon,
} from 'lucide-react'
import { ROUTES } from '#/lib/routes'

/** The signed-in pages of the navigation: header on a computer, tabs on a phone. */
export const NAV_PAGES = [
  {
    to: ROUTES.home,
    label: 'Accueil',
    icon: HouseIcon,
    pages: [ROUTES.home],
  },
  {
    to: ROUTES.notes,
    label: 'Notes',
    icon: ListTodoIcon,
    pages: [ROUTES.notes],
  },
  {
    to: ROUTES.habits,
    label: 'Habitudes',
    icon: CalendarCheckIcon,
    pages: [ROUTES.habits],
  },
  {
    to: ROUTES.profile,
    label: 'Réglages',
    icon: SettingsIcon,
    pages: [ROUTES.profile, ROUTES.notifications],
  },
] as const

/** Whether the page belongs to this entry of the navigation. */
export function isInside(entry: (typeof NAV_PAGES)[number], pathname: string) {
  return (entry.pages as readonly string[]).includes(pathname)
}
