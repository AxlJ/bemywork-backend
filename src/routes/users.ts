import { Hono } from 'hono'
import { prisma } from '../db'

const userIncludes = {
  languages: true,
  skills: true,
  experiences: true,
  organization: true,
} as const

export const usersRouter = new Hono()

// GET /api/users/:id
usersRouter.get('/:id', async (c) => {
  const id = c.req.param('id')
  const user = await prisma.user.findUnique({
    where: { id },
    include: userIncludes,
  })
  if (!user) return c.json({ error: 'User not found' }, 404)
  return c.json(user)
})

// GET /api/users/by-email/:email
usersRouter.get('/by-email/:email', async (c) => {
  const email = c.req.param('email')
  const user = await prisma.user.findUnique({
    where: { email },
    include: userIncludes,
  })
  if (!user) return c.json(null)
  return c.json(user)
})

// POST /api/users
usersRouter.post('/', async (c) => {
  const body = await c.req.json()
  const user = await prisma.user.create({
    data: body,
    include: userIncludes,
  })
  return c.json(user, 201)
})

// PATCH /api/users/:id
usersRouter.patch('/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()
  const user = await prisma.user.update({
    where: { id },
    data: body,
    include: userIncludes,
  })
  return c.json(user)
})

// --- User Skills ---

// GET /api/users/:id/skills
usersRouter.get('/:id/skills', async (c) => {
  const userId = c.req.param('id')
  const skills = await prisma.userSkill.findMany({ where: { userId } })
  return c.json(skills)
})

// POST /api/users/:id/skills
usersRouter.post('/:id/skills', async (c) => {
  const userId = c.req.param('id')
  const body = await c.req.json()
  const skill = await prisma.userSkill.create({
    data: { ...body, userId },
  })
  return c.json(skill, 201)
})

// DELETE /api/users/skills/:skillId
usersRouter.delete('/skills/:skillId', async (c) => {
  const id = c.req.param('skillId')
  await prisma.userSkill.delete({ where: { id } })
  return c.json({ success: true })
})

// --- User Experiences ---

// GET /api/users/:id/experiences
usersRouter.get('/:id/experiences', async (c) => {
  const userId = c.req.param('id')
  const experiences = await prisma.userExperience.findMany({ where: { userId } })
  return c.json(experiences)
})

// POST /api/users/:id/experiences
usersRouter.post('/:id/experiences', async (c) => {
  const userId = c.req.param('id')
  const body = await c.req.json()
  const exp = await prisma.userExperience.create({
    data: { ...body, userId },
  })
  return c.json(exp, 201)
})

// PATCH /api/users/experiences/:expId
usersRouter.patch('/experiences/:expId', async (c) => {
  const id = c.req.param('expId')
  const body = await c.req.json()
  const exp = await prisma.userExperience.update({
    where: { id },
    data: body,
  })
  return c.json(exp)
})

// DELETE /api/users/experiences/:expId
usersRouter.delete('/experiences/:expId', async (c) => {
  const id = c.req.param('expId')
  await prisma.userExperience.delete({ where: { id } })
  return c.json({ success: true })
})
