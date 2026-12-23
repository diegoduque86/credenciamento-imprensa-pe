"use client";

import { GovBar, Icon, UiProvider } from "@uigovpe/components";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AvisoPrivacidade } from "./aviso-privacidade";
import { SolicitacoesProvider } from "./solicitacoes-provider";

const PAGINAS = [
  { href: "/", rotulo: "Portal" },
  { href: "/secom", rotulo: "Área da SECOM" },
];

/** Cabeçalho, rodapé e provedores comuns a todas as páginas. */
export function Moldura({ children }: { children: ReactNode }) {
  const caminho = usePathname();

  return (
    <UiProvider hideOverlaysOnDocumentScrolling={false}>
      <SolicitacoesProvider>
        <a className="pular" href="#conteudo">
          Ir para o conteúdo
        </a>
        <GovBar showCookies={false} isFixed={false} />
        <p className="faixa-demo">
          <Icon icon="info" outline aria-hidden />
          <span><strong>Ambiente de demonstração.</strong> Use somente dados fictícios. Nenhuma inscrição
            será enviada à SECOM.</span>
        </p>
        <header className="cabecalho">
          <div className="largura cabecalho-linha">
            <Link href="/" className="marca">
              <strong>Governo de Pernambuco</strong>
              <span>Secretaria de Comunicação</span>
            </Link>
            <nav aria-label="Principal" className="navegacao">
              {PAGINAS.map(({ href, rotulo }) => (
                <Link key={href} href={href} aria-current={(href === "/" ? caminho === "/" : caminho.startsWith(href)) ? "page" : undefined}>
                  {rotulo}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main id="conteudo" tabIndex={-1}>
          {children}
        </main>
        <footer className="rodape">
          <div className="largura rodape-linha">
            <div className="marca">
              <strong>Governo de Pernambuco</strong>
              <span>Secretaria de Comunicação</span>
            </div>
            <AvisoPrivacidade />
            <span>Protótipo de validação · 2026</span>
          </div>
        </footer>
      </SolicitacoesProvider>
    </UiProvider>
  );
}
