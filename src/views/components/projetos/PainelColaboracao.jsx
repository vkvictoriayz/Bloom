import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Icone from '../Icone'
import Avatar from '../comunidade/Avatar'
import Botao from '../ui/Botao'
import { Aviso } from '../ui/Campo'
import Esqueleto from '../ui/Esqueleto'
import { CapaProjeto } from './Elementos'
import { useSessao } from '../../hooks/useSessao'
import { tempoRelativo } from '../../services/comunidade'
import { acaoParticipante, lerPainelColaboracao, sairDoProjeto } from '../../services/projetosApi'

function Bloco({ titulo, icone, vazio, children, total }) {
  return (
    <section className="rounded-3xl border border-rosa/10 bg-white">
      <header className="flex items-center gap-2 border-b border-rosa/10 px-5 py-4">
        <Icone nome={icone} tamanho={18} className="text-rosa" />
        <h2 className="font-display text-lg text-vinho-escuro">{titulo}</h2>
        {total > 0 && <span className="rounded-full bg-rosa px-2 text-xs font-bold text-white">{total}</span>}
      </header>
      {total === 0 ? <p className="px-5 py-5 text-sm text-suave">{vazio}</p> : <ul className="divide-y divide-rosa/10">{children}</ul>}
    </section>
  )
}

function Linha({ projeto, pessoa, mensagem, em, acoes }) {
  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
      <Link to={`/candidata/projetos/${projeto.id}`} className="block size-16 shrink-0 overflow-hidden rounded-2xl border border-rosa/10">
        <CapaProjeto projeto={projeto} />
      </Link>
      <div className="min-w-0 flex-1">
        {pessoa && (
          <p className="flex items-center gap-2 text-sm">
            <Avatar nome={pessoa.nome} foto={pessoa.foto} tamanho="sm" className="size-6 text-[9px]" />
            <Link to={`/candidata/pessoas/${pessoa.id}`} className="font-semibold text-tinta hover:text-vinho">
              {pessoa.nome}
            </Link>
          </p>
        )}
        <Link to={`/candidata/projetos/${projeto.id}`} className="block truncate font-display text-lg text-vinho hover:text-rosa">
          {projeto.nome}
        </Link>
        <p className="text-xs text-suave">
          {pessoa ? '' : `De ${projeto.autora.nome} · `}
          {tempoRelativo(em)}
        </p>
        {mensagem && <p className="mt-1 rounded-xl bg-blush/40 px-3 py-1.5 text-sm text-tinta-2">“{mensagem}”</p>}
      </div>
      <div className="flex shrink-0 gap-2">{acoes}</div>
    </li>
  )
}

/** Convites recebidos, pedidos recebidos nos meus projetos e pedidos que enviei. */
function PainelColaboracao() {
  const meuId = useSessao()?.usuario?.id
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(null)

  const carregar = useCallback(() => {
    lerPainelColaboracao()
      .then(setDados)
      .catch((e) => setErro(e.message))
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function agir(chave, fn) {
    setOcupado(chave)
    setErro('')
    try {
      await fn()
      carregar()
    } catch (e) {
      setErro(e.message)
    } finally {
      setOcupado(null)
    }
  }

  if (!dados) return erro ? <Aviso tipo="erro">{erro}</Aviso> : <Esqueleto className="h-60 rounded-3xl" />

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {erro && <Aviso tipo="erro" className="lg:col-span-2">{erro}</Aviso>}
      <Bloco titulo="Convites para colaborar" icone="mensagem" total={dados.convites.length} vazio="Quando uma criadora convidar você para um projeto, o convite aparece aqui.">
        {dados.convites.map((c) => (
          <Linha
            key={`c${c.projeto.id}`}
            projeto={c.projeto}
            mensagem={c.mensagem}
            em={c.em}
            acoes={
              <>
                <Botao tamanho="sm" disabled={ocupado === `c${c.projeto.id}`} onClick={() => agir(`c${c.projeto.id}`, () => acaoParticipante(c.projeto.id, meuId, { acao: 'aceitar' }))}>
                  Aceitar
                </Botao>
                <Botao tamanho="sm" variante="secundario" disabled={ocupado === `c${c.projeto.id}`} onClick={() => agir(`c${c.projeto.id}`, () => acaoParticipante(c.projeto.id, meuId, { acao: 'recusar' }))}>
                  Recusar
                </Botao>
              </>
            }
          />
        ))}
      </Bloco>
      <Bloco titulo="Pedidos nos seus projetos" icone="grupo" total={dados.recebidos.length} vazio="Quando alguém clicar em “Quero colaborar” num projeto seu, o pedido aparece aqui.">
        {dados.recebidos.map((r) => (
          <Linha
            key={`r${r.projeto.id}-${r.pessoa?.id}`}
            projeto={r.projeto}
            pessoa={r.pessoa}
            mensagem={r.mensagem}
            em={r.em}
            acoes={
              <>
                <Botao tamanho="sm" disabled={Boolean(ocupado)} onClick={() => agir(`r${r.pessoa.id}`, () => acaoParticipante(r.projeto.id, r.pessoa.id, { acao: 'aceitar' }))}>
                  Aceitar
                </Botao>
                <Botao tamanho="sm" variante="secundario" disabled={Boolean(ocupado)} onClick={() => agir(`r${r.pessoa.id}`, () => acaoParticipante(r.projeto.id, r.pessoa.id, { acao: 'recusar' }))}>
                  Recusar
                </Botao>
              </>
            }
          />
        ))}
      </Bloco>
      <div className="lg:col-span-2">
        <Bloco titulo="Pedidos que você enviou" icone="relogio" total={dados.enviados.length} vazio="Seus pedidos de “Quero colaborar” aguardando resposta aparecem aqui.">
          {dados.enviados.map((e) => (
            <Linha
              key={`e${e.projeto.id}`}
              projeto={e.projeto}
              mensagem={e.mensagem}
              em={e.em}
              acoes={
                <Botao tamanho="sm" variante="secundario" disabled={Boolean(ocupado)} onClick={() => agir(`e${e.projeto.id}`, () => sairDoProjeto(e.projeto.id))}>
                  Cancelar pedido
                </Botao>
              }
            />
          ))}
        </Bloco>
      </div>
    </div>
  )
}

export default PainelColaboracao
