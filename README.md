# Bloom

Plataforma que conecta mulheres a vagas de tecnologia. Front em React (Vite +
Tailwind) e API em Node.js (Express + Sequelize + MySQL) no **mesmo projeto**:
uma pasta `src/`, um `package.json` e um `npm install`.

## Estrutura (MVC)

```
src/
├── models/        M — tabelas do banco (Sequelize)
├── views/         V — o front em React
│   ├── main.jsx, App.jsx, index.css
│   ├── pages/         telas (públicas, candidata/, empresa/)
│   ├── components/    peças reutilizáveis das telas
│   ├── services/      chamadas do front para a API (/api/...)
│   ├── hooks/, lib/, utils/, data/, assets/
├── controllers/   C — regras de cada recurso (recebem a requisição, usam os models, respondem)
├── routes/        liga cada URL /api/... a uma função de controller
├── middlewares/   login obrigatório (token JWT)
├── services/      regras compartilhadas da API (notificações, CPF/CNPJ, e-mail, Mercado Pago…)
├── utils/         utilidades da API (JWT, senha, limitador de tentativas, documentos)
├── config/        conexão com o MySQL
├── database/      migrations SQL (rodam sozinhas ao iniciar a API)
├── app.js         configura o Express
└── server.js      conecta no banco, aplica as migrations e sobe a API
```

O front só fala com a API por HTTP (`src/views/services/api.js`); ele nunca
importa arquivos de models, controllers ou services da API.

## Como rodar

1. Execute `banco bloom.sql` no MySQL (cria o banco BLOOM).
2. Na raiz do projeto:
   ```bash
   npm install
   ```
   Toda a configuração fica em um único arquivo, o `.env` na raiz. Preencha pelo
   menos `DB_PASSWORD` e `JWT_SECRET`; as demais variáveis são opcionais.
3. Dois terminais, ambos na raiz:
   ```bash
   npm run server    # API   -> http://localhost:3001  (teste: /api/saude)
   npm run dev       # front -> http://localhost:3006
   ```
   A API reinicia ao rodar `npm run server` de novo; o front se atualiza sozinho.

### E-mail: confirmação de conta e "esqueci minha senha"

Sem configuração, os e-mails **não são enviados**: o link aparece no terminal do
`npm run server` (só em desenvolvimento). Para enviar de verdade, o jeito mais simples é o Gmail:

1. Na sua conta Google, ative a **verificação em duas etapas**.
2. Crie uma **senha de app** em <https://myaccount.google.com/apppasswords> (16 letras).
3. No `.env`, descomente e preencha:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USUARIO=seuemail@gmail.com
   SMTP_SENHA=asenhadeappsemespacos
   EMAIL_REMETENTE=Bloom <seuemail@gmail.com>
   ```
4. Teste: `npm run email:testar -- seuemail@gmail.com` e reinicie o `npm run server`.

Funciona com qualquer SMTP (Outlook: `smtp.office365.com` porta `587`; Brevo, Mailtrap…).
O Resend continua aceito (`RESEND_API_KEY` + `EMAIL_REMETENTE`).

### Login com Google e GitHub (opcional)

Só aparecem os botões dos provedores com credenciais (sem nenhuma, os botões somem).
Coloque no `.env` (e reinicie o `npm run server`):

```
APP_URL=http://localhost:3006
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
```

**Google** — <https://console.cloud.google.com/>
1. Crie um projeto. Em **APIs e serviços › Tela de permissão OAuth**, escolha "Externo",
   preencha nome do app e e-mail, e adicione seu e-mail em **Usuários de teste**.
2. Em **Credenciais › Criar credenciais › ID do cliente OAuth**, tipo **Aplicativo da Web**.
3. Em **URIs de redirecionamento autorizados**, adicione exatamente:
   `http://localhost:3006/api/auth/oauth/google/retorno`
4. Copie o ID e a chave secreta para o `.env`.

**GitHub** — <https://github.com/settings/developers> › **New OAuth App**
1. Homepage URL: `http://localhost:3006`
2. Authorization callback URL: `http://localhost:3006/api/auth/oauth/github/retorno`
3. Crie, copie o **Client ID** e gere um **Client secret** para o `.env`.

Como funciona: na primeira vez, a pessoa completa o cadastro (CPF etc.) com nome e e-mail
já preenchidos e o e-mail já confirmado; nas próximas, entra direto. Se já existir conta com
o mesmo e-mail, o login social é ligado a ela. Contas criadas assim não têm senha: dá para
criar uma em Configurações › Senha, e a exclusão da conta pede só a palavra EXCLUIR.

Para conferir tudo de uma vez: `npm run oauth:testar` (diz se o ID, a chave secreta e o
endereço de retorno estão certos).

Ao iniciar, a API mostra no terminal o endereço de retorno exato de cada provedor ativo —
ele precisa ser **idêntico** ao cadastrado no Google/GitHub (erro `redirect_uri_mismatch`).

**Em produção (ex.: Railway)**
1. Nas variáveis do serviço, defina `APP_URL=https://seu-dominio` (sem `/` no fim),
   `NODE_ENV=production` e as quatro credenciais acima.
2. No Google, adicione `https://seu-dominio/api/auth/oauth/google/retorno` em
   **URIs de redirecionamento** e `https://seu-dominio` em **Origens JavaScript**.
3. O GitHub aceita só uma callback por OAuth App: crie um segundo app para produção com
   `https://seu-dominio/api/auth/oauth/github/retorno` (e mantenha o de `localhost` para testes).
4. Enquanto a tela de permissão do Google estiver em "Teste", só os e-mails listados em
   **Usuários de teste** conseguem entrar. Para liberar a todas, clique em **Publicar app**.

**"O servidor da Bloom não está respondendo" no login** = a API parou. Olhe o
terminal do `npm run server`: a mensagem logo acima diz o motivo (o mais comum é
o MySQL desligado ou o `.env` sem `DB_PASSWORD`/`JWT_SECRET`).

Requer Node 20.6+.

## Documentação

- [docs/autenticacao.md](docs/autenticacao.md) — login, cadastro, CPF/CNPJ, segurança
- [docs/area-candidata.md](docs/area-candidata.md) — área da candidata
- [docs/area-empresa-premium.md](docs/area-empresa-premium.md) — área da empresa, notificações e Bloom Premium
- [docs/rede-social.md](docs/rede-social.md) — imagens nas publicações, edição, mensagens entre candidatas, ícones e seguir
- [docs/administracao.md](docs/administracao.md) — painel da equipe (`/admin`), `npm run admin:criar` e `npm run admin:senha`
- [docs/STATUS.md](docs/STATUS.md) — o que está feito e o que falta, por área (checklist)
