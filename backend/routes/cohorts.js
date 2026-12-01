import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db/prisma.js'
import { parse, fail } from '../lib/http.js'
import { requireAuth, requireRole, requireCsrf } from '../middleware/session.js'
import { ROLES } from '../lib/rules.js'

const router = Router()
router.use(requireAuth, requireRole(ROLES.ADMIN, ROLES.SUPERVISOR))
router.get('/', async (req, res) => {
  res.json(await prisma.cohort.findMany({
    where: req.user.role === ROLES.SUPERVISOR ? { supervisorId: req.user.id } : {},
    include: {
      supervisor: { select: { id: true, fullName: true, email: true } },
      students: { include: { student: { select: { id: true, fullName: true, email: true } } } },
    }, orderBy: { createdAt: 'desc' }, take: 100,
  }))
})
router.post('/', requireRole(ROLES.ADMIN), requireCsrf, async (req, res) => {
  const b = parse(z.object({
    name: z.string().trim().min(2).max(100),
    semester: z.string().trim().min(2).max(100),
    supervisorId: z.string().uuid(),
  }), req.body)
  const supervisor = await prisma.user.findUnique({ where: { id: b.supervisorId } })
  if (!supervisor || supervisor.role !== ROLES.SUPERVISOR || !supervisor.isActive) fail(400, 'Choose an active academic supervisor')
  res.status(201).json(await prisma.cohort.create({ data: b }))
})
router.post('/:id/students', requireRole(ROLES.ADMIN), requireCsrf, async (req, res) => {
  const b = parse(z.object({ studentId: z.string().uuid() }), req.body)
  const [cohort, student] = await Promise.all([
    prisma.cohort.findUnique({ where: { id: req.params.id } }),
    prisma.user.findUnique({ where: { id: b.studentId } }),
  ])
  if (!cohort) fail(404, 'Cohort not found')
  if (!student || student.role !== ROLES.STUDENT || !student.isActive) fail(400, 'Choose an active student')
  // studentId is the primary key, so concurrent assignments cannot leave
  // the student with two current cohorts.
  const membership = await prisma.studentCohort.upsert({
    where: { studentId: b.studentId },
    update: { cohortId: cohort.id, assignedById: req.user.id, assignedAt: new Date() },
    create: { studentId: b.studentId, cohortId: cohort.id, assignedById: req.user.id },
  })
  res.status(200).json(membership)
})
export default router
