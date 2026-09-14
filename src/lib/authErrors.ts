export function getAuthErrorMessage(error: unknown): string {
  const message =
    error && typeof error === 'object' && 'message' in error
      ? String(error.message)
      : 'Ocorreu um erro inesperado.';

  if (message.includes('Invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }
  if (message.includes('User already registered')) {
    return 'Este e-mail já está cadastrado.';
  }
  if (message.includes('Password should be at least')) {
    return 'A senha deve ter pelo menos 6 caracteres.';
  }
  if (message.includes('Unable to validate email address')) {
    return 'E-mail inválido.';
  }
  if (message.includes('Email not confirmed')) {
    return 'Confirme seu e-mail antes de entrar.';
  }
  if (message.includes('Login cancelado')) {
    return 'Login cancelado.';
  }
  if (message.includes('OAuth')) {
    return 'Erro no login social. Tente novamente.';
  }

  return message;
}
