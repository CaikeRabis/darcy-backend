# DARCY Backend

## Infraestrutura

Consulte o [mapa permanente de infraestrutura e hospedagem](docs/INFRAESTRUTURA-HOSPEDAGEM.md)
antes de investigar EasyPanel, HostGator, Supabase ou os ambientes E2E.

## Planejamento DARCY 2.0

O plano mestre e o checklist verificável de requisitos estão em
[DARCY-2.0-PLANO-MESTRE.md](docs/governance/DARCY-2.0-PLANO-MESTRE.md) e
[DARCY-2.0-CHECKLIST-REQUISITOS.md](docs/governance/DARCY-2.0-CHECKLIST-REQUISITOS.md).
Eles são a fonte única para o acompanhamento D01–D13 e requisitos
complementares; os registros C01–C05 permanecem como histórico de decisões e
evidências.

## CI

O workflow `.github/workflows/ci.yml` executa em `push` e `pull_request`:

```bash
npm ci
npm run typecheck
npm run build
npm test
npx prisma validate
```

A CI usa apenas URLs PostgreSQL sintáticas e descartáveis para `prisma validate`; ela não
conecta ao Supabase, não executa migration, `db push` ou deploy, e não precisa de chaves de
IA, tokens ou credenciais reais.

Os smoke tests de IA real e os E2E autenticados permanecem manuais/protegidos. Eles não são
executados em `push` ou `pull_request`.
