import { SkeletonList } from '@temply/ui'

/** Takes the place of a page whose data is slow to come. */
export function PagePending() {
  return (
    <main className="page-wrap px-4 py-10">
      <SkeletonList rows={5} label="Chargement de la page" />
    </main>
  )
}
