import type { Metadata } from "next";
import { AreaRestrita } from "@/components/area-restrita";
import { PainelSecom } from "@/components/painel-secom";

export const metadata: Metadata = { title: "Área da SECOM" };
export const instant = false;

export default function Pagina() {
  return (
    <AreaRestrita>
      <PainelSecom />
    </AreaRestrita>
  );
}
