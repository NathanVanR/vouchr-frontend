import { createBrowserRouter, Navigate } from 'react-router-dom'
import RouteError from './components/RouteError.jsx'
import { startDemoMode } from './lib/demo.js'

// Every page is loaded on demand, so the first screen only downloads what it needs.
const page = (path, load, more) => ({ path, lazy: async () => ({ Component: (await load()).default }), ...more })

/** Starts the demo with a full page load, which keeps it apart from a real login. */
function demo() {
  startDemoMode()
  window.location.replace('/app/projects')
  return null
}

export const router = createBrowserRouter([
  {
    // a screen that fails to load or crashes lands on RouteError, not React Router's developer page
    errorElement: <RouteError />,
    children: [
      page('/', () => import('./pages/Landing.jsx')),
      page('/login', () => import('./pages/Login.jsx')),
      page('/register', () => import('./pages/Register.jsx')),
      page('/auth/callback', () => import('./pages/AuthCallback.jsx')),
      page('/privacy', () => import('./pages/legal/Privacy.jsx')),
      page('/terms', () => import('./pages/legal/Terms.jsx')),
      page('/register-org', () => import('./pages/RegisterOrg.jsx')),
      { path: '/demo', loader: demo },
      page('/app', () => import('./components/AppShell.jsx'), {
        children: [
          { index: true, element: <Navigate to="projects" replace /> },
          page('projects', () => import('./pages/projects/Projects.jsx')),
          page('projects/:id', () => import('./pages/projects/ProjectDetail.jsx')),
          page('people', () => import('./pages/people/People.jsx')),
          page('families', () => import('./pages/families/Families.jsx')),
          page('partners', () => import('./pages/partners/Partners.jsx')),
          page('account', () => import('./pages/account/Account.jsx')),
          page('area', () => import('./pages/area/Area.jsx')),
          page('team', () => import('./pages/admin/Team.jsx')),
          page('platform', () => import('./pages/admin/Platform.jsx')),
        ],
      }),
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
