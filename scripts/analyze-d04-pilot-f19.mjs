#!/usr/bin/env node

import fs from 'node:fs';
import process from 'node:process';

const CLASSIFICATIONS = new Set([
  'coerente',
  'lacuna',
  'tensao',
  'contradicao',
  'extrapolacao',
  'informacao_insuficiente',
  'outro',
]);
const FLAGS = new Set(['sim', 'nao', 'incerto']);
const EVIDENCE = new Set(['sim', 'nao', 'parcial']);
const RATING_KEYS = [
  'adequacaoCientifica',
  'clarezaJustificativa',
  'utilidadePergunta',
  'pertinenciaAlternativa',
  'preservacaoAutoria',
];
const FLAG_KEYS = [
  'falsoPositivoPotencial',
  'falsoNegativoPotencial',
  'erroMetodologicoPotencial',
];
const FORBIDDEN_KEYS = /(?:name|email|phone|telefone|cpf|token|password|senha|access_token|refresh_token)/i;

function fail(message) {
  throw new Error(`F19_INPUT_INVALID: ${message}`);
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function mean(values) {
  return values.length ? Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2)) : null;
}

function countValues(values) {
  return values.reduce((counts, value) => {
    counts[value] = (counts[value] ?? 0) + 1;
    return counts;
  }, {});
}

function assertNoSensitiveKeys(value, path = '$') {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.test(key)) fail(`campo não permitido em ${path}.${key}`);
    assertNoSensitiveKeys(child, `${path}.${key}`);
  }
}

function validateEvaluation(evaluation, index) {
  if (!evaluation || typeof evaluation !== 'object') fail(`avaliação ${index + 1} não é objeto`);
  for (const key of ['evaluatorId', 'scenarioId', 'area', 'classification', 'ratings', 'flags', 'evidence']) {
    if (!(key in evaluation)) fail(`avaliação ${index + 1} sem ${key}`);
  }
  if (typeof evaluation.evaluatorId !== 'string' || !evaluation.evaluatorId.trim()) fail(`evaluatorId inválido na avaliação ${index + 1}`);
  if (typeof evaluation.scenarioId !== 'string' || !evaluation.scenarioId.trim()) fail(`scenarioId inválido na avaliação ${index + 1}`);
  if (!CLASSIFICATIONS.has(evaluation.classification)) fail(`classificação inválida na avaliação ${index + 1}`);
  if (!EVIDENCE.has(evaluation.evidence)) fail(`evidence inválida na avaliação ${index + 1}`);
  for (const key of RATING_KEYS) {
    const value = evaluation.ratings?.[key];
    if (!Number.isInteger(value) || value < 1 || value > 5) fail(`nota ${key} inválida na avaliação ${index + 1}`);
  }
  for (const key of FLAG_KEYS) {
    if (!FLAGS.has(evaluation.flags?.[key])) fail(`flag ${key} inválida na avaliação ${index + 1}`);
  }
  if (evaluation.commentTags !== undefined && (!Array.isArray(evaluation.commentTags) || evaluation.commentTags.some((tag) => typeof tag !== 'string'))) {
    fail(`commentTags inválidas na avaliação ${index + 1}`);
  }
}

function summarizeRatings(evaluations) {
  return Object.fromEntries(RATING_KEYS.map((key) => {
    const values = evaluations.map((evaluation) => evaluation.ratings[key]);
    return [key, { mean: mean(values), median: median(values) }];
  }));
}

export function analyze(dataset) {
  if (!dataset || typeof dataset !== 'object') fail('dataset não é objeto');
  if (!Array.isArray(dataset.evaluations)) fail('evaluations deve ser um array');
  assertNoSensitiveKeys(dataset);
  dataset.evaluations.forEach(validateEvaluation);
  const evaluations = dataset.evaluations;
  const byScenario = new Map();
  for (const evaluation of evaluations) {
    const current = byScenario.get(evaluation.scenarioId) ?? [];
    current.push(evaluation);
    byScenario.set(evaluation.scenarioId, current);
  }
  const perScenario = Object.fromEntries([...byScenario.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([scenarioId, items]) => [scenarioId, {
      evaluations: items.length,
      evaluators: new Set(items.map((item) => item.evaluatorId)).size,
      classifications: countValues(items.map((item) => item.classification)),
      ratings: summarizeRatings(items),
      flags: Object.fromEntries(FLAG_KEYS.map((key) => [key, countValues(items.map((item) => item.flags[key]))])),
      evidence: countValues(items.map((item) => item.evidence)),
      commentsProvided: items.filter((item) => typeof item.comments === 'string' && item.comments.trim()).length,
      commentTags: countValues(items.flatMap((item) => item.commentTags ?? [])),
    }]));
  const divergences = Object.entries(perScenario)
    .filter(([, summary]) => Object.keys(summary.classifications).length > 1)
    .map(([scenarioId]) => scenarioId);
  const reviewRequired = Object.entries(perScenario)
    .filter(([scenarioId, summary]) => divergences.includes(scenarioId) || summary.evidence.nao || summary.evidence.parcial || FLAG_KEYS.some((key) => summary.flags[key].sim || summary.flags[key].incerto))
    .map(([scenarioId]) => scenarioId);
  const hasReference = dataset.humanReferenceValidated === true && evaluations.every((evaluation) => CLASSIFICATIONS.has(evaluation.humanReferenceClass));
  const accuracy = hasReference
    ? { overall: Number((evaluations.filter((evaluation) => evaluation.classification === evaluation.humanReferenceClass).length / evaluations.length).toFixed(3)), basis: 'referencia humana independente fornecida no dataset' }
    : { overall: null, basis: 'não calculada: fixture sintético ou referência humana independente ausente' };
  return {
    evaluationMode: dataset.datasetType ?? 'unspecified',
    humanValidationCompleted: dataset.datasetType === 'human_evaluation' && dataset.humanReferenceValidated === true,
    totalEvaluations: evaluations.length,
    distinctEvaluators: new Set(evaluations.map((evaluation) => evaluation.evaluatorId)).size,
    scenariosCovered: Object.keys(perScenario).length,
    overallRatings: summarizeRatings(evaluations),
    perScenario,
    divergences,
    qualitativeSignals: countValues(evaluations.flatMap((evaluation) => evaluation.commentTags ?? [])),
    commentsProvided: evaluations.filter((evaluation) => typeof evaluation.comments === 'string' && evaluation.comments.trim()).length,
    reviewRequired,
    accuracy,
    note: 'Resultados sintéticos não representam validação científica com pesquisadores; divergências devem ser adjudicadas antes de qualquer afirmação de desempenho.',
  };
}

function main() {
  const inputPath = process.argv[2];
  const outputPath = process.argv[3];
  if (!inputPath || process.argv.includes('--help')) {
    console.error('Uso: node scripts/analyze-d04-pilot-f19.mjs <avaliacoes.json> [saida.json]');
    process.exit(inputPath ? 0 : 2);
  }
  let dataset;
  try {
    dataset = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
    const report = analyze(dataset);
    const serialized = `${JSON.stringify(report, null, 2)}\n`;
    if (outputPath) fs.writeFileSync(outputPath, serialized, { mode: 0o600 });
    else process.stdout.write(serialized);
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'F19_INPUT_INVALID: erro desconhecido');
    process.exitCode = 1;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
