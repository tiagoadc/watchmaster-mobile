/**
 * Chave geral do Premium.
 *
 * false (lançamento grátis): todos os recursos ficam liberados para qualquer
 * usuário logado, o RevenueCat não é inicializado e nenhuma tela ou botão de
 * assinatura aparece. É assim que a versão 1.0 vai para a App Store, sem
 * compras dentro do app.
 *
 * true (quando a assinatura estiver configurada): volta o comportamento pago,
 * com paywall, bloqueios e compra via RevenueCat. Ligue junto com a configuração
 * `premium_enforced` no Supabase (ver docs/ATIVAR_PREMIUM.md).
 */
export const PREMIUM_ENABLED = false;
