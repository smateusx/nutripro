export function friendlyFirebaseError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
  const message = err instanceof Error ? err.message : 'Algo deu errado.';

  if (code.includes('permission-denied') || message.includes('insufficient permissions')) {
    return 'Sem permissão. Saia e entre de novo para atualizar seu perfil, e confirme se as regras do Firestore foram publicadas.';
  }
  if (code.includes('email-already-in-use')) {
    return 'Este e-mail já possui conta. Tente entrar ou use outro e-mail.';
  }
  if (code.includes('wrong-password') || code.includes('invalid-credential')) {
    return 'E-mail ou senha incorretos. Confira e tente novamente.';
  }
  if (code.includes('user-not-found')) {
    return 'Não encontramos uma conta com este e-mail.';
  }
  if (code.includes('weak-password')) {
    return 'Use uma senha com pelo menos 6 caracteres.';
  }
  if (code.includes('invalid-email')) {
    return 'Digite um e-mail válido.';
  }
  if (code.includes('too-many-requests')) {
    return 'Muitas tentativas. Aguarde um momento e tente de novo.';
  }
  if (message.includes('index')) {
    return 'O banco ainda está preparando um índice. Atualize a página em alguns segundos.';
  }
  return message;
}
