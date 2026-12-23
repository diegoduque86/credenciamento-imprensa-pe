import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { migrate as migrarPg } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzleLite } from "drizzle-orm/pglite";
import { migrate as migrarLite } from "drizzle-orm/pglite/migrator";
import pg from "pg";
import { FORMULARIO_EXEMPLO, gerarCpfExemplo } from "../lib/exemplos.ts";
import { criarProtecaoCpf } from "./cpf.ts";
import { comunicacoes, decisoes, fotos, solicitacoes, usuariosSecom } from "./esquema.ts";
import {
  ErroDeSolicitacao,
  decidirSolicitacao,
  lerCpf,
  lerFoto,
  listarComunicacoes,
  listarSolicitacoes,
  registrarSolicitacao,
} from "./solicitacoes.ts";

// Usa um PostgreSQL embutido. Com TEST_DATABASE_URL, usa um servidor (banco vazio e descartável).
const servidor = process.env.TEST_DATABASE_URL;
const pool = servidor ? new pg.Pool({ connectionString: servidor }) : null;
const lite = pool ? null : new PGlite();
const bancoLite = lite && drizzleLite(lite);
const bancoPg = pool && drizzlePg(pool);
const banco = (bancoPg ?? bancoLite)!;

const cpf = criarProtecaoCpf(randomBytes(32).toString("base64"));
const PNG = Buffer.from("89504e470d0a1a0a00", "hex");
const dados = { ...FORMULARIO_EXEMPLO, ciente: true };
let usuarioId = "";

const registrar = (extra: Partial<typeof dados> = {}, foto: Uint8Array = PNG) =>
  registrarSolicitacao(banco, cpf, { ...dados, ...extra }, foto, "teste");
const decidir = (solicitacaoId: string, status: "pendente" | "aprovado" | "rejeitado") =>
  decidirSolicitacao(banco, { solicitacaoId, usuarioId, status, observacao: "" });
const motivo = (esperado: ErroDeSolicitacao["motivo"]) => (erro: unknown) =>
  erro instanceof ErroDeSolicitacao && erro.motivo === esperado;

before(async () => {
  if (bancoPg) await migrarPg(bancoPg, { migrationsFolder: "drizzle" });
  else await migrarLite(bancoLite!, { migrationsFolder: "drizzle" });
  const [usuario] = await banco
    .insert(usuariosSecom)
    .values({ nome: "Analista", email: "analista@example.com" })
    .returning();
  usuarioId = usuario.id;
});

after(async () => {
  await pool?.end();
  await lite?.close();
});

test("cifra o CPF e recusa chave inválida ou dado adulterado", () => {
  const cifrado = cpf.cifrar("529.982.247-25");
  assert.equal(cpf.decifrar(cifrado), "52998224725");
  assert.notEqual(cifrado, cpf.cifrar("529.982.247-25"));
  assert.equal(cpf.resumir("529.982.247-25"), cpf.resumir("52998224725"));
  const adulterado = Buffer.from(cifrado, "base64");
  adulterado[30] ^= 1;
  assert.throws(() => cpf.decifrar(adulterado.toString("base64")));
  assert.throws(() => criarProtecaoCpf(undefined));
});

test("registra, decide, reabre e apaga um pedido", async () => {
  const { id, protocolo } = await registrar();
  assert.equal(protocolo, "PE-2027-0001");

  const [linha] = await banco.select().from(solicitacoes);
  assert.ok(!JSON.stringify(linha).includes("52998224725"));
  assert.equal(cpf.decifrar(linha.cpfCifrado), "52998224725");
  const [foto] = await banco.select().from(fotos);
  assert.deepEqual(Buffer.from(foto.conteudo), PNG);

  await assert.rejects(registrar(), motivo("cpf_repetido"));

  await decidir(id, "aprovado");
  await assert.rejects(decidir(id, "rejeitado"), motivo("status_mudou"));
  await decidir(id, "pendente");
  await decidir(id, "rejeitado");

  const historico = await banco.select().from(decisoes).orderBy(decisoes.decididaEm);
  assert.deepEqual(historico.map((d) => d.status), ["aprovado", "pendente", "rejeitado"]);
  const fila = await banco.select().from(comunicacoes).orderBy(comunicacoes.criadaEm);
  assert.deepEqual(fila.map((c) => c.situacao), ["cancelada", "pendente"]);

  // Rejeitado pode pedir de novo; aí o pedido antigo não pode mais ser reaberto.
  const segundo = await registrar();
  await assert.rejects(decidir(id, "pendente"), motivo("cpf_repetido"));
  const [antigo] = await banco.select().from(solicitacoes).where(eq(solicitacoes.id, id));
  assert.equal(antigo.status, "rejeitado");

  await banco.delete(solicitacoes);
  assert.ok(segundo.id);
  for (const tabela of [fotos, decisoes, comunicacoes])
    assert.equal((await banco.select().from(tabela)).length, 0);
});

test("lista pedidos e mensagens para a SECOM, sem o CPF", async () => {
  const primeiro = await registrar();
  const segundo = await registrar({ cpf: gerarCpfExemplo(), telefone: "(81) 3333-0000" });
  await decidir(primeiro.id, "aprovado");
  await decidir(primeiro.id, "pendente");
  await decidirSolicitacao(banco, {
    solicitacaoId: primeiro.id,
    usuarioId,
    status: "rejeitado",
    observacao: " Fora do prazo ",
  });

  const lista = await listarSolicitacoes(banco);
  assert.deepEqual(lista.map((s) => s.id), [segundo.id, primeiro.id]);
  assert.equal(lista[0].decisao, null);
  assert.equal(lista[0].telefone, "(81) 3333-0000");
  assert.equal(lista[1].status, "rejeitado");
  assert.equal(lista[1].decisao?.por, "Analista");
  assert.equal(lista[1].decisao?.observacao, "Fora do prazo");
  assert.ok(!/cpf/i.test(JSON.stringify(lista)));

  assert.equal(await lerCpf(banco, cpf, primeiro.id), "529.982.247-25");
  const foto = await lerFoto(banco, primeiro.id);
  assert.equal(foto?.tipo, "image/png");
  assert.deepEqual(Buffer.from(foto!.conteudo), PNG);
  assert.equal(await lerCpf(banco, cpf, usuarioId), null);
  assert.equal(await lerFoto(banco, usuarioId), null);

  assert.deepEqual(
    (await listarComunicacoes(banco)).map((c) => [c.protocolo, c.status, c.situacao]),
    [
      [primeiro.protocolo, "rejeitado", "pendente"],
      [primeiro.protocolo, "aprovado", "cancelada"],
    ],
  );
  await banco.delete(solicitacoes);
});

test("envios e decisões simultâneos não se duplicam", async () => {
  const envios = await Promise.allSettled([registrar(), registrar(), registrar()]);
  const aceitos = envios.filter((e) => e.status === "fulfilled");
  assert.equal(aceitos.length, 1);

  const { id } = aceitos[0].value;
  const resultados = await Promise.allSettled([decidir(id, "aprovado"), decidir(id, "rejeitado")]);
  assert.equal(resultados.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal((await banco.select().from(decisoes)).length, 1);
  await banco.delete(solicitacoes);
});

test("recusa dados inválidos no servidor", async () => {
  await assert.rejects(registrar({ cpf: "111.111.111-11" }), motivo("invalida"));
  await assert.rejects(registrar({ veiculo: "x".repeat(61) }), motivo("invalida"));
  await assert.rejects(registrar({}, Buffer.from("<svg/>")), motivo("invalida"));
  assert.equal((await banco.select().from(solicitacoes)).length, 0);
});

test("o protocolo continua depois de 9999", async () => {
  await banco.execute("alter sequence solicitacoes_numero_seq restart with 10000");
  assert.equal((await registrar()).protocolo, "PE-2027-10000");
});
