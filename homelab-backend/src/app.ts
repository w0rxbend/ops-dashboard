import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'

export function createApp() {
  const app = new Hono()

  app.use('*', logger())
  app.use('*', cors())

  app.get('/', (c) => c.json({
    service: 'homelab-backend',
    version:  '0.0.1',
    status:  'ok',
  }))

  app.get('/health', (c) => c.json({
    status:    'healthy',
    timestamp: new Date().toISOString(),
  }))

  return app
}
