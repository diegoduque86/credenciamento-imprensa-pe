"use client";

import { Button, Card, Checkbox, InputText, Message, Tag } from "@uigovpe/components";
import { useActionState, useState } from "react";
import {
  acaoAlterarUsuario,
  acaoCriarUsuario,
  type EstadoUsuarios,
} from "@/app/secom/acoes";
import type { Usuario } from "@/db/usuarios";

function Resultado({ estado }: { estado: EstadoUsuarios }) {
  return (
    <div role="alert">
      {estado.erro && <Message severity="error" className="mensagem" text={estado.erro} />}
      {estado.senha && (
        <Message
          severity="success"
          className="mensagem"
          text={
            <>
              Senha provisória de {estado.senha.email}:{" "}
              <strong className="senha-provisoria">{estado.senha.valor}</strong>
              <br />
              Copie agora e entregue à pessoa. Ela não será mostrada de novo e precisa ser trocada
              no primeiro acesso.
            </>
          }
        />
      )}
    </div>
  );
}

export function GestaoUsuarios({ usuarios, meuId }: { usuarios: Usuario[]; meuId?: string }) {
  return (
    <>
      <h1 className="heading-h2">Usuários</h1>
      <p>Só quem está nesta lista entra na área da SECOM.</p>
      <NovoUsuario />
      <ul className="usuarios" aria-label="Usuários cadastrados">
        {usuarios.map((usuario) => (
          <LinhaUsuario key={usuario.id} usuario={usuario} souEu={usuario.id === meuId} />
        ))}
      </ul>
    </>
  );
}

function NovoUsuario() {
  const [estado, acao, enviando] = useActionState(acaoCriarUsuario, {});
  const [administrador, setAdministrador] = useState(false);
  return (
    <Card className="novo-usuario">
      <form action={acao} onReset={() => setAdministrador(false)}>
        <h2 className="heading-h4">Cadastrar usuário</h2>
        <Resultado estado={estado} />
        <div className="campos">
          <InputText
            inputId="nome"
            name="nome"
            label="Nome"
            autoComplete="off"
            maxLength={150}
            required
            defaultValue={estado.nome}
          />
          <InputText
            inputId="email"
            name="email"
            type="email"
            label="E-mail"
            autoComplete="off"
            maxLength={254}
            required
            defaultValue={estado.email}
          />
        </div>
        <div className="ciencia">
          <Checkbox
            inputId="administrador"
            name="administrador"
            checked={administrador}
            onChange={(e) => setAdministrador(Boolean(e.checked))}
          />
          <label htmlFor="administrador">Administrador: também pode gerenciar usuários</label>
        </div>
        <Button type="submit" label="Cadastrar" loading={enviando} className="botao-enviar" />
      </form>
    </Card>
  );
}

function LinhaUsuario({ usuario, souEu }: { usuario: Usuario; souEu: boolean }) {
  const [estado, acao, enviando] = useActionState(acaoAlterarUsuario, {});
  const { id, nome, email, ativo, administrador, senhaProvisoria } = usuario;
  const operacao = ativo ? "desativar" : "reativar";
  return (
    <li>
      <div className="usuario-linha">
        <div className="celula-pessoa">
          <strong>
            {nome}
            {souEu && " (você)"}
          </strong>
          <span>{email}</span>
        </div>
        <div className="usuario-etiquetas">
          {administrador && <Tag value="Administrador" severity="info" />}
          {!ativo && <Tag value="Desativado" severity="danger" />}
          {ativo && senhaProvisoria && <Tag value="Senha provisória" severity="warning" />}
        </div>
        {!souEu && (
          <form action={acao} className="acoes">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="email" value={email} />
            {ativo && (
              <Button
                type="submit"
                name="operacao"
                value="senha"
                outlined
                label="Gerar nova senha"
                aria-label={`Gerar nova senha para ${nome}`}
                disabled={enviando}
              />
            )}
            <Button
              type="submit"
              name="operacao"
              value={operacao}
              outlined
              severity={ativo ? "danger" : undefined}
              label={ativo ? "Desativar" : "Reativar"}
              aria-label={`${ativo ? "Desativar" : "Reativar"} ${nome}`}
              disabled={enviando}
            />
          </form>
        )}
      </div>
      <Resultado estado={estado} />
    </li>
  );
}
