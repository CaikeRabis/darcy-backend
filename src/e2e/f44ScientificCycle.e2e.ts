import { randomUUID } from 'node:crypto'
import type { ResumoAcademicoState } from '../schemas/resumoAcademico.schema'

type ApiResponse = { status: number; body: unknown }
type RecordValue = Record<string, unknown>

const marker = `F44_CICLO_AUTORAL_${randomUUID()}`
const tokenA = 'f44-token-a'
const tokenB = 'f44-token-b'

function isRecord(value: unknown): value is RecordValue {
  return Boolean(value) && typeof value === 'object'
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`[F44] ${message}`)
}

function bodyRecord(value: unknown): RecordValue {
  assert(isRecord(value), 'resposta JSON inválida')
  return value
}

function section(): ResumoAcademicoState['contexto'] {
  return { respostas_usuario: {}, diagnostico: '', lacunas: [], texto_sugerido: '', status: 'pendente' }
}

function progress(): ResumoAcademicoState {
  return {
    titulo_provisorio: `${marker} título`,
    tema: `${marker} educação científica e avaliação formativa`,
    area_conhecimento: 'Educação',
    nivel_academico: 'Mestrado',
    estagio_pesquisa: 'em_andamento',
    contexto: { ...section(), respostas_usuario: { problema_central: `${marker} problema` }, texto_sugerido: `${marker} contexto` },
    objetivo: { ...section(), respostas_usuario: { objetivo_geral: `${marker} objetivo geral`, objetivos_especificos: `${marker} objetivo específico` }, texto_sugerido: `${marker} objetivo` },
    metodologia: { ...section(), respostas_usuario: { abordagem: `${marker} estudo qualitativo`, tipo_pesquisa: `${marker} estudo de caso` }, texto_sugerido: `${marker} metodologia` },
    fundamentacao_teorica: { ...section(), texto_sugerido: `${marker} fundamentação` },
    resultados: { ...section(), respostas_usuario: { resultados_principais: `${marker} resultados informados` }, texto_sugerido: `${marker} resultados`, tipo: '' },
    resumo_completo: `${marker} resumo acadêmico sintético`,
    numero_palavras: 4,
    limite_palavras: 250,
    avaliacao_final: { coerencia: '', clareza: '', coesao: '', adequacao_academica: '', problemas_identificados: [], sugestoes: [] },
  }
}

function required(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`[F44] variável ausente: ${name}`)
  return value
}

function apiBaseUrl(): string {
  const raw = required('DARCY_E2E_API_BASE_URL')
  let parsed: URL
  try { parsed = new URL(raw) } catch { throw new Error('[F44] URL de API inválida') }
  assert(parsed.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(parsed.hostname), 'o runner aceita somente API local em loopback')
  assert(required('DARCY_E2E_LOCAL_STACK_ID') === 'darcy-e2e-f44-scientific-cycle', 'identidade da stack F44 divergente')
  assert(required('DARCY_E2E_LOCAL_OPERATIONAL_VERIFIED') === 'enabled', 'gate operacional F44 não confirmado')
  return raw.replace(/\/$/, '')
}

async function request(path: string, token: string, init: RequestInit = {}): Promise<ApiResponse> {
  const response = await fetch(`${apiBaseUrl()}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, ...init.headers },
  })
  let body: unknown
  try { body = await response.json() } catch { body = undefined }
  return { status: response.status, body }
}

async function main() {
  const health = await request('/api/darcy/health', tokenA)
  assert(health.status === 200 && bodyRecord(health.body).ok === true, 'health check falhou')

  const created = await request('/api/projects', tokenA, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: `${marker} projeto`, field: 'Educação', type: 'resumo-academico' }),
  })
  const createdBody = bodyRecord(created.body)
  const project = isRecord(createdBody.project) ? createdBody.project : undefined
  const projectId = typeof project?.id === 'string' ? project.id : undefined
  assert(created.status === 201 && projectId, 'criação do projeto sintético falhou')
  const base = `/api/v1/modulos/resumo-academico/${encodeURIComponent(projectId)}`

  try {
    const initial = await request(base, tokenA)
    assert(initial.status === 200 && bodyRecord(initial.body).revision === 0 && bodyRecord(initial.body).progress === null, 'GET inicial não retornou revisão zero')

    const draft = progress()
    const saved = await request(base, tokenA, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ progress: draft, expectedRevision: 0 }) })
    assert(saved.status === 200 && bodyRecord(saved.body).revision === 1, 'contexto inicial não foi persistido')

    const approved = structuredClone(draft)
    approved.contexto.status = 'aprovado'
    const approval = await request(`${base}/sections/contexto/approve`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ progress: approved, expectedRevision: 1 }) })
    assert(approval.status === 200 && bodyRecord(approval.body).revision === 2, 'aprovação autoral não avançou a revisão')

    const diagnosisResponse = await request(`${base}/scientific-diagnosis`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expectedRevision: 2, scope: 'resumo' }) })
    const diagnosisValue = bodyRecord(diagnosisResponse.body).data
    const diagnosisData = isRecord(diagnosisValue) ? diagnosisValue : undefined
    const diagnosisId = typeof diagnosisData?.diagnosisId === 'string' ? diagnosisData.diagnosisId : undefined
    assert(diagnosisResponse.status === 200 && diagnosisId, 'diagnóstico fake não foi persistido')
    assert(typeof diagnosisData?.analyzedRevision === 'number' && Array.isArray(diagnosisData?.findings), 'diagnóstico sem revisão/achados verificáveis')

    const diagnosisList = await request(`${base}/scientific-diagnoses?limit=10`, tokenA)
    assert(diagnosisList.status === 200 && Array.isArray(bodyRecord(bodyRecord(diagnosisList.body).diagnoses).diagnoses), 'listagem do diagnóstico falhou')
    const foreignDiagnosis = await request(`${base}/scientific-diagnoses?limit=10`, tokenB)
    assert(foreignDiagnosis.status === 404, 'ownership do diagnóstico não foi bloqueado')

    const findings = Array.isArray(diagnosisData.findings) ? diagnosisData.findings : []
    assert(findings.length >= 1, 'provider fake não retornou achado verificável')
    const firstReview = await request(`${base}/scientific-diagnoses/${encodeURIComponent(diagnosisId)}/reviews`, tokenA, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ findingIndex: 0, operationId: `${marker}-review-accept` }),
    })
    assert(firstReview.status === 201, 'criação da observação D06 para aceite falhou')
    const firstReviewId = bodyRecord(bodyRecord(firstReview.body).review).id
    assert(typeof firstReviewId === 'string', 'observação D06 de aceite não retornou identificador')

    const accepted = await request(`${base}/scientific-reviews/${firstReviewId}/decision`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ decision: 'aceito', decisionNote: `${marker} aceite humano`, expectedRevision: 2, operationId: `${marker}-decision-accept` }) })
    assert(accepted.status === 200, 'decisão autoral de aceite falhou')
    const repeated = await request(`${base}/scientific-reviews/${firstReviewId}/decision`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ decision: 'aceito', expectedRevision: 2, operationId: `${marker}-decision-accept` }) })
    assert(repeated.status === 200, 'retry idempotente da decisão falhou')

    const edited = structuredClone(approved)
    edited.contexto.respostas_usuario.problema_central = `${marker} problema revisado pelo pesquisador`
    edited.contexto.status = 'em_revisao'
    const edit = await request(base, tokenA, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ progress: edited, expectedRevision: 2 }) })
    assert(edit.status === 200 && bodyRecord(edit.body).revision === 3, 'edição textual humana não avançou revisão')

    const secondDiagnosisResponse = await request(`${base}/scientific-diagnosis`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expectedRevision: 3, scope: 'resumo' }) })
    const secondDiagnosisValue = bodyRecord(secondDiagnosisResponse.body).data
    const secondDiagnosisData = isRecord(secondDiagnosisValue) ? secondDiagnosisValue : undefined
    const secondDiagnosisId = typeof secondDiagnosisData?.diagnosisId === 'string' ? secondDiagnosisData.diagnosisId : undefined
    assert(secondDiagnosisResponse.status === 200 && secondDiagnosisId && Array.isArray(secondDiagnosisData?.findings) && secondDiagnosisData.findings.length >= 1, 'segundo diagnóstico fake não foi persistido')
    const secondReview = await request(`${base}/scientific-diagnoses/${encodeURIComponent(secondDiagnosisId)}/reviews`, tokenA, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ findingIndex: 0, operationId: `${marker}-review-reject` }),
    })
    assert(secondReview.status === 201, 'criação da observação D06 para rejeição falhou')
    const secondReviewId = bodyRecord(bodyRecord(secondReview.body).review).id
    assert(typeof secondReviewId === 'string', 'observação D06 de rejeição não retornou identificador')
    const rejected = await request(`${base}/scientific-reviews/${secondReviewId}/decision`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ decision: 'rejeitado', decisionNote: `${marker} rejeição humana`, expectedRevision: 3, operationId: `${marker}-decision-reject` }) })
    assert(rejected.status === 200, 'decisão autoral de rejeição falhou')

    const staleDiagnosis = await request(`${base}/scientific-diagnosis`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expectedRevision: 2, scope: 'resumo' }) })
    assert(staleDiagnosis.status === 409, 'diagnóstico anterior não foi invalidado após edição')
    const currentDiagnosis = await request(`${base}/scientific-diagnosis`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expectedRevision: 3, scope: 'resumo' }) })
    assert(currentDiagnosis.status === 200, 'diagnóstico da revisão atual falhou')

    const history = await request(`${base}/history?limit=100`, tokenA)
    const historyValue = bodyRecord(history.body).history
    const historyRecord = isRecord(historyValue) ? historyValue : undefined
    const events: unknown[] = Array.isArray(historyRecord?.events) ? historyRecord.events : []
    assert(history.status === 200 && events.length > 0, 'histórico não retornou eventos')
    assert(events.every((event) => isRecord(event) && typeof event.sequence === 'number'), 'sequência histórica inválida')
    const reviews = await request(`${base}/scientific-reviews`, tokenA)
    const reviewPage = bodyRecord(reviews.body).reviews
    assert(reviews.status === 200 && Array.isArray(reviewPage) && reviewPage.length === 2, 'consulta de decisões D06 falhou')

    const deletion = await request(`/api/projects/${encodeURIComponent(projectId)}`, tokenA, { method: 'DELETE' })
    const verification = await request(`/api/projects/${encodeURIComponent(projectId)}`, tokenA)
    assert(deletion.status === 204 && verification.status === 404, 'cleanup não confirmou DELETE 204/GET 404')

    console.log(JSON.stringify({ result: 'approved', project: 'synthetic-f44', statuses: { initial: initial.status, save: saved.status, approval: approval.status, diagnosis: diagnosisResponse.status, reviewAccept: accepted.status, reviewReject: rejected.status, decisionRetry: repeated.status, edit: edit.status, secondDiagnosis: secondDiagnosisResponse.status, staleDiagnosis: staleDiagnosis.status, currentDiagnosis: currentDiagnosis.status, history: history.status, ownership: foreignDiagnosis.status }, revisions: { initial: 0, afterSave: 1, afterApproval: 2, afterEdit: 3 }, events: events.length, decisions: 2, cleanup: { deletion: deletion.status, verification: verification.status } }))
  } catch (error) {
    try { await request(`/api/projects/${encodeURIComponent(projectId)}`, tokenA, { method: 'DELETE' }) } catch { /* limpeza best-effort com identificador sintético */ }
    throw error
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : '[F44] falha sanitizada')
  process.exitCode = 1
})
