"use client";

import { Button, Card, InputText, Message } from "@uigovpe/components";
import { useActionState } from "react";
import { acaoEntrar } from "@/app/secom/acoes";

export function FormularioEntrar() {
  const [estado, acao, enviando] = useActionState(acaoEntrar, {});
  return (
    <div className="largura acesso">
      <Card>
        <form action={acao} className="acesso-formulario">
          <div>
            <h1 className="heading-h2">Área da SECOM</h1>
            <p>Entre com o e-mail cadastrado pela administração.</p>
          </div>
          <div role="alert">
            {estado.erro && <Message severity="error" className="mensagem" text={estado.erro} />}
          </div>
          <InputText
            inputId="email"
            name="email"
            type="email"
            label="E-mail"
            autoComplete="username"
            required
            defaultValue={estado.email}
          />
          <InputText
            inputId="senha"
            name="senha"
            type="password"
            label="Senha"
            autoComplete="current-password"
            required
          />
          <Button type="submit" label="Entrar" loading={enviando} />
          <p className="legenda">
            Esqueceu a senha ou não tem acesso? Peça a um administrador da SECOM.
          </p>
        </form>
      </Card>
    </div>
  );
}
