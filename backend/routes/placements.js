import { Router } from 'express'
import { prisma } from '../db/prisma.js'
import { fail } from '../lib/http.js'
import { requireAuth, requireRole, requireCsrf } from '../middleware/session.js'
import { ROLES, calculatePlacementProgress } from '../lib/rules.js'

const router = Router()
router.use(requireAuth)
router.get('/', async (req, res) => {
  const role = req.user.role
  const where = role === ROLES.ADMIN ? {} : role === ROLES.MENTOR
    ? { mentorId: req.user.id } : role === ROLES.SUPERVISOR
      ? { supervisorId: req.user.id } : { application: { studentId: req.user.id } }
  const items = await prisma.placement.findMany({ where, include: {
    application: { include: { opportunity: { include: { organization: { select: { id: true, name: true } } } }, student: { select: { id: true, fullName: true } } } },
    mentor: { select: { id: true, fullName: true } },
    supervisor: { select: { id: true, fullName: true } },
    logs: { where: { status: 'APPROVED' }, select: { hours: true } },
  }, take: 100 })
  res.json(items.map(({ logs, ...placement }) => ({
    ...placement,
    ...calculatePlacementProgress({
      startDate: placement.startDate,
      endDate: placement.endDate,
      requiredHours: placement.requiredHours,
      approvedHours: logs.reduce((sum, item) => sum + item.hours, 0),
    }),
  })))
})
// The legacy manual allocation flow is deliberately retired: acceptance now
// creates the placement atomically from opportunity and cohort information.
router.post('/', requireRole(ROLES.ADMIN), requireCsrf, (_req, _res) => {
  fail(410, 'Manual placement allocation is retired. Accept an offered application to create its placement automatically.')
})
export default router
