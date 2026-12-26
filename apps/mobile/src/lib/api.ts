import {
  authControllerMe,
  client,
  installConfirmation,
  demoControllerStatus,
  installSessionRefresh,
  nativeAuthControllerHandoff,
  nativeAuthControllerLogin,
  nativeAuthControllerLogout,
  nativeAuthControllerRefresh,
  nativeAuthControllerRegister,
  nativeAuthControllerSecondStep,
  nativeDemoControllerSignIn,
  nativeOAuthControllerSignIn,
  oAuthControllerProviders,
} from '@temply/api-client'
import type {
  LoginDto,
  HandoffDto,
  NativeIdentityDto,
  OAuthProvidersDto,
  RegisterDto,
  SecondStepDto,
  SessionTokensDto,
  UserDto,
} from '@temply/api-client'
import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { checkIdentity } from './identity-check'
import * as tokens from './session-tokens'

const API_PORT = 4000

/** In development, the API runs on the computer that serves the app. */
function developmentUrl(): string {
  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost'
  return `http://${host}:${API_PORT}`
}

const baseUrl = process.env.EXPO_PUBLIC_API_URL || developmentUrl()

const HTTP_BAD_REQUEST = 400
const HTTP_UNAUTHORIZED = 401
const HTTP_CONFLICT = 409
const HTTP_TOO_MANY = 429

let onSessionEnd: () => void = () => undefined

/** Called when the server says the session is over (never on a network failure). */
export function setSessionEndHandler(handler: () => void): void {
  onSessionEnd = handler
}

function authorize(request: Request): Request {
  const token = tokens.accessToken()
  if (token) request.headers.set('Authorization', `Bearer ${token}`)
  return request
}

async function renew(): Promise<boolean> {
  const refreshToken = tokens.refreshToken()
  if (!refreshToken) return false
  const { data, response } = await nativeAuthControllerRefresh({
    body: { refreshToken },
  })
  if (data) {
    tokens.save(data)
    return true
  }
  if (response?.status === HTTP_UNAUTHORIZED) {
    tokens.clear()
    onSessionEnd()
  }
  return false
}

/** Names this phone in the list of devices. */
function platform(): string {
  if (Platform.OS === 'ios') return Platform.isPad ? 'ipados' : 'ios'
  return Platform.OS
}

// No cookie: the session is the token of the keychain.
client.setConfig({
  baseUrl,
  credentials: 'omit',
  headers: { 'x-app-platform': platform() },
})
client.interceptors.request.use(authorize)
installSessionRefresh(client, { renew, prepareReplay: authorize })
installConfirmation(client, checkIdentity, { prepareReplay: authorize })

export type BrowserWay = OAuthProvidersDto['web'][number] | 'passkey'

export type SignInResult = { ok: true } | { ok: false; message: string }

/** What to tell the person; `own` words a refusal that means something else here. */
export function failure(
  status: number | undefined,
  own: Record<number, string> = {},
): SignInResult {
  const messages: Record<number, string> = {
    [HTTP_UNAUTHORIZED]: 'Email ou mot de passe incorrect.',
    [HTTP_CONFLICT]: 'Un compte existe déjà avec cet email.',
    [HTTP_TOO_MANY]: 'Trop d’essais. Réessayez plus tard.',
    ...own,
  }
  const fallback = status
    ? 'Une erreur est survenue. Réessayez.'
    : 'Impossible de joindre le serveur. Vérifiez votre connexion.'
  return { ok: false, message: (status && messages[status]) || fallback }
}

function open(
  res: { data?: SessionTokensDto; response?: Response },
  own?: Record<number, string>,
): SignInResult {
  if (!res.data) return failure(res.response?.status, own)
  tokens.save(res.data)
  return { ok: true }
}

/** `challenge`: the password is right, `finishSignIn` needs a code too. */
export async function signIn(
  body: LoginDto,
): Promise<SignInResult | { ok: false; challenge: string }> {
  const { data, response } = await nativeAuthControllerLogin({ body })
  if (data?.challenge) return { ok: false, challenge: data.challenge }
  return open(
    { data: data?.session, response },
    // A password too short to be anybody's is refused before it is compared.
    { [HTTP_BAD_REQUEST]: 'Email ou mot de passe incorrect.' },
  )
}

export async function finishSignIn(body: SecondStepDto): Promise<SignInResult> {
  return open(await nativeAuthControllerSecondStep({ body }), {
    [HTTP_BAD_REQUEST]: 'Code incorrect.',
    [HTTP_UNAUTHORIZED]: 'Trop de temps a passé. Reconnectez-vous.',
  })
}

export async function signUp(body: RegisterDto): Promise<SignInResult> {
  return open(await nativeAuthControllerRegister({ body }))
}

/** Whether this server offers the account every visitor shares. */
export async function demoAvailable(): Promise<boolean> {
  const { data } = await demoControllerStatus()
  return data?.available ?? false
}

export async function signInDemo(): Promise<SignInResult> {
  return open(await nativeDemoControllerSignIn())
}

/** The ways to sign in without a password that this server accepts. */
export async function otherWays(): Promise<OAuthProvidersDto> {
  const { data } = await oAuthControllerProviders()
  return data ?? { web: [], native: [], passkey: false }
}

/** The page the phone's browser opens to sign in for the app (`browser.ts`). */
export function browserPage(way: BrowserWay, challenge: string): string {
  const page = way === 'passkey' ? '/app-passkey' : `/api/auth/${way}`
  return `${baseUrl}${page}?app=${challenge}`
}

/** The settings of the site, for what only a web page can do. */
export const SITE_SETTINGS = `${baseUrl}/profile`

/** With the code the browser brought back. */
export async function finishInBrowser(body: HandoffDto): Promise<SignInResult> {
  return open(await nativeAuthControllerHandoff({ body }), {
    [HTTP_UNAUTHORIZED]: 'Connexion impossible. Réessayez.',
  })
}

/** With what the phone's own Apple or Google sheet answered. */
export async function signInWithIdentity(
  body: NativeIdentityDto,
): Promise<SignInResult> {
  const res = await nativeOAuthControllerSignIn({ body })
  return open(res, {
    [HTTP_UNAUTHORIZED]: 'Connexion impossible. Réessayez.',
    [HTTP_CONFLICT]: 'Vous avez déjà un compte. Entrez votre mot de passe.',
  })
}

/** Signs out here at once; the server is told when it can be reached. */
export async function signOut(): Promise<void> {
  const refreshToken = tokens.refreshToken()
  tokens.clear()
  if (refreshToken) await nativeAuthControllerLogout({ body: { refreshToken } })
}

/** The signed-in user; `null` without a session, `'offline'` without an answer. */
export async function loadUser(): Promise<UserDto | null | 'offline'> {
  if (!tokens.refreshToken()) return null
  const { data } = await authControllerMe()
  if (data) return data
  return tokens.refreshToken() ? 'offline' : null
}
