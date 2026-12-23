"use client";

import { Card, Message, Tag } from "@uigovpe/components";
import type { Comunicacao } from "@/lib/solicitacao";

const SITUACAO = {
  pendente: { value: "Aguardando envio", severity: "warning" },
  enviada: { value: "Enviada", severity: "success" },
  falhou: { value: "Falhou", severity: "danger" },
  cancelada: { value: "Cancelada", severity: "info" },
} as const;

const TEXTO = {
  pendente: "",
  aprovado: "Sua solicitação de credenciamento foi aprovada.",
  rejeitado: "Sua solicitação de credenciamento não foi aprovada.",
};

export function ListaComunicacoes({ comunicacoes }: { comunicacoes: Comunicacao[] }) {
  return (
    <>
      <h1 className="heading-h2">Comunicações</h1>
      <p>
        Mensagens geradas pelas decisões. O envio de e-mails ainda não está ligado: nenhuma delas
        foi enviada aos profissionais.
      </p>
      <div className="comunicacoes">
        {comunicacoes.length === 0 && (
          <Message
            severity="info"
            className="mensagem"
            summary="Nenhuma mensagem ainda"
            text="Aprove ou rejeite uma solicitação para ver a mensagem aqui."
          />
        )}
        {comunicacoes.map((c) => (
          <Card key={c.id}>
            <div className="texto">
              <h2 className="heading-h4">Resultado do credenciamento</h2>
              <p>
                Para: <strong>{c.email}</strong>, protocolo {c.protocolo}
              </p>
              <p>{TEXTO[c.status]}</p>
              <div>
                <Tag {...SITUACAO[c.situacao]} />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
