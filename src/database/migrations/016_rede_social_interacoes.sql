-- Rede social: várias imagens por publicação, imagens nas publicações de empresas
-- e interações entre qualquer tipo de conta (candidata ou empresa).
--
-- As curtidas e comentários de candidatas em publicações de candidatas continuam
-- nas tabelas CURTIDA e COMENTARIO (nada é migrado nem apagado). As tabelas abaixo
-- guardam as demais combinações, sempre identificando a publicação pela mesma
-- referência usada no compartilhamento por mensagem: "u<id>" (PUBLICACAO) ou
-- "e<id>" (PUBLICACAO_EMPRESA).

ALTER TABLE PUBLICACAO_IMAGEM ADD COLUMN ordem TINYINT UNSIGNED NOT NULL DEFAULT 0;
ALTER TABLE PUBLICACAO_IMAGEM ADD INDEX ix_publicacao_imagem_pub (id_publicacao, ordem);

CREATE TABLE IF NOT EXISTS PUBLICACAO_EMPRESA_IMAGEM (
  id_imagem INT AUTO_INCREMENT PRIMARY KEY,
  id_publicacao_empresa INT NOT NULL,
  ordem TINYINT UNSIGNED NOT NULL DEFAULT 0,
  chave CHAR(32) NOT NULL,
  mime VARCHAR(20) NOT NULL,
  dados MEDIUMBLOB NOT NULL,
  largura SMALLINT UNSIGNED NULL,
  altura SMALLINT UNSIGNED NULL,
  criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_publicacao_empresa_imagem_chave (chave),
  KEY ix_publicacao_empresa_imagem (id_publicacao_empresa, ordem),
  CONSTRAINT fk_publicacao_empresa_imagem FOREIGN KEY (id_publicacao_empresa) REFERENCES PUBLICACAO_EMPRESA (id_publicacao_empresa) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS PUBLICACAO_REACAO (
  id_reacao INT AUTO_INCREMENT PRIMARY KEY,
  publicacao_ref VARCHAR(20) NOT NULL,
  tipo_conta ENUM('usuaria', 'empresa') NOT NULL,
  id_conta INT NOT NULL,
  criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_publicacao_reacao (publicacao_ref, tipo_conta, id_conta),
  KEY ix_publicacao_reacao_conta (tipo_conta, id_conta)
);

CREATE TABLE IF NOT EXISTS PUBLICACAO_COMENTARIO (
  id_comentario INT AUTO_INCREMENT PRIMARY KEY,
  publicacao_ref VARCHAR(20) NOT NULL,
  tipo_conta ENUM('usuaria', 'empresa') NOT NULL,
  id_conta INT NOT NULL,
  texto VARCHAR(500) NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_publicacao_comentario (publicacao_ref, criado_em),
  KEY ix_publicacao_comentario_conta (tipo_conta, id_conta)
);

CREATE TABLE IF NOT EXISTS PUBLICACAO_SALVA (
  id_salva INT AUTO_INCREMENT PRIMARY KEY,
  publicacao_ref VARCHAR(20) NOT NULL,
  tipo_conta ENUM('usuaria', 'empresa') NOT NULL,
  id_conta INT NOT NULL,
  criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_publicacao_salva (tipo_conta, id_conta, publicacao_ref),
  KEY ix_publicacao_salva_ref (publicacao_ref)
);
