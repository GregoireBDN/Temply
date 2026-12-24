import { createFileRoute, redirect } from '@tanstack/react-router'
import { HabitBoard } from '#/components/habits'
import { getMe } from '#/lib/auth'
import { ROUTES } from '#/lib/routes'

export const Route = createFileRoute('/habits')({
  loader: async () => {
    if (!(await getMe())) throw redirect({ to: ROUTES.auth })
  },
  component: HabitBoard,
})
