import type { Metadata } from "next";
import { ListaComunicacoes } from "@/components/lista-comunicacoes";

export const metadata: Metadata = { title: "Comunicações" };

export default function Pagina() {
  return <ListaComunicacoes />;
}
