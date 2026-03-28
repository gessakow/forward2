import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  clearSkipProfileBackfill,
  readUrlWantsOnboarding,
  setSkipProfileBackfill,
  shouldSkipProfileBackfill,
  stripOnboardingQueryParam,
} from '../lib/onboardingTest'
import { useAuth } from '../context/AuthContext'
import { MainTaskView } from './MainTaskView'
import { OnboardingBrainDump } from './onboarding/OnboardingBrainDump'

export function AuthenticatedApp() {
  const { session } = useAuth()
  const uid = session!.user.id
  const [ready, setReady] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  /** True when ?onboarding=true / ?onboarding=1, until flow completes or cleared. */
  const [forceOnboardingUi, setForceOnboardingUi] = useState(() =>
    readUrlWantsOnboarding(),
  )
  const [profileCompleted, setProfileCompleted] = useState(false)

  useEffect(() => {
    if (readUrlWantsOnboarding()) setSkipProfileBackfill()
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('onboarding_completed_at')
        .eq('user_id', uid)
        .maybeSingle()

      if (cancelled) return

      if (error) {
        setProfileError(error.message)
        setProfileCompleted(false)
        setReady(true)
        return
      }

      const { count: taskCount } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', uid)

      const skipBackfill = shouldSkipProfileBackfill()

      // Legacy: user has tasks but no profiles row at all (pre-migration). Skip when testing.
      if (
        !skipBackfill &&
        data === null &&
        (taskCount ?? 0) > 0
      ) {
        await supabase.from('profiles').upsert(
          {
            user_id: uid,
            onboarding_completed_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        )
      }

      const { data: row } = await supabase
        .from('profiles')
        .select('onboarding_completed_at')
        .eq('user_id', uid)
        .maybeSingle()

      if (cancelled) return

      setProfileError(null)
      setProfileCompleted(row?.onboarding_completed_at != null)
      setReady(true)
    })()
    return () => {
      cancelled = true
    }
  }, [uid])

  const needsOnboarding = forceOnboardingUi || !profileCompleted

  const handleOnboardingComplete = useCallback(() => {
    setForceOnboardingUi(false)
    setProfileCompleted(true)
    clearSkipProfileBackfill()
    stripOnboardingQueryParam()
  }, [])

  const openTestOnboarding = useCallback(async () => {
    setSkipProfileBackfill()
    await supabase.from('profiles').upsert(
      {
        user_id: uid,
        onboarding_completed_at: null,
      },
      { onConflict: 'user_id' },
    )
    setProfileCompleted(false)
    setForceOnboardingUi(true)
  }, [uid])

  if (!ready) {
    return (
      <div
        className="flex h-full items-center justify-center text-sm"
        style={{ color: '#4A4540' }}
      >
        Loading…
      </div>
    )
  }

  if (profileError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-sm">
        <p style={{ color: '#C07070' }}>Could not load your profile.</p>
        <p style={{ color: '#B8B0A8' }}>{profileError}</p>
        <p style={{ color: '#4A4540' }}>
          Apply migration <code className="text-xs">002_profiles.sql</code> in Supabase if
          you have not yet.
        </p>
      </div>
    )
  }

  if (needsOnboarding) {
    return (
      <div
        className="relative flex h-full min-h-0 flex-1 flex-col"
        id="forward-shell"
      >
        <OnboardingBrainDump userId={uid} onComplete={handleOnboardingComplete} />
      </div>
    )
  }

  return (
    <div
      className="relative flex h-full min-h-0 flex-1 flex-col"
      id="forward-shell"
    >
      <MainTaskView onTestOpenOnboarding={openTestOnboarding} />
    </div>
  )
}
