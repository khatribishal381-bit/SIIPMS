import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db/prisma.js'
import { parse } from '../lib/http.js'
import { requireAuth, requireRole, requireCsrf } from '../middleware/session.js'
import { ROLES } from '../lib/rules.js'

const router = Router()
router.use(requireAuth, requireRole(ROLES.ADMIN))
router.get('/', async (_req, res) => {
  res.json(await prisma.organization.findMany({
    select: { id: true, name: true, industry: true, contactEmail: true },
    orderBy: { name: 'asc' }, take: 200,
  }))
})
router.post('/', requireCsrf, async (req, res) => {
  const b = parse(z.object({
    name: z.string().trim().min(2).max(150),
    industry: z.string().trim().max(100).optional(),
    contactEmail: z.string().email().optional(),
  }), req.body)
  res.status(201).json(await prisma.organization.create({ data: b }))
})
export default router
