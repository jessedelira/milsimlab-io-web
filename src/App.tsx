import type { RouteSectionProps } from '@solidjs/router'

import { AuthProvider } from './contexts/auth-context'
import { Router } from './router'

/**
 * Root layout for the router: the auth context has to wrap every route, so it
 * lives here rather than above the router instance (Router 2 wants to be the
 * top-level provider).
 */
function RootLayout(props: RouteSectionProps) {
  return <AuthProvider>{props.children}</AuthProvider>
}

export function App() {
  return <Router>{(props) => <RootLayout {...props} />}</Router>
}
