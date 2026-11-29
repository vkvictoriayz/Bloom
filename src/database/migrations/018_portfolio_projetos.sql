-- Portfólio de projetos: mais informações, participantes (projetos colaborativos) e histórico de atividade.
-- Os projetos existentes continuam intactos; a criadora é a dona original (PROJETO_CANDIDATA.id_usuario).

ALTER TABLE PROJETO_CANDIDATA ADD COLUMN categoria VARCHAR(40) NULL;
ALTER TABLE PROJETO_CANDIDATA ADD COLUMN objetivo VARCHAR(500) NULL;
ALTER TABLE PROJETO_CANDIDATA ADD COLUMN documentacao TEXT NULL;
ALTER TABLE PROJETO_CANDIDATA ADD COLUMN links JSON NULL;
ALTER TABLE PROJETO_CANDIDATA ADD COLUMN atualizado_em DATETIME NULL;

-- Participantes além da criadora. status:
--   convidada  = a criadora convidou e a pessoa ainda não respondeu
--   solicitada = a pessoa clicou em "Quero colaborar" e a criadora ainda não respondeu
--   ativa      = participa e pode editar
--   recusada   = convite ou pedido recusado
CREATE TABLE IF NOT EXISTS PROJETO_PARTICIPANTE (
  id_participante INT AUTO_INCREMENT PRIMARY KEY,
  id_projeto INT NOT NULL,
  id_usuario INT NOT NULL,
  status ENUM('convidada', 'solicitada', 'ativa', 'recusada') NOT NULL,
  contribuicao VARCHAR(300) NULL,
  mensagem VARCHAR(300) NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  respondido_em DATETIME NULL,
  UNIQUE KEY uq_projeto_participante (id_projeto, id_usuario),
  KEY ix_projeto_participante_usuaria (id_usuario, status),
  CONSTRAINT fk_projeto_participante_projeto FOREIGN KEY (id_projeto) REFERENCES PROJETO_CANDIDATA (id_projeto) ON DELETE CASCADE
);

-- Histórico real de atividade (base do gráfico de contribuições). Só registra o que aconteceu de fato.
CREATE TABLE IF NOT EXISTS PROJETO_ATIVIDADE (
  id_atividade INT AUTO_INCREMENT PRIMARY KEY,
  id_projeto INT NOT NULL,
  id_usuario INT NOT NULL,
  tipo VARCHAR(20) NOT NULL,
  detalhe VARCHAR(200) NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_projeto_atividade_usuaria (id_usuario, criado_em),
  KEY ix_projeto_atividade_projeto (id_projeto, criado_em),
  CONSTRAINT fk_projeto_atividade_projeto FOREIGN KEY (id_projeto) REFERENCES PROJETO_CANDIDATA (id_projeto) ON DELETE CASCADE
);
