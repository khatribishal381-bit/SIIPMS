import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db/prisma.js'
import { parse, fail } from '../lib/http.js'
import { requireAuth, requireRole, requireCsrf } from '../middleware/session.js'
import { ROLES, publishedOpportunityIssue } from '../lib/rules.js'

const router = Router()
router.use(requireAuth)
const opportunityInput = z.object({
  title: z.string().trim().min(4).max(150),
  description: z.string().trim().min(10),
  organizationName: z.string().trim().min(2).max(150),
  type: z.string().trim().max(40).default('INTERNSHIP'),
  discipline: z.string().trim().max(80).optional(),
  location: z.string().trim().max(100).optional(),
  durationWeeks: z.number().int().positive().optional(),
  totalHours: z.number().int().min(1).max(10000).nullable().optional(),
  closingDate: z.string().datetime().nullable().optional(),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
  mentorId: z.string().uuid().nullable().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
})
const isoDate = (value) => value ? new Date(value) : null
const mentorSummary = { select: { id: true, fullName: true, email: true, organizationId: true } }

router.get('/', async (req, res) => {
  const isAdmin = req.user.role === ROLES.ADMIN
  const search = String(req.query.search || '').trim().slice(0, 100)
  const data = await prisma.opportunity.findMany({
    where: {
      ...(isAdmin ? {} : { status: 'PUBLISHED' }),
      ...(search ? { OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { organization: { name: { contains: search, mode: 'insensitive' } } },
      ] } : {}),
    },
    include: { organization: { select: { id: true, name: true } }, mentor: mentorSummary },
    orderBy: { createdAt: 'desc' }, take: 100,
  })
  res.json(data)
})
async function publishedError(candidate) {
  const mentor = candidate.mentorId ? await prisma.user.findUnique({ where: { id: candidate.mentorId } }) : null
  return publishedOpportunityIssue(candidate, mentor)
}
router.post('/', requireRole(ROLES.ADMIN), requireCsrf, async (req, res) => {
  const b = parse(opportunityInput, req.body)
  const org = await prisma.organization.upsert({
    where: { name: b.organizationName }, update: {}, create: { name: b.organizationName },
  })
  if (b.status === 'PUBLISHED') {
    const error = await publishedError({ ...b, organizationId: org.id })
    if (error) fail(400, error)
  }
  const item = await prisma.opportunity.create({ data: {
    title: b.title, description: b.description, type: b.type, discipline: b.discipline,
    location: b.location, durationWeeks: b.durationWeeks, totalHours: b.totalHours ?? null,
    closingDate: isoDate(b.closingDate), startDate: isoDate(b.startDate), endDate: isoDate(b.endDate),
    mentorId: b.mentorId ?? null,
    status: b.status, createdById: req.user.id, organizationId: org.id,
  }, include: { organization: { select: { id: true, name: true } }, mentor: mentorSummary } })
  res.status(201).json(item)
})
router.patch('/:id', requireRole(ROLES.ADMIN), requireCsrf, async (req, res) => {
  const b = parse(opportunityInput.partial(), req.body)
  const old = await prisma.opportunity.findUnique({ where: { id: req.params.id } })
  if (!old) fail(404, 'Opportunity not found')
  if (!['DRAFT', 'PUBLISHED'].includes(old.status)) fail(409, 'Closed or archived opportunities cannot be edited')
  // Historical contract: once applications exist, placement-defining fields
  // cannot change because applicants relied on the advertised terms.
  const terms = ['organizationName', 'mentorId', 'startDate', 'endDate', 'totalHours', 'durationWeeks']
  if (terms.some(key => Object.hasOwn(b, key))) {
    const n = await prisma.application.count({ where: { opportunityId: old.id } })
    if (n) fail(409, 'Placement terms cannot change after applications exist')
  }
  const organization = b.organizationName
    ? await prisma.organization.upsert({ where: { name: b.organizationName }, update: {}, create: { name: b.organizationName } })
    : null
  const candidate = {
    ...old, ...b, organizationId: organization?.id ?? old.organizationId,
    startDate: Object.hasOwn(b, 'startDate') ? isoDate(b.startDate) : old.startDate,
    endDate: Object.hasOwn(b, 'endDate') ? isoDate(b.endDate) : old.endDate,
    closingDate: Object.hasOwn(b, 'closingDate') ? isoDate(b.closingDate) : old.closingDate,
    status: b.status ?? old.status,
  }
  if (candidate.status === 'PUBLISHED') {
    const error = await publishedError(candidate)
    if (error) fail(400, error)
  }
  const { organizationName, ...rest } = b
  const data = {
    ...rest,
    ...(organization ? { organizationId: organization.id } : {}),
    ...(Object.hasOwn(b, 'startDate') ? { startDate: isoDate(b.startDate) } : {}),
    ...(Object.hasOwn(b, 'endDate') ? { endDate: isoDate(b.endDate) } : {}),
    ...(Object.hasOwn(b, 'closingDate') ? { closingDate: isoDate(b.closingDate) } : {}),
  }
  res.json(await prisma.opportunity.update({ where: { id: old.id }, data,
    include: { organization: { select: { id: true, name: true } }, mentor: mentorSummary },
  }))
})
export default router
