import { DataTypes, QueryTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const opcoes = (tableName) => ({ tableName, freezeTableName: true, timestamps: false });
const TIPO_CONTA = DataTypes.ENUM("usuaria", "empresa");

// Tabelas criadas pela migração 016_rede_social_interacoes.sql.

export const PublicacaoEmpresaImagem = sequelize.define(
  "PublicacaoEmpresaImagem",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, field: "id_imagem" },
    publicacaoId: { type: DataTypes.INTEGER, allowNull: false, field: "id_publicacao_empresa" },
    ordem: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    chave: { type: DataTypes.CHAR(32), allowNull: false, unique: true },
    mime: { type: DataTypes.STRING(20), allowNull: false },
    dados: { type: DataTypes.BLOB("medium"), allowNull: false },
    largura: { type: DataTypes.INTEGER },
    altura: { type: DataTypes.INTEGER },
    criadaEm: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: "criada_em" },
  },
  opcoes("PUBLICACAO_EMPRESA_IMAGEM")
);

// Curtidas que não cabem em CURTIDA (empresa curtindo, ou curtida em publicação de empresa).
export const Reacao = sequelize.define(
  "Reacao",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, field: "id_reacao" },
    ref: { type: DataTypes.STRING(20), allowNull: false, field: "publicacao_ref" },
    contaTipo: { type: TIPO_CONTA, allowNull: false, field: "tipo_conta" },
    contaId: { type: DataTypes.INTEGER, allowNull: false, field: "id_conta" },
    criadaEm: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: "criada_em" },
  },
  opcoes("PUBLICACAO_REACAO")
);

// Comentários que não cabem em COMENTARIO (de empresa, ou em publicação de empresa).
export const ComentarioConta = sequelize.define(
  "ComentarioConta",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, field: "id_comentario" },
    ref: { type: DataTypes.STRING(20), allowNull: false, field: "publicacao_ref" },
    contaTipo: { type: TIPO_CONTA, allowNull: false, field: "tipo_conta" },
    contaId: { type: DataTypes.INTEGER, allowNull: false, field: "id_conta" },
    texto: { type: DataTypes.STRING(500), allowNull: false },
    criadoEm: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: "criado_em" },
  },
  opcoes("PUBLICACAO_COMENTARIO")
);

export const PublicacaoSalva = sequelize.define(
  "PublicacaoSalva",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, field: "id_salva" },
    ref: { type: DataTypes.STRING(20), allowNull: false, field: "publicacao_ref" },
    contaTipo: { type: TIPO_CONTA, allowNull: false, field: "tipo_conta" },
    contaId: { type: DataTypes.INTEGER, allowNull: false, field: "id_conta" },
    criadaEm: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: "criada_em" },
  },
  opcoes("PUBLICACAO_SALVA")
);

/**
 * Antes, cada publicação podia ter só uma imagem (índice único em PUBLICACAO_IMAGEM.id_publicacao).
 * Depois da migração 016 já existe um índice comum nessa coluna; aqui removemos o índice único,
 * descobrindo o nome dele no próprio banco (não depende de como a tabela foi criada).
 */
export async function liberarVariasImagens() {
  const unicos = await sequelize.query(
    `SELECT INDEX_NAME AS nome
       FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'PUBLICACAO_IMAGEM'
        AND NON_UNIQUE = 0 AND INDEX_NAME <> 'PRIMARY'
      GROUP BY INDEX_NAME
     HAVING COUNT(*) = 1 AND MAX(COLUMN_NAME) = 'id_publicacao'`,
    { type: QueryTypes.SELECT }
  );
  for (const { nome } of unicos) {
    await sequelize.query(`ALTER TABLE PUBLICACAO_IMAGEM DROP INDEX \`${nome}\``);
    console.log(`PUBLICACAO_IMAGEM: índice único ${nome} removido (várias imagens por publicação).`);
  }
}

// Tabelas criadas pela migração 017_mensagens_direct.sql.

export const ConversaPreferencia = sequelize.define(
  "ConversaPreferencia",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, field: "id_preferencia" },
    ref: { type: DataTypes.STRING(20), allowNull: false, field: "conversa_ref" },
    contaTipo: { type: TIPO_CONTA, allowNull: false, field: "tipo_conta" },
    contaId: { type: DataTypes.INTEGER, allowNull: false, field: "id_conta" },
    fixadaEm: { type: DataTypes.DATE, field: "fixada_em" },
    silenciada: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    tema: { type: DataTypes.STRING(20) },
    ocultaAte: { type: DataTypes.DATE, field: "oculta_ate" },
    ocultaAteId: { type: DataTypes.INTEGER, field: "oculta_ate_id" },
    bloqueadaEm: { type: DataTypes.DATE, field: "bloqueada_em" },
    atualizadaEm: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: "atualizada_em" },
  },
  opcoes("CONVERSA_PREFERENCIA")
);

export const Presenca = sequelize.define(
  "Presenca",
  {
    contaTipo: { type: TIPO_CONTA, allowNull: false, primaryKey: true, field: "tipo_conta" },
    contaId: { type: DataTypes.INTEGER, allowNull: false, primaryKey: true, field: "id_conta" },
    ultimoAcesso: { type: DataTypes.DATE, field: "ultimo_acesso" },
    mostrarAtividade: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: "mostrar_atividade" },
  },
  opcoes("PRESENCA")
);
