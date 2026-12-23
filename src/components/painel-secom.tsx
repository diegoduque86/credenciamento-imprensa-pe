"use client";

import {
  Button,
  Column,
  Dialog,
  Dropdown,
  InputSearch,
  Table,
  Tag,
} from "@uigovpe/components";
import { useState } from "react";
import type { Solicitacao, Status } from "@/lib/solicitacao";
import { useSolicitacoes } from "./solicitacoes-provider";

const STATUS: Record<Status, { rotulo: string; cor: "warning" | "success" | "danger" }> = {
  "em-analise": { rotulo: "Em análise", cor: "warning" },
  aprovada: { rotulo: "Aprovada", cor: "success" },
  rejeitada: { rotulo: "Rejeitada", cor: "danger" },
};

const FILTROS = [
  { label: "Todas", value: "todas" },
  { label: "Em análise", value: "em-analise" },
  { label: "Aprovadas", value: "aprovada" },
  { label: "Rejeitadas", value: "rejeitada" },
];

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Recife",
});

const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const EtiquetaStatus = ({ status }: { status: Status }) => (
  <Tag value={STATUS[status].rotulo} severity={STATUS[status].cor} />
);

export function PainelSecom() {
  const { solicitacoes, definirStatus } = useSolicitacoes();
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todas");
  const [protocoloAberto, setProtocoloAberto] = useState<string | null>(null);

  const termo = normalizar(busca.trim());
  const visiveis = solicitacoes.filter(
    (s) =>
      (filtro === "todas" || s.status === filtro) &&
      normalizar(`${s.protocolo} ${s.nomeCompleto} ${s.nomeCracha} ${s.veiculo}`).includes(termo),
  );
  const aberta = solicitacoes.find((s) => s.protocolo === protocoloAberto);
  const total = (status: Status) => solicitacoes.filter((s) => s.status === status).length;

  function decidir(status: Status) {
    if (aberta) definirStatus(aberta.protocolo, status);
    setProtocoloAberto(null);
  }

  return (
    <div className="largura painel">
      <h1 className="heading-h2">Solicitações de credenciamento</h1>
      <p className="painel-resumo" aria-live="polite">
        Em análise: <strong>{total("em-analise")}</strong>, aprovadas:{" "}
        <strong>{total("aprovada")}</strong>, rejeitadas:{" "}
        <strong>{total("rejeitada")}</strong>
      </p>

      <div className="painel-filtros">
        <InputSearch
          inputId="busca"
          label="Buscar"
          placeholder="Nome, veículo ou protocolo"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <Dropdown
          inputId="filtro-status"
          label="Situação"
          ariaLabel="Situação"
          options={FILTROS}
          value={filtro}
          onChange={(e) => setFiltro(e.value ?? "todas")}
        />
      </div>

      <Table
        value={visiveis}
        dataKey="protocolo"
        paginator={visiveis.length > 10}
        rows={10}
        rowsPerPageOptions={[10, 20, 50]}
        emptyMessage="Nenhuma solicitação encontrada. Mude a busca ou a situação."
      >
        <Column
          header="Profissional"
          body={(s: Solicitacao) => (
            <div className="celula-pessoa">
              <strong>{s.nomeCompleto}</strong>
              <span>{s.protocolo}</span>
              <span className="so-celular">{s.veiculo}</span>
            </div>
          )}
        />
        <Column field="veiculo" header="Veículo" className="so-computador" headerClassName="so-computador" />
        <Column field="funcao" header="Função" className="so-computador" headerClassName="so-computador" />
        <Column
          header="Recebida em"
          className="so-computador"
          headerClassName="so-computador"
          body={(s: Solicitacao) => formatoData.format(new Date(s.recebidaEm))}
        />
        <Column header="Situação" body={(s: Solicitacao) => <EtiquetaStatus status={s.status} />} />
        <Column
          header="Ação"
          body={(s: Solicitacao) => (
            <Button
              outlined
              label={s.status === "em-analise" ? "Analisar" : "Ver"}
              aria-label={`${s.status === "em-analise" ? "Analisar" : "Ver"} solicitação de ${s.nomeCompleto}`}
              onClick={() => setProtocoloAberto(s.protocolo)}
            />
          )}
        />
      </Table>

      <Dialog
        header={aberta?.nomeCompleto}
        ariaCloseIconLabel="Fechar"
        visible={Boolean(aberta)}
        onHide={() => setProtocoloAberto(null)}
        className="dialogo dialogo-analise"
        footer={
          aberta?.status === "em-analise" ? (
            <div className="acoes">
              <Button outlined severity="danger" label="Rejeitar" onClick={() => decidir("rejeitada")} />
              <Button label="Aprovar credenciamento" onClick={() => decidir("aprovada")} />
            </div>
          ) : (
            <Button outlined label="Voltar para análise" onClick={() => decidir("em-analise")} />
          )
        }
      >
        {aberta && (
          <div className="analise">
            {/* eslint-disable-next-line @next/next/no-img-element -- imagem local em data URL */}
            <img src={aberta.foto.url} alt={`Foto de ${aberta.nomeCompleto}`} />
            <div>
              <EtiquetaStatus status={aberta.status} />
              <dl>
                {(
                  [
                    ["Protocolo", aberta.protocolo],
                    ["Recebida em", formatoData.format(new Date(aberta.recebidaEm))],
                    ["Nome para crachá", aberta.nomeCracha],
                    ["CPF", aberta.cpf],
                    ["Função", aberta.funcao],
                    ["Veículo", aberta.veiculo],
                    ["E-mail", aberta.email],
                    ["Telefone", aberta.telefone],
                  ] as const
                ).map(([rotulo, valor]) => (
                  <div key={rotulo}>
                    <dt>{rotulo}</dt>
                    <dd>{valor}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
