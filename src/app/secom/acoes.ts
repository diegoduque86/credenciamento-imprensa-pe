"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { obterBanco, obterProtecaoCpf } from "@/db/banco";
import { ErroDeSolicitacao, decidirSolicitacao, lerCpf } from "@/db/solicitacoes";
import {
  ErroDeUsuario,
  criarUsuario,
  definirAtivo,
  entrar,
  redefinirSenha,
  sair,
  trocarSenha,
} from "@/db/usuarios";
import { analistaAtual, apagarCodigo, gravarCodigo, lerCodigo, usuarioAtual } from "@/lib/sessao";
import { ROTULO_STATUS, idValido, type Status } from "@/lib/solicitacao";

const texto = (dados: FormData, campo: string) => {
  const valor = dados.get(campo);
  return typeof valor === "string" ? valor : "";
};

/** Atualiza a página, que volta a mostrar o login ou o aviso adequado. */
function semAcesso() {
  refresh();
  return { erro: "Você não tem mais acesso a esta operação." };
}

async function administradorAtual() {
  const usuario = await analistaAtual();
  return usuario?.administrador ? usuario : null;
}

export interface EstadoFormulario {
  erro?: string;
  email?: string;
}

export async function acaoEntrar(
  _: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const email = texto(dados, "email");
  const senha = texto(dados, "senha");
  if (!email.trim() || !senha) return { erro: "Informe o e-mail e a senha.", email };

  const codigo = await entrar(await obterBanco(), email, senha);
  if (!codigo)
    return {
      erro: "E-mail ou senha incorretos. Depois de 5 erros, o acesso fica bloqueado por 15 minutos.",
      email,
    };
  // Gravar o cookie já faz a página atual ser mostrada de novo, agora com acesso.
  await gravarCodigo(codigo);
  return {};
}

export async function acaoSair() {
  const codigo = await lerCodigo();
  if (codigo) await sair(await obterBanco(), codigo);
  await apagarCodigo();
}

export async function acaoTrocarSenha(
  _: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const usuario = await usuarioAtual();
  if (!usuario) return semAcesso();
  try {
    const codigo = await trocarSenha(await obterBanco(), usuario, {
      atual: texto(dados, "atual"),
      nova: texto(dados, "nova"),
      repetida: texto(dados, "repetida"),
    });
    await gravarCodigo(codigo);
  } catch (erro) {
    if (erro instanceof ErroDeUsuario) return { erro: erro.message };
    throw erro;
  }
  if (!usuario.senhaProvisoria) redirect("/secom");
  return {};
}

export interface EstadoUsuarios {
  erro?: string;
  /** Mostrada uma única vez ao administrador. */
  senha?: { email: string; valor: string };
  /** O que foi digitado, para não se perder quando há erro. */
  nome?: string;
  email?: string;
}

export async function acaoCriarUsuario(
  _: EstadoUsuarios,
  dados: FormData,
): Promise<EstadoUsuarios> {
  if (!(await administradorAtual())) return semAcesso();
  const nome = texto(dados, "nome");
  const email = texto(dados, "email");
  try {
    const valor = await criarUsuario(await obterBanco(), {
      nome,
      email,
      administrador: dados.has("administrador"),
    });
    refresh();
    return { senha: { email: email.trim().toLowerCase(), valor } };
  } catch (erro) {
    if (erro instanceof ErroDeUsuario) return { erro: erro.message, nome, email };
    throw erro;
  }
}

export async function acaoAlterarUsuario(
  _: EstadoUsuarios,
  dados: FormData,
): Promise<EstadoUsuarios> {
  const administrador = await administradorAtual();
  if (!administrador) return semAcesso();
  const id = texto(dados, "id");
  // Impede que a pessoa se tranque para fora.
  if (id === administrador.id) return { erro: "Você não pode alterar o seu próprio acesso aqui." };

  const banco = await obterBanco();
  switch (texto(dados, "operacao")) {
    case "senha": {
      const valor = await redefinirSenha(banco, id);
      refresh();
      return { senha: { email: texto(dados, "email"), valor } };
    }
    case "desativar":
    case "reativar":
      await definirAtivo(banco, id, texto(dados, "operacao") === "reativar");
      refresh();
  }
  return {};
}

/** Aprova, rejeita ou reabre (`pendente`) um pedido em nome de quem está com a sessão aberta. */
export async function acaoDecidir(
  solicitacaoId: string,
  status: Status,
  observacao: string,
): Promise<{ erro?: string }> {
  const usuario = await analistaAtual();
  if (!usuario) return semAcesso();
  // Os tipos não valem em tempo de execução: a chamada pode vir de fora da tela.
  if (
    !idValido(solicitacaoId) ||
    !Object.hasOwn(ROTULO_STATUS, status) ||
    typeof observacao !== "string" ||
    observacao.length > 500
  )
    return { erro: "Não foi possível registrar a decisão." };

  try {
    await decidirSolicitacao(await obterBanco(), {
      solicitacaoId,
      usuarioId: usuario.id,
      status,
      observacao,
    });
  } catch (erro) {
    if (!(erro instanceof ErroDeSolicitacao)) throw erro;
    refresh();
    return { erro: erro.message };
  }
  refresh();
  return {};
}

export async function acaoLerCpf(solicitacaoId: string): Promise<string | null> {
  if (!(await analistaAtual()) || !idValido(solicitacaoId)) return null;
  return lerCpf(await obterBanco(), await obterProtecaoCpf(), solicitacaoId);
}
