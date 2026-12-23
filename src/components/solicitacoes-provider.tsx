"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { SOLICITACOES_EXEMPLO } from "@/lib/exemplos";
import {
  proximoProtocolo,
  type Comunicacao,
  type DadosFormulario,
  type Solicitacao,
  type Status,
} from "@/lib/solicitacao";

interface SolicitacoesContexto {
  solicitacoes: Solicitacao[];
  comunicacoes: Comunicacao[];
  registrar: (dados: DadosFormulario) => Solicitacao;
  decidir: (solicitacao: Solicitacao, status: Status, observacao: string) => void;
  restaurarExemplos: () => void;
}

const Contexto = createContext<SolicitacoesContexto | null>(null);

/**
 * Guarda as solicitações só na memória da página: recarregar apaga tudo.
 * É o único ponto a trocar quando houver API e banco de dados.
 */
export function SolicitacoesProvider({ children }: { children: ReactNode }) {
  const [solicitacoes, setSolicitacoes] = useState(SOLICITACOES_EXEMPLO);
  const [comunicacoes, setComunicacoes] = useState<Comunicacao[]>([]);

  function registrar(dados: DadosFormulario) {
    const nova: Solicitacao = {
      protocolo: proximoProtocolo(solicitacoes),
      recebidaEm: new Date().toISOString(),
      status: "pendente",
      observacao: "",
      nomeCompleto: dados.nomeCompleto.trim(),
      nomeCracha: dados.nomeCracha.trim(),
      cpf: dados.cpf,
      foto: dados.foto,
      funcao: dados.funcao,
      veiculo: dados.veiculo.trim(),
      email: dados.email.trim(),
      telefone: dados.telefone,
    };
    setSolicitacoes([nova, ...solicitacoes]);
    return nova;
  }

  function decidir({ protocolo, email }: Solicitacao, status: Status, observacao: string) {
    setSolicitacoes((atuais) =>
      atuais.map((s) => (s.protocolo === protocolo ? { ...s, status, observacao } : s)),
    );
    if (status !== "pendente") {
      setComunicacoes((atuais) => [{ id: atuais.length + 1, protocolo, email, status }, ...atuais]);
    }
  }

  function restaurarExemplos() {
    setSolicitacoes(SOLICITACOES_EXEMPLO);
    setComunicacoes([]);
  }

  return (
    <Contexto.Provider
      value={{ solicitacoes, comunicacoes, registrar, decidir, restaurarExemplos }}
    >
      {children}
    </Contexto.Provider>
  );
}

export function useSolicitacoes() {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useSolicitacoes precisa do SolicitacoesProvider");
  return contexto;
}
