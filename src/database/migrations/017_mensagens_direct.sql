-- Mensagens no estilo Direct: entrega confirmada, solicitações, preferências por conversa e presença.
-- Nada é apagado: as conversas e mensagens existentes continuam como estão.

-- Confirmação de entrega (o servidor só grava quando o aparelho da outra pessoa recebe a mensagem).
ALTER TABLE MENSAGEM ADD COLUMN entregue_em DATETIME NULL;
ALTER TABLE MENSAGEM_DIRETA ADD COLUMN entregue_em DATETIME NULL;

-- Solicitações de mensagem entre candidatas. As conversas que já existem ficam aceitas.
ALTER TABLE CONVERSA_DIRETA ADD COLUMN estado ENUM('pendente', 'aceita', 'recusada') NOT NULL DEFAULT 'aceita';
ALTER TABLE CONVERSA_DIRETA ADD COLUMN iniciada_por INT NULL;

-- Preferências de cada pessoa em cada conversa ("d<id>" entre candidatas, "c<id>" com empresa).
-- oculta_ate: "excluir da minha caixa" esconde só para quem excluiu as mensagens anteriores a essa data.
CREATE TABLE IF NOT EXISTS CONVERSA_PREFERENCIA (
  id_preferencia INT AUTO_INCREMENT PRIMARY KEY,
  conversa_ref VARCHAR(20) NOT NULL,
  tipo_conta ENUM('usuaria', 'empresa') NOT NULL,
  id_conta INT NOT NULL,
  fixada_em DATETIME NULL,
  silenciada TINYINT(1) NOT NULL DEFAULT 0,
  tema VARCHAR(20) NULL,
  oculta_ate DATETIME NULL,
  bloqueada_em DATETIME NULL,
  atualizada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_conversa_preferencia (conversa_ref, tipo_conta, id_conta),
  KEY ix_conversa_preferencia_conta (tipo_conta, id_conta)
);

-- Último acesso e privacidade do status de atividade.
CREATE TABLE IF NOT EXISTS PRESENCA (
  tipo_conta ENUM('usuaria', 'empresa') NOT NULL,
  id_conta INT NOT NULL,
  ultimo_acesso DATETIME NULL,
  mostrar_atividade TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (tipo_conta, id_conta)
);
