import { registerDecorator } from 'class-validator'

/**
 * The push services of the browsers. The API calls no other address, so nobody
 * can make it reach a private one. A leading dot accepts the sub-domains.
 */
const PUSH_SERVICES = [
  // Chrome, Android, Brave, Opera, Samsung Internet
  'fcm.googleapis.com',
  // Safari, iPhone and iPad
  '.push.apple.com',
  // Firefox
  'updates.push.services.mozilla.com',
  // Edge
  '.notify.windows.com',
]

const MAX_LENGTH = 2048

export function isPushServiceUrl(value: unknown): boolean {
  if (typeof value !== 'string' || value.length > MAX_LENGTH) return false
  if (!URL.canParse(value)) return false
  const { protocol, username, password, port, hostname } = new URL(value)
  if (protocol !== 'https:' || username || password || port) return false
  return PUSH_SERVICES.some((service) =>
    service.startsWith('.') ? hostname.endsWith(service) : hostname === service,
  )
}

export const IsPushServiceUrl = () => (target: object, propertyName: string) =>
  registerDecorator({
    name: 'isPushServiceUrl',
    target: target.constructor,
    propertyName,
    options: { message: `${propertyName} must be the URL of a push service` },
    validator: { validate: isPushServiceUrl },
  })
