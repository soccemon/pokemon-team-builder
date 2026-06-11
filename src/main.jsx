import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/globals.css' // global CSS variables, resets, and utility classes

// Mount the React app into the <div id="root"> in index.html.
// StrictMode renders components twice in development to surface side-effect bugs.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
