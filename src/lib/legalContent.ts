export const SUPPORT_EMAIL =
  process.env.EXPO_PUBLIC_SUPPORT_EMAIL?.trim() || 'adm.cronografo@gmail.com';

export const LEGAL_UPDATED_AT = '2 de dezembro de 2026';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '10.0.2.2', '::1']);

function isPublicHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (LOCAL_HOSTS.has(host) || host.endsWith('.local')) return false;
  return host.includes('.');
}

function asPublicUrl(value: string | undefined, originOnly = false): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(candidate);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (!isPublicHost(url.hostname)) return null;
    if (originOnly) return url.origin;
    return url.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

export function productionWebOrigin(): string | null {
  return asPublicUrl(process.env.EXPO_PUBLIC_WEB_URL, true);
}

export function legalDocumentUrl(topic: 'privacy' | 'terms'): string | null {
  const explicit = asPublicUrl(
    topic === 'privacy' ? process.env.EXPO_PUBLIC_PRIVACY_URL : process.env.EXPO_PUBLIC_TERMS_URL,
  );
  if (explicit) return explicit;
  const origin = productionWebOrigin();
  if (!origin) return null;
  return `${origin}/${topic === 'privacy' ? 'privacy' : 'terms'}`;
}

export const LEGAL_EXTERNAL = {
  terms: legalDocumentUrl('terms') ?? '',
  privacy: legalDocumentUrl('privacy') ?? '',
};

export type LegalTopic = 'hub' | 'privacy' | 'terms' | 'delete';

export type LegalSection = {
  title: string;
  body: string;
};

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    title: '1. Quem somos',
    body:
      'O Watch Master é uma plataforma digital para colecionadores de relógios, disponível como aplicativo móvel e versão web. Esta política descreve quais dados coletamos, como usamos e quais direitos você tem.\n\nContato para privacidade e direitos do titular: ' +
      SUPPORT_EMAIL +
      '.',
  },
  {
    title: '2. Dados que coletamos',
    body:
      'Conta e perfil: e-mail, senha (armazenada de forma segura pelo provedor de autenticação), nome/apelido, username, sexo (se informado), foto de perfil e preferência de perfil público ou privado.\n\nColeção e conteúdo: relógios cadastrados (marca, modelo, ano, valor, notas, imagens), lista de desejos, manuais acessados, publicações no feed, curtidas e comentários.\n\nComunidade: amizades, mensagens de chat, presença online, notificações e denúncias eventualmente enviadas.\n\nAssinatura Premium: status do acesso (ativo ou expirado), datas de compra e expiração e metadados técnicos da loja e do RevenueCat. A compra do Premium ocorre somente no aplicativo. Não armazenamos o número do cartão.\n\nDados técnicos: identificadores de sessão, logs de erro e métricas agregadas de uso, necessários para segurança e funcionamento do serviço.',
  },
  {
    title: '3. Como usamos os dados',
    body:
      'Usamos os dados para criar e autenticar sua conta; exibir e sincronizar coleção, lista de desejos, feed e comunidade; aplicar limites do plano gratuito e recursos Premium; moderar conteúdo e proteger a comunidade; melhorar estabilidade, segurança e experiência; e cumprir obrigações legais quando aplicável.\n\nNão vendemos seus dados pessoais.',
  },
  {
    title: '4. Compartilhamento',
    body:
      'Podemos processar dados com provedores que operam a infraestrutura do Watch Master, como hospedagem e banco (Supabase), armazenamento de arquivos e, no app, plataformas de assinatura (Apple, Google e RevenueCat). Esses provedores atuam para prestar o serviço.\n\nConteúdo marcado como público (perfil público e publicações) pode ser visto por outros usuários, conforme suas configurações.',
  },
  {
    title: '5. Armazenamento e retenção',
    body:
      'Mantemos os dados enquanto sua conta existir e pelo tempo necessário para operação do serviço, segurança e obrigações legais. Ao excluir a conta, removemos ou anonimizamos os dados pessoais associados, salvo registros que a lei exija conservar temporariamente.',
  },
  {
    title: '6. Seus direitos',
    body:
      'Você pode acessar e corrigir dados do perfil no app, tornar o perfil público ou privado, solicitar informações pelo e-mail de contato e excluir a conta em Perfil → Privacidade → Excluir conta.',
  },
  {
    title: '7. Exclusão de conta e assinaturas',
    body:
      'A exclusão remove o acesso à conta e aos dados pessoais vinculados. Publicações editoriais da equipe Watch Master não são da sua conta.\n\nSe você tiver assinatura Premium ativa pela Apple ou Google, cancele também a renovação automática nas configurações da respectiva loja. A exclusão da conta no Watch Master não cancela automaticamente a cobrança da loja.',
  },
  {
    title: '8. Segurança e menores',
    body:
      'Adotamos medidas técnicas e organizacionais razoáveis (autenticação, controle de acesso e HTTPS). Nenhum sistema é 100% seguro.\n\nO Watch Master não é destinado a menores de 13 anos. Se soubermos que coletamos dados de criança sem consentimento adequado, tomaremos medidas para excluí-los.',
  },
  {
    title: '9. Alterações',
    body:
      'Podemos atualizar esta política. A data no topo indica a versão vigente. Mudanças relevantes podem ser comunicadas no app ou por e-mail.',
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    title: '1. Aceitação',
    body:
      'Ao criar uma conta ou usar o Watch Master, você concorda com estes Termos e com a Política de Privacidade.',
  },
  {
    title: '2. O serviço',
    body:
      'O Watch Master oferece ferramentas para organizar coleções de relógios, lista de desejos, comunidade, chat, eventos, benefícios e um feed editorial e da comunidade. Alguns recursos exigem plano Premium.',
  },
  {
    title: '3. Conta',
    body:
      'Você é responsável por manter a confidencialidade das credenciais e por toda atividade na conta. Informe dados verdadeiros e atualize o perfil quando necessário. Contas usadas de forma abusiva podem ser suspensas ou removidas.',
  },
  {
    title: '4. Premium',
    body:
      'A compra e o gerenciamento da assinatura Premium do Watch Master ocorrem no aplicativo, por meio das lojas Apple e Google (e integração RevenueCat). Preços, períodos de teste e renovação seguem as regras da loja em que a compra foi feita. A exclusão da conta não cancela a assinatura da loja.',
  },
  {
    title: '5. Conteúdo do usuário',
    body:
      'Você mantém os direitos sobre o conteúdo que envia (fotos, textos, comentários) e concede ao Watch Master licença para hospedar e exibir esse conteúdo conforme o funcionamento do produto, inclusive em perfil público e no feed, quando aplicável.\n\nÉ proibido publicar conteúdo ilegal, ofensivo, que viole direitos de terceiros, spam ou tentativas de comprometer a segurança da plataforma.',
  },
  {
    title: '6. Conteúdo editorial',
    body:
      'Artigos e materiais da equipe Watch Master pertencem ao Watch Master ou a licenciadores. A leitura não transfere direitos de reprodução comercial.',
  },
  {
    title: '7. Disponibilidade',
    body:
      'Nos esforçamos para manter o serviço disponível, mas não garantimos operação ininterrupta. Podemos alterar, suspender ou descontinuar funcionalidades com aviso razoável quando possível.',
  },
  {
    title: '8. Limitação de responsabilidade',
    body:
      'O Watch Master é fornecido “como está”. Na máxima extensão permitida pela lei, não nos responsabilizamos por danos indiretos, lucros cessantes ou perda de dados decorrentes do uso ou da impossibilidade de uso do serviço, salvo dolo ou culpa grave.',
  },
  {
    title: '9. Encerramento',
    body:
      'Você pode excluir sua conta a qualquer momento em Perfil → Privacidade → Excluir conta. Também podemos encerrar contas que violem estes Termos. Assinaturas de loja devem ser canceladas nas configurações da Apple ou da Google para evitar cobranças futuras.',
  },
  {
    title: '10. Contato',
    body: 'Dúvidas sobre estes Termos: ' + SUPPORT_EMAIL + '.',
  },
];

export const PERMISSION_ITEMS = [
  {
    title: 'Galeria de fotos',
    body: 'Usada somente quando você escolhe uma imagem para avatar, relógio, lista de desejos ou publicação no Feed.',
  },
  {
    title: 'Notificações',
    body: 'Avisos de chat, amizades e novidades. Você pode recusar ou desligar depois nos ajustes do aparelho.',
  },
  {
    title: 'Não solicitamos',
    body: 'Câmera, microfone, localização e rastreamento entre apps. Não rastreamos você em outros apps para publicidade.',
  },
];

export function isMissingDeleteAccountFunction(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String(error.code) : '';
  const message = 'message' in error ? String(error.message) : '';
  return (
    code === 'PGRST202' ||
    code === '42883' ||
    message.includes('Could not find the function') ||
    message.includes('schema cache') ||
    (/delete_own_account/i.test(message) && /does not exist|não existe|not find/i.test(message))
  );
}

export const MISSING_DELETE_FUNCTION_MESSAGE =
  'A exclusão de conta ainda não está disponível. Aplique o script FIX_L_delete_own_account.sql no Supabase e tente novamente.';
