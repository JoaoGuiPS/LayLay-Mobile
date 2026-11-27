export type ChatMode = 'demo' | 'desktop';

export const MAX_PROMPT = 2000;

export function cleanTitle(input: string): string {
  return input.replace(/\s+/g, ' ').trim().slice(0, 60);
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function matchesTitle(title: string, filter: string): boolean {
  const q = normalizeSearch(filter);
  if (!q) return true;
  return normalizeSearch(title).includes(q);
}

export function demoReply(prompt: string): string {
  const clean = prompt.trim();
  const lower = clean.toLowerCase();

  if (lower.includes('estudar') || lower.includes('estudo')) {
    return 'Claro! Me diga qual assunto você quer estudar agora e podemos dividir em blocos curtos com perguntas de revisão no final. (Modo demonstração)';
  }
  if (lower.includes('organizar') || lower.includes('dia') || lower.includes('tarefa')) {
    return 'Vamos organizar seu dia: liste suas 3 prioridades principais e o horário disponível, que eu monto um plano simples com pausas. (Modo demonstração)';
  }
  if (lower.includes('oi') || lower.includes('olá') || lower.includes('ola') || lower.includes('tudo bem')) {
    return 'Oi! Que bom falar com você. Estou no modo demonstração agora, mas já podemos conversar ou testar o visual do chat!';
  }

  return `Recebi sua mensagem: "${clean.slice(0, 140)}${clean.length > 140 ? '…' : ''}".\n\nNo modo demonstração as respostas são simuladas localmente. Quando quiser usar o cérebro real, conecte o endereço do seu Laylay Desktop em Configurações.`;
}
