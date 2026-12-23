import { createHash, randomBytes } from "node:crypto";
import { and, asc, eq, gt, lt, sql } from "drizzle-orm";
import { LIMITES, emailValido } from "../lib/solicitacao.ts";
import { sessoesSecom, usuariosSecom } from "./esquema.ts";
import { conferirSenha, gerarHash, gerarSenhaProvisoria } from "./senha.ts";
import type { Banco } from "./solicitacoes.ts";

export const HORAS_DE_SESSAO = 8;
export const SENHA_MINIMA = 12;
const SENHA_MAXIMA = 128;
const MAXIMO_DE_FALHAS = 5;

/** A mensagem pode ser mostrada na tela. */
export class ErroDeUsuario extends Error {}

const normalizarEmail = (email: string) => email.trim().toLowerCase();
const resumir = (codigo: string) => createHash("sha256").update(codigo).digest("hex");

const publico = {
  id: usuariosSecom.id,
  nome: usuariosSecom.nome,
  email: usuariosSecom.email,
  ativo: usuariosSecom.ativo,
  administrador: usuariosSecom.administrador,
  senhaProvisoria: usuariosSecom.senhaProvisoria,
};

export const listarUsuarios = (banco: Banco) =>
  banco.select(publico).from(usuariosSecom).orderBy(asc(usuariosSecom.nome));

export type Usuario = Awaited<ReturnType<typeof listarUsuarios>>[number];

/** Devolve a senha provisória, que não fica guardada e só pode ser vista agora. */
export async function criarUsuario(
  banco: Banco,
  dados: { nome: string; email: string; administrador: boolean },
): Promise<string> {
  const nome = dados.nome.trim();
  const email = normalizarEmail(dados.email);
  if (!nome || nome.length > LIMITES.nomeCompleto) throw new ErroDeUsuario("Informe o nome.");
  if (!emailValido(email) || email.length > LIMITES.email)
    throw new ErroDeUsuario("Informe um e-mail válido, como nome@secom.pe.gov.br.");

  const senha = gerarSenhaProvisoria();
  const criados = await banco
    .insert(usuariosSecom)
    .values({ nome, email, administrador: dados.administrador, senhaHash: await gerarHash(senha) })
    .onConflictDoNothing()
    .returning({ id: usuariosSecom.id });
  if (!criados.length) throw new ErroDeUsuario("Já existe um usuário com este e-mail.");
  return senha;
}

/** Troca a senha por uma provisória, libera o bloqueio e encerra os acessos abertos. */
export async function redefinirSenha(banco: Banco, usuarioId: string): Promise<string> {
  const senha = gerarSenhaProvisoria();
  await gravarSenha(banco, usuarioId, senha, true);
  return senha;
}

async function gravarSenha(banco: Banco, usuarioId: string, senha: string, provisoria: boolean) {
  const senhaHash = await gerarHash(senha);
  await banco.transaction(async (tx) => {
    const alterados = await tx
      .update(usuariosSecom)
      .set({ senhaHash, senhaProvisoria: provisoria, falhasLogin: 0, bloqueadoAte: null })
      .where(eq(usuariosSecom.id, usuarioId))
      .returning({ id: usuariosSecom.id });
    if (!alterados.length) throw new ErroDeUsuario("Usuário não encontrado.");
    await tx.delete(sessoesSecom).where(eq(sessoesSecom.usuarioId, usuarioId));
  });
}

export async function definirAtivo(banco: Banco, usuarioId: string, ativo: boolean) {
  await banco.transaction(async (tx) => {
    await tx.update(usuariosSecom).set({ ativo }).where(eq(usuariosSecom.id, usuarioId));
    if (!ativo) await tx.delete(sessoesSecom).where(eq(sessoesSecom.usuarioId, usuarioId));
  });
}

/**
 * Confere a senha contando a tentativa antes, para que tentativas simultâneas não
 * escapem do limite. A quinta falha seguida bloqueia o usuário por 15 minutos.
 */
async function autenticar(banco: Banco, email: string, senha: string): Promise<string | null> {
  if (senha.length > SENHA_MAXIMA) return null;
  const falhas = sql`case when ${usuariosSecom.bloqueadoAte} is null then ${usuariosSecom.falhasLogin} + 1 else 1 end`;
  const [usuario] = await banco
    .update(usuariosSecom)
    .set({
      falhasLogin: falhas,
      bloqueadoAte: sql`case when ${falhas} >= ${MAXIMO_DE_FALHAS} then now() + interval '15 minutes' end`,
    })
    .where(
      and(
        eq(usuariosSecom.email, normalizarEmail(email)),
        eq(usuariosSecom.ativo, true),
        sql`(${usuariosSecom.bloqueadoAte} is null or ${usuariosSecom.bloqueadoAte} <= now())`,
      ),
    )
    .returning({ id: usuariosSecom.id, senhaHash: usuariosSecom.senhaHash });

  const confere = await conferirSenha(senha, usuario?.senhaHash ?? null);
  if (!usuario || !confere) return null;

  await banco
    .update(usuariosSecom)
    .set({ falhasLogin: 0, bloqueadoAte: null })
    .where(eq(usuariosSecom.id, usuario.id));
  return usuario.id;
}

async function abrirSessao(banco: Banco, usuarioId: string): Promise<string> {
  const codigo = randomBytes(32).toString("base64url");
  await banco.delete(sessoesSecom).where(lt(sessoesSecom.expiraEm, sql`now()`));
  await banco.insert(sessoesSecom).values({
    codigoResumo: resumir(codigo),
    usuarioId,
    expiraEm: new Date(Date.now() + HORAS_DE_SESSAO * 60 * 60 * 1000),
  });
  return codigo;
}

/** Devolve o código da sessão, ou `null` sem dizer o motivo da recusa. */
export async function entrar(banco: Banco, email: string, senha: string): Promise<string | null> {
  const usuarioId = await autenticar(banco, email, senha);
  return usuarioId && abrirSessao(banco, usuarioId);
}

export async function sair(banco: Banco, codigo: string) {
  await banco.delete(sessoesSecom).where(eq(sessoesSecom.codigoResumo, resumir(codigo)));
}

export async function usuarioDaSessao(banco: Banco, codigo: string): Promise<Usuario | null> {
  const [usuario] = await banco
    .select(publico)
    .from(sessoesSecom)
    .innerJoin(usuariosSecom, eq(usuariosSecom.id, sessoesSecom.usuarioId))
    .where(
      and(
        eq(sessoesSecom.codigoResumo, resumir(codigo)),
        gt(sessoesSecom.expiraEm, sql`now()`),
        eq(usuariosSecom.ativo, true),
      ),
    );
  return usuario ?? null;
}

/** Encerra os outros acessos e devolve o código de uma sessão nova. */
export async function trocarSenha(
  banco: Banco,
  usuario: Pick<Usuario, "id" | "email">,
  { atual, nova, repetida }: { atual: string; nova: string; repetida: string },
): Promise<string> {
  if (nova.length < SENHA_MINIMA || nova.length > SENHA_MAXIMA)
    throw new ErroDeUsuario(`A nova senha precisa ter de ${SENHA_MINIMA} a ${SENHA_MAXIMA} caracteres.`);
  if (nova !== repetida) throw new ErroDeUsuario("As duas senhas novas não são iguais.");
  if (nova === atual) throw new ErroDeUsuario("Escolha uma senha diferente da atual.");
  if (nova.toLowerCase() === usuario.email)
    throw new ErroDeUsuario("Não use o seu e-mail como senha.");
  if (!(await autenticar(banco, usuario.email, atual)))
    throw new ErroDeUsuario(
      "A senha atual não confere. Depois de 5 erros, o acesso fica bloqueado por 15 minutos.",
    );

  await gravarSenha(banco, usuario.id, nova, false);
  return abrirSessao(banco, usuario.id);
}
