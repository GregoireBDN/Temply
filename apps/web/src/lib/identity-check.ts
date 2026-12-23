type Ask = () => Promise<boolean>

let ask: Ask = () => Promise.resolve(false)

/** `IdentityDialog` answers here; without it, nobody can confirm. */
export function setIdentityCheck(handler: Ask): void {
  ask = handler
}

/** « Is it still you? »: false when the person gives up. */
export const checkIdentity: Ask = () => ask()
