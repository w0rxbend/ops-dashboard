import { serve } from '@hono/node-server'
import { createApp } from './app.js'

const PORT = Number(process.env['PORT'] ?? 3001)

serve({ fetch: createApp().fetch, port: PORT }, ({ port }) => {
  console.log(`homelab-backend listening on http://localhost:${port}`)
})
