-- Empresas podem iniciar conversa com qualquer candidata de perfil público,
-- mesmo sem candidatura. Nesse caso a conversa fica sem id_candidatura.
ALTER TABLE CONVERSA MODIFY id_candidatura INT NULL;
