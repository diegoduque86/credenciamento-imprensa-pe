"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { SOLICITACOES_EXEMPLO } from "@/lib/exemplos";
import {
  gerarProtocolo,
  type DadosFormulario,
  type Foto,
  type Solicitacao,
  type Status,
} from "@/lib/solicitacao";

interface SolicitacoesContexto {
  solicitacoes: Solicitacao[];
  registrar: (dados: DadosFormulario & { foto: Foto }) => Solicitacao;
  definirStatus: (protocolo: string, status: Status) => void;
}

const Contexto = createContext<SolicitacoesContexto | null>(null);

/**
 * Guarda as solicitações só na memória da página: recarregar apaga tudo.
 * É o único ponto a trocar quando houver API e banco de dados.
 */
export function SolicitacoesProvider({ children }: { children: ReactNode }) {
  const [solicitacoes, setSolicitacoes] = useState(SOLICITACOES_EXEMPLO);

  const registrar = useCallback((dados: DadosFormulario & { foto: Foto }) => {
    const nova: Solicitacao = {
      protocolo: gerarProtocolo(),
      recebidaEm: new Date().toISOString(),
      status: "em-analise",
      nomeCompleto: dados.nomeCompleto.trim(),
      nomeCracha: dados.nomeCracha.trim(),
      cpf: dados.cpf,
      foto: dados.foto,
      funcao: dados.funcao,
      veiculo: dados.veiculo.trim(),
      email: dados.email.trim(),
      telefone: dados.telefone,
    };
    setSolicitacoes((atuais) => [nova, ...atuais]);
    return nova;
  }, []);

  const definirStatus = useCallback((protocolo: string, status: Status) => {
    setSolicitacoes((atuais) =>
      atuais.map((s) => (s.protocolo === protocolo ? { ...s, status } : s)),
    );
  }, []);

  const valor = useMemo(
    () => ({ solicitacoes, registrar, definirStatus }),
    [solicitacoes, registrar, definirStatus],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSolicitacoes() {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useSolicitacoes precisa do SolicitacoesProvider");
  return contexto;
}
