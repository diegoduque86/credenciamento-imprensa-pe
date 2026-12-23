import "server-only";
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
