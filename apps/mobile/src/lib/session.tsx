import type { UserDto } from '@temply/api-client'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { AppState } from 'react-native'
import * as api from './api'
import { silencePhone } from './push'

type State =
  | { status: 'loading' | 'signed-out' | 'offline'; user: null }
  | { status: 'signed-in'; user: UserDto }

type Session = State & {
  signIn: typeof api.signIn
  /** With the code asked after the password. */
  finishSignIn: typeof api.finishSignIn
  signUp: (...args: Parameters<typeof api.signUp>) => Promise<api.SignInResult>
  /** The account every visitor shares, with nothing to type. */
  signInDemo: typeof api.signInDemo
  /** With the phone's own Apple or Google sheet. */
  signInWithIdentity: (
    ...args: Parameters<typeof api.signInWithIdentity>
  ) => Promise<api.SignInResult>
  /** With the code the phone's browser brought back. */
  finishInBrowser: typeof api.finishInBrowser
  signOut: () => Promise<void>
  /** Reads the user again, e.g. after a change or once back online. */
  reload: () => Promise<void>
}

const signedOut: State = { status: 'signed-out', user: null }

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading', user: null })

  const show = useCallback((user: Awaited<ReturnType<typeof api.loadUser>>) => {
    if (user === null) setState(signedOut)
    // Without network, whoever is already in stays in.
    else if (user === 'offline')
      setState((now) =>
        now.status === 'signed-in' ? now : { status: 'offline', user: null },
      )
    else setState({ status: 'signed-in', user })
  }, [])

  const reload = useCallback(async () => show(await api.loadUser()), [show])

  useEffect(() => {
    api.setSessionEndHandler(() => setState(signedOut))
    void api.loadUser().then(show)
  }, [show])

  // Back in the app, e.g. after the email's link was opened in the browser.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void reload()
    })
    return () => subscription.remove()
  }, [reload])

  const session = useMemo<Session>(() => {
    const enter = async <T extends { ok: boolean }>(attempt: Promise<T>) => {
      const result = await attempt
      if (result.ok) await reload()
      return result
    }
    return {
      ...state,
      reload,
      signIn: (body) => enter(api.signIn(body)),
      finishSignIn: (body) => enter(api.finishSignIn(body)),
      signUp: (body) => enter(api.signUp(body)),
      signInDemo: () => enter(api.signInDemo()),
      signInWithIdentity: (body) => enter(api.signInWithIdentity(body)),
      finishInBrowser: (body) => enter(api.finishInBrowser(body)),
      signOut: async () => {
        setState(signedOut)
        await silencePhone()
        await api.signOut()
      },
    }
  }, [state, reload])

  return <SessionContext value={session}>{children}</SessionContext>
}

export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession needs a SessionProvider')
  return session
}

/** The user of a screen shown only when signed in. */
export function useUser(): UserDto | null {
  return useSession().user
}
