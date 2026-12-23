"use client";

import { Button, Dialog } from "@uigovpe/components";
import { useState } from "react";

/** Ao mudar o texto, mude também `AVISO_VERSAO`. */
export function AvisoPrivacidade({ rotulo = "Aviso de privacidade" }: { rotulo?: string }) {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <button type="button" className="link" onClick={() => setAberto(true)}>
        {rotulo}
      </button>
      <Dialog
        header="Aviso de privacidade"
        ariaCloseIconLabel="Fechar"
        visible={aberto}
        onHide={() => setAberto(false)}
        className="dialogo"
        footer={<Button label="Entendi" onClick={() => setAberto(false)} />}
      >
        <div className="texto">
          <p>
            Este é um protótipo interno de validação. Não use dados, documentos ou fotos reais
            de terceiros.
          </p>
          <p>
            As informações enviadas ficam gravadas no banco de dados deste ambiente, com o CPF
            cifrado, e podem ser vistas por quem tem acesso à área da SECOM. Nenhum e-mail é
            enviado.
          </p>
          <p>
            A versão oficial deverá informar a finalidade do tratamento, o responsável, o prazo de
            retenção e os canais para o titular exercer seus direitos, depois da validação da SECOM
            e da área de proteção de dados.
          </p>
        </div>
      </Dialog>
    </>
  );
}
