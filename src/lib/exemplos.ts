import type { DadosFormulario, Solicitacao, Status } from "./solicitacao";

/** Silhueta genérica: nenhum dado de demonstração usa foto de pessoa real. */
const SILHUETA = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="#e6f3ff"/><circle cx="150" cy="155" r="62" fill="#337fff"/><path d="M30 400c0-90 50-145 120-145s120 55 120 145z" fill="#337fff"/></svg>',
)}`;

export const FORMULARIO_EXEMPLO: DadosFormulario = {
  nomeCompleto: "Marina Exemplo da Silva",
  nomeCracha: "Marina Exemplo",
  cpf: "529.982.247-25",
  foto: { nome: "foto-exemplo.png", tipo: "image/png", tamanho: 1024, url: SILHUETA },
  funcao: "Repórter",
  veiculo: "Jornal Exemplo",
  email: "marina@example.com",
  telefone: "(81) 99999-0000",
  ciente: false,
};

const exemplo = (
  numero: number,
  nome: string,
  veiculo: string,
  funcao: string,
  dia: string,
  status: Status,
): Solicitacao => {
  const primeiroNome = nome.split(" ")[0];
  const usuario = primeiroNome.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  return {
    protocolo: `PE-2027-${String(numero).padStart(4, "0")}`,
    recebidaEm: `${dia}T12:00:00-03:00`,
    status,
    observacao: "",
    nomeCompleto: `${nome} (exemplo)`,
    nomeCracha: primeiroNome,
    cpf: "000.000.000-00",
    foto: null,
    funcao,
    veiculo,
    email: `${usuario}@example.com`,
    telefone: "(81) 90000-0000",
  };
};

export const SOLICITACOES_EXEMPLO: Solicitacao[] = [
  exemplo(1, "Mariana Silva", "Jornal Exemplo", "Repórter", "2026-12-16", "pendente"),
  exemplo(2, "Rafael Santos", "Agência Exemplo", "Fotógrafo(a)", "2026-12-16", "aprovado"),
  exemplo(3, "Patrícia Oliveira", "TV Exemplo", "Cinegrafista", "2026-12-16", "pendente"),
  exemplo(4, "Ricardo Souza", "Portal Exemplo", "Repórter", "2026-12-16", "rejeitado"),
  exemplo(5, "Camila Gomes", "Rádio Exemplo", "Produtor(a)", "2026-12-17", "pendente"),
  exemplo(6, "Lucas Lima", "Revista Exemplo", "Editor(a)", "2026-12-17", "aprovado"),
];
