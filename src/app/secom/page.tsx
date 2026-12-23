import type { Metadata } from "next";
import { PainelSecom } from "@/components/painel-secom";

export const metadata: Metadata = { title: "Área da SECOM" };

export default function Pagina() {
  return <PainelSecom />;
}
