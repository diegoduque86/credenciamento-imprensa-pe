import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { criarProtecaoCpf } from "./cpf";
import type { Banco } from "./solicitacoes";

async function conectar(): Promise<Banco> {
  const url = process.env.DATABASE_URL;
  if (url) return drizzle(url);
  if (process.env.NODE_ENV === "development") {
    const { abrirBancoLocal } = await import("./banco-local");
    return abrirBancoLocal();
  }
  throw new Error("Defina DATABASE_URL com o endereço do banco de dados.");
}

// Em desenvolvimento os módulos recarregam a cada edição; a conexão precisa ser uma só.
const guardado = globalThis as typeof globalThis & { bancoCredenciamento?: Promise<Banco> };

export function obterBanco(): Promise<Banco> {
  guardado.bancoCredenciamento ??= conectar().catch((erro) => {
    guardado.bancoCredenciamento = undefined;
    throw erro;
  });
  return guardado.bancoCredenciamento;
}

export async function obterProtecaoCpf() {
  let chave = process.env.CPF_CHAVE;
  if (!chave && !process.env.DATABASE_URL && process.env.NODE_ENV === "development") {
    await obterBanco();
    chave = await (await import("./banco-local")).lerChaveLocal();
  }
  return criarProtecaoCpf(chave);
}
