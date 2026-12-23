"use client";

import {
  Button,
  Column,
  Dialog,
  Dropdown,
  InputSearch,
  InputTextarea,
  Message,
  Table,
  Tag,
} from "@uigovpe/components";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState, useTransition } from "react";
import { acaoDecidir, acaoLerCpf } from "@/app/secom/acoes";
import {
  FUNCOES,
  ROTULO_STATUS,
  formatarData,
  gerarCsv,
  type Solicitacao,
  type Status,
} from "@/lib/solicitacao";

type Filtro = Status | "todas";

const COR_STATUS = { pendente: "warning", aprovado: "success", rejeitado: "danger" } as const;

const INDICADORES: { valor: Filtro; rotulo: string }[] = [
  { valor: "todas", rotulo: "Total" },
  { valor: "pendente", rotulo: "Pendentes" },
  { valor: "aprovado", rotulo: "Aprovados" },
  { valor: "rejeitado", rotulo: "Rejeitados" },
];

const OPCOES_STATUS = [
  { label: "Todas", value: "todas" },
  ...Object.entries(ROTULO_STATUS).map(([value, label]) => ({ label, value })),
];

const OPCOES_FUNCAO = [
  { label: "Todas", value: "todas" },
  ...FUNCOES.map((funcao) => ({ label: funcao, value: funcao })),
];

const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const EtiquetaStatus = ({ status }: { status: Status }) => (
  <Tag value={ROTULO_STATUS[status]} severity={COR_STATUS[status]} />
);

function baixarCsv(solicitacoes: Solicitacao[]) {
  const url = URL.createObjectURL(new Blob([gerarCsv(solicitacoes)], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "credenciamentos.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PainelSecom({ solicitacoes }: { solicitacoes: Solicitacao[] }) {
  const router = useRouter();
  const [atualizando, iniciarAtualizacao] = useTransition();
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<Filtro>("todas");
  const [funcao, setFuncao] = useState("todas");
  const [protocoloAberto, setProtocoloAberto] = useState<string | null>(null);

  const termo = normalizar(busca.trim());
  const visiveis = solicitacoes.filter(
    (s) =>
      (status === "todas" || s.status === status) &&
      (funcao === "todas" || s.funcao === funcao) &&
      normalizar(`${s.protocolo} ${s.nomeCompleto} ${s.nomeCracha} ${s.veiculo}`).includes(termo),
  );
  const aberta = solicitacoes.find((s) => s.protocolo === protocoloAberto);

  return (
    <>
      <div className="painel-topo">
        <div>
          <h1 className="heading-h2">Solicitações de credenciamento</h1>
          <p>Acompanhe e decida sobre os pedidos de cobertura jornalística.</p>
        </div>
        <Button
          outlined
          label="Exportar CSV"
          disabled={visiveis.length === 0}
          onClick={() => baixarCsv(visiveis)}
        />
      </div>

      <div className="indicadores" role="group" aria-label="Filtrar por situação">
        {INDICADORES.map(({ valor, rotulo }) => (
          <button
            key={valor}
            type="button"
            className="indicador"
            aria-pressed={status === valor}
            onClick={() => setStatus(valor)}
          >
            {rotulo}
            <strong>
              {valor === "todas"
                ? solicitacoes.length
                : solicitacoes.filter((s) => s.status === valor).length}
            </strong>
          </button>
        ))}
      </div>

      <div className="painel-filtros">
        <InputSearch
          label="Buscar"
          placeholder="Nome, veículo ou protocolo"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <Dropdown
          inputId="filtro-status"
          label="Situação"
          ariaLabel="Situação"
          options={OPCOES_STATUS}
          value={status}
          onChange={(e) => setStatus(e.value ?? "todas")}
        />
        <Dropdown
          inputId="filtro-funcao"
          label="Função"
          ariaLabel="Função"
          scrollHeight="18rem"
          options={OPCOES_FUNCAO}
          value={funcao}
          onChange={(e) => setFuncao(e.value ?? "todas")}
        />
      </div>

      <div className="painel-contagem">
        <span aria-live="polite">
          {visiveis.length} de {solicitacoes.length} solicitações
        </span>
        <button type="button" className="link" disabled={atualizando} onClick={() => iniciarAtualizacao(() => router.refresh())}>
          {atualizando ? "Atualizando…" : "Atualizar lista"}
        </button>
      </div>

      <Table
        value={visiveis}
        dataKey="protocolo"
        paginator={visiveis.length > 10}
        rows={10}
        rowsPerPageOptions={[10, 20, 50]}
        emptyMessage="Nenhuma solicitação encontrada. Mude a busca ou os filtros."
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
        <Column
          header="Veículo e função"
          className="so-computador"
          headerClassName="so-computador"
          body={(s: Solicitacao) => (
            <div className="celula-pessoa">
              {s.veiculo}
              <span>{s.funcao}</span>
            </div>
          )}
        />
        <Column
          header="Inscrição"
          className="so-computador"
          headerClassName="so-computador"
          body={(s: Solicitacao) => formatarData(s.recebidaEm)}
        />
        <Column header="Situação" body={(s: Solicitacao) => <EtiquetaStatus status={s.status} />} />
        <Column
          header="Ação"
          body={(s: Solicitacao) => (
            <Button
              outlined
              label="Analisar"
              aria-label={`Analisar solicitação de ${s.nomeCompleto}`}
              onClick={() => setProtocoloAberto(s.protocolo)}
            />
          )}
        />
      </Table>

      {aberta && (
        <Analise
          key={aberta.protocolo}
          solicitacao={aberta}
          aoFechar={() => setProtocoloAberto(null)}
        />
      )}
    </>
  );
}

function Analise({ solicitacao, aoFechar }: { solicitacao: Solicitacao; aoFechar: () => void }) {
  const [decisao, setDecisao] = useState<"aprovado" | "rejeitado" | null>(null);
  const [observacao, setObservacao] = useState("");

  const [erro, setErro] = useState("");
  const [cpf, setCpf] = useState("Carregando…");
  const [salvando, iniciarDecisao] = useTransition();

  useEffect(() => {
    let atual = true;
    acaoLerCpf(solicitacao.id)
      .catch(() => null)
      .then((lido) => atual && setCpf(lido ?? "Não foi possível abrir"));
    return () => {
      atual = false;
    };
  }, [solicitacao.id]);

  function concluir(status: Status) {
    setErro("");
    iniciarDecisao(async () => {
      try {
        const resultado = await acaoDecidir(solicitacao.id, status, observacao.trim());
        // Fecha junto com a lista já atualizada, e não um instante antes.
        if (!resultado.erro) return startTransition(aoFechar);
        setErro(resultado.erro);
        setDecisao(null);
      } catch {
        setErro("Não foi possível salvar. Confira a conexão e tente de novo.");
      }
    });
  }

  let acoes;
  if (decisao) {
    acoes = (
      <>
        <Button outlined label="Cancelar" disabled={salvando} onClick={() => setDecisao(null)} />
        <Button
          severity={decisao === "rejeitado" ? "danger" : undefined}
          label={decisao === "rejeitado" ? "Confirmar rejeição" : "Confirmar aprovação"}
          loading={salvando}
          onClick={() => concluir(decisao)}
        />
      </>
    );
  } else if (solicitacao.status === "pendente") {
    acoes = (
      <>
        <Button
          outlined
          severity="danger"
          label="Rejeitar"
          onClick={() => setDecisao("rejeitado")}
        />
        <Button label="Aprovar credenciamento" onClick={() => setDecisao("aprovado")} />
      </>
    );
  } else {
    acoes = <Button outlined label="Reabrir análise" loading={salvando} onClick={() => concluir("pendente")} />;
  }

  const detalhes = [
    ["Protocolo", solicitacao.protocolo],
    ["Inscrição", formatarData(solicitacao.recebidaEm)],
    ["Nome para crachá", solicitacao.nomeCracha],
    ["CPF", cpf],
    ["Função", solicitacao.funcao],
    ["Veículo", solicitacao.veiculo],
    ["E-mail", solicitacao.email],
    ["Telefone", solicitacao.telefone],
    ["Observação interna", solicitacao.decisao?.observacao || "Nenhuma"],
    [
      solicitacao.status === "pendente" ? "Reaberta por" : "Decidida por",
      solicitacao.decisao &&
        `${solicitacao.decisao.por}, em ${formatarData(solicitacao.decisao.em)}`,
    ],
  ];

  return (
    <Dialog
      visible
      header={solicitacao.nomeCompleto}
      ariaCloseIconLabel="Fechar"
      onHide={aoFechar}
      className="dialogo dialogo-analise"
      footer={<div className="acoes">{acoes}</div>}
    >
      <div role="alert">
        {erro && <Message severity="error" className="mensagem mensagem-analise" text={erro} />}
      </div>
      <div className="analise">
        {/* eslint-disable-next-line @next/next/no-img-element -- o otimizador do Next não tem a sessão */}
        <img
          src={`/secom/foto/${solicitacao.id}`}
          alt={`Foto de ${solicitacao.nomeCompleto}`}
        />
        <div>
          <EtiquetaStatus status={solicitacao.status} />
          <dl>
            {detalhes.map(([rotulo, valor]) => valor && (
              <div key={rotulo}>
                <dt>{rotulo}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {decisao && (
        <div className="decisao">
          <InputTextarea
            inputId="observacao"
            autoFocus
            rows={3}
            maxLength={500}
            label={
              decisao === "rejeitado"
                ? "Motivo interno da rejeição (opcional)"
                : "Observação interna (opcional)"
            }
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
          />
        </div>
      )}
    </Dialog>
  );
}
