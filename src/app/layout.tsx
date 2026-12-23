import type { Metadata } from "next";
import "@uigovpe/styles";
import "./globals.css";
import { Moldura } from "@/components/moldura";

export const metadata: Metadata = {
  title: {
    default: "Credenciamento de Imprensa | Posse 2027",
    template: "%s | Posse 2027",
  },
  description:
    "Credenciamento de jornalistas para a cobertura da posse da governadora de Pernambuco.",
  robots: { index: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // O UiProvider aplica o tema e o tamanho de fonte salvos no elemento html.
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        <Moldura>{children}</Moldura>
      </body>
    </html>
  );
}
