# F15 — ambiente sintético local

Este harness é exclusivamente local e descartável. Ele não reutiliza R1, o
E2E remoto, Alpha ou produção.

## Identidade

- stack: `darcy-e2e-f15-scientific-review`
- Auth sintético: loopback
- PostgreSQL: loopback
- provider científico: `fake`, determinístico e sem saída externa
- contas: A/B sintéticas fornecidas somente por variáveis do processo

O backend deve iniciar com `DARCY_E2E_GUARD=enabled`,
`DARCY_E2E_LOCAL_OPERATIONAL_VERIFIED=enabled`,
`DARCY_SCIENTIFIC_DIAGNOSIS_PROVIDER=fake` e
`DARCY_SCIENTIFIC_DIAGNOSIS_ENABLED=enabled`. `DATABASE_URL` e `DIRECT_URL`
devem apontar para o PostgreSQL descartável em loopback, nunca para um perfil
remoto.

## Ciclo operacional

1. Criar um PostgreSQL temporário com label `darcy.scope=f15-scientific-review`.
2. Aplicar as migrations com `prisma migrate deploy` usando apenas as URLs
   locais.
3. Iniciar o Auth sintético e o backend local.
4. Exportar as credenciais sintéticas A/B no processo, sem registrá-las.
5. Executar:

   ```bash
   node scripts/run-scientific-review-f15-e2e.cjs
   ```

6. Confirmar a saída sanitizada de aprovação e cleanup `204/404`.
7. Encerrar somente os processos e o container criados para F15.

O runner recusa identidades remotas, exige o provider fake e valida loopback,
ownership, idempotência, histórico, conflito `409`, preservação do autosave e
cleanup. Ele não executa IA real nem migrations automaticamente.

O Playwright visual exige uma camada Auth sintética compatível no frontend. A
guarda frontend atual ainda aceita apenas a identidade fixa da R1; portanto,
sem uma extensão específica dessa guarda, o runner HTTP não deve ser
apresentado como homologação visual Playwright.
