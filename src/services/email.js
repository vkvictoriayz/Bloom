import { enviarPorSmtp } from "./smtp.js";

/*
 * Envio de e-mails (confirmação de e-mail, redefinição de senha…). Usa o primeiro configurado no .env:
 *   1. SMTP (Gmail com "senha de app", Outlook, Brevo, Mailtrap…): SMTP_HOST, SMTP_PORT, SMTP_USUARIO, SMTP_SENHA
 *   2. Resend (API): RESEND_API_KEY
 * EMAIL_REMETENTE é o "De:" (ex.: Bloom <seuemail@gmail.com>). No SMTP, se faltar, usa o SMTP_USUARIO.
 * Sem nenhum dos dois, em desenvolvimento o e-mail (com o link) aparece no terminal do "npm run server".
 */

const smtpConfigurado = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USUARIO && process.env.SMTP_SENHA);
const resendConfigurado = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_REMETENTE);

export function emailConfigurado() {
  return smtpConfigurado() || resendConfigurado();
}

/** Qual serviço está em uso (para mensagens e para o comando de teste). */
export function servicoEmail() {
  if (smtpConfigurado()) return `SMTP (${process.env.SMTP_HOST}:${process.env.SMTP_PORT || 465})`;
  if (resendConfigurado()) return "Resend";
  return null;
}

// Tira espaços e aspas que costumam vir junto ao colar no .env (a senha de app do Gmail vem com espaços).
const limpar = (v) => String(v ?? "").trim().replace(/^["']|["']$/g, "");

const remetente = () => process.env.EMAIL_REMETENTE || `Bloom <${process.env.SMTP_USUARIO}>`;

/** Envia e devolve true/false. Com { lancar: true }, propaga o erro (usado pelo comando de teste). */
export async function enviarEmail({ para, assunto, html, texto }, { lancar = false } = {}) {
  if (!emailConfigurado()) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`\n[e-mail não configurado — mostrado aqui só em desenvolvimento]\nPara: ${para}\nAssunto: ${assunto}\n${texto}\n`);
    } else {
      console.warn("E-mail não enviado: configure o SMTP (SMTP_HOST, SMTP_USUARIO, SMTP_SENHA) ou o Resend no .env.");
    }
    if (lancar) throw new Error("Nenhum serviço de e-mail configurado no .env.");
    return false;
  }

  const corpo = { para, assunto, texto, html: html ? moldura(assunto, html) : undefined };
  try {
    if (smtpConfigurado()) {
      await enviarPorSmtp(
        { host: process.env.SMTP_HOST, porta: process.env.SMTP_PORT, usuario: limpar(process.env.SMTP_USUARIO), senha: limpar(process.env.SMTP_SENHA).replace(/\s+/g, ""), de: remetente() },
        corpo
      );
      return true;
    }

    const resposta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: remetente(), to: [para], subject: assunto, html: corpo.html, text: texto }),
      signal: AbortSignal.timeout(10000),
    });
    if (!resposta.ok) {
      const detalhe = await resposta.json().catch(() => null);
      throw new Error(`Resend respondeu HTTP ${resposta.status}${detalhe?.message ? `: ${detalhe.message}` : ""}`);
    }
    return true;
  } catch (e) {
    console.error("Falha ao enviar e-mail:", e.message);
    if (lancar) throw e;
    return false;
  }
}

/** Botão de ação para usar dentro do HTML dos e-mails. */
export function botaoEmail(link, rotulo) {
  return `<p style="margin:28px 0"><a href="${link}" style="display:inline-block;background:#85243d;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 26px;border-radius:999px">${rotulo}</a></p>
<p style="font-size:12px;color:#8a6f78">Se o botão não funcionar, copie e cole este endereço no navegador:<br><a href="${link}" style="color:#9c4a63;word-break:break-all">${link}</a></p>`;
}

/** Moldura visual da Bloom em volta do conteúdo (tabelas e estilos inline, que funcionam nos clientes de e-mail). */
function moldura(titulo, conteudo) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${titulo}</title></head>
<body style="margin:0;background:#fbf1f4;font-family:Arial,Helvetica,sans-serif;color:#3b2a30">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf1f4;padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #f2d5de">
<tr><td style="background:#5e1a32;padding:22px 28px;color:#ffffff;font-family:Georgia,serif;font-size:22px;letter-spacing:4px">BLOOM</td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.6">${conteudo}</td></tr>
<tr><td style="padding:16px 28px;background:#fbf1f4;font-size:12px;color:#8a6f78">Você recebeu este e-mail porque há uma conta da Bloom com este endereço.</td></tr>
</table></td></tr></table></body></html>`;
}
