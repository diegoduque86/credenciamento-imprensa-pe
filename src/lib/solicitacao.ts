export const FUNCOES = [
  "Repórter",
  "Fotógrafo(a)",
  "Cinegrafista",
  "Produtor(a)",
  "Editor(a)",
  "Outra",
] as const;

/** Gravada em cada pedido. Mude sempre que o texto de `aviso-privacidade.tsx` mudar. */
export const AVISO_VERSAO = "prototipo-2026-12-23";
export const TAMANHO_MAXIMO_FOTO = 5 * 1024 * 1024;
/** Máximo de caracteres. O banco aplica os mesmos limites. */
export const LIMITES = { nomeCompleto: 150, nomeCracha: 32, veiculo: 60, email: 254 } as const;
export const TIPOS_DE_FOTO = ["image/jpeg", "image/png"];

/** Campos do formulário, na ordem em que aparecem na tela. */
export const CAMPOS = [
  "nomeCompleto",
  "nomeCracha",
  "cpf",
  "foto",
  "funcao",
  "veiculo",
  "email",
  "telefone",
  "ciente",
] as const;

export type Campo = (typeof CAMPOS)[number];

export interface Foto {
  nome: string;
  tipo: string;
  tamanho: number;
  /** Imagem em data URL, usada na prévia e no envio. */
  url: string;
}

export interface DadosFormulario {
  nomeCompleto: string;
  nomeCracha: string;
  cpf: string;
  foto: Foto | null;
  funcao: string;
  veiculo: string;
  email: string;
  telefone: string;
  ciente: boolean;
}

export type Erros = Partial<Record<Campo, string>>;

export type Status = "pendente" | "aprovado" | "rejeitado";

/** Pedido como aparece na área da SECOM. O CPF e a foto são buscados só ao abrir a análise. */
export interface Solicitacao extends Omit<DadosFormulario, "ciente" | "cpf" | "foto"> {
  id: string;
  protocolo: string;
  recebidaEm: string;
  status: Status;
  /** Última decisão ou reabertura. A observação é interna: não vai para o profissional. */
  decisao: { por: string; em: string; observacao: string } | null;
}

export type SituacaoComunicacao = "pendente" | "enviada" | "falhou" | "cancelada";

export interface Comunicacao {
  id: string;
  protocolo: string;
  email: string;
  status: Status;
  situacao: SituacaoComunicacao;
}

export const FORMULARIO_VAZIO: DadosFormulario = {
  nomeCompleto: "",
  nomeCracha: "",
  cpf: "",
  foto: null,
  funcao: "",
  veiculo: "",
  email: "",
  telefone: "",
  ciente: false,
};

const digitos = (valor: string) => valor.replace(/\D/g, "");

export function formatarCpf(valor: string): string {
  return digitos(valor)
    .slice(0, 11)
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, "$1-$2");
}

/** Aceita fixo (10 dígitos) e celular (11 dígitos), com ou sem o +55. */
export function formatarTelefone(valor: string): string {
  let numero = digitos(valor);
  if (numero.length > 11 && numero.startsWith("55")) numero = numero.slice(2);
  numero = numero.slice(0, 11);

  if (numero.length <= 2) return numero;
  const ddd = numero.slice(0, 2);
  const resto = numero.slice(2);
  const corte = numero.length === 11 ? 5 : 4;
  return resto.length <= corte
    ? `(${ddd}) ${resto}`
    : `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

/** Dígito que confere todos os anteriores. */
export function verificadorCpf(anteriores: string): number {
  let soma = 0;
  for (let i = 0; i < anteriores.length; i++)
    soma += Number(anteriores[i]) * (anteriores.length + 1 - i);
  return ((soma * 10) % 11) % 10;
}

export function cpfValido(valor: string): boolean {
  const cpf = digitos(valor);
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  return (
    verificadorCpf(cpf.slice(0, 9)) === Number(cpf[9]) &&
    verificadorCpf(cpf.slice(0, 10)) === Number(cpf[10])
  );
}

export function validarFoto(foto: Pick<Foto, "tipo" | "tamanho">): string | null {
  if (!TIPOS_DE_FOTO.includes(foto.tipo)) return "Envie a foto em JPG ou PNG.";
  if (foto.tamanho > TAMANHO_MAXIMO_FOTO) return "A foto passa de 5 MB. Escolha uma menor.";
  return null;
}

/** Identificador (UUID) de um pedido. */
export const idValido = (id: unknown): id is string =>
  typeof id === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

export const emailValido = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

export function validar(dados: DadosFormulario): Erros {
  const erros: Erros = {};

  if (dados.nomeCompleto.trim().split(/\s+/).length < 2)
    erros.nomeCompleto = "Informe nome e sobrenome.";
  if (!dados.nomeCracha.trim())
    erros.nomeCracha = "Informe o nome que vai aparecer no crachá.";
  if (!digitos(dados.cpf)) erros.cpf = "Informe o CPF.";
  else if (!cpfValido(dados.cpf)) erros.cpf = "CPF inválido. Confira os números.";

  if (!dados.foto) erros.foto = "Envie uma foto para o crachá.";
  else {
    const erroFoto = validarFoto(dados.foto);
    if (erroFoto) erros.foto = erroFoto;
  }

  if (!(FUNCOES as readonly string[]).includes(dados.funcao))
    erros.funcao = "Selecione a função.";
  if (!dados.veiculo.trim()) erros.veiculo = "Informe o veículo de imprensa.";
  if (!emailValido(dados.email.trim()))
    erros.email = "Informe um e-mail válido, como nome@veiculo.com.br.";
  if (![10, 11].includes(digitos(dados.telefone).length))
    erros.telefone = "Informe o telefone com DDD.";
  for (const campo of ["nomeCompleto", "nomeCracha", "veiculo", "email"] as const) {
    if (dados[campo].trim().length > LIMITES[campo])
      erros[campo] = `Use até ${LIMITES[campo]} caracteres.`;
  }
  if (!dados.ciente) erros.ciente = "Confirme que leu o aviso de privacidade.";

  return erros;
}

export const ROTULO_STATUS: Record<Status, string> = {
  pendente: "Pendente",
  aprovado: "Aprovado",
  rejeitado: "Rejeitado",
};

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: "America/Recife",
});

export const formatarData = (iso: string) => formatoData.format(new Date(iso));

/** Aspas duplicadas e apóstrofo antes de =, +, - e @, que planilhas leem como fórmula. */
const celulaCsv = (valor: string) =>
  `"${(/^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor).replaceAll('"', '""')}"`;

/** CSV com ponto e vírgula e BOM, para abrir direto no Excel em português. */
export function gerarCsv(solicitacoes: Solicitacao[]): string {
  const linhas = [
    ["Protocolo", "Nome", "Crachá", "Função", "Veículo", "Data", "Situação"],
    ...solicitacoes.map((s) => [
      s.protocolo,
      s.nomeCompleto,
      s.nomeCracha,
      s.funcao,
      s.veiculo,
      formatarData(s.recebidaEm),
      ROTULO_STATUS[s.status],
    ]),
  ];
  return "\uFEFF" + linhas.map((linha) => linha.map(celulaCsv).join(";")).join("\r\n");
}
