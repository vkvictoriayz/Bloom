import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import Icone from '../Icone'
import Esqueleto from '../ui/Esqueleto'
import { Vazio, VazioDescricao, VazioIcone, VazioTitulo } from '../ui/Vazio'
import CartaoPost from './CartaoPost'
import { EVENTO_SALVAS, lerSalvas } from '../../services/social'
import { cn } from '../../lib/cn'

function useSalvas(ativo) {
  const [estado, setEstado] = useState({ lista: null, erro: '' })
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const atualizar = () => setVersao((v) => v + 1)
    window.addEventListener(EVENTO_SALVAS, atualizar)
    return () => window.removeEventListener(EVENTO_SALVAS, atualizar)
  }, [])

  useEffect(() => {
    if (!ativo) return undefined
    let vivo = true
    lerSalvas()
      .then((r) => vivo && setEstado({ lista: r.publicacoes, erro: '' }))
      .catch((e) => vivo && setEstado({ lista: [], erro: e.message }))
    return () => {
      vivo = false
    }
  }, [ativo, versao])

  return estado
}

/** Abas do perfil: as publicações da candidata e as que ela salvou (persistidas no banco). */
function PublicacoesDoPerfil({ publicacoes, aoMudar, embutido = false, limite = 3 }) {
  const [tudo, setTudo] = useState(false)
  const [parametros, setParametros] = useSearchParams()
  const aba = parametros.get('aba') === 'salvas' ? 'salvas' : 'publicacoes'
  const salvas = useSalvas(aba === 'salvas')

  function trocar(id) {
    const p = new URLSearchParams(parametros)
    if (id === 'salvas') p.set('aba', 'salvas')
    else p.delete('aba')
    setParametros(p, { replace: true })
  }

  const abas = [
    { id: 'publicacoes', rotulo: 'Publicações', icone: 'mensagem', total: publicacoes?.length },
    { id: 'salvas', rotulo: 'Salvas', icone: 'salvar', total: salvas.lista?.length },
  ]
  const lista = aba === 'salvas' ? salvas.lista : publicacoes

  return (
    <section id={embutido ? undefined : 'publicacoes'} aria-label="Publicações" className="scroll-mt-24">
      <div role="tablist" aria-label="Publicações do perfil" className={cn('flex w-fit rounded-full border border-rosa/15 bg-white/70 p-1', embutido ? 'mb-3' : 'mb-5')}>
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            id={`aba-perfil-${a.id}`}
            aria-selected={aba === a.id}
            aria-controls="painel-perfil-publicacoes"
            onClick={() => trocar(a.id)}
            className={cn('inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors', aba === a.id ? 'bg-vinho text-white' : 'text-tinta-2 hover:text-vinho-escuro')}
          >
            <Icone nome={a.icone} tamanho={16} preenchido={a.id === 'salvas' && aba === 'salvas'} /> {a.rotulo}
            {a.total !== undefined && <span className={cn('rounded-full px-2 text-xs tabular-nums', aba === a.id ? 'bg-white/25' : 'bg-blush text-vinho')}>{a.total}</span>}
          </button>
        ))}
      </div>

      <div
        id="painel-perfil-publicacoes"
        role="tabpanel"
        aria-labelledby={`aba-perfil-${aba}`}
        className={embutido ? '-mx-5 flex flex-col divide-y divide-rosa/10 border-y border-rosa/10 sm:-mx-6' : 'mx-auto flex max-w-[640px] flex-col gap-5'}
      >
        {aba === 'salvas' && salvas.erro && <p className="text-sm text-erro">{salvas.erro}</p>}
        {lista === null || lista === undefined ? (
          <Esqueleto className="h-48 rounded-3xl" />
        ) : lista.length === 0 ? (
          aba === 'salvas' ? (
            <Vazio>
              <VazioIcone>
                <Icone nome="salvar" />
              </VazioIcone>
              <VazioTitulo>Nada salvo ainda</VazioTitulo>
              <VazioDescricao>Toque no marcador de uma publicação do feed para guardá-la aqui e ler com calma depois.</VazioDescricao>
              <Link to="/candidata/feed" className="text-sm font-semibold text-rosa hover:text-vinho hover:underline">
                Ir para o feed
              </Link>
            </Vazio>
          ) : (
            <Vazio>
              <VazioIcone>
                <Icone nome="editar" />
              </VazioIcone>
              <VazioTitulo>Você ainda não publicou</VazioTitulo>
              <VazioDescricao>Compartilhe um projeto, uma conquista ou uma dica com a comunidade.</VazioDescricao>
              <Link to="/candidata/feed" className="text-sm font-semibold text-rosa hover:text-vinho hover:underline">
                Escrever no feed
              </Link>
            </Vazio>
          )
        ) : (
          (embutido && !tudo ? lista.slice(0, limite) : lista).map((p) => (
            <CartaoPost
              key={`${aba}-${p.ref ?? p.id}`}
              variante={embutido ? 'linha' : 'cartao'}
              publicacao={p}
              aoExcluir={(id, ref) => aba === 'publicacoes' && aoMudar((l) => l.filter((x) => (x.ref ?? `u${x.id}`) !== ref))}
            />
          ))
        )}
      </div>
      {embutido && lista?.length > limite && (
        <button type="button" onClick={() => setTudo((v) => !v)} className="-mx-5 -mb-5 flex w-[calc(100%+2.5rem)] items-center justify-center gap-1.5 py-3 text-sm font-semibold text-tinta-2 transition-colors hover:bg-blush/40 hover:text-vinho sm:-mx-6 sm:w-[calc(100%+3rem)]">
          {tudo ? 'Mostrar menos' : `Mostrar ${aba === 'salvas' ? 'todas as salvas' : 'todas as publicações'} (${lista.length})`}
        </button>
      )}
    </section>
  )
}

export default PublicacoesDoPerfil
