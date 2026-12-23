import type { Metadata } from "next";
import { AreaRestrita } from "@/components/area-restrita";
import { PainelSecom } from "@/components/painel-secom";
import { obterBanco } from "@/db/banco";
import { listarSolicitacoes } from "@/db/solicitacoes";

export const metadata: Metadata = { title: "Área da SECOM" };
export const instant = false;

export default function Pagina() {
  return (
    <AreaRestrita>
      <Painel />
    </AreaRestrita>
  );
}

async function Painel() {
  return <PainelSecom solicitacoes={await listarSolicitacoes(await obterBanco())} />;
}
