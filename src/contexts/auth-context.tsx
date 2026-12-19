import { createContext, createSignal, onSettled, useContext } from 'solid-js'
import type { Accessor, ParentProps, Setter } from 'solid-js'

import { verifySession } from '../api/services/auth.service'
import type { User } from '../types/user'

export interface AuthContextType {
  user: Accessor<User | undefined>
  setUser: Setter<User | undefined>
  isUserLoading: Accessor<boolean>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider(props: ParentProps) {
  const [user, setUser] = createSignal<User>()
  const [isUserLoading, setIsUserLoading] = createSignal(true)

  async function fetchSession() {
    /**
     * Need try catch since you will need to handle the case where the fetch is a 500 or an error,
     * the setIsUserLoading will never be hit unless you have the finally there.
     *
     * A 401 (nobody signed in yet) is the normal signed-out path, so it must
     * not surface as an unhandled rejection.
     */
    try {
      const data = await verifySession()
      if (data.authenticated) {
        setUser(data.user)
      }
    } catch (err) {
      console.debug('[auth] no active session', err)
    } finally {
      setIsUserLoading(false)
    }
  }

  onSettled(() => {
    void fetchSession()
  })

  return (
    <AuthContext value={{ user, setUser, isUserLoading }}>
      {props.children}
    </AuthContext>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>')
  return ctx
}
