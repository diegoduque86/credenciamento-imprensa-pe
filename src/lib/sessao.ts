import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { obterBanco } from "@/db/banco";
import { HORAS_DE_SESSAO, usuarioDaSessao } from "@/db/usuarios";

const COOKIE = "secom_sessao";

export async function lerCodigo() {
  return (await cookies()).get(COOKIE)?.value;
}

export async function gravarCodigo(codigo: string) {
  (await cookies()).set(COOKIE, codigo, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: HORAS_DE_SESSAO * 60 * 60,
  });
}

export async function apagarCodigo() {
  (await cookies()).delete(COOKIE);
}

/**
 * Quem está com a sessão aberta. Páginas usam `AreaRestrita`; ações e rotas da SECOM
 * precisam chamar esta função e conferir também `senhaProvisoria` e `administrador`.
 */
export const usuarioAtual = cache(async () => {
  // Nunca consulta o banco ao pré-carregar links, só quando a página é pedida.
  await connection();
  // Antes do cookie: em desenvolvimento, abrir o banco mostra no terminal a primeira senha.
  const banco = await obterBanco();
  const codigo = await lerCodigo();
  return codigo ? usuarioDaSessao(banco, codigo) : null;
});

/** Para ações e rotas: quem pode ver e decidir pedidos, já com a senha definitiva. */
export async function analistaAtual() {
  const usuario = await usuarioAtual();
  return usuario && !usuario.senhaProvisoria ? usuario : null;
}
