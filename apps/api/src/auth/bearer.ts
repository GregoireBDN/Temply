/** The token of an `Authorization: Bearer <token>` header, if there is one. */
export function bearerToken(header: string | undefined): string | undefined {
  return header?.match(/^Bearer ([^\s]+)$/i)?.[1]
}
