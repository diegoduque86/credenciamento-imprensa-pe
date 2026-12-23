import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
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
