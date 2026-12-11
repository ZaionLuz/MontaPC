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

| Comando                                                           | O que faz                    |
| ----------------------------------------------------------------- | ---------------------------- |
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck`              | Qualidade                    |
| `pnpm test`                                                       | Testes de unidade (Vitest)   |
| `pnpm build && pnpm test:e2e`                                     | Testes e2e (Playwright)      |
| `pnpm db:reset`                                                   | Recria o banco e roda o seed |
| `pnpm parts:import arquivo.csv [--dry-run] [--partial]`           | Importa peças por CSV        |
| `pnpm prices:update [--only id] [--csv loja=arq.csv] [--dry-run]` | Atualiza preços              |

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

## Preços

Cada origem de preço implementa `PriceSource` (`src/integrations/prices/types.ts`):

- **Mercado Livre**: API oficial de busca. Com `ML_CLIENT_ID`, `ML_CLIENT_SECRET` e `ML_REFRESH_TOKEN`
  o token é renovado e guardado no banco. Sem credenciais, roda um mock (ofertas `DEMO`).
- **Feeds CSV** de lojas/afiliados em `PRICE_FEEDS`. Antes de baixar, o robô lê o `robots.txt`
  da loja, respeita `Crawl-delay` e espaça as requisições. Não há raspagem de páginas.
- **CSV manual** pelo `/admin/csv` ou `pnpm prices:update --csv loja=arquivo.csv`.

Cada anúncio é casado com uma peça por EAN, código do fabricante ou título (`src/domain/matching`).
Casamento seguro entra no ar; duvidoso vai para `/admin/revisao`; combos e notebooks são ignorados.
Mudanças de preço, PIX ou estoque viram histórico. Queda acima de 50% de uma vez vai para revisão.

O job roda por `GET /api/cron/prices` com `Authorization: Bearer $CRON_SECRET`
(agendado em `vercel.json`) ou pelo botão do painel `/admin` (senha em `ADMIN_PASSWORD`).

## Funcionalidades

- **Montador** (`/montar`) com checagem de compatibilidade, sugestão por orçamento (`/simples`) e comparação de builds (`/comparar`). Builds salvas viram link curto (`/b/<código>`).
- **Compra pronta** (`/comprar`): cenários menor preço / uma loja / até duas lojas, com frete pelo CEP (regras por loja ou Melhor Envio).
- **Notebooks** (`/notebooks`): filtro por uso e notas de upgrade.
- **Página da peça** (`/peca/<slug>`): ofertas, histórico de preço, alerta por e-mail, usados conferidos e ficha técnica.
- **Admin** (`/admin`): revisão de matching, importação CSV de ofertas e cadastro de usados.
- **Atualização de preços**: `pnpm prices:update` ou o cron `/api/cron/prices` (Bearer `CRON_SECRET`).
- **SEO e institucional**: `sitemap.xml`, `robots.txt`, OpenGraph, `/transparencia` e `/privacidade` (LGPD).

Variáveis de ambiente: veja `.env.example`. Pendências que dependem de contas externas: `TODO.md`.

## Deploy grátis na Vercel (passo a passo)

1. Em vercel.com, **Add New → Project** e importe este repositório.
2. No projeto, **Storage → Create → Neon (Postgres)** e conecte ao projeto. A `DATABASE_URL` entra sozinha.
3. Em **Settings → Environment Variables**, crie `ADMIN_PASSWORD` e `CRON_SECRET` (qualquer texto longo).
4. **Deployments → Redeploy.** O build aplica as migrações e cadastra o catálogo sozinho (`scripts/vercel-build.sh`).

Pronto: o site fica em `https://<projeto>.vercel.app`, o cron atualiza preços uma vez por dia
e o admin está em `/admin`. O resto (Mercado Livre, afiliados, e-mail) é opcional: veja `TODO.md`.
