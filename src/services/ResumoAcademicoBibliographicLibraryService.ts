import { Prisma, ProjectType } from '@prisma/client'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { crossrefLiteratureService, type BibliographicReference } from './CrossrefLiteratureService'

export const BIBLIOGRAPHIC_NOTE_MAX_LENGTH = 2_000
export const BIBLIOGRAPHIC_LIBRARY_MAX_LIST_LIMIT = 100

const DoiSchema = z.string().trim().min(2).max(300)
const NoteSchema = z.string().trim().max(BIBLIOGRAPHIC_NOTE_MAX_LENGTH)

export class BibliographicLibraryError extends Error {
  constructor(
    public readonly code: 'NOT_FOUND' | 'DOI_REQUIRED' | 'INVALID_NOTE' | 'DUPLICATE' | 'REFERENCE_IN_USE',
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message)
    this.name = 'BibliographicLibraryError'
  }
}

export interface BibliographicReferenceRecord {
  id: string
  projectId: string
  profileId: string
  sourceKey: string
  doi: string | null
  title: string | null
  authors: unknown
  publishedYear: number | null
  containerTitle: string | null
  publicationType: string | null
  publisher: string | null
  url: string | null
  source: string
  retrievedAt: Date
  verification: BibliographicReference['verification']
  incompleteFields: string[]
  editorialUpdates: string[]
  note: string | null
  createdAt: Date
  updatedAt: Date
}

export interface BibliographicReferencePage {
  references: BibliographicReferenceRecord[]
  nextCursor: string | null
}

const referenceSelect = {
  id: true,
  projectId: true,
  profileId: true,
  sourceKey: true,
  doi: true,
  title: true,
  authors: true,
  publishedYear: true,
  containerTitle: true,
  publicationType: true,
  publisher: true,
  url: true,
  source: true,
  identityVerification: true,
  relevanceAssessment: true,
  evidenceAssessment: true,
  retrievedAt: true,
  note: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ResumoAcademicoBibliographicReferenceSelect

type SelectedReference = Prisma.ResumoAcademicoBibliographicReferenceGetPayload<{ select: typeof referenceSelect }>

function sourceKey(reference: BibliographicReference): string {
  if (reference.doi) return `doi:${reference.doi}`
  const fallback = `${reference.title ?? ''}|${reference.publishedYear ?? ''}|${reference.url ?? ''}`.toLowerCase().trim()
  return `metadata:${createHash('sha256').update(fallback, 'utf8').digest('hex')}`
}

function normalizeNote(note: string | undefined): string | null {
  if (note === undefined) return null
  const parsed = NoteSchema.safeParse(note)
  if (!parsed.success) throw new BibliographicLibraryError('INVALID_NOTE', 'A nota contextual excede o limite permitido.', 400)
  return parsed.data || null
}

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'
}

function toRecord(reference: SelectedReference): BibliographicReferenceRecord {
  return {
    id: reference.id,
    projectId: reference.projectId,
    profileId: reference.profileId,
    sourceKey: reference.sourceKey,
    doi: reference.doi,
    title: reference.title,
    authors: reference.authors,
    publishedYear: reference.publishedYear,
    containerTitle: reference.containerTitle,
    publicationType: reference.publicationType,
    publisher: reference.publisher,
    url: reference.url,
    source: reference.source,
    retrievedAt: reference.retrievedAt,
    note: reference.note,
    createdAt: reference.createdAt,
    updatedAt: reference.updatedAt,
    verification: {
      identity: (reference.identityVerification ?? 'verified_identity') as BibliographicReference['verification']['identity'],
      relevance: (reference.relevanceAssessment ?? 'suggested_relevance') as BibliographicReference['verification']['relevance'],
      evidence: (reference.evidenceAssessment ?? 'evidence_not_assessed') as BibliographicReference['verification']['evidence'],
    },
    incompleteFields: [
      !reference.doi && 'doi',
      !reference.title && 'title',
      (!Array.isArray(reference.authors) || reference.authors.length === 0) && 'authors',
      reference.publishedYear === null && 'publishedYear',
      !reference.containerTitle && 'containerTitle',
    ].filter((field): field is string => Boolean(field)),
    editorialUpdates: [],
  }
}

async function findOwnedProject(projectId: string, profileId: string): Promise<{ id: string } | null> {
  return prisma.project.findFirst({
    where: { id: projectId, profileId, type: ProjectType.resumo_academico },
    select: { id: true },
  })
}

async function findOwnedProjectInTransaction(
  database: Pick<Prisma.TransactionClient, 'project'>,
  projectId: string,
  profileId: string,
): Promise<{ id: string } | null> {
  return database.project.findFirst({
    where: { id: projectId, profileId, type: ProjectType.resumo_academico },
    select: { id: true },
  })
}

export async function listOwnedBibliographicReferences(
  projectId: string,
  profileId: string,
  limit = 50,
  cursor?: string,
): Promise<BibliographicReferencePage | undefined> {
  const safeLimit = z.number().int().min(1).max(BIBLIOGRAPHIC_LIBRARY_MAX_LIST_LIMIT).parse(limit)
  if (cursor !== undefined && (!/^c[a-z0-9]+$/i.test(cursor) || cursor.length > 120)) throw new BibliographicLibraryError('NOT_FOUND', 'Cursor inválido.', 400)
  const project = await findOwnedProject(projectId, profileId)
  if (!project) return undefined
  const references = await prisma.resumoAcademicoBibliographicReference.findMany({
    where: { projectId: project.id },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: safeLimit + 1,
    ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    select: referenceSelect,
  })
  const hasNext = references.length > safeLimit
  const page = hasNext ? references.slice(0, safeLimit) : references
  return { references: page.map(toRecord), nextCursor: hasNext ? page.at(-1)?.id ?? null : null }
}

export async function addOwnedBibliographicReference(
  projectId: string,
  profileId: string,
  rawDoi: string,
  rawNote?: string,
): Promise<BibliographicReferenceRecord | undefined> {
  const doi = DoiSchema.parse(rawDoi)
  const note = normalizeNote(rawNote)
  const project = await findOwnedProject(projectId, profileId)
  if (!project) return undefined
  const reference = await crossrefLiteratureService.byDoi(doi)
  if (!reference.doi) throw new BibliographicLibraryError('DOI_REQUIRED', 'A fonte não forneceu um DOI verificável.', 422)
  const key = sourceKey(reference)

  try {
    return await prisma.$transaction(async (transaction) => {
      const existing = await transaction.resumoAcademicoBibliographicReference.findUnique({
        where: { projectId_sourceKey: { projectId: project.id, sourceKey: key } },
        select: referenceSelect,
      })
      if (existing) return toRecord(existing)

      const owned = await findOwnedProjectInTransaction(transaction, project.id, profileId)
      if (!owned) return undefined
      const created = await transaction.resumoAcademicoBibliographicReference.create({
        data: {
          projectId: project.id,
          profileId,
          sourceKey: key,
          doi: reference.doi,
          title: reference.title,
          authors: reference.authors as unknown as Prisma.InputJsonValue,
          publishedYear: reference.publishedYear,
          containerTitle: reference.containerTitle,
          publicationType: reference.publicationType,
          publisher: reference.publisher,
          url: reference.url,
          source: reference.source,
          identityVerification: reference.verification.identity,
          relevanceAssessment: reference.verification.relevance,
          evidenceAssessment: reference.verification.evidence,
          retrievedAt: new Date(reference.retrievedAt),
          note,
        },
        select: referenceSelect,
      })
      return toRecord(created)
    })
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error
    const existing = await prisma.resumoAcademicoBibliographicReference.findUnique({
      where: { projectId_sourceKey: { projectId: project.id, sourceKey: key } },
      select: referenceSelect,
    })
    if (existing) return toRecord(existing)
    throw error
  }
}

export async function updateOwnedBibliographicReferenceNote(
  projectId: string,
  profileId: string,
  referenceId: string,
  rawNote: string | undefined,
): Promise<BibliographicReferenceRecord | undefined> {
  const note = normalizeNote(rawNote)
  const result = await prisma.resumoAcademicoBibliographicReference.updateMany({
    where: { id: referenceId, projectId, profileId },
    data: { note },
  })
  if (result.count === 0) return undefined
  const reference = await prisma.resumoAcademicoBibliographicReference.findFirst({ where: { id: referenceId, projectId, profileId }, select: referenceSelect })
  return reference ? toRecord(reference) : undefined
}

export async function removeOwnedBibliographicReference(
  projectId: string,
  profileId: string,
  referenceId: string,
): Promise<boolean> {
  const claimCount = await prisma.resumoAcademicoBibliographicClaim.count({ where: { referenceId, projectId, profileId } })
  if (claimCount > 0) {
    throw new BibliographicLibraryError('REFERENCE_IN_USE', 'Remova primeiro as relações de fundamentação desta referência.', 409)
  }
  const result = await prisma.resumoAcademicoBibliographicReference.deleteMany({ where: { id: referenceId, projectId, profileId } })
  return result.count > 0
}
