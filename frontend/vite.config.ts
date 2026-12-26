import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Sign-in with Google and Facebook does not work inside the apps: their scripts stay out of them
const withoutSocial = {
  name: 'app-without-social',
  transformIndexHtml: (html: string) => html.replace(/\s*<script[^>]*src="https:\/\/(accounts\.google\.com|connect\.facebook\.net)[^>]*><\/script>/g, ''),
}

// With viewport-fit=cover the page goes under the clock and the battery of the phone. Without it Android leaves that strip free
const belowTheClock = {
  name: 'app-below-the-clock',
  transformIndexHtml: (html: string) => html.replace(', viewport-fit=cover', ''),
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), ...(process.env.VITE_APP ? [withoutSocial, belowTheClock] : [])],
  define: { __IS_APP__: JSON.stringify(Boolean(process.env.VITE_APP)) },
  // Knowing it while bundling, what an app must not carry is really left out of it
  build: { rolldownOptions: { optimization: { inlineConst: { mode: 'all', pass: 3 } } } },
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:5000',
        ws: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
