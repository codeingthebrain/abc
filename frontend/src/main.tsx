import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ThemeProvider } from 'next-themes'
import './index.css'
import './rich.css'
import App from './App.tsx'
import { Toaster } from '@/components/ui/sonner'
import { AmbientMesh } from '@/components/AmbientMesh'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider attribute="class" defaultTheme="light" storageKey="ids-theme">
      <BrowserRouter>
        <div className="min-h-screen transition-colors duration-300">
          <AmbientMesh />
          <App />
        </div>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </ThemeProvider>
  </StrictMode>,
)
