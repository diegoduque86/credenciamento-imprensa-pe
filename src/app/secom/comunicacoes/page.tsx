import type { Metadata } from "next";
import { AreaRestrita } from "@/components/area-restrita";
import { ListaComunicacoes } from "@/components/lista-comunicacoes";
import { obterBanco } from "@/db/banco";
import { listarComunicacoes } from "@/db/solicitacoes";

export const metadata: Metadata = { title: "Comunicações" };
export const instant = false;

export default function Pagina() {
  return (
    <AreaRestrita>
      <Comunicacoes />
    </AreaRestrita>
  );
}

async function Comunicacoes() {
  return <ListaComunicacoes comunicacoes={await listarComunicacoes(await obterBanco())} />;
}
