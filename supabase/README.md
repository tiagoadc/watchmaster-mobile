# Backend Supabase

## Aplicação

Revise o schema remoto antes do primeiro deploy, pois o projeto original não
possuía migrations versionadas. Em seguida:

```sh
supabase db push
supabase secrets set --env-file supabase/functions/.env
supabase functions deploy revenuecat-webhook --no-verify-jwt
supabase functions deploy editorial-publish --no-verify-jwt
supabase test db
```

Copie `supabase/functions/.env.example` para `supabase/functions/.env` e nunca
versione o arquivo preenchido. `EDITORIAL_AUTHOR_ID` deve ser o UUID de um
usuário Supabase reservado para a identidade editorial.

## RevenueCat

Configure o webhook com:

- URL: `https://<project-ref>.supabase.co/functions/v1/revenuecat-webhook`
- Header: `Authorization: Bearer <REVENUECAT_WEBHOOK_SECRET>`

O `app_user_id` enviado ao RevenueCat deve ser o UUID do usuário Supabase.
Eventos repetidos são serializados por `event.id`; eventos antigos ficam no
histórico, mas não sobrescrevem o estado mais recente.

## Publicação editorial

Envie `POST` para `editorial-publish` com:

- `x-editorial-run-id`: identificador estável e único da execução;
- `x-editorial-timestamp`: Unix timestamp em segundos (janela de 5 minutos);
- `x-editorial-signature`: `sha256=<hex>`.

A assinatura é HMAC-SHA256 de
`<timestamp>.<corpo JSON bruto>` com `EDITORIAL_WEBHOOK_SECRET`. Reenvios do
mesmo run id retornam o resultado já registrado. O corpo não escolhe o autor:
a função usa exclusivamente `EDITORIAL_AUTHOR_ID`.

Para publicar, o payload exige `decision=publish`, `confidence_score >= 0.75`,
título, corpo, citações e arrays não vazios de verificações factuais e legais,
todos com `passed: true`. Imagens exigem licença `approved`, origem da licença e
uma localização (`storage_path` ou `public_url`).
