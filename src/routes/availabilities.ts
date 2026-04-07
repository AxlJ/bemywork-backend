import { Hono } from 'hono'
import { prisma } from '../db'

export const availabilitiesRouter = new Hono()

// GET /api/availabilities/:recruiterId?start=2026-04-07&end=2026-04-13
availabilitiesRouter.get('/:recruiterId', async (c) => {
  const recruiterId = c.req.param('recruiterId')
  const start = c.req.query('start')
  const end = c.req.query('end')

  const where: Record<string, unknown> = { recruiterId }
  if (start && end) {
    where.date = { gte: start, lte: end }
  }

  const availabilities = await prisma.recruiterAvailability.findMany({
    where,
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  })
  return c.json(availabilities)
})

// PUT /api/availabilities/:recruiterId — save slots for specific dates
availabilitiesRouter.put('/:recruiterId', async (c) => {
  const recruiterId = c.req.param('recruiterId')
  const { slots } = await c.req.json() as {
    slots: { date: string; startTime: string; endTime: string }[]
  }

  // Get unique dates being saved to clear only those days
  const dates = [...new Set(slots.map(s => s.date))]

  // Delete existing slots for those dates, then insert new ones
  await prisma.$transaction([
    ...dates.map(date =>
      prisma.recruiterAvailability.deleteMany({
        where: { recruiterId, date },
      })
    ),
    ...slots.map(slot =>
      prisma.recruiterAvailability.create({
        data: {
          recruiterId,
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime,
        },
      })
    ),
  ])

  const updated = await prisma.recruiterAvailability.findMany({
    where: { recruiterId },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  })
  return c.json(updated)
})
