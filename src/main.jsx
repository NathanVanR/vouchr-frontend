import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import AuthProvider from './app/AuthProvider.jsx'
import Feedback from './app/Feedback.jsx'
import { Splash } from './components/ui.jsx'
import { queryClient } from './lib/api.js'
import UpdatePrompt from './components/UpdatePrompt.jsx'
import { isStaging } from './config.js'
import { StagingBanner } from './pages/Staging.jsx'
import { router } from './router.jsx'
import { reloadForNewVersion } from './lib/staleVersion.js'
import './styles/tokens.css'
import './styles/base.css'
import './styles/shell.css'
import './styles/pages.css'

// Vite fires this when a lazily loaded file (or its CSS) is gone after a deploy: reload once to get the new version.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) event.preventDefault()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Feedback>
          <RouterProvider router={router} fallbackElement={<Splash />} />
          <UpdatePrompt />
          {isStaging && <StagingBanner />}
        </Feedback>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
