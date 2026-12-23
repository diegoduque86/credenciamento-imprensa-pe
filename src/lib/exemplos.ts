import { formatarCpf, verificadorCpf, type DadosFormulario } from "./solicitacao.ts";

export const FORMULARIO_EXEMPLO: DadosFormulario = {
  nomeCompleto: "Marina Exemplo da Silva",
  nomeCracha: "Marina Exemplo",
  cpf: "529.982.247-25",
  foto: null,
  funcao: "Repórter",
  veiculo: "Jornal Exemplo",
  email: "marina@example.com",
  telefone: "(81) 99999-0000",
  ciente: false,
};

/** Um CPF fictício por vez, porque cada CPF só pode ter um pedido ativo. */
export function gerarCpfExemplo(): string {
  let cpf = String(Math.floor(Math.random() * 999_999_998) + 1).padStart(9, "0");
  cpf += verificadorCpf(cpf);
  cpf += verificadorCpf(cpf);
  return formatarCpf(cpf);
}
