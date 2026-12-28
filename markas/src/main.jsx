import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import '@fontsource/bricolage-grotesque/800.css'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import '@fontsource/space-mono/700.css'
import {lazy,Suspense} from 'react'
const shop=location.pathname==='/auth/callback'||new URLSearchParams(location.search).has('miles')
const App=lazy(()=>shop?import('./Miles.jsx'):import('./App.jsx'))
import './style.css'

createRoot(document.getElementById('root')).render(
  <MotionConfig reducedMotion="user"><Suspense fallback="Memuat…"><App /></Suspense></MotionConfig>,
)

