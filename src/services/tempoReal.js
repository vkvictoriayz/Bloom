/*
 * Tempo real da Bloom (mensagens, digitação e presença) com Server-Sent Events.
 *
 * Cada aba aberta mantém UMA conexão de eventos com o servidor. Assim o navegador não precisa
 * perguntar a cada poucos segundos se há novidades: o servidor avisa quando algo acontece.
 * As conexões ficam na memória deste processo (a Bloom roda em um único servidor Node).
 */

const conexoes = new Map(); // "usuaria:12" -> Set<res>
const ouvintesPresenca = new Set();

export const chaveConta = (conta) => `${conta.tipo}:${conta.id}`;

export function estaOnline(conta) {
  return (conexoes.get(chaveConta(conta))?.size ?? 0) > 0;
}

/** Envia um evento para todas as abas abertas de uma conta. */
export function emitir(conta, tipo, dados = {}) {
  const lista = conexoes.get(chaveConta(conta));
  if (!lista?.size) return false;
  const corpo = `event: ${tipo}\ndata: ${JSON.stringify(dados)}\n\n`;
  for (const res of lista) {
    try {
      res.write(corpo);
    } catch {
      // A conexão caiu; ela é removida quando o evento "close" chegar.
    }
  }
  return true;
}

/** Avisa quando uma conta fica online (primeira aba) ou offline (última aba fechada). */
export function aoMudarPresenca(fn) {
  ouvintesPresenca.add(fn);
  return () => ouvintesPresenca.delete(fn);
}

function avisarPresenca(conta, online) {
  for (const fn of ouvintesPresenca) {
    Promise.resolve(fn(conta, online)).catch((e) => console.error("Presença:", e.message));
  }
}

/** Abre o fluxo de eventos para a conta autenticada. Retorna uma função chamada ao conectar. */
export function abrirFluxo(req, res, conta) {
  res.status(200).set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders?.();
  res.write("retry: 4000\n\n");

  const chave = chaveConta(conta);
  if (!conexoes.has(chave)) conexoes.set(chave, new Set());
  const lista = conexoes.get(chave);
  const primeira = lista.size === 0;
  lista.add(res);
  if (primeira) avisarPresenca(conta, true);

  // Comentário a cada 25 s para a conexão não ser encerrada por inatividade.
  const pulso = setInterval(() => {
    try {
      res.write(": ok\n\n");
    } catch {
      // ignorado: o "close" encerra o intervalo
    }
  }, 25000);

  req.on("close", () => {
    clearInterval(pulso);
    lista.delete(res);
    if (lista.size === 0) {
      conexoes.delete(chave);
      avisarPresenca(conta, false);
    }
  });

  emitir(conta, "pronto", { conectadoEm: new Date().toISOString() });
}
