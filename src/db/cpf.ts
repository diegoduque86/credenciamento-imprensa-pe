import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  hkdfSync,
  randomBytes,
} from "node:crypto";

const digitos = (cpf: string) => cpf.replace(/\D/g, "");

/**
 * Protege o CPF com a chave de `CPF_CHAVE` (32 bytes em base64), que fica fora do banco.
 * Sem ela não há como recuperar os CPFs gravados.
 */
export function criarProtecaoCpf(chaveBase64: string | undefined) {
  const mestra = Buffer.from(chaveBase64 ?? "", "base64");
  if (mestra.length !== 32) throw new Error("CPF_CHAVE deve ter 32 bytes em base64.");

  const derivar = (uso: string) => Buffer.from(hkdfSync("sha256", mestra, "", uso, 32));
  const chaveCifra = derivar("cpf-cifra");
  const chaveResumo = derivar("cpf-resumo");

  return {
    /** AES-256-GCM: iv (12 bytes), etiqueta (16 bytes) e texto cifrado, em base64. */
    cifrar(cpf: string): string {
      const iv = randomBytes(12);
      const cifra = createCipheriv("aes-256-gcm", chaveCifra, iv);
      const texto = Buffer.concat([cifra.update(digitos(cpf), "utf8"), cifra.final()]);
      return Buffer.concat([iv, cifra.getAuthTag(), texto]).toString("base64");
    },
    decifrar(cifrado: string): string {
      const dados = Buffer.from(cifrado, "base64");
      const decifra = createDecipheriv("aes-256-gcm", chaveCifra, dados.subarray(0, 12), {
        authTagLength: 16,
      });
      decifra.setAuthTag(dados.subarray(12, 28));
      return Buffer.concat([decifra.update(dados.subarray(28)), decifra.final()]).toString("utf8");
    },
    /** Mesmo CPF, mesmo resumo. Usa chave porque um hash simples de CPF é fácil de reverter. */
    resumir(cpf: string): string {
      return createHmac("sha256", chaveResumo).update(digitos(cpf)).digest("hex");
    },
  };
}

export type ProtecaoCpf = ReturnType<typeof criarProtecaoCpf>;
