import {
  authControllerForgotPassword,
  authControllerResendVerification,
  authControllerResetPasswordWithCode,
  authControllerVerifyEmailWithCode,
  confirmControllerSendCode,
  confirmControllerWithCode,
  confirmControllerWithPassword,
} from '@temply/api-client'
import { failure } from './api'
import type { SignInResult } from './api'

/** The API's own minimum (`PasswordField`). */
export const PASSWORD_MIN = 8

const WRONG_CODE = {
  400: 'Code incorrect ou expiré.',
}

function done(
  res: { response?: Response },
  own?: Record<number, string>,
): SignInResult {
  return res.response?.ok ? { ok: true } : failure(res.response?.status, own)
}

/** Sends a code to change the password, if this email has an account. */
export async function sendPasswordCode(email: string): Promise<SignInResult> {
  return done(await authControllerForgotPassword({ body: { email } }), {
    400: 'Cet email n’est pas valide.',
  })
}

export async function changePassword(body: {
  email: string
  code: string
  password: string
}): Promise<SignInResult> {
  return done(await authControllerResetPasswordWithCode({ body }), WRONG_CODE)
}

export async function confirmEmail(code: string): Promise<SignInResult> {
  return done(
    await authControllerVerifyEmailWithCode({ body: { code } }),
    WRONG_CODE,
  )
}

export async function sendConfirmationCode(): Promise<SignInResult> {
  return done(await authControllerResendVerification(), {
    400: 'Votre email est déjà confirmé.',
  })
}

/** Proves who is there before a sensitive action (`app/identity.tsx`). */
export async function proveWithPassword(
  password: string,
): Promise<SignInResult> {
  return done(await confirmControllerWithPassword({ body: { password } }), {
    400: 'Mot de passe incorrect.',
  })
}

export async function sendIdentityCode(): Promise<SignInResult> {
  return done(await confirmControllerSendCode())
}

export async function proveWithCode(code: string): Promise<SignInResult> {
  return done(await confirmControllerWithCode({ body: { code } }), WRONG_CODE)
}
