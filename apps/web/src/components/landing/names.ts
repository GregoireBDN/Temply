/** Shown before the visitor types their own. */
export const FIRST_NAME = 'Carnet'

/** Keeps what `pnpm create-app` accepts in a name. */
export const cleanName = (typed: string) =>
  typed
    .replaceAll("'", '’')
    .replace(/[^\p{Script=Latin}\d ’-]/gu, '')
    .replace(/^[^\p{Script=Latin}]+/u, '')

/** As `slugify` of scripts/create-app/rules.mjs. */
const slugify = (name: string) =>
  name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Where `pnpm create-app` writes the name, and how. */
export function renamed(name: string) {
  const slug = slugify(name)
  return [
    { place: 'Sur l’écran d’accueil du téléphone', value: name },
    {
      place: 'Sur les stores',
      value: `com.example.${slug.replaceAll('-', '')}`,
    },
    { place: 'Dans l’en-tête du site et des emails', value: name },
    { place: 'Dans le code', value: `@${slug}/ui` },
    { place: 'Dans la base de données', value: slug.replaceAll('-', '_') },
  ]
}
