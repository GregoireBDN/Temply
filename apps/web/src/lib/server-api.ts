/**
 * Address of the API seen from the web server, read when it runs: the same
 * image serves every environment. The browser never uses it, it calls `/api` on
 * the web address.
 */
export function serverApiUrl(): string {
  return process.env['API_URL'] || 'http://localhost:4000'
}
