import { Hono } from 'hono'
import { prisma } from '../db'

export const schedulingRouter = new Hono()

// GET /api/scheduling/status/:userId — check if calendar connected
schedulingRouter.get('/status/:userId', async (c) => {
  const id = c.req.param('userId')
  const user = await prisma.user.findUnique({
    where: { id },
    select: { googleCalendarConnected: true },
  })
  return c.json({ connected: user?.googleCalendarConnected ?? false })
})

// PATCH /api/scheduling/calendar/:userId — store calendar tokens
schedulingRouter.patch('/calendar/:userId', async (c) => {
  const id = c.req.param('userId')
  const body = await c.req.json()
  await prisma.user.update({
    where: { id },
    data: {
      googleCalendarRefreshToken: body.refreshToken,
      googleCalendarConnected: body.connected,
      googleCalendarEmail: body.email,
    },
  })
  return c.json({ success: true })
})

// GET /api/scheduling/recruiter/:recruiterId — get recruiter calendar info
schedulingRouter.get('/recruiter/:recruiterId', async (c) => {
  const id = c.req.param('recruiterId')
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      googleCalendarRefreshToken: true,
      googleCalendarConnected: true,
      googleCalendarEmail: true,
    },
  })
  if (!user) return c.json({ error: 'User not found' }, 404)
  return c.json(user)
})
