import { normalizeUrl } from '../settings/preferences';

export async function sendDesktopMessage(
  origin: string,
  token: string,
  conversationId: string,
  requestId: string,
  text: string,
  signal?: AbortSignal,
): Promise<string> {
  let base: string;
  try {
    base = normalizeUrl(origin);
  } catch {
    throw new Error('Endereço do desktop inválido. Revise em Configurações.');
  }

  if (!base) {
    throw new Error('Configure o endereço do desktop em Configurações antes de enviar.');
  }

  const response = await fetch(`${base}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      conversationId,
      requestId,
      message: text,
      text,
    }),
    signal,
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Sessão não autorizada pelo desktop. Entre novamente ou verifique o servidor.');
    }
    throw new Error(`O desktop retornou erro (${response.status}).`);
  }

  const data = (await response.json()) as Record<string, unknown>;
  const reply =
    typeof data.reply === 'string'
      ? data.reply
      : typeof data.response === 'string'
        ? data.response
        : typeof data.text === 'string'
          ? data.text
          : typeof data.message === 'string'
            ? data.message
            : '';

  if (!reply.trim()) {
    throw new Error('O desktop respondeu sem conteúdo de texto.');
  }

  return reply;
}
