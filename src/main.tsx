import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import './index.css'

const rootEl = document.getElementById('root')
if (!rootEl) throw new Error('Root element not found')

// GitHub Pages initially serves this project under /HowAreYou/.
// Once the custom domain is active, routes start at the domain root.
const basename =
  window.location.hostname === 'bejoluc.github.io' ? '/HowAreYou' : '/'

createRoot(rootEl).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
