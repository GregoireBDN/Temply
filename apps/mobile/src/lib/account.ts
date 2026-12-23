import {
  authControllerForgotPassword,
  authControllerResendVerification,
  authControllerResetPasswordWithCode,
  authControllerVerifyEmailWithCode,
} from '@temply/api-client'
import { failure } from './api'
import type { SignInResult } from './api'

/** The API's own minimum (`PasswordField`). */
export const PASSWORD_MIN = 8

const WRONG_CODE = {
  400: 'Ce code n’est pas le bon, ou il n’est plus valable.',
}

function done(
  res: { data?: unknown; response?: Response },
  own?: Record<number, string>,
): SignInResult {
  return res.data ? { ok: true } : failure(res.response?.status, own)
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
