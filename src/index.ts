import 'dotenv/config'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { usersRouter } from './routes/users'
import { jobsRouter } from './routes/jobs'
import { matchsRouter } from './routes/matchs'
import { appointmentsRouter } from './routes/appointments'
import { schedulingRouter } from './routes/scheduling'
import { availabilitiesRouter } from './routes/availabilities'

const app = new Hono()

app.use('*', cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
}))

// Health check
app.get('/health', (c) => c.json({ status: 'ok' }))

// Routes
app.route('/api/users', usersRouter)
app.route('/api/jobs', jobsRouter)
app.route('/api/matchs', matchsRouter)
app.route('/api/appointments', appointmentsRouter)
app.route('/api/scheduling', schedulingRouter)
app.route('/api/availabilities', availabilitiesRouter)

const port = Number(process.env.PORT ?? 4000)
console.log(`Backend running on http://localhost:${port}`)

const server = serve({ fetch: app.fetch, port })

// Clean shutdown
function shutdown() {
  server.close()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
