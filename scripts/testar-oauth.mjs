// Confere a configuração do login com Google e GitHub, sem precisar entrar em nenhuma conta.
// Uso: npm run oauth:testar
// Manda um código falso para cada provedor: a resposta diz se o ID e a chave secreta são aceitos.
import { urlApp, urlRetorno } from "../src/services/oauth.js";

const chave = (nome) => String(process.env[nome] ?? "").trim().replace(/^["']|["']$/g, "").trim();
const ok = (t) => console.log(`  ✔ ${t}`);
const falha = (t) => console.log(`  ✘ ${t}`);
let problemas = 0;
const erro = (t) => {
  problemas++;
  falha(t);
};

const base = urlApp();
console.log(`\nEndereço do site (APP_URL/FRONTEND_URL): ${base}`);
if (!process.env.APP_URL && !process.env.FRONTEND_URL) console.log("  (nenhum definido no .env: usando o padrão)");
if (/:5173\b/.test(base)) erro("APP_URL/FRONTEND_URL está com a porta 5173, mas o npm run dev da Bloom abre em http://localhost:3006. Use o endereço que aparece no npm run dev.");
if (base.endsWith("/")) erro("Tire a barra do fim do APP_URL.");

async function postar(url, corpo, json) {
  const r = await fetch(url, {
    method: "POST",
    headers: json ? { Accept: "application/json", "Content-Type": "application/json" } : { "Content-Type": "application/x-www-form-urlencoded" },
    body: json ? JSON.stringify(corpo) : new URLSearchParams(corpo),
    signal: AbortSignal.timeout(10000),
  });
  return r.json().catch(() => ({}));
}

// ---------- Google ----------
console.log("\nGOOGLE");
const gId = chave("GOOGLE_CLIENT_ID");
const gSegredo = chave("GOOGLE_CLIENT_SECRET");
if (!gId || !gSegredo) erro("Falta GOOGLE_CLIENT_ID ou GOOGLE_CLIENT_SECRET no .env.");
else {
  if (!gId.endsWith(".apps.googleusercontent.com")) erro(`O GOOGLE_CLIENT_ID deve terminar com ".apps.googleusercontent.com" (o seu: ${gId.slice(0, 12)}…). Copie de novo do Google Cloud.`);
  if (!gSegredo.startsWith("GOCSPX-")) console.log("  ! A chave secreta do Google costuma começar com GOCSPX-. Confira se não colou o ID no lugar dela.");
  try {
    const r = await postar("https://oauth2.googleapis.com/token", {
      code: "teste-bloom",
      client_id: gId,
      client_secret: gSegredo,
      redirect_uri: urlRetorno(base, "google"),
      grant_type: "authorization_code",
    });
    if (r.error === "invalid_grant") ok("ID e chave secreta aceitos pelo Google.");
    else if (r.error === "invalid_client" && /not found/i.test(r.error_description ?? ""))
      erro("O Google não encontrou esse ID do cliente. Copie de novo em Google Cloud › APIs e serviços › Credenciais (projeto certo no topo).");
    else if (r.error === "invalid_client") erro("O ID existe, mas a chave secreta está errada. Copie de novo (ou crie uma nova) no cliente OAuth do Google Cloud.");
    else console.log(`  ? Resposta do Google: ${r.error ?? "?"} ${r.error_description ?? ""}`);
  } catch (e) {
    console.log(`  ? Não foi possível falar com o Google: ${e.message}`);
  }
  console.log(`  → No Google Cloud, em "URIs de redirecionamento autorizados", precisa estar EXATAMENTE:\n      ${urlRetorno(base, "google")}`);
  console.log(`  → E sua conta Google precisa estar em "Usuários de teste" (Tela de permissão OAuth › Público-alvo).`);
}

// ---------- GitHub ----------
console.log("\nGITHUB");
const hId = chave("GITHUB_CLIENT_ID");
const hSegredo = chave("GITHUB_CLIENT_SECRET");
if (!hId || !hSegredo) erro("Falta GITHUB_CLIENT_ID ou GITHUB_CLIENT_SECRET no .env.");
else {
  if (hSegredo === hId) erro("GITHUB_CLIENT_SECRET está igual ao ID. Gere um segredo em \"Gere um novo segredo do cliente\".");
  try {
    const r = await postar("https://github.com/login/oauth/access_token", { client_id: hId, client_secret: hSegredo, code: "teste-bloom", redirect_uri: urlRetorno(base, "github") }, true);
    if (r.error === "bad_verification_code") ok("ID, chave secreta e endereço de retorno aceitos pelo GitHub.");
    else if (r.error === "incorrect_client_credentials") erro("O GitHub recusou o ID ou a chave secreta. Gere um novo segredo no app e cole no .env.");
    else if (r.error === "redirect_uri_mismatch")
      erro(`O endereço de retorno não bate com o do app. Em "URL de retorno de chamada de autorização" coloque:\n      ${urlRetorno(base, "github")}`);
    else console.log(`  ? Resposta do GitHub: ${r.error ?? JSON.stringify(r).slice(0, 120)}`);
  } catch (e) {
    console.log(`  ? Não foi possível falar com o GitHub: ${e.message}`);
  }
  console.log(`  → No app do GitHub, "URL de retorno de chamada de autorização" precisa ser EXATAMENTE:\n      ${urlRetorno(base, "github")}`);
}

console.log(problemas ? `\n${problemas} problema(s) acima. Corrija no .env, salve e rode de novo.\n` : "\nTudo certo. Reinicie o npm run server e teste no navegador do computador.\n");
process.exit(problemas ? 1 : 0);
