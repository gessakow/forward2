import { AuthProvider, useAuth } from './context/AuthContext'
import { SignIn } from './components/SignIn'
import { AuthenticatedApp } from './components/AuthenticatedApp'

function Gate() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <div
        className="flex h-full items-center justify-center text-sm"
        style={{ color: '#4A4540' }}
      >
        Loading…
      </div>
    )
  }

  if (!session) {
    return <SignIn />
  }

  return <AuthenticatedApp />
}

export default function App() {
  return (
    <AuthProvider>
      <div className="flex h-full min-h-0 flex-col">
        <Gate />
      </div>
    </AuthProvider>
  )
}
