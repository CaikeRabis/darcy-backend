import { loadF19EvaluationScenarios, runScientificEvaluation } from '../src/experiments/ScientificAIEvaluationBench'

async function main(): Promise<void> {
  const scenarios = loadF19EvaluationScenarios()
  const report = await runScientificEvaluation({
    provider: 'e2e-fake',
    model: 'f19-deterministic-fake',
    scenarios,
    budget: {
      maxRequests: 12,
      maxOutputTokens: 2_048,
      maxConcurrency: 1,
      timeoutMs: 15_000,
      maxRetries: 0,
    },
  })

  // O relatório deliberadamente contém apenas metadados e digests; prompts,
  // evidências sintéticas e quaisquer credenciais ficam fora da saída.
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'erro não identificado'
  process.stderr.write(`scientific-ai-bench: ${message}\n`)
  process.exitCode = 1
})
