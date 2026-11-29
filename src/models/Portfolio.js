import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const opcoes = (tableName) => ({ tableName, freezeTableName: true, timestamps: false });

// Tabelas criadas pela migração 018_portfolio_projetos.sql.

export const STATUS_PARTICIPANTE = ["convidada", "solicitada", "ativa", "recusada"];

export const ProjetoParticipante = sequelize.define(
  "ProjetoParticipante",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, field: "id_participante" },
    projetoId: { type: DataTypes.INTEGER, allowNull: false, field: "id_projeto" },
    usuariaId: { type: DataTypes.INTEGER, allowNull: false, field: "id_usuario" },
    status: { type: DataTypes.ENUM(...STATUS_PARTICIPANTE), allowNull: false },
    contribuicao: { type: DataTypes.STRING(300) },
    mensagem: { type: DataTypes.STRING(300) },
    criadoEm: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: "criado_em" },
    respondidoEm: { type: DataTypes.DATE, field: "respondido_em" },
  },
  opcoes("PROJETO_PARTICIPANTE")
);

export const ProjetoAtividade = sequelize.define(
  "ProjetoAtividade",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, field: "id_atividade" },
    projetoId: { type: DataTypes.INTEGER, allowNull: false, field: "id_projeto" },
    usuariaId: { type: DataTypes.INTEGER, allowNull: false, field: "id_usuario" },
    tipo: { type: DataTypes.STRING(20), allowNull: false },
    detalhe: { type: DataTypes.STRING(200) },
    criadoEm: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: "criado_em" },
  },
  opcoes("PROJETO_ATIVIDADE")
);
