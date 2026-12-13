/* F15 local-only HTTP harness. Requires a disposable backend/Auth stack. */
const { createClient } = require('@supabase/supabase-js')

const localStack = process.env.DARCY_E2E_LOCAL_STACK_ID
const api = process.env.DARCY_E2E_API_BASE_URL
const authUrl = process.env.SUPABASE_URL

function fail(message) { throw new Error(`[F15] ${message}`) }
function required(name) { const value = process.env[name]?.trim(); if (!value) fail(`variável ausente: ${name}`); return value }
function assertLocalUrl(name, value) {
  let parsed
  try { parsed = new URL(value) } catch { fail(`${name} inválida`) }
  if (parsed.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(parsed.hostname) || parsed.username || parsed.password) fail(`${name} deve apontar para loopback sem credenciais`)
}
function assertLocalDatabaseUrl(name, value) {
  let parsed
  try { parsed = new URL(value) } catch { fail(`${name} inválida`) }
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !['127.0.0.1', 'localhost'].includes(parsed.hostname) || !parsed.port || parsed.pathname === '/') fail(`${name} deve apontar para PostgreSQL loopback`)
}
function assert(condition, message) { if (!condition) fail(message) }

assert(process.env.DARCY_E2E_GUARD === 'enabled', 'DARCY_E2E_GUARD não está ativo')
assert(process.env.DARCY_E2E_LOCAL_OPERATIONAL_VERIFIED === 'enabled', 'identidade operacional local não comprovada')
assert(localStack === 'darcy-e2e-f15-scientific-review', 'stack F15 inesperada')
assert(process.env.DARCY_SCIENTIFIC_DIAGNOSIS_PROVIDER === 'fake', 'provider científico não é fake')
assert(process.env.DARCY_SCIENTIFIC_DIAGNOSIS_ENABLED === 'enabled', 'provider fake não está habilitado')
assertLocalUrl('DARCY_E2E_API_BASE_URL', required('DARCY_E2E_API_BASE_URL'))
assertLocalUrl('SUPABASE_URL', required('SUPABASE_URL'))
assertLocalDatabaseUrl('DATABASE_URL', required('DATABASE_URL'))
assertLocalDatabaseUrl('DIRECT_URL', required('DIRECT_URL'))

const TOKEN_USERS = {
  A: { email: required('DARCY_E2E_USER_A_EMAIL'), password: required('DARCY_E2E_USER_A_PASSWORD') },
  B: { email: required('DARCY_E2E_USER_B_EMAIL'), password: required('DARCY_E2E_USER_B_PASSWORD') },
}
const marker = `F15_HTTP_${Date.now()}`
const section = () => ({ respostas_usuario: {}, diagnostico: '', lacunas: [], texto_sugerido: '', status: 'pendente' })
const progress = () => ({
  titulo_provisorio: '', tema: marker, area_conhecimento: '', nivel_academico: 'Mestrado', estagio_pesquisa: 'em_andamento',
  contexto: { ...section(), respostas_usuario: { problema_central: `${marker}_problema` }, texto_sugerido: `${marker}_texto` },
  objetivo: { ...section(), respostas_usuario: { objetivo_geral: `${marker}_objetivo` } }, metodologia: section(),
  fundamentacao_teorica: section(), resultados: { ...section(), tipo: '' }, resumo_completo: '', numero_palavras: 0,
  limite_palavras: 250, avaliacao_final: { coerencia: '', clareza: '', coesao: '', adequacao_academica: '', problemas_identificados: [], sugestoes: [] },
})
async function request(path, token, init = {}) {
  const response = await fetch(`${api}${path}`, { ...init, headers: { authorization: `Bearer ${token}`, ...init.headers } })
  let body; try { body = await response.json() } catch {}
  return { status: response.status, body }
}
async function tokenFor(user) {
  const client = createClient(authUrl, required('SUPABASE_PUBLISHABLE_KEY'), { auth: { persistSession: false, autoRefreshToken: false } })
  const result = await client.auth.signInWithPassword(TOKEN_USERS[user])
  if (result.error || !result.data.session?.access_token) fail(`autenticação sintética ${user} falhou`)
  return result.data.session.access_token
}

;(async () => {
  const tokenA = await tokenFor('A'); const tokenB = await tokenFor('B')
  const created = await request('/api/projects', tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: marker, field: 'F15', type: 'resumo-academico' }) })
  const projectId = created.body?.project?.id
  assert(created.status === 201 && projectId, 'criação sintética falhou')
  try {
    const base = `/api/v1/modulos/resumo-academico/${projectId}`
    const initial = await request(base, tokenA)
    assert(initial.status === 200 && initial.body.revision === 0 && initial.body.progress === null, 'GET inicial inválido')
    const draft = progress(); const saved = await request(base, tokenA, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ progress: draft, expectedRevision: 0 }) })
    assert(saved.status === 200 && saved.body.revision === 1, 'autosave inicial falhou')
    const approved = structuredClone(draft); approved.contexto.status = 'aprovado'
    const milestone = await request(`${base}/sections/contexto/approve`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ progress: approved, expectedRevision: 1 }) })
    assert(milestone.status === 200 && milestone.body.revision === 2, 'marco de aprovação falhou')
    const diagnosis = await request(`${base}/scientific-diagnosis`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expectedRevision: 2, scope: 'resumo' }) })
    const diagnosisId = diagnosis.body?.data?.diagnosisId
    assert(diagnosis.status === 200 && diagnosisId, 'diagnóstico fake falhou')
    const reviewPath = `${base}/scientific-diagnoses/${diagnosisId}/reviews`
    const createdReview = await request(reviewPath, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ findingIndex: 0, operationId: 'f15-create-a' }) })
    const reviewId = createdReview.body?.review?.id
    assert(createdReview.status === 201 && reviewId, 'criação da observação falhou')
    const duplicate = await request(reviewPath, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ findingIndex: 0, operationId: 'f15-create-a' }) })
    assert(duplicate.status === 201 && duplicate.body?.review?.id === reviewId, 'idempotência de criação falhou')
    const accepted = await request(`${base}/scientific-reviews/${reviewId}/decision`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ decision: 'aceito', expectedRevision: 2, operationId: 'f15-decision-a' }) })
    assert(accepted.status === 200 && accepted.body?.review?.decision === 'aceito', 'aceite falhou')
    const repeated = await request(`${base}/scientific-reviews/${reviewId}/decision`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ decision: 'aceito', expectedRevision: 2, operationId: 'f15-decision-a' }) })
    assert(repeated.status === 200 && repeated.body?.review?.decision === 'aceito', 'idempotência da decisão falhou')
    const foreign = await request(`${base}/scientific-reviews?diagnosisId=${diagnosisId}`, tokenB)
    assert(foreign.status === 404, 'ownership não retornou 404')
    const changed = { ...approved, tema: `${marker}_changed` }
    const advanced = await request(base, tokenA, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ progress: changed, expectedRevision: 2 }) })
    assert(advanced.status === 200 && advanced.body.revision === 3, 'avanço de revisão falhou')
    const stale = await request(`${base}/scientific-reviews/${reviewId}/decision`, tokenA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ decision: 'rejeitado', expectedRevision: 2, operationId: 'f15-stale-decision' }) })
    const history = await request(`${base}/history?limit=20`, tokenA)
    assert(history.status === 200 && history.body?.history?.events?.filter((event) => event.type === 'revisao_comentada_decidida').length === 1, 'evento de histórico ausente ou duplicado')
    const persisted = await request(base, tokenA)
    assert(persisted.status === 200 && persisted.body.revision === 3 && persisted.body.progress.tema === changed.tema, 'texto/autosave não preservado')
    console.log(JSON.stringify({ result: 'approved', statuses: { initial: initial.status, autosave: saved.status, milestone: milestone.status, diagnosis: diagnosis.status, review: createdReview.status, duplicate: duplicate.status, decision: accepted.status, decisionRetry: repeated.status, ownership: foreign.status, stale: stale.status, history: history.status } }))
  } finally {
    const deletion = await request(`/api/projects/${projectId}`, tokenA, { method: 'DELETE' }); const verification = await request(`/api/projects/${projectId}`, tokenA)
    assert(deletion.status === 204 && verification.status === 404, 'cleanup falhou')
    console.log(JSON.stringify({ cleanup: { deletion: deletion.status, verification: verification.status } }))
  }
})().catch((error) => { console.error(`[F15] ${error instanceof Error ? error.message : 'falha sanitizada'}`); process.exitCode = 1 })
