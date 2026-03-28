/** While set, legacy “has tasks but no profile row” backfill will not run (testing). */
export const SKIP_PROFILE_BACKFILL_KEY = 'forward_skip_profile_backfill'

export function readUrlWantsOnboarding(): boolean {
  const v = new URLSearchParams(window.location.search).get('onboarding')
  return v === 'true' || v === '1'
}

export function setSkipProfileBackfill(): void {
  try {
    sessionStorage.setItem(SKIP_PROFILE_BACKFILL_KEY, '1')
  } catch {
    /* private mode */
  }
}

export function clearSkipProfileBackfill(): void {
  try {
    sessionStorage.removeItem(SKIP_PROFILE_BACKFILL_KEY)
  } catch {
    /* ignore */
  }
}

export function shouldSkipProfileBackfill(): boolean {
  try {
    return sessionStorage.getItem(SKIP_PROFILE_BACKFILL_KEY) === '1'
  } catch {
    return false
  }
}

export function stripOnboardingQueryParam(): void {
  try {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('onboarding')) return
    url.searchParams.delete('onboarding')
    const q = url.searchParams.toString()
    const path = url.pathname + (q ? `?${q}` : '') + url.hash
    window.history.replaceState({}, '', path)
  } catch {
    /* ignore */
  }
}
