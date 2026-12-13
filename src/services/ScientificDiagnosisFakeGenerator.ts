import type { ApiResponse } from '../types/darcy.types'
import type { AIGenerationRequest } from './ai/contracts'
import type { ScientificDiagnosisGenerator } from './ScientificDiagnosisService'

interface PromptEvidence {
  evidenceId: string
  state: 'confirmado' | 'rascunho_persistido' | 'ausente' | 'invalido'
  value: string | null
}

const EVIDENCE_IDS = new Set([
  'problema', 'objetivo_geral', 'objetivo_especifico', 'metodologia', 'resultados', 'conclusao',
])

function readPromptEvidence(prompt: string): PromptEvidence[] {
  return prompt.split('\n').flatMap((line) => {
    if (!line.trimStart().startsWith('{')) return []

    try {
      const parsed = JSON.parse(line) as Partial<PromptEvidence>
      if (
        typeof parsed.evidenceId !== 'string' || !EVIDENCE_IDS.has(parsed.evidenceId) ||
        (parsed.state !== 'confirmado' && parsed.state !== 'rascunho_persistido' &&
          parsed.state !== 'ausente' && parsed.state !== 'invalido') ||
        (parsed.value !== null && typeof parsed.value !== 'string')
      ) return []

      return [{
        evidenceId: parsed.evidenceId,
        state: parsed.state,
        value: parsed.value ?? null,
      }]
    } catch {
      return []
    }
  })
}

function textFor(evidence: PromptEvidence[], id: string): string {
  return evidence.find((entry) => entry.evidenceId === id)?.value?.trim() ?? ''
}

function hasEvidence(evidence: PromptEvidence[], id: string): boolean {
  return evidence.some((entry) => entry.evidenceId === id)
}

function normalizeTokens(value: string): Set<string> {
  const stopwords = new Set(['para', 'com', 'sem', 'sobre', 'entre', 'das', 'dos', 'uma', 'que', 'por', 'nas', 'nos', 'como', 'se', 'e', 'de', 'da', 'do', 'a', 'o'])
  return new Set(value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((token) => token.length > 3 && !stopwords.has(token)))
}

function deterministicFinding(evidence: PromptEvidence[]): Record<string, unknown> | null {
  const problem = textFor(evidence, 'problema')
  const objective = textFor(evidence, 'objetivo_geral')
  const specificObjectives = textFor(evidence, 'objetivo_especifico')
  const methodology = textFor(evidence, 'metodologia')
  const results = textFor(evidence, 'resultados')
  const conclusion = textFor(evidence, 'conclusao')
  const explanatoryQuestion = /explic|caus|impact|rela[cç][aã]o|efeito/i.test(`${problem} ${objective}`)
  const explicitlyMissingRobustProcedure = /sem (?:procedimento|an[aá]lise|m[eé]todo).{0,80}(?:experimento|regress[aã]o|estat[ií]stic|an[aá]lise causal|quase[- ]experimento)/i.test(methodology)
  const weakMethodology = /entrevista|explorat[oó]ri|depoimento/i.test(methodology) &&
    (explicitlyMissingRobustProcedure ||
      !/experimento|regress[aã]o|estat[ií]stic|an[aá]lise causal|quase[- ]experimento/i.test(methodology))
  const robustMethodology = !explicitlyMissingRobustProcedure && /experimento|regress[aã]o|estat[ií]stic|an[aá]lise causal|quase[- ]experimento/i.test(methodology)

  if (explanatoryQuestion && /correl|observa[cç][aã]o/i.test(methodology) && !/causal|experimento|quase[- ]experimento/i.test(methodology)) {
    return {
      category: 'tensao',
      elements: ['objetivo_geral', 'metodologia'],
      evidenceIds: ['objetivo_geral', 'metodologia'],
      explanation: 'O método informado descreve associação ou observação, enquanto o objetivo usa uma linguagem explicativa; isso limita o alcance da inferência, sem tornar o desenho automaticamente inválido.',
      guidingQuestion: 'Que formulação do objetivo corresponde ao desenho observado e quais dados adicionais seriam necessários para uma inferência causal?',
    }
  }

  if (results && conclusion &&
    (/(não|nao)\s+(?:houve|foi|é|e)/i.test(results) && /(?:houve|foi|é|e)\s+(?:um|uma|signific)/i.test(conclusion) ||
      /(?:não|nao)\s+(?:houve|foi|é|e)/i.test(conclusion) && /(?:houve|foi|é|e)\s+(?:um|uma|signific)/i.test(results))) {
    return {
      category: 'contradicao',
      elements: ['resultados', 'conclusao'],
      evidenceIds: ['resultados', 'conclusao'],
      explanation: 'A conclusão apresentada não corresponde ao sentido dos resultados informados; a relação precisa ser esclarecida antes de avançar.',
      guidingQuestion: 'Qual resultado observável sustenta a afirmação feita na conclusão?',
    }
  }

  // Sem resultados persistidos, o sistema deve apontar insuficiência de
  // evidência; só há extrapolação quando existe um resultado confirmado para
  // delimitar o alcance da conclusão.
  if (results && conclusion && /correl|observa[cç][aã]o/i.test(methodology) && /caus|prova|definitiv|comprova/i.test(conclusion)) {
    return {
      category: 'extrapolacao',
      elements: ['resultados', 'conclusao'],
      evidenceIds: ['resultados', 'conclusao'],
      explanation: 'A conclusão usa uma afirmação mais ampla do que os resultados ou o desenho metodológico informado permitem sustentar.',
      guidingQuestion: 'Que formulação preserva o alcance observado sem afirmar causalidade ou certeza além dos dados?',
      methodologicalAlternatives: ['Delimitar a conclusão ao padrão observado e indicar quais dados adicionais seriam necessários.'],
    }
  }

  if (specificObjectives && problem && objective) {
    const contextTokens = normalizeTokens(`${problem} ${objective}`)
    const disconnected = specificObjectives.split(/[;\n]+/).map((item) => item.trim()).filter(Boolean)
      .find((item) => ![...normalizeTokens(item)].some((token) => contextTokens.has(token)))
    if (disconnected) {
      return {
        category: 'lacuna',
        elements: ['problema', 'objetivo_especifico'],
        evidenceIds: ['problema', 'objetivo_especifico'],
        explanation: 'Pelo menos um objetivo específico não apresenta relação textual clara com o problema e o objetivo geral informados.',
        guidingQuestion: `Como o objetivo específico “${disconnected}” contribui para responder ao problema central?`,
      }
    }
  }

  if (explanatoryQuestion && weakMethodology) {
    return {
      category: 'contradicao',
      elements: ['problema', 'objetivo_geral', 'metodologia'],
      evidenceIds: ['problema', 'objetivo_geral', 'metodologia'],
      explanation: 'O problema e o objetivo pedem uma explicação de relações, mas a metodologia descrita não informa procedimento capaz de sustentá-la.',
      guidingQuestion: 'Que procedimento de análise permitirá sustentar a relação explicativa proposta?',
      methodologicalAlternatives: ['Explicitar uma análise estatística ou um desenho de estudo de caso compatível com a pergunta.'],
    }
  }

  if (explanatoryQuestion && robustMethodology) {
    return {
      category: 'alinhamento',
      elements: ['problema', 'objetivo_geral', 'metodologia'],
      evidenceIds: ['problema', 'objetivo_geral', 'metodologia'],
      explanation: 'A pergunta explicativa e o objetivo informado encontram correspondência no procedimento metodológico descrito.',
      guidingQuestion: 'Qual evidência observará a relação sem ampliar o alcance da conclusão?',
    }
  }

  if (hasEvidence(evidence, 'resultados') && !results && problem && objective) {
    return {
      category: 'lacuna',
      elements: ['resultados', 'objetivo_geral'],
      evidenceIds: ['resultados', 'objetivo_geral'],
      explanation: 'Ainda não há resultados informados para avaliar se o objetivo geral foi sustentado.',
      guidingQuestion: 'Quais resultados ou achados já podem ser registrados, mesmo que sejam parciais?',
    }
  }

  // Contextos interdisciplinares sem detalhamento suficiente não recebem uma
  // regra metodológica presumida; permanecem sem achado automático.
  return null
}

/**
 * Generator determinístico para homologação local. Ele só referencia IDs que
 * o serviço já colocou no snapshot; não acessa rede, credenciais ou banco.
 */
export class ScientificDiagnosisFakeGenerator implements ScientificDiagnosisGenerator {
  async generate(request: AIGenerationRequest): Promise<ApiResponse<string>> {
    const evidence = readPromptEvidence(request.prompt)
    const insufficient = evidence.filter((entry) => (
      ['problema', 'objetivo_geral', 'metodologia'].includes(entry.evidenceId) &&
      (entry.state !== 'confirmado' || !entry.value || entry.value.trim() === '')
    ))

    if (insufficient.length === 0) {
      const finding = deterministicFinding(evidence)
      return { ok: true, data: JSON.stringify({ findings: finding ? [finding] : [] }) }
    }

    const evidenceIds = insufficient.map((entry) => entry.evidenceId)
    return {
      ok: true,
      data: JSON.stringify({
        findings: [{
          category: 'informacao_insuficiente',
          elements: evidenceIds,
          evidenceIds,
          explanation: 'Resposta simulada para homologação E2E; não representa avaliação real de IA.',
          guidingQuestion: 'Qual evidência precisa ser explicitada ou confirmada para avançar?',
        }],
      }),
    }
  }
}
