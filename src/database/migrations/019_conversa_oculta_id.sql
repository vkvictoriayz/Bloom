-- "Excluir conversa da minha caixa": guarda o número da última mensagem escondida.
-- (A data sozinha não basta: o MySQL grava sem milissegundos e mensagens do mesmo segundo se confundiriam.)
ALTER TABLE CONVERSA_PREFERENCIA ADD COLUMN oculta_ate_id INT NULL;
