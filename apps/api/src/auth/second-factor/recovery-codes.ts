import * as crypto from 'node:crypto'

const COUNT = 10
const LENGTH = 10
/** Without 0, 1, i, l and o: nothing to misread. */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'

const newCode = () =>
  Array.from(
    { length: LENGTH },
    () => ALPHABET[crypto.randomInt(ALPHABET.length)],
  ).join('')

/** `ABCDE-fghij` and `abcde fghij` are the same code. */
const normalise = (code: string) => code.toLowerCase().replace(/[^a-z0-9]/g, '')

/** A plain hash is enough: 31^10 codes cannot be tried one by one. */
export const hashRecoveryCode = (code: string): string =>
  crypto.createHash('sha256').update(normalise(code)).digest('hex')

/** A new set, written `xxxxx-xxxxx`. */
export function newRecoveryCodes(): string[] {
  const codes = new Set<string>()
  while (codes.size < COUNT) codes.add(newCode())
  return [...codes].map((code) => `${code.slice(0, 5)}-${code.slice(5)}`)
}
