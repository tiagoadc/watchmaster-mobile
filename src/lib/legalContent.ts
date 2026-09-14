export const SUPPORT_EMAIL =
  process.env.EXPO_PUBLIC_SUPPORT_EMAIL?.trim() || 'suporte@watchmaster.app';

export const LEGAL_EXTERNAL = {
  terms: process.env.EXPO_PUBLIC_TERMS_URL?.trim() || '',
  privacy: process.env.EXPO_PUBLIC_PRIVACY_URL?.trim() || '',
};

export type LegalTopic = 'hub' | 'privacy' | 'terms' | 'delete';

export type LegalSection = {
  title: string;
  body: string;
};

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    title: 'Quem somos',
    body: 'O Watch Master (“nós”) é um aplicativo para colecionadores de relógios. Esta política descreve quais dados coletamos, para que usamos e quais direitos você tem, em linha com a LGPD.',
  },
  {
    title: 'Dados que coletamos',
    body: 'Conta: e-mail, senha (criptografada pelo provedor de autenticação), nome, username, sexo e foto de perfil, se você informar. Coleção e lista de desejos: fotos e dados das peças que você cadastrar. Comunidade: publicações, comentários, curtidas, mensagens, amizades e denúncias. Assinatura: status Premium processado pela Apple/Google e pelo RevenueCat, sem armazenarmos o número do cartão. Técnico: token de notificação push, identificadores de sessão e registros de uso necessários para o app funcionar.',
  },
  {
    title: 'Permissões do aparelho',
    body: 'Galeria de fotos: só quando você escolhe uma imagem (avatar, relógio, desejo ou publicação). Notificações: para avisar sobre mensagens, amizades e novidades, se você autorizar. Não pedimos câmera, microfone, localização nem permissão de rastreamento (ATT). Banners de parceiros são conteúdos nossos, sem rastrear você entre apps.',
  },
  {
    title: 'Para que usamos',
    body: 'Criar e autenticar sua conta, exibir sua coleção, operar o Feed e o chat, processar a assinatura Premium, enviar avisos que você autorizou e cumprir obrigações legais. Não vendemos seus dados.',
  },
  {
    title: 'Compartilhamento',
    body: 'Usamos provedores para operar o serviço, como Supabase (banco e autenticação), Expo (envio de push) e a loja (Apple/Google) com RevenueCat para assinaturas. Login social, se usado, envolve Google ou Apple. Perfis públicos e publicações ficam visíveis para outros usuários do app.',
  },
  {
    title: 'Retenção e exclusão',
    body: 'Mantemos os dados enquanto a conta existir. Você pode excluir a conta em Perfil > Privacidade e dados. A exclusão remove o acesso e os dados pessoais associados, salvo o que a lei exigir conservar. Publicações editoriais automatizadas não são da sua conta.',
  },
  {
    title: 'Seus direitos',
    body: 'Você pode acessar e corrigir dados do perfil no app, tornar o perfil privado e solicitar exclusão da conta. Dúvidas: escreva para ' +
      SUPPORT_EMAIL +
      '.',
  },
  {
    title: 'Crianças',
    body: 'O Watch Master não se destina a menores de 13 anos. Não coletamos dados de crianças de forma intencional.',
  },
  {
    title: 'Atualizações',
    body: 'Podemos atualizar esta política. A versão vigente fica sempre nesta tela do aplicativo.',
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    title: 'Aceite',
    body: 'Ao criar uma conta ou usar o Watch Master, você concorda com estes Termos e com a Política de Privacidade. Se não concordar, não utilize o app.',
  },
  {
    title: 'Conta',
    body: 'Você é responsável pelas informações da conta e por manter a senha em sigilo. Perfis públicos podem ser vistos por outros colecionadores. Conteúdo ofensivo, spam ou violação de direitos de terceiros pode levar à suspensão.',
  },
  {
    title: 'Assinatura Premium',
    body: 'O Cronógrafo Premium é uma assinatura auto-renovável anual, com 7 dias de teste grátis para usuários elegíveis. O preço vigente é o exibido na tela de compra. O pagamento é cobrado na conta Apple ou Google. A renovação ocorre automaticamente, salvo cancelamento com pelo menos 24 horas de antecedência do fim do período vigente. Gerencie ou cancele em Ajustes do iPhone > Assinatura, ou pelo equivalente na Google Play. Restaurar compras está disponível no app.',
  },
  {
    title: 'Conteúdo',
    body: 'Você mantém os direitos sobre fotos e textos que enviar e nos concede licença para exibi-los no app. Não publique imagens ou textos de terceiros sem autorização. O Feed editorial é conteúdo automatizado com atribuição quando houver fonte.',
  },
  {
    title: 'Compras e loja',
    body: 'Assinaturas digitais são processadas pela Apple ou Google, não por nós. Reembolsos seguem as regras da loja. O acesso Premium pode levar alguns minutos para sincronizar após a compra ou restauração.',
  },
  {
    title: 'Limitação',
    body: 'O app é oferecido “como está”. Não garantimos disponibilidade ininterrupta. Na medida permitida pela lei, não respondemos por danos indiretos decorrentes do uso.',
  },
  {
    title: 'Contato',
    body: 'Dúvidas sobre estes termos: ' + SUPPORT_EMAIL + '.',
  },
];

export const PERMISSION_ITEMS = [
  {
    title: 'Galeria de fotos',
    body: 'Usada somente quando você escolhe uma imagem para avatar, relógio, lista de desejos ou publicação no Feed.',
  },
  {
    title: 'Notificações',
    body: 'Avisos de chat, amizades e novidades. Você pode recusar ou desligar depois em Ajustes do iPhone.',
  },
  {
    title: 'Não solicitamos',
    body: 'Câmera, microfone, localização e App Tracking Transparency. Não rastreamos você em outros apps para publicidade.',
  },
];
