import { createContext, useContext, createSignal, onSettled } from 'solid-js'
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
    try {
      const data = await verifySession()
      if (data.authenticated) {
        setUser(data.user)
      }
    } catch {
      setUser(undefined)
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
  return useContext(AuthContext)
}
