import { randomBytes } from "node:crypto";
import net from "node:net";
import tls from "node:tls";

/*
 * Cliente SMTP mínimo, só com módulos nativos do Node (sem dependências).
 * Serve para Gmail, Outlook, Brevo, Mailtrap etc.:
 *   - porta 465: TLS desde o início (SMTPS);
 *   - porta 587 (ou 25/2525): conexão simples que vira TLS com STARTTLS.
 * Autenticação AUTH LOGIN; corpo multipart (texto + HTML) em base64, então nenhuma linha
 * do corpo começa com "." e não é preciso "dot-stuffing".
 */

const TEMPO_LIMITE = 15000;

/** Lê respostas SMTP (inclusive as de várias linhas, "250-…" até "250 …"). */
function leitor(socket) {
  let buffer = "";
  let esperando = null;
  const prontas = [];

  const tentar = () => {
    // Uma resposta termina na linha "NNN texto" (com espaço depois do código).
    const linhas = buffer.split("\r\n");
    for (let i = 0; i < linhas.length - 1; i++) {
      if (/^\d{3} /.test(linhas[i]) || /^\d{3}$/.test(linhas[i])) {
        const bloco = linhas.slice(0, i + 1);
        buffer = linhas.slice(i + 1).join("\r\n");
        const resposta = { codigo: Number(bloco.at(-1).slice(0, 3)), texto: bloco.join("\n") };
        if (esperando) {
          const fn = esperando;
          esperando = null;
          fn.ok(resposta);
        } else prontas.push(resposta);
        return tentar();
      }
    }
  };

  const aoDados = (d) => {
    buffer += d.toString("utf8");
    tentar();
  };
  // Um único ouvinte de erro/fechamento por conexão, que rejeita a leitura que estiver esperando.
  const aoFalhar = (e) => {
    if (!esperando) return;
    const fn = esperando;
    esperando = null;
    fn.falha(e instanceof Error ? e : new Error("O servidor de e-mail fechou a conexão."));
  };
  socket.on("data", aoDados);
  socket.on("error", aoFalhar);
  socket.on("close", aoFalhar);

  return {
    proxima: () =>
      new Promise((ok, falha) => {
        if (prontas.length) return ok(prontas.shift());
        esperando = { ok, falha };
      }),
    parar: () => {
      socket.off("data", aoDados);
      socket.off("error", aoFalhar);
      socket.off("close", aoFalhar);
    },
  };
}

async function comando(conexao, linha, esperados, rotulo) {
  if (linha !== null) conexao.socket.write(`${linha}\r\n`);
  const r = await conexao.leitor.proxima();
  if (!esperados.includes(r.codigo)) {
    // Nunca mostra usuário/senha nem o corpo nos erros: quem chama passa um rótulo nesses casos.
    const mostrado = rotulo ?? (linha === null ? "(conexão)" : linha.split(" ")[0]);
    throw new Error(`SMTP respondeu ${r.codigo} para ${mostrado}: ${r.texto.split("\n").at(-1).slice(4)}`);
  }
  return r;
}

// O nome do servidor (SNI) só pode ser enviado quando o host é um nome, não um IP.
const nomeTls = (host) => (net.isIP(host) ? undefined : host);

function conectar({ host, porta, seguro }) {
  return new Promise((ok, falha) => {
    const opcoes = { host, port: porta, servername: nomeTls(host), timeout: TEMPO_LIMITE };
    const socket = seguro ? tls.connect(opcoes, () => ok(socket)) : net.connect(opcoes, () => ok(socket));
    socket.setTimeout(TEMPO_LIMITE, () => socket.destroy(new Error("Tempo esgotado falando com o servidor de e-mail.")));
    socket.once("error", falha);
  });
}

function subirParaTls(socket, host) {
  return new Promise((ok, falha) => {
    const seguro = tls.connect({ socket, servername: nomeTls(host) }, () => ok(seguro));
    seguro.once("error", falha);
  });
}

const base64 = (texto) => Buffer.from(texto, "utf8").toString("base64");
const quebrar = (b64) => b64.replace(/.{1,76}/g, "$&\r\n").trimEnd();
const cabecalhoUtf8 = (texto) => `=?UTF-8?B?${base64(texto)}?=`;

/** "Bloom <bloom@exemplo.com>" → { nome: "Bloom", email: "bloom@exemplo.com" } */
function lerEndereco(valor) {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(valor);
  return m ? { nome: m[1].replace(/^"|"$/g, ""), email: m[2].trim() } : { nome: "", email: valor.trim() };
}

function montarMensagem({ de, para, assunto, texto, html }) {
  const remetente = lerEndereco(de);
  const fronteira = `bloom-${randomBytes(12).toString("hex")}`;
  const dominio = remetente.email.split("@")[1] ?? "localhost";
  return [
    `From: ${remetente.nome ? `${cabecalhoUtf8(remetente.nome)} ` : ""}<${remetente.email}>`,
    `To: <${para}>`,
    `Subject: ${cabecalhoUtf8(assunto)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${randomBytes(16).toString("hex")}@${dominio}>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${fronteira}"`,
    "",
    `--${fronteira}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    quebrar(base64(texto ?? "")),
    `--${fronteira}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    quebrar(base64(html ?? texto ?? "")),
    `--${fronteira}--`,
    "",
  ].join("\r\n");
}

/**
 * Envia um e-mail por SMTP. Lança erro (com mensagem legível) se algo falhar.
 * config: { host, porta, usuario, senha, de }
 */
export async function enviarPorSmtp(config, { para, assunto, texto, html }) {
  const porta = Number(config.porta) || 465;
  const implicito = porta === 465;
  let socket = await conectar({ host: config.host, porta, seguro: implicito });
  let conexao = { socket, leitor: leitor(socket) };

  try {
    await comando(conexao, null, [220]);
    await comando(conexao, "EHLO bloom.local", [250]);

    if (!implicito) {
      await comando(conexao, "STARTTLS", [220]);
      conexao.leitor.parar();
      socket = await subirParaTls(socket, config.host);
      conexao = { socket, leitor: leitor(socket) };
      await comando(conexao, "EHLO bloom.local", [250]);
    }

    await comando(conexao, "AUTH LOGIN", [334]);
    await comando(conexao, base64(config.usuario), [334], "AUTH (usuário)");
    await comando(conexao, base64(config.senha), [235], "AUTH (senha) — confira SMTP_USUARIO e SMTP_SENHA");

    const remetente = lerEndereco(config.de).email;
    await comando(conexao, `MAIL FROM:<${remetente}>`, [250]);
    await comando(conexao, `RCPT TO:<${para}>`, [250, 251]);
    await comando(conexao, "DATA", [354]);
    await comando(conexao, `${montarMensagem({ de: config.de, para, assunto, texto, html })}\r\n.`, [250], "a mensagem");
    await comando(conexao, "QUIT", [221]).catch(() => {});
  } finally {
    socket.end();
  }
}
