import type { Metadata } from "next";
import { AreaRestrita } from "@/components/area-restrita";
import { ListaComunicacoes } from "@/components/lista-comunicacoes";

export const metadata: Metadata = { title: "Comunicações" };
export const instant = false;

export default function Pagina() {
  return (
    <AreaRestrita>
      <ListaComunicacoes />
    </AreaRestrita>
  );
}
