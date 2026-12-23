"use client";

import { Card, Message } from "@uigovpe/components";
import { useSolicitacoes } from "./solicitacoes-provider";

const TEXTO = {
  aprovado: "Sua solicitação de credenciamento foi aprovada.",
  rejeitado: "Sua solicitação de credenciamento não foi aprovada.",
};

export function ListaComunicacoes() {
  const { comunicacoes } = useSolicitacoes();

  return (
    <>
      <h1 className="heading-h2">Comunicações</h1>
      <p>Prévia dos e-mails que seriam enviados aos profissionais. Nenhum e-mail sai daqui.</p>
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
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
