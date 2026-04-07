import { Hono } from 'hono'
import { prisma } from '../db'

export const matchsRouter = new Hono()

// GET /api/matchs?aspirantId=xxx
matchsRouter.get('/', async (c) => {
  const aspirantId = c.req.query('aspirantId')
  const jobId = c.req.query('jobId')
  const where: Record<string, unknown> = {}
  if (aspirantId) where.aspirantId = aspirantId
  if (jobId) where.jobId = jobId

  const matches = await prisma.match.findMany({
    where,
    include: {
      job: { include: { languages: true, skills: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  return c.json(matches)
})

// POST /api/matchs
matchsRouter.post('/', async (c) => {
  const { aspirantId, jobId } = await c.req.json()
  const match = await prisma.match.create({
    data: { aspirantId, jobId },
  })
  return c.json(match, 201)
})
