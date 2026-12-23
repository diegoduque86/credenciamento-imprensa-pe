import type { Metadata } from "next";
import { AreaRestrita } from "@/components/area-restrita";
import { GestaoUsuarios } from "@/components/gestao-usuarios";
import { obterBanco } from "@/db/banco";
import { listarUsuarios } from "@/db/usuarios";
import { usuarioAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Usuários da SECOM" };
export const instant = false;

export default function Pagina() {
  return (
    <AreaRestrita soAdministrador>
      <Usuarios />
    </AreaRestrita>
  );
}

async function Usuarios() {
  const [eu, usuarios] = await Promise.all([usuarioAtual(), obterBanco().then(listarUsuarios)]);
  return <GestaoUsuarios usuarios={usuarios} meuId={eu?.id} />;
}
