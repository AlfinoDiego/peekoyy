import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import '@fontsource/bricolage-grotesque/800.css'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import '@fontsource/space-mono/700.css'
import App from './App.jsx'
import './style.css'

createRoot(document.getElementById('root')).render(
  <MotionConfig reducedMotion="user"><App /></MotionConfig>,
)
