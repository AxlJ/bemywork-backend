import { Hono } from 'hono'
import { prisma } from '../db'

export const appointmentsRouter = new Hono()

// GET /api/appointments?aspirantId=xxx or ?recruiterId=xxx
appointmentsRouter.get('/', async (c) => {
  const aspirantId = c.req.query('aspirantId')
  const recruiterId = c.req.query('recruiterId')
  const where: Record<string, unknown> = {}
  if (aspirantId) where.aspirantId = aspirantId
  if (recruiterId) where.recruiterId = recruiterId

  const appointments = await prisma.appointment.findMany({
    where,
    orderBy: { startTime: 'desc' },
  })
  return c.json(appointments)
})

// GET /api/appointments/:id
appointmentsRouter.get('/:id', async (c) => {
  const id = c.req.param('id')
  const appointment = await prisma.appointment.findUnique({ where: { id } })
  if (!appointment) return c.json({ error: 'Appointment not found' }, 404)
  return c.json(appointment)
})

// POST /api/appointments
appointmentsRouter.post('/', async (c) => {
  const body = await c.req.json()
  const appointment = await prisma.appointment.create({ data: body })
  return c.json(appointment, 201)
})

// PATCH /api/appointments/:id
appointmentsRouter.patch('/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()
  const appointment = await prisma.appointment.update({
    where: { id },
    data: body,
  })
  return c.json(appointment)
})
