// Cria o primeiro administrador, ou gera outra senha para um administrador que perdeu o acesso.
// Uso: npm run secom:admin -- "Nome da pessoa" pessoa@secom.pe.gov.br
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import pg from "pg";
import { usuariosSecom } from "../src/db/esquema.ts";
import { ErroDeUsuario, criarUsuario, redefinirSenha } from "../src/db/usuarios.ts";

const [nome, email] = process.argv.slice(2);
const url = process.env.DATABASE_URL;
if (!nome || !email || !url) {
  console.error('Defina DATABASE_URL no .env e use: npm run secom:admin -- "Nome" email');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: url });
const banco = drizzle(pool);
try {
  const [existente] = await banco
    .update(usuariosSecom)
    .set({ administrador: true, ativo: true })
    .where(eq(usuariosSecom.email, email.trim().toLowerCase()))
    .returning({ id: usuariosSecom.id });
  const senha = existente
    ? await redefinirSenha(banco, existente.id)
    : await criarUsuario(banco, { nome, email, administrador: true });
  console.log(`Administrador: ${email}\nSenha provisória: ${senha}`);
} catch (erro) {
  if (!(erro instanceof ErroDeUsuario)) throw erro;
  console.error(erro.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
