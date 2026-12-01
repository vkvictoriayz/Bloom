// Testa o envio de e-mail com a configuração do .env.
// Uso: npm run email:testar -- voce@exemplo.com
import { botaoEmail, enviarEmail, servicoEmail } from "../src/services/email.js";

const para = process.argv[2];
if (!para || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(para)) {
  console.log("Uso: npm run email:testar -- voce@exemplo.com");
  process.exit(1);
}

const servico = servicoEmail();
if (!servico) {
  console.log(`Nenhum serviço de e-mail configurado no .env.

Para usar o Gmail (gratuito, envia para qualquer endereço):
  1. Ative a verificação em duas etapas na sua conta Google.
  2. Crie uma "senha de app" em https://myaccount.google.com/apppasswords
  3. Adicione ao .env:
       SMTP_HOST=smtp.gmail.com
       SMTP_PORT=465
       SMTP_USUARIO=seuemail@gmail.com
       SMTP_SENHA=a senha de app de 16 letras (sem espaços)
       EMAIL_REMETENTE=Bloom <seuemail@gmail.com>
  4. Rode este comando de novo.`);
  process.exit(1);
}

console.log(`Enviando um e-mail de teste para ${para} via ${servico}…`);
try {
  const base = (process.env.FRONTEND_URL || process.env.APP_URL || "http://localhost:3006").replace(/\/$/, "");
  await enviarEmail(
    {
      para,
      assunto: "Teste de e-mail da Bloom",
      texto: `Se você recebeu esta mensagem, o envio de e-mails da Bloom está funcionando.\n\n${base}`,
      html: `<p>Se você recebeu esta mensagem, o envio de e-mails da Bloom está funcionando. 🎉</p>${botaoEmail(base, "Abrir a Bloom")}`,
    },
    { lancar: true }
  );
  console.log("Enviado! Confira a caixa de entrada (e o spam).");
} catch (e) {
  console.error(`Falhou: ${e.message}`);
  if (/535|AUTH/.test(e.message)) {
    console.error("Dica: no Gmail, a SMTP_SENHA precisa ser uma \"senha de app\" (não a senha normal da conta).");
  }
  process.exit(1);
}
