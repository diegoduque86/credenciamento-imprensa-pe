import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { sessoesSecom, usuariosSecom } from "./esquema.ts";
import {
  ErroDeUsuario,
  criarUsuario,
  definirAtivo,
  entrar,
  listarUsuarios,
  redefinirSenha,
  sair,
  trocarSenha,
  usuarioDaSessao,
} from "./usuarios.ts";

const lite = new PGlite();
const banco = drizzle(lite);
const NOVA = "frase longa da ana";

before(() => migrate(banco, { migrationsFolder: "drizzle" }));
after(() => lite.close());

async function pessoa(email: string) {
  const senha = await criarUsuario(banco, { nome: "Pessoa", email, administrador: false });
  const usuario = (await listarUsuarios(banco)).find((u) => u.email === email)!;
  return { senha, usuario };
}

test("cadastra, entra, troca a senha provisória e sai", async () => {
  const { senha, usuario } = await pessoa("ana@example.com");
  assert.equal(usuario.senhaProvisoria, true);
  await assert.rejects(pessoa("ana@example.com"), ErroDeUsuario);

  const codigo = (await entrar(banco, " ANA@example.com ", senha))!;
  assert.equal((await usuarioDaSessao(banco, codigo))?.id, usuario.id);
  const guardado = JSON.stringify([
    await banco.select().from(sessoesSecom),
    await banco.select().from(usuariosSecom),
  ]);
  assert.ok(!guardado.includes(codigo) && !guardado.includes(senha));

  const trocar = (atual: string, nova: string, repetida = nova) =>
    trocarSenha(banco, usuario, { atual, nova, repetida });
  await assert.rejects(trocar(senha, "curta"), ErroDeUsuario);
  await assert.rejects(trocar(senha, NOVA, "outra"), ErroDeUsuario);
  await assert.rejects(trocar("errada", NOVA), ErroDeUsuario);

  const novo = await trocar(senha, NOVA);
  assert.equal(await usuarioDaSessao(banco, codigo), null);
  assert.equal((await usuarioDaSessao(banco, novo))?.senhaProvisoria, false);
  assert.equal(await entrar(banco, usuario.email, senha), null);

  await sair(banco, novo);
  assert.equal(await usuarioDaSessao(banco, novo), null);
});

test("bloqueia depois de 5 erros, mesmo simultâneos, e libera após o prazo", async () => {
  const { senha, usuario } = await pessoa("bia@example.com");
  assert.equal(await entrar(banco, "ninguem@example.com", senha), null);

  // Acertar zera a contagem.
  for (let i = 0; i < 4; i++) await entrar(banco, usuario.email, "errada");
  assert.ok(await entrar(banco, usuario.email, senha));

  await Promise.all(Array.from({ length: 8 }, () => entrar(banco, usuario.email, "errada")));
  assert.equal(await entrar(banco, usuario.email, senha), null);

  await banco.update(usuariosSecom).set({ bloqueadoAte: sql`now() - interval '1 second'` });
  assert.equal(await entrar(banco, usuario.email, "errada"), null);
  assert.ok(await entrar(banco, usuario.email, senha));
});

test("sessão vencida, usuário desativado e senha redefinida perdem o acesso", async () => {
  const { senha, usuario } = await pessoa("caio@example.com");
  const vencida = (await entrar(banco, usuario.email, senha))!;
  await banco
    .update(sessoesSecom)
    .set({ expiraEm: sql`now()` })
    .where(eq(sessoesSecom.usuarioId, usuario.id));
  assert.equal(await usuarioDaSessao(banco, vencida), null);

  const aberta = (await entrar(banco, usuario.email, senha))!;
  await definirAtivo(banco, usuario.id, false);
  assert.equal(await usuarioDaSessao(banco, aberta), null);
  assert.equal(await entrar(banco, usuario.email, senha), null);
  await definirAtivo(banco, usuario.id, true);
  assert.equal(await usuarioDaSessao(banco, aberta), null);

  const outra = (await entrar(banco, usuario.email, senha))!;
  const redefinida = await redefinirSenha(banco, usuario.id);
  assert.equal(await usuarioDaSessao(banco, outra), null);
  assert.equal(await entrar(banco, usuario.email, senha), null);
  assert.ok(await entrar(banco, usuario.email, redefinida));
});
