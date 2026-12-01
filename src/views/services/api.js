const API_URL = import.meta.env?.VITE_API_URL ?? "/api";

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

const semApi = (resposta, dados) => [502, 503, 504].includes(resposta.status) && !dados?.erro;

/**
 * Sessão recusada pelo servidor (token vencido, conta excluída ou suspensa): apaga a sessão guardada
 * e leva para o login certo, em vez de deixar a pessoa presa em telas que só mostram erro.
 * (Não importa auth.js para evitar import circular; a chave é a mesma usada lá.)
 */
function encerrarSessao(motivo) {
  for (const armazenamento of [localStorage, sessionStorage]) {
    // Sessão e caches com dados da conta (os mesmos que auth.js limpa no logout).
    for (const chave of ["bloom_sessao", "bloom-perfil", "bloom-vagas-salvas"]) {
      try {
        armazenamento.removeItem(chave);
      } catch {
      }
    }
  }
  window.dispatchEvent(new Event("bloom-sessao-atualizada"));
  const caminho = window.location.pathname;
  const login = caminho.startsWith("/admin") ? "/admin/login" : caminho.startsWith("/empresa") ? "/empresa/login" : "/login";
  if (caminho !== login) window.location.assign(`${login}?sessao=${motivo}`);
}

export async function api(caminho, { method = "GET", corpo, token } = {}) {
  let resposta;
  let dados = null;

  for (let tentativa = 1; ; tentativa++) {
    try {
      resposta = await fetch(`${API_URL}${caminho}`, {
        method,
        headers: {
          ...(corpo ? { "Content-Type": "application/json" } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
    } catch {
      throw new Error("Não foi possível conectar ao servidor. Confira sua internet e tente novamente.");
    }

    dados = null;
    try {
      dados = await resposta.json();
    } catch {
    }

    if (!semApi(resposta, dados) || tentativa === 4) break;
    await esperar(tentativa * 1000);
  }

  if (semApi(resposta, dados)) {
    throw new Error("O servidor da Bloom não está respondendo. Confira o terminal do \"npm run server\" e tente de novo.");
  }

  if (token && (resposta.status === 401 || (resposta.status === 403 && dados?.suspensa))) {
    encerrarSessao(resposta.status === 401 ? "expirada" : "suspensa");
  }

  if (!resposta.ok) {
    const falha = new Error(dados?.erro ?? "Algo deu errado. Tente novamente.");
    // Campo que causou o erro (quando a API informa), para mostrar a mensagem junto dele.
    if (dados?.campo) falha.campo = dados.campo;
    throw falha;
  }

  return dados;
}

export function urlImagem(caminho) {
  if (typeof caminho === "string" && caminho.startsWith("/imagens/")) return `${API_URL}${caminho}`;
  return caminho || "";
}

export async function baixarArquivo(caminho, token, nomePadrao = "arquivo") {
  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    throw new Error("Não foi possível conectar ao servidor. Tente novamente.");
  }
  if (!resposta.ok) {
    const dados = await resposta.json().catch(() => null);
    throw new Error(dados?.erro ?? "Não foi possível baixar o arquivo.");
  }
  const cabecalho = resposta.headers.get("Content-Disposition") ?? "";
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(cabecalho)?.[1];
  const simples = /filename="([^"]+)"/i.exec(cabecalho)?.[1];
  const nome = utf8 ? decodeURIComponent(utf8) : simples || nomePadrao;
  const url = URL.createObjectURL(await resposta.blob());
  const link = Object.assign(document.createElement("a"), { href: url, download: nome });
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
