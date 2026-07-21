export function friendlyFirebaseError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
  const message = err instanceof Error ? err.message : 'Algo deu errado.';

  if (code.includes('permission-denied') || message.includes('insufficient permissions')) {
    return 'Sem permissão. Saia e entre de novo para atualizar seu perfil, e confirme se as regras do Firestore foram publicadas.';
  }
  if (code.includes('email-already-in-use')) {
    return 'Este email já possui conta. Entre com email e senha ou use Continuar com Google.';
  }
  if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
    return 'Login com Google cancelado. Tente novamente quando quiser.';
  }
  if (code.includes('popup-blocked')) {
    return 'O navegador bloqueou o popup do Google. Permita popups para este site.';
  }
  if (code.includes('account-exists-with-different-credential')) {
    return 'Já existe uma conta com este email usando outro método. Entre com email e senha.';
  }
  if (code.includes('wrong-password') || code.includes('invalid-credential')) {
    return 'Email ou senha incorretos. Confira e tente novamente.';
  }
  if (code.includes('user-not-found')) {
    return 'Não encontramos uma conta com este email.';
  }
  if (code.includes('weak-password')) {
    return 'Use uma senha com pelo menos 6 caracteres.';
  }
  if (code.includes('invalid-email')) {
    return 'Digite um email válido.';
  }
  if (code.includes('too-many-requests')) {
    return 'Muitas tentativas. Aguarde um momento e tente de novo.';
  }
  if (code.includes('network-request-failed')) {
    return 'Falha de conexão. Verifique a internet e tente novamente.';
  }
  if (message.includes('index')) {
    return 'O banco ainda está preparando um índice. Atualize a página em alguns segundos.';
  }
  return message;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
