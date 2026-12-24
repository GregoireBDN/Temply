import { createFileRoute, redirect } from '@tanstack/react-router'
import { NoteList, readNoteSearch } from '#/components/notes'
import { getMe } from '#/lib/auth'
import { ROUTES } from '#/lib/routes'

export const Route = createFileRoute('/notes')({
  validateSearch: readNoteSearch,
  loader: async () => {
    if (!(await getMe())) throw redirect({ to: ROUTES.auth })
  },
  component: NotesPage,
})

function NotesPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <main className="flex-1">
      <NoteList
        search={search}
        onSearch={(next) =>
          void navigate({ search: next, replace: true, resetScroll: false })
        }
      />
    </main>
  )
}
