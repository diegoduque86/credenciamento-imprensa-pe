import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

const CUSTO = { N: 2 ** 16, r: 8, p: 2, maxmem: 128 * 1024 * 1024 };

const derivar = (senha: string, sal: Buffer) =>
  new Promise<Buffer>((resolver, rejeitar) =>
    scrypt(senha.normalize("NFKC"), sal, 32, CUSTO, (erro, chave) =>
      erro ? rejeitar(erro) : resolver(chave),
    ),
  );

/** scrypt com sal próprio para cada senha, no formato `scrypt1$sal$chave`. */
export async function gerarHash(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const chave = await derivar(senha, sal);
  return ["scrypt1", sal.toString("base64"), chave.toString("base64")].join("$");
}

/** Sem hash, faz o mesmo cálculo e recusa: o tempo não revela se o e-mail existe. */
export async function conferirSenha(senha: string, hash: string | null): Promise<boolean> {
  const [versao, sal, chave] = (hash ?? "").split("$");
  const calculada = await derivar(senha, Buffer.from(sal ?? "", "base64"));
  const esperada = Buffer.from(chave ?? "", "base64");
  return (
    versao === "scrypt1" &&
    esperada.length === calculada.length &&
    timingSafeEqual(calculada, esperada)
  );
}

/** Sem letras e números que se confundem, como em `k7mp-x3td-9fwa-h2ru`. */
export function gerarSenhaProvisoria(): string {
  const simbolos = "abcdefghjkmnpqrstuvwxyz23456789";
  const grupo = () => Array.from({ length: 4 }, () => simbolos[randomInt(simbolos.length)]).join("");
  return [grupo(), grupo(), grupo(), grupo()].join("-");
}
