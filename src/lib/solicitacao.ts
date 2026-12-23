export const FUNCOES = [
  "Repórter",
  "Fotógrafo(a)",
  "Cinegrafista",
  "Produtor(a)",
  "Editor(a)",
  "Outra",
] as const;

export const TAMANHO_MAXIMO_FOTO = 5 * 1024 * 1024;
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
  /** Imagem em data URL, usada na prévia e na área da SECOM. */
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

export type Status = "em-analise" | "aprovada" | "rejeitada";

export interface Solicitacao extends Omit<DadosFormulario, "ciente" | "foto"> {
  protocolo: string;
  recebidaEm: string;
  status: Status;
  foto: Foto;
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

export function cpfValido(valor: string): boolean {
  const cpf = digitos(valor);
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;

  const verificador = (tamanho: number) => {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) soma += Number(cpf[i]) * (tamanho + 1 - i);
    return ((soma * 10) % 11) % 10;
  };
  return verificador(9) === Number(cpf[9]) && verificador(10) === Number(cpf[10]);
}

export function validarFoto(foto: Pick<Foto, "tipo" | "tamanho">): string | null {
  if (!TIPOS_DE_FOTO.includes(foto.tipo)) return "Envie a foto em JPG ou PNG.";
  if (foto.tamanho > TAMANHO_MAXIMO_FOTO) return "A foto passa de 5 MB. Escolha uma menor.";
  return null;
}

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
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(dados.email.trim()))
    erros.email = "Informe um e-mail válido, como nome@veiculo.com.br.";
  if (![10, 11].includes(digitos(dados.telefone).length))
    erros.telefone = "Informe o telefone com DDD.";
  if (!dados.ciente) erros.ciente = "Confirme que leu o aviso de privacidade.";

  return erros;
}

/** Sem caracteres que se confundem ao ditar o protocolo (0/O, 1/I/L). */
const ALFABETO = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function gerarProtocolo(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `IMP-2027-${Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join("")}`;
}
