import { Button, Message } from "@uigovpe/components";
import Link from "next/link";
import type { ReactNode } from "react";
import { acaoSair } from "@/app/secom/acoes";
import { usuarioAtual } from "@/lib/sessao";
import { FormularioEntrar } from "./formulario-entrar";
import { FormularioSenha } from "./formulario-senha";
import { MenuSecom } from "./menu-secom";

/**
 * Moldura e proteção de toda página da SECOM. Sem acesso, o conteúdo não é executado
 * e o login aparece no mesmo endereço. Fica na página, e não em um layout, porque
 * layouts não rodam de novo ao navegar e deixariam passar quem perdeu o acesso.
 */
export async function AreaRestrita({
  soAdministrador = false,
  children,
}: {
  soAdministrador?: boolean;
  children: ReactNode;
}) {
  const usuario = await usuarioAtual();
  if (!usuario) return <FormularioEntrar />;
  if (usuario.senhaProvisoria) return <FormularioSenha email={usuario.email} provisoria />;

  return (
    <div className="largura secom">
      <div className="secom-lateral">
        <MenuSecom administrador={usuario.administrador} />
        <div className="secom-usuario">
          <strong>{usuario.nome}</strong>
          <Link href="/secom/senha" className="link">
            Trocar senha
          </Link>
          <form action={acaoSair}>
            <Button type="submit" outlined label="Sair" />
          </form>
        </div>
      </div>
      <div>
        {soAdministrador && !usuario.administrador ? (
          <Message severity="warn" className="mensagem" text="Só administradores abrem esta página." />
        ) : (
          children
        )}
      </div>
    </div>
  );
}
