import { Prisma, ProjectType, ResumoAcademicoBibliographicEvidenceAssessment, ResumoAcademicoSection } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma'

export const BIBLIOGRAPHIC_EVIDENCE_PARAPHRASE_MAX_LENGTH = 4_000
export const BIBLIOGRAPHIC_EVIDENCE_EXCERPT_MAX_LENGTH = 1_000
export const BIBLIOGRAPHIC_EVIDENCE_INTERPRETATION_MAX_LENGTH = 4_000
export const BIBLIOGRAPHIC_EVIDENCE_LIMITATION_MAX_LENGTH = 2_000
export const BIBLIOGRAPHIC_EVIDENCE_LOCATION_MAX_LENGTH = 160
export const BIBLIOGRAPHIC_EVIDENCE_SECTION_MAX_LENGTH = 160
export const BIBLIOGRAPHIC_EVIDENCE_OPERATION_MAX_LENGTH = 120

const RequiredTextSchema = (max: number) => z.string().trim().min(1).max(max)
const OptionalTextSchema = (max: number) => z.string().trim().max(max)
const OperationSchema = z.string().trim().min(1).max(BIBLIOGRAPHIC_EVIDENCE_OPERATION_MAX_LENGTH)

export type BibliographicEvidenceAssessment =
  | 'em_analise'
  | 'possivel_apoio'
  | 'possivel_contraponto'
  | 'inconclusiva'

export class BibliographicEvidenceError extends Error {
  constructor(
    public readonly code: 'NOT_FOUND' | 'INVALID_FIELD' | 'STALE_REVISION' | 'OPERATION_CONFLICT',
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message)
    this.name = 'BibliographicEvidenceError'
  }
}

export interface BibliographicEvidenceRecord {
  id: string
  projectId: string
  profileId: string
  referenceId: string
  claimId: string
  referenceTitle: string | null
  referenceDoi: string | null
  claim: string
  publicationSection: string | null
  location: string | null
  paraphrase: string
  excerpt: string | null
  interpretation: string
  limitation: string | null
  assessment: BibliographicEvidenceAssessment
  textVersionId: string | null
  progressRevision: number
  stale: boolean
  operationId: string
  createdAt: Date
  updatedAt: Date
}

const evidenceSelect = {
  id: true,
  projectId: true,
  profileId: true,
  referenceId: true,
  claimId: true,
  publicationSection: true,
  location: true,
  paraphrase: true,
  excerpt: true,
  interpretation: true,
  limitation: true,
  assessment: true,
  textVersionId: true,
  progressRevision: true,
  operationId: true,
  createdAt: true,
  updatedAt: true,
  reference: { select: { title: true, doi: true } },
  claim: { select: { claim: true } },
} satisfies Prisma.ResumoAcademicoBibliographicEvidenceSelect

type SelectedEvidence = Prisma.ResumoAcademicoBibliographicEvidenceGetPayload<{ select: typeof evidenceSelect }>

function requiredText(value: string, max: number, field: string): string {
  const parsed = RequiredTextSchema(max).safeParse(value)
  if (!parsed.success) throw new BibliographicEvidenceError('INVALID_FIELD', `${field} deve conter entre 1 e ${max} caracteres.`)
  return parsed.data
}

function optionalText(value: string | undefined, max: number, field: string): string | null | undefined {
  if (value === undefined) return undefined
  const parsed = OptionalTextSchema(max).safeParse(value)
  if (!parsed.success) throw new BibliographicEvidenceError('INVALID_FIELD', `${field} excede o limite permitido.`)
  return parsed.data || null
}

function assessment(value: BibliographicEvidenceAssessment | undefined): ResumoAcademicoBibliographicEvidenceAssessment {
  if (value === undefined) return ResumoAcademicoBibliographicEvidenceAssessment.em_analise
  if (!Object.values(ResumoAcademicoBibliographicEvidenceAssessment).includes(value)) {
    throw new BibliographicEvidenceError('INVALID_FIELD', 'A avaliação da evidência é inválida.')
  }
  return value
}

function operationId(value: string): string {
  const parsed = OperationSchema.safeParse(value)
  if (!parsed.success) throw new BibliographicEvidenceError('OPERATION_CONFLICT', 'A operação precisa de um identificador válido.')
  return parsed.data
}

function validateExpectedRevision(value: number): void {
  if (!Number.isInteger(value) || value < 0) throw new BibliographicEvidenceError('STALE_REVISION', 'A revisão esperada é inválida.')
}

function ensureRevision(expected: number, actual: number): void {
  if (expected !== actual) throw new BibliographicEvidenceError('STALE_REVISION', 'A revisão do texto mudou; recarregue o projeto antes de editar a evidência.', 409)
}

async function ownedProject(projectId: string, profileId: string) {
  return prisma.project.findFirst({ where: { id: projectId, profileId, type: ProjectType.resumo_academico }, select: { id: true } })
}

async function currentRevision(database: Pick<Prisma.TransactionClient, 'resumoAcademicoProgress'>, projectId: string): Promise<number> {
  const progress = await database.resumoAcademicoProgress.findUnique({ where: { projectId }, select: { revision: true } })
  return progress?.revision ?? 0
}

function toRecord(evidence: SelectedEvidence, revision: number): BibliographicEvidenceRecord {
  return {
    id: evidence.id,
    projectId: evidence.projectId,
    profileId: evidence.profileId,
    referenceId: evidence.referenceId,
    claimId: evidence.claimId,
    referenceTitle: evidence.reference.title,
    referenceDoi: evidence.reference.doi,
    claim: evidence.claim.claim,
    publicationSection: evidence.publicationSection,
    location: evidence.location,
    paraphrase: evidence.paraphrase,
    excerpt: evidence.excerpt,
    interpretation: evidence.interpretation,
    limitation: evidence.limitation,
    assessment: evidence.assessment as BibliographicEvidenceAssessment,
    textVersionId: evidence.textVersionId,
    progressRevision: evidence.progressRevision,
    stale: evidence.progressRevision < revision,
    operationId: evidence.operationId,
    createdAt: evidence.createdAt,
    updatedAt: evidence.updatedAt,
  }
}

export async function listOwnedBibliographicEvidences(projectId: string, profileId: string, claimId?: string): Promise<BibliographicEvidenceRecord[] | undefined> {
  if (!(await ownedProject(projectId, profileId))) return undefined
  const revision = await currentRevision(prisma, projectId)
  const evidences = await prisma.resumoAcademicoBibliographicEvidence.findMany({
    where: { projectId, profileId, ...(claimId ? { claimId } : {}) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 100,
    select: evidenceSelect,
  })
  return evidences.map((evidence) => toRecord(evidence, revision))
}

export async function createOwnedBibliographicEvidence(input: {
  projectId: string
  profileId: string
  referenceId: string
  claimId: string
  publicationSection?: string
  location?: string
  paraphrase: string
  excerpt?: string
  interpretation: string
  limitation?: string
  assessment?: BibliographicEvidenceAssessment
  textVersionId?: string
  expectedRevision: number
  operationId: string
}): Promise<BibliographicEvidenceRecord | undefined> {
  const publicationSection = optionalText(input.publicationSection, BIBLIOGRAPHIC_EVIDENCE_SECTION_MAX_LENGTH, 'A seção da publicação')
  const location = optionalText(input.location, BIBLIOGRAPHIC_EVIDENCE_LOCATION_MAX_LENGTH, 'A localização')
  const paraphrase = requiredText(input.paraphrase, BIBLIOGRAPHIC_EVIDENCE_PARAPHRASE_MAX_LENGTH, 'A paráfrase')
  const excerpt = optionalText(input.excerpt, BIBLIOGRAPHIC_EVIDENCE_EXCERPT_MAX_LENGTH, 'O trecho curto')
  const interpretation = requiredText(input.interpretation, BIBLIOGRAPHIC_EVIDENCE_INTERPRETATION_MAX_LENGTH, 'A interpretação')
  const limitation = optionalText(input.limitation, BIBLIOGRAPHIC_EVIDENCE_LIMITATION_MAX_LENGTH, 'A limitação')
  const operation = operationId(input.operationId)
  const selectedAssessment = assessment(input.assessment)
  validateExpectedRevision(input.expectedRevision)
  const project = await ownedProject(input.projectId, input.profileId)
  if (!project) return undefined

  try {
    return await prisma.$transaction(async (transaction) => {
      const existing = await transaction.resumoAcademicoBibliographicEvidence.findUnique({ where: { operationId: operation }, select: evidenceSelect })
      if (existing) {
        if (existing.projectId !== project.id || existing.profileId !== input.profileId) throw new BibliographicEvidenceError('OPERATION_CONFLICT', 'A operação já foi utilizada em outro contexto.', 409)
        const revision = await currentRevision(transaction, project.id)
        return toRecord(existing, revision)
      }
      const actualRevision = await currentRevision(transaction, project.id)
      ensureRevision(input.expectedRevision, actualRevision)
      const claim = await transaction.resumoAcademicoBibliographicClaim.findFirst({ where: { id: input.claimId, projectId: project.id, profileId: input.profileId }, select: { id: true, referenceId: true } })
      if (!claim || claim.referenceId !== input.referenceId) return undefined
      const reference = await transaction.resumoAcademicoBibliographicReference.findFirst({ where: { id: input.referenceId, projectId: project.id, profileId: input.profileId }, select: { id: true } })
      if (!reference) return undefined
      if (input.textVersionId) {
        const textVersion = await transaction.resumoAcademicoTextVersion.findFirst({ where: { id: input.textVersionId, projectId: project.id }, select: { id: true } })
        if (!textVersion) return undefined
      }
      const created = await transaction.resumoAcademicoBibliographicEvidence.create({
        data: {
          projectId: project.id,
          profileId: input.profileId,
          referenceId: input.referenceId,
          claimId: input.claimId,
          publicationSection,
          location,
          paraphrase,
          excerpt,
          interpretation,
          limitation,
          assessment: selectedAssessment,
          textVersionId: input.textVersionId,
          progressRevision: actualRevision,
          operationId: operation,
        },
        select: evidenceSelect,
      })
      return toRecord(created, actualRevision)
    })
  } catch (error) {
    if (error instanceof BibliographicEvidenceError) throw error
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      const existing = await prisma.resumoAcademicoBibliographicEvidence.findUnique({ where: { operationId: operation }, select: evidenceSelect })
      if (existing && existing.projectId === input.projectId && existing.profileId === input.profileId) return toRecord(existing, await currentRevision(prisma, input.projectId))
    }
    throw error
  }
}

export async function updateOwnedBibliographicEvidence(
  input: { projectId: string; profileId: string; evidenceId: string; expectedRevision: number; publicationSection?: string; location?: string; paraphrase?: string; excerpt?: string; interpretation?: string; limitation?: string; assessment?: BibliographicEvidenceAssessment },
): Promise<BibliographicEvidenceRecord | undefined> {
  validateExpectedRevision(input.expectedRevision)
  const data: Prisma.ResumoAcademicoBibliographicEvidenceUpdateInput = {}
  if (input.publicationSection !== undefined) data.publicationSection = optionalText(input.publicationSection, BIBLIOGRAPHIC_EVIDENCE_SECTION_MAX_LENGTH, 'A seção da publicação')
  if (input.location !== undefined) data.location = optionalText(input.location, BIBLIOGRAPHIC_EVIDENCE_LOCATION_MAX_LENGTH, 'A localização')
  if (input.paraphrase !== undefined) data.paraphrase = requiredText(input.paraphrase, BIBLIOGRAPHIC_EVIDENCE_PARAPHRASE_MAX_LENGTH, 'A paráfrase')
  if (input.excerpt !== undefined) data.excerpt = optionalText(input.excerpt, BIBLIOGRAPHIC_EVIDENCE_EXCERPT_MAX_LENGTH, 'O trecho curto')
  if (input.interpretation !== undefined) data.interpretation = requiredText(input.interpretation, BIBLIOGRAPHIC_EVIDENCE_INTERPRETATION_MAX_LENGTH, 'A interpretação')
  if (input.limitation !== undefined) data.limitation = optionalText(input.limitation, BIBLIOGRAPHIC_EVIDENCE_LIMITATION_MAX_LENGTH, 'A limitação')
  if (input.assessment !== undefined) data.assessment = assessment(input.assessment)
  if (Object.keys(data).length === 0) throw new BibliographicEvidenceError('INVALID_FIELD', 'Nenhuma alteração foi informada.')
  const project = await ownedProject(input.projectId, input.profileId)
  if (!project) return undefined
  return prisma.$transaction(async (transaction) => {
    const revision = await currentRevision(transaction, project.id)
    ensureRevision(input.expectedRevision, revision)
    const result = await transaction.resumoAcademicoBibliographicEvidence.updateMany({ where: { id: input.evidenceId, projectId: project.id, profileId: input.profileId }, data })
    if (result.count === 0) return undefined
    const updated = await transaction.resumoAcademicoBibliographicEvidence.findFirst({ where: { id: input.evidenceId, projectId: project.id, profileId: input.profileId }, select: evidenceSelect })
    return updated ? toRecord(updated, revision) : undefined
  })
}

export async function removeOwnedBibliographicEvidence(projectId: string, profileId: string, evidenceId: string, expectedRevision: number): Promise<boolean> {
  validateExpectedRevision(expectedRevision)
  const project = await ownedProject(projectId, profileId)
  if (!project) return false
  return prisma.$transaction(async (transaction) => {
    const revision = await currentRevision(transaction, project.id)
    ensureRevision(expectedRevision, revision)
    const result = await transaction.resumoAcademicoBibliographicEvidence.deleteMany({ where: { id: evidenceId, projectId: project.id, profileId } })
    return result.count > 0
  })
}
