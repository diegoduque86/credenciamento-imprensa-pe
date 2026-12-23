"use client";

import { Button, Card, InputText, Message } from "@uigovpe/components";
import { useActionState } from "react";
import { acaoSair, acaoTrocarSenha } from "@/app/secom/acoes";

export function FormularioSenha({ email, provisoria }: { email: string; provisoria: boolean }) {
  const [estado, acao, enviando] = useActionState(acaoTrocarSenha, {});
  return (
    <div className={provisoria ? "largura acesso" : undefined}>
      <Card>
        <form action={acao} className="acesso-formulario">
          <div>
            <h1 className="heading-h2">{provisoria ? "Crie a sua senha" : "Trocar senha"}</h1>
            <p>
              {provisoria
                ? "A senha que você recebeu é provisória. Crie outra para continuar."
                : "Os acessos abertos em outros aparelhos serão encerrados."}
            </p>
          </div>
          <div role="alert">
            {estado.erro && <Message severity="error" className="mensagem" text={estado.erro} />}
          </div>
          {/* Para o gerenciador de senhas do navegador saber de quem é a senha. */}
          <input type="hidden" name="email" autoComplete="username" value={email} readOnly />
          <InputText
            inputId="atual"
            name="atual"
            type="password"
            label={provisoria ? "Senha provisória" : "Senha atual"}
            autoComplete="current-password"
            required
          />
          <InputText
            inputId="nova"
            name="nova"
            type="password"
            label="Nova senha"
            supportText="Use pelo menos 12 caracteres. Uma frase curta funciona bem."
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
          />
          <InputText
            inputId="repetida"
            name="repetida"
            type="password"
            label="Repita a nova senha"
            autoComplete="new-password"
            required
          />
          <Button type="submit" label="Salvar senha" loading={enviando} />
        </form>
        {provisoria && (
          <form action={acaoSair}>
            <button type="submit" className="link acesso-voltar">
              Sair
            </button>
          </form>
        )}
      </Card>
    </div>
  );
}
