import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { ThemeProvider } from '@/components/theme-provider'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/sonner'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider defaultTheme="light" storageKey="pydahsoft_theme">
      <TooltipProvider>
        <HashRouter>
          <App />
          <Toaster position="bottom-right" />
        </HashRouter>
      </TooltipProvider>
    </ThemeProvider>
  </StrictMode>,
)
