# MontaPC

Montador de PC com compatibilidade, compra pronta multi-loja com frete, notebooks e modo simples.

## Rodando localmente

Requisitos: Node 22+, pnpm 10+, Docker (ou um Postgres 16 local).

```bash
cp .env.example .env
docker compose up -d        # Postgres em localhost:5432
pnpm install                # também gera o Prisma Client
pnpm db:migrate             # aplica as migrações
pnpm db:seed                # catálogo, lojas e ofertas demo (se DEMO_OFFERS=true)
pnpm dev
```

## Scripts

| Comando                                                 | O que faz                    |
| ------------------------------------------------------- | ---------------------------- |
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck`    | Qualidade                    |
| `pnpm test`                                             | Testes de unidade (Vitest)   |
| `pnpm build && pnpm test:e2e`                           | Testes e2e (Playwright)      |
| `pnpm db:reset`                                         | Recria o banco e roda o seed |
| `pnpm parts:import arquivo.csv [--dry-run] [--partial]` | Importa peças por CSV        |

## Estrutura

- `src/domain`: regras puras (sem React, sem banco), testadas isoladamente.
- `src/integrations`: integrações externas, cada uma atrás de uma interface.
- `src/server`: acesso a banco e serviços.
- `catalog/`: catálogo inicial (seed). Dados a conferir em `catalog/REVIEW.md`.

## Importar peças por CSV

Colunas obrigatórias: `type`, `brand`, `model`. Opcionais: `slug`, `mpn`, `ean`, `imageUrl`,
`specs` (JSON completo) e colunas `specs.<campo>` (ex.: `specs.socket`, `specs.powerConnectors.pcie8pin`).
Separador `,` ou `;`. Listas com `|` (`AM4|AM5`), booleanos `sim`/`não`, decimais com vírgula.
Os campos de cada tipo estão em `src/domain/parts/specs.ts`. Exemplo: `catalog/examples/parts-example.csv`.
