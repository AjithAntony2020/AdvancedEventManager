import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

interface AuthUser {
  id: string
  name: string
  email: string
}

interface AuthContextValue {
  user: AuthUser | null
  signInDemo: () => void
  signOut: () => void
}

const DEMO_USER: AuthUser = {
  id: 'user1',
  name: 'John Doe',
  email: 'john@example.com',
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(DEMO_USER)

  const value = useMemo(
    () => ({
      user,
      signInDemo: () => setUser(DEMO_USER),
      signOut: () => setUser(null),
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
