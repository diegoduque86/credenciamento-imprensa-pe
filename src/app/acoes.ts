"use server";

import { obterBanco, obterProtecaoCpf } from "@/db/banco";
import { ErroDeSolicitacao, registrarSolicitacao } from "@/db/solicitacoes";
import { AVISO_VERSAO, TAMANHO_MAXIMO_FOTO, type Erros } from "@/lib/solicitacao";

export type ResultadoEnvio = { protocolo: string } | { erros: Erros };

/** Aberta ao público: tudo o que chega aqui é conferido de novo em `registrarSolicitacao`. */
export async function acaoRegistrar(dados: FormData): Promise<ResultadoEnvio> {
  const texto = (campo: string) => {
    const valor = dados.get(campo);
    return typeof valor === "string" ? valor : "";
  };
  const foto = dados.get("foto");
  if (foto instanceof File && foto.size > TAMANHO_MAXIMO_FOTO)
    return { erros: { foto: "A foto passa de 5 MB. Escolha uma menor." } };

  try {
    const { protocolo } = await registrarSolicitacao(
      await obterBanco(),
      await obterProtecaoCpf(),
      {
        nomeCompleto: texto("nomeCompleto"),
        nomeCracha: texto("nomeCracha"),
        cpf: texto("cpf"),
        funcao: texto("funcao"),
        veiculo: texto("veiculo"),
        email: texto("email"),
        telefone: texto("telefone"),
        ciente: texto("ciente") === "sim",
      },
      foto instanceof File ? new Uint8Array(await foto.arrayBuffer()) : new Uint8Array(),
      AVISO_VERSAO,
    );
    return { protocolo };
  } catch (erro) {
    if (!(erro instanceof ErroDeSolicitacao)) throw erro;
    return { erros: erro.motivo === "cpf_repetido" ? { cpf: erro.message } : erro.erros };
  }
}
