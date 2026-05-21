import { createContext, useContext, createSignal, onMount } from 'solid-js'
import type { Accessor, ParentProps, Setter } from 'solid-js'

import { verifySession } from '../api/services/auth.service'
import type { User } from '../types/user'

export interface AuthContextType {
  user: Accessor<User | undefined>
  setUser: Setter<User | undefined>
  isUserLoading: Accessor<boolean>
}

const AuthContext = createContext<AuthContextType>()

export function AuthProvider(props: ParentProps) {
  const [user, setUser] = createSignal<User>()
  const [isUserLoading, setIsUserLoading] = createSignal(true)

  async function fetchSession() {
    /**
     * Need try catch since you will need to handle the case where the fetch is a 500 or an error,
     * the setIsUserLoading will never be hit unless you have the finally there.
     */
    try {
      const data = await verifySession()
      if (data.authenticated) {
        setUser(data.user)
      }
    } finally {
      setIsUserLoading(false)
    }
  }

  onMount(() => {
    void fetchSession()
  })

  return (
    <AuthContext.Provider value={{ user, setUser, isUserLoading }}>
      {props.children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>')
  return ctx
}
