import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import Icone from "../../components/Icone";
import Avatar from "../../components/comunidade/Avatar";
import {
  CartaoTalento,
  Carregando,
  ErroAoCarregar,
} from "../../components/empresa/Estados";
import { useCarregar } from "../../components/empresa/useCarregar";
import BotaoMensagemTalento from "../../components/empresa/BotaoMensagemTalento";
import { IlustracaoConexoes } from "../../components/ilustracoes/Ilustracoes";
import Botao from "../../components/ui/Botao";
import CampoBusca from "../../components/ui/CampoBusca";
import { Borboleta } from "../../components/Logo";
import FeixeBorda from "../../components/movimento/FeixeBorda";
import GradePublicacoes from "../../components/social/GradePublicacoes";
import { Selecao } from "../../components/ui/Campo";
import { Vazio, VazioDescricao, VazioTitulo } from "../../components/ui/Vazio";
import { listarTalentos } from "../../services/empresa";
import { cn } from "../../lib/cn";

const VISOES = [
  { id: "", rotulo: "Talentos", icone: "grupo" },
  { id: "areas", rotulo: "Por área", icone: "estrela" },
  { id: "publicacoes", rotulo: "Publicações", icone: "mensagem" },
];

const ORDENS = [
  { id: "", rotulo: "Em destaque" },
  { id: "ativas", rotulo: "Mais ativas" },
  { id: "nome", rotulo: "Nome (A–Z)" },
];

function PorArea({ talentos }) {
  const mapa = new Map();
  talentos.forEach((t) => {
    const chave = t.area || "Área não informada";
    mapa.set(chave, [...(mapa.get(chave) ?? []), t]);
  });
  const grupos = [...mapa.entries()].sort(
    (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "pt-BR"),
  );
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {grupos.map(([area, pessoas]) => (
        <section
          key={area}
          className="cartao overflow-hidden rounded-3xl"
          aria-label={area}
        >
          <div className="flex items-center justify-between gap-3 bg-[radial-gradient(ellipse_70%_120%_at_100%_0%,#f2c9d5,transparent_70%),linear-gradient(90deg,#fbf1f4,#ffffff)] px-5 py-4">
            <h2 className="font-display text-xl text-vinho-escuro">{area}</h2>
            <span className="rounded-full bg-branco px-2.5 py-0.5 text-xs font-semibold text-vinho">
              {pessoas.length} {pessoas.length === 1 ? "perfil" : "perfis"}
            </span>
          </div>
          <ul className="divide-y divide-linha px-5">
            {pessoas.map((p) => (
              <li key={p.id}>
                <Link
                  to={`/empresa/talentos/${p.id}`}
                  className="group flex items-center gap-3 py-3 transition-colors hover:text-vinho"
                >
                  <Avatar nome={p.nome} foto={p.foto} tamanho="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">
                      {p.nome}
                    </span>
                    <span className="block truncate text-xs text-suave">
                      {p.interesses.join(" · ") || "Interesses não informados"}
                    </span>
                  </span>
                  <Icone
                    nome="seta"
                    tamanho={16}
                    className="shrink-0 text-rosa transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function ordenar(lista, ordem) {
  if (ordem === "ativas") return [...lista].sort((a, b) => (b.publicacoes ?? 0) - (a.publicacoes ?? 0));
  if (ordem === "nome") return [...lista].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return lista;
}

function ExplorarTalentos() {
  const [parametros, setParametros] = useSearchParams();
  const busca = parametros.get("q") ?? "";
  const area = parametros.get("area") ?? "";
  const visao = ["areas", "publicacoes"].includes(parametros.get("visao")) ? parametros.get("visao") : "";
  const ordem = ORDENS.some((o) => o.id === parametros.get("ordem")) ? parametros.get("ordem") : "";
  const [termo, setTermo] = useState(busca);
  const [buscaAnterior, setBuscaAnterior] = useState(busca);
  if (buscaAnterior !== busca) {
    setBuscaAnterior(busca);
    setTermo(busca);
  }
  const r = useCarregar(() => listarTalentos({ busca, area }), [busca, area]);
  const todas = useCarregar(() => listarTalentos());
  const areas =
    todas.tipo === "pronto"
      ? [
          ...new Set(todas.dados.talentos.map((t) => t.area).filter(Boolean)),
        ].sort((a, b) => a.localeCompare(b, "pt-BR"))
      : [];

  function definir(chave, valor) {
    const p = new URLSearchParams(parametros);
    if (valor) p.set(chave, valor);
    else p.delete(chave);
    setParametros(p, { replace: true });
  }

  useEffect(() => {
    document.title = "Explorar talentos · BLOOM";
  }, []);

  return (
    <>
      <header className="pagina-empresa vidro relative isolate overflow-hidden rounded-[2rem] px-5 py-7 sm:px-8 sm:py-9">
        <FeixeBorda raio={32} tamanho={180} duracao={12} />
        <Borboleta tamanho={260} className="pointer-events-none absolute -top-10 -right-16 rotate-[-12deg] text-rosa/[0.08] motion-safe:animate-[flutuar_10s_ease-in-out_infinite]" />
        <p className="sobretitulo relative">Descoberta de talentos</p>
        <h1 className="relative mt-2 font-display text-4xl text-vinho-escuro sm:text-5xl">Explorar talentos</h1>
        <p className="relative mt-2 max-w-xl text-tinta-2">Conheça profissionais da comunidade Bloom pelo que elas compartilham publicamente: área, interesses, projetos e publicações.</p>
        <div className="relative mt-6 flex flex-col gap-3 sm:flex-row">
          <CampoBusca
            grande
            className="flex-1"
            valor={termo}
            aoMudar={setTermo}
            aoEnviar={(v) => definir("q", v)}
            placeholder={visao === "publicacoes" ? "Busque um assunto ou #tag" : "Nome, área ou competência"}
            rotulo="Buscar talentos"
            rotuloBotao="Buscar"
          />
          {visao !== "publicacoes" && (
            <Selecao aria-label="Filtrar por área" value={area} onChange={(e) => definir("area", e.target.value)} className="h-[3.25rem] rounded-full sm:w-56">
              <option value="">Todas as áreas</option>
              {areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </Selecao>
          )}
        </div>
        {areas.length > 0 && visao !== "publicacoes" && (
          <div className="relative mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Áreas">
            {areas.slice(0, 10).map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={area === a}
                onClick={() => definir("area", area === a ? "" : a)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                  area === a ? "border-rosa/40 bg-blush text-vinho-escuro" : "border-rosa/15 bg-white/70 text-tinta-2 hover:border-rosa/40 hover:text-vinho",
                )}
              >
                {a}
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="O que explorar" className="inline-flex max-w-full overflow-x-auto rounded-full border border-linha bg-branco p-1 [scrollbar-width:none]">
          {VISOES.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={visao === v.id}
              onClick={() => definir("visao", v.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                visao === v.id ? "bg-vinho text-branco" : "text-tinta-2 hover:text-vinho-escuro",
              )}
            >
              <Icone nome={v.icone} tamanho={16} /> {v.rotulo}
            </button>
          ))}
        </div>
        {visao === "" && (
          <Selecao aria-label="Ordenar talentos" value={ordem} onChange={(e) => definir("ordem", e.target.value)} className="h-10 w-auto rounded-full">
            {ORDENS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.rotulo}
              </option>
            ))}
          </Selecao>
        )}
      </div>

      {visao === "publicacoes" ? (
        <div className="mt-5">
          <GradePublicacoes busca={busca} visao="empresa" />
        </div>
      ) : (
      <div className="mt-5">
        {r.tipo === "carregando" && <Carregando quantidade={3} altura="h-40" />}
        {r.tipo === "erro" && (
          <ErroAoCarregar erro={r.erro} aoTentar={r.recarregar} />
        )}
        {r.tipo === "pronto" &&
          (r.dados.talentos.length === 0 ? (
            <Vazio className="bg-branco">
              <IlustracaoConexoes className="max-w-[220px]" />
              <VazioTitulo>Nenhum talento encontrado</VazioTitulo>
              <VazioDescricao>
                {busca || area
                  ? "Tente outro termo ou remova o filtro de área."
                  : "Ainda não há integrantes cadastradas."}
              </VazioDescricao>
            </Vazio>
          ) : (
            <>
              <p className="mb-3 text-sm text-tinta-2" aria-live="polite">
                <strong className="text-tinta">
                  {r.dados.talentos.length}
                </strong>{" "}
                {r.dados.talentos.length === 1
                  ? "profissional"
                  : "profissionais"}
              </p>
              {visao === "areas" ? (
                <PorArea talentos={r.dados.talentos} />
              ) : (
                <ul className="animar-lista grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-4">
                  {ordenar(r.dados.talentos, ordem).map((t) => (
                    <li key={t.id}>
                      <CartaoTalento
                        talento={t}
                        acao={
                          <div className="grid grid-cols-2 gap-2">
                            <Botao
                              as={Link}
                              to={`/empresa/talentos/${t.id}`}
                              variante="secundario"
                              tamanho="sm"
                              className="w-full"
                            >
                              Ver perfil
                            </Botao>
                            <BotaoMensagemTalento id={t.id} nome={t.nome} compacto />
                          </div>
                        }
                      />
                    </li>
                  ))}
                </ul>
              )}
            </>
          ))}
      </div>
      )}
    </>
  );
}

export default ExplorarTalentos;
