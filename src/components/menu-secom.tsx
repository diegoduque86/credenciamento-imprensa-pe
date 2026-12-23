"use client";

import { Icon } from "@uigovpe/components";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
  { href: "/secom", rotulo: "Solicitações", icone: "list_alt" },
  { href: "/secom/comunicacoes", rotulo: "Comunicações", icone: "mail" },
] as const;
const USUARIOS = { href: "/secom/usuarios", rotulo: "Usuários", icone: "group" } as const;

export function MenuSecom({ administrador }: { administrador: boolean }) {
  const caminho = usePathname();
  return (
    <nav aria-label="Central de credenciamento" className="secom-menu">
      <ul>
        {(administrador ? [...ITENS, USUARIOS] : ITENS).map(({ href, rotulo, icone }) => (
          <li key={href}>
            <Link href={href} aria-current={caminho === href ? "page" : undefined}>
              <Icon icon={icone} outline aria-hidden />
              {rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
