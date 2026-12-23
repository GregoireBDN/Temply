/**
 * On Android, the link that ends a sign-in in the browser (`lib/browser.ts`) is
 * also offered to the router: it is not a screen.
 */
export function redirectSystemPath({ path }: { path: string }): string {
  return path.includes('signed-in?') ? '/' : path
}
