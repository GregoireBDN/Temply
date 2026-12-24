import { createFileRoute, redirect } from '@tanstack/react-router'
import { NoteList, readNoteSearch } from '#/components/notes'
import { ScreenTitle } from '#/components/ScreenTitle'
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
      <ScreenTitle>Notes</ScreenTitle>
      <div className="page-wrap px-4 py-2 sm:px-10 sm:py-4">
        <NoteList
          search={search}
          onSearch={(change) =>
            void navigate({
              search: (before) => ({ ...before, ...change }),
              replace: true,
              resetScroll: false,
            })
          }
        />
      </div>
    </main>
  )
}
