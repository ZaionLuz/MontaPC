#!/usr/bin/env bash
# Build na Vercel: aplica migrações e popula o catálogo antes de compilar.
set -euo pipefail
if [ -n "${DATABASE_URL:-}" ]; then
  pnpm prisma migrate deploy
  pnpm prisma db seed
else
  echo "DATABASE_URL ausente: pulando migrações e seed."
fi
pnpm next build
