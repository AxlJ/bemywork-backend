import { Hono } from 'hono'
import { prisma } from '../db'

const jobIncludes = {
  languages: true,
  skills: true,
} as const

export const jobsRouter = new Hono()

// GET /api/jobs?ownerId=xxx
jobsRouter.get('/', async (c) => {
  const ownerId = c.req.query('ownerId')
  const state = c.req.query('state')
  const where: Record<string, unknown> = {}
  if (ownerId) where.ownerId = ownerId
  if (state) where.state = state
  const jobs = await prisma.job.findMany({
    where,
    include: jobIncludes,
    orderBy: { createdAt: 'desc' },
  })
  return c.json(jobs)
})

// GET /api/jobs/:id
jobsRouter.get('/:id', async (c) => {
  const id = c.req.param('id')
  const job = await prisma.job.findUnique({
    where: { id },
    include: jobIncludes,
  })
  if (!job) return c.json({ error: 'Job not found' }, 404)
  return c.json(job)
})

// POST /api/jobs
jobsRouter.post('/', async (c) => {
  const body = await c.req.json()
  const job = await prisma.job.create({
    data: body,
    include: jobIncludes,
  })
  return c.json(job, 201)
})

// PATCH /api/jobs/:id
jobsRouter.patch('/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()
  const job = await prisma.job.update({
    where: { id },
    data: body,
    include: jobIncludes,
  })
  return c.json(job)
})

// DELETE /api/jobs/:id
jobsRouter.delete('/:id', async (c) => {
  const id = c.req.param('id')
  await prisma.job.delete({ where: { id } })
  return c.json({ success: true })
})

// --- Job Skills ---

// GET /api/jobs/:id/skills
jobsRouter.get('/:id/skills', async (c) => {
  const jobId = c.req.param('id')
  const skills = await prisma.jobSkill.findMany({ where: { jobId } })
  return c.json(skills)
})

// POST /api/jobs/:id/skills
jobsRouter.post('/:id/skills', async (c) => {
  const jobId = c.req.param('id')
  const body = await c.req.json()
  const skill = await prisma.jobSkill.create({
    data: { ...body, jobId },
  })
  return c.json(skill, 201)
})

// DELETE /api/jobs/skills/:skillId
jobsRouter.delete('/skills/:skillId', async (c) => {
  const id = c.req.param('skillId')
  await prisma.jobSkill.delete({ where: { id } })
  return c.json({ success: true })
})
