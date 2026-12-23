import "server-only";
import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { criarUsuario, listarUsuarios } from "./usuarios";

const PASTA = ".banco-local";

/**
 * PostgreSQL embutido para `npm run dev` funcionar sem instalar nada.
 * No primeiro uso, cria um administrador e mostra a senha provisória no terminal.
 */
export async function abrirBancoLocal() {
  const banco = drizzle(new PGlite(PASTA));
  await migrate(banco, { migrationsFolder: "drizzle" });

  if (!(await listarUsuarios(banco)).length) {
    const email = "admin@example.com";
    const senha = await criarUsuario(banco, { nome: "Administração", email, administrador: true });
    console.log(
      `\n  Área da SECOM, primeiro acesso neste computador\n` +
        `  E-mail: ${email}\n  Senha provisória: ${senha}\n` +
        `  Para recomeçar do zero, apague a pasta ${PASTA}.\n`,
    );
  }
  return banco;
}

/** Chave dos CPFs deste computador. Fica junto do banco: apagar a pasta apaga os dois. */
export async function lerChaveLocal(): Promise<string> {
  const arquivo = `${PASTA}/cpf-chave`;
  try {
    // "wx" só cria: nunca troca uma chave que já protege CPFs gravados.
    await writeFile(arquivo, randomBytes(32).toString("base64"), { flag: "wx", mode: 0o600 });
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code !== "EEXIST") throw erro;
  }
  return readFile(arquivo, "utf8");
}
