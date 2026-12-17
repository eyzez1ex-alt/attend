export const MODERATOR_OWNER_EMAIL = 'yusufgibrel3@gmail.com'

/** UI affordance only; the API must enforce this policy from an authenticated identity. */
export function canGrantModeratorAccess(authenticatedEmail: string | null | undefined, role?: import('../types').SystemRole | null): boolean {
  return authenticatedEmail?.trim().toLocaleLowerCase() === MODERATOR_OWNER_EMAIL || role === 'manager'
}

export function canDownloadModeratorReports(role: import('../types').SystemRole | null | undefined): boolean {
  return role === 'owner' || role === 'moderator'
}
