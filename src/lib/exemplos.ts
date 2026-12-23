import type { DadosFormulario, Foto, Solicitacao } from "./solicitacao";

/** Silhueta genérica: nenhum dado de demonstração usa foto de pessoa real. */
const silhueta = (fundo: string, figura: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="${fundo}"/><circle cx="150" cy="155" r="62" fill="${figura}"/><path d="M30 400c0-90 50-145 120-145s120 55 120 145z" fill="${figura}"/></svg>`,
  )}`;

const fotoExemplo = (fundo = "#e6f3ff", figura = "#337fff"): Foto => ({
  nome: "foto-exemplo.png",
  tipo: "image/png",
  tamanho: 1024,
  url: silhueta(fundo, figura),
});

export const FORMULARIO_EXEMPLO: DadosFormulario = {
  nomeCompleto: "Marina Exemplo da Silva",
  nomeCracha: "Marina Exemplo",
  cpf: "529.982.247-25",
  foto: fotoExemplo(),
  funcao: "Repórter",
  veiculo: "Jornal Exemplo",
  email: "marina@example.com",
  telefone: "(81) 99999-0000",
  ciente: false,
};

export const SOLICITACOES_EXEMPLO: Solicitacao[] = [
  {
    protocolo: "IMP-2027-DEMQ24",
    recebidaEm: "2026-12-22T17:42:00-03:00",
    status: "em-analise",
    nomeCompleto: "Caio Fictício Ramos",
    nomeCracha: "Caio Ramos",
    cpf: "111.444.777-35",
    foto: fotoExemplo(),
    funcao: "Cinegrafista",
    veiculo: "TV Demonstração",
    email: "caio@example.com",
    telefone: "(81) 99999-0001",
  },
  {
    protocolo: "IMP-2027-DEMW37",
    recebidaEm: "2026-12-22T10:15:00-03:00",
    status: "em-analise",
    nomeCompleto: "Lívia Modelo Cavalcanti",
    nomeCracha: "Lívia Modelo",
    cpf: "123.456.789-09",
    foto: fotoExemplo("#fff6ce", "#b77706"),
    funcao: "Fotógrafo(a)",
    veiculo: "Agência Amostra",
    email: "livia@example.com",
    telefone: "(87) 99999-0002",
  },
  {
    protocolo: "IMP-2027-DEMK58",
    recebidaEm: "2026-12-21T15:03:00-03:00",
    status: "aprovada",
    nomeCompleto: "Otávio Teste Barbosa",
    nomeCracha: "Otávio Barbosa",
    cpf: "987.654.321-00",
    foto: fotoExemplo("#eafbd7", "#2b6418"),
    funcao: "Produtor(a)",
    veiculo: "Rádio Ensaio",
    email: "otavio@example.com",
    telefone: "(81) 99999-0003",
  },
];
