# Watch Master: lançamento grátis e ativação do Premium

O app tem uma chave única para o Premium, com duas metades que andam juntas:

| Onde | Chave | Lançamento grátis | Premium ligado |
|---|---|---|---|
| App (`src/constants/features.ts`) | `PREMIUM_ENABLED` | `false` | `true` |
| Supabase (`public.app_settings`) | `premium_enforced` | `false` | `true` |

Com tudo em `false`, qualquer usuário logado usa todos os recursos. O app
não inicializa o RevenueCat e não mostra paywall, preços nem "Assinar". O web
lê `premium_enforced` e também libera tudo.

---

## Fase 1: publicar a versão 1.0 grátis (agora)

1. **Supabase:** rode `watch-collector-suite/supabase/dashboard-run/FIX_M_premium_switch.sql`
   no SQL Editor do projeto `rrpjpboaswjnbhvgmlcl`. A última linha deve retornar
   `premium_enforced = false`.
2. **Novo build iOS:** o build 6 ainda tem os bloqueios Premium e seria
   rejeitado. Gere um novo build com `PREMIUM_ENABLED = false`:
   ```
   eas build --platform ios --profile production
   eas submit --platform ios --latest
   ```
   (`autoIncrement` no `eas.json` sobe o número do build sozinho.)
3. **App Store Connect, versão 1.0:**
   - troque a compilação 6 pelo build novo;
   - preencha a conta de demonstração e o contato da revisão;
   - não adicione compras/assinaturas a esta versão;
   - envie para revisão.

---

## Fase 2: ativar o Premium (depois que o app estiver publicado)

### 2.1 Apple (você precisa fazer: contratos e banco)
1. App Store Connect > **Negócios** (Agreements, Tax, and Banking): assine o
   **Contrato de apps pagos** e preencha dados bancários e fiscais.
2. App Store Connect > Watch Master > **Assinaturas**:
   - crie o grupo `Watch Master Premium`;
   - crie a assinatura anual (ex.: ID do produto `br.com.watchmaster.mobile.premium.annual`).
     O app procura o pacote anual da oferta atual;
   - defina o preço, o nome e a descrição em pt-BR e uma captura de tela para a revisão;
   - crie a oferta introdutória **teste gratuito de 7 dias**, porque o paywall promete "7 dias grátis".
3. Crie uma **chave de compras dentro do app** (Usuários e acesso > Integrações) para o RevenueCat.

### 2.2 RevenueCat
1. Cadastre o app iOS (`br.com.watchmaster.mobile`) com a chave de compras dentro do app.
2. Importe o produto anual e crie o entitlement **`premium`** (o código usa esse ID).
3. Crie a offering padrão (current) com o pacote **Annual** apontando para o produto.
4. Configure o webhook para a função `supabase/functions/revenuecat-webhook`.
5. Copie a chave pública iOS (`appl_...`).

### 2.3 Código e build 1.1
1. `src/constants/features.ts` → `PREMIUM_ENABLED = true`.
2. Configure `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` no ambiente do EAS (o `.env`
   fica fora do git e não vai para o build na nuvem):
   ```
   eas env:create --name EXPO_PUBLIC_REVENUECAT_IOS_API_KEY --value appl_xxx --environment production
   ```
3. `app.json` → `"version": "1.1.0"`.
4. Teste a compra no TestFlight com uma conta Sandbox.
5. `eas build --platform ios --profile production` e `eas submit --platform ios --latest`.

### 2.4 App Store Connect, versão 1.1
1. Crie a versão 1.1 e selecione o build novo.
2. Na seção **Compras dentro do app e assinaturas** da versão, adicione a
   assinatura anual. A primeira assinatura só é revisada junto com uma versão.
3. Na descrição, adicione de volta o bloco do Premium:
   > WATCH MASTER PREMIUM
   > Assine o Premium para liberar recursos exclusivos. A assinatura é renovada
   > automaticamente, a menos que seja cancelada pelo menos 24 horas antes do fim
   > do período. Gerencie ou cancele nos Ajustes da sua conta Apple.
   > Termos de Uso: https://www.watchmaster.com.br/terms
4. Nas notas para a revisão, explique onde fica o paywall (Perfil > Assinar Premium).
5. Envie para revisão.

### 2.5 Ligar a cobrança no servidor (só depois que a 1.1 estiver na loja)
```sql
update public.app_settings
set value = 'true'::jsonb, updated_at = now()
where key = 'premium_enforced';
```
**Atenção:** a partir desse momento, quem ainda estiver na versão 1.0 perde
o acesso às ações premium e não tem onde assinar. Faça isso só com a 1.1 já
publicada e, se possível, peça para os usuários atualizarem. Para voltar atrás,
rode o mesmo comando com `'false'::jsonb`.
