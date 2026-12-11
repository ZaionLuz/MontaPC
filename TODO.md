# TODO (depende do Zaion)

Itens que precisam de conta, token ou aprovação. O código já tem interface + mock; basta configurar.

- [ ] Conferir as specs listadas em `catalog/REVIEW.md` (placas-mãe primeiro).

## Preços (Fase 4)

- [ ] Definir `ADMIN_PASSWORD` e `CRON_SECRET` na Vercel (gere com `openssl rand -hex 32`).
- [ ] Mercado Livre: criar app em developers.mercadolivre.com.br, autorizar a conta e preencher
      `ML_CLIENT_ID`, `ML_CLIENT_SECRET` e `ML_REFRESH_TOKEN`. Até lá, roda o mock.
- [ ] Programa de afiliados do Mercado Livre: pegar o `matt_tool` e pôr em `AFFILIATE_LINKS`.
- [ ] Afiliados KaBuM!/Pichau/Terabyte/Amazon (Awin, Lomadee, Amazon Associados): quando aprovados,
      cadastrar a URL do feed CSV em `PRICE_FEEDS` e o modelo de link em `AFFILIATE_LINKS`.
- [ ] Plano Hobby da Vercel só roda cron 1x/dia: ajustar `vercel.json` ou usar agendador externo
      chamando `/api/cron/prices` com o `CRON_SECRET`.

## Frete (Fase 5)

- [ ] Conferir as regras de frete estimadas das lojas em `catalog/stores.ts` (valores, frete grátis e prazos).
- [ ] Opcional: criar conta no Melhor Envio e definir `MELHOR_ENVIO_TOKEN` para lojas sem regra.

## Alertas e usados (Fase 7)

- [ ] Criar conta no Resend, verificar o domínio e definir `RESEND_API_KEY`, `EMAIL_FROM` e `SITE_URL`.
      Sem isso, os e-mails de alerta só aparecem no log do servidor.
- [ ] Cadastrar usados conferidos em `/admin/usados` (manual; o site não raspa OLX/Facebook).
