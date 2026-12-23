import type { Metadata } from "next";
import { AreaRestrita } from "@/components/area-restrita";
import { FormularioSenha } from "@/components/formulario-senha";
import { usuarioAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Trocar senha" };
export const instant = false;

export default function Pagina() {
  return (
    <AreaRestrita>
      <TrocarSenha />
    </AreaRestrita>
  );
}

async function TrocarSenha() {
  const usuario = await usuarioAtual();
  return usuario && <FormularioSenha email={usuario.email} provisoria={false} />;
}
