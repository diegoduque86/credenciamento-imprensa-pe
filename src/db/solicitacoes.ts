import { and, desc, eq, inArray } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import {
  FUNCOES,
  formatarCpf,
  formatarTelefone,
  validar,
  type Comunicacao,
  type DadosFormulario,
  type Erros,
  type Solicitacao,
  type Status,
} from "../lib/solicitacao.ts";
import type { ProtecaoCpf } from "./cpf.ts";
import { comunicacoes, decisoes, fotos, solicitacoes, usuariosSecom } from "./esquema.ts";

export type Banco = PgDatabase<PgQueryResultHKT, Record<string, unknown>>;

export class ErroDeSolicitacao extends Error {
  readonly motivo: "invalida" | "cpf_repetido" | "status_mudou";
  readonly erros: Erros;

  constructor(motivo: ErroDeSolicitacao["motivo"], mensagem: string, erros: Erros = {}) {
    super(mensagem);
    this.motivo = motivo;
    this.erros = erros;
  }
}

const cpfRepetido = () =>
  new ErroDeSolicitacao("cpf_repetido", "Já existe uma solicitação ativa para este CPF.");

/** Lê o tipo nos primeiros bytes, porque o tipo informado pelo navegador pode ser falso. */
function tipoDaFoto(bytes: Uint8Array): string {
  const inicio = Buffer.from(bytes.subarray(0, 8)).toString("hex");
  if (inicio === "89504e470d0a1a0a") return "image/png";
  if (inicio.startsWith("ffd8ff")) return "image/jpeg";
  return "";
}

export async function registrarSolicitacao(
  banco: Banco,
  cpf: ProtecaoCpf,
  dados: Omit<DadosFormulario, "foto">,
  foto: Uint8Array,
  avisoVersao: string,
) {
  const tipo = tipoDaFoto(foto);
  const erros = validar({
    ...dados,
    foto: foto.length ? { nome: "", tipo, tamanho: foto.length, url: "" } : null,
  });
  if (Object.keys(erros).length)
    throw new ErroDeSolicitacao("invalida", "Há campos para corrigir.", erros);

  return banco.transaction(async (tx) => {
    const [nova] = await tx
      .insert(solicitacoes)
      .values({
        nomeCompleto: dados.nomeCompleto.trim(),
        nomeCracha: dados.nomeCracha.trim(),
        cpfCifrado: cpf.cifrar(dados.cpf),
        cpfResumo: cpf.resumir(dados.cpf),
        funcao: dados.funcao as (typeof FUNCOES)[number],
        veiculo: dados.veiculo.trim(),
        email: dados.email.trim(),
        telefone: dados.telefone.replace(/\D/g, ""),
        avisoVersao,
      })
      .onConflictDoNothing()
      .returning({ id: solicitacoes.id, protocolo: solicitacoes.protocolo });
    if (!nova) throw cpfRepetido();

    await tx.insert(fotos).values({ solicitacaoId: nova.id, tipo, conteudo: foto });
    return nova;
  });
}

/**
 * Aprova, rejeita ou reabre (`pendente`) um pedido, e deixa o e-mail na fila.
 * Só decide pedidos pendentes e só reabre pedidos decididos, então duas pessoas
 * analisando ao mesmo tempo não sobrescrevem uma à outra.
 */
export async function decidirSolicitacao(
  banco: Banco,
  decisao: { solicitacaoId: string; usuarioId: string; status: Status; observacao: string },
) {
  const { solicitacaoId, usuarioId, status, observacao } = decisao;
  const esperados: Status[] = status === "pendente" ? ["aprovado", "rejeitado"] : ["pendente"];

  try {
    await banco.transaction(async (tx) => {
      const [atual] = await tx
        .update(solicitacoes)
        .set({ status })
        .where(and(eq(solicitacoes.id, solicitacaoId), inArray(solicitacoes.status, esperados)))
        .returning({ email: solicitacoes.email });
      if (!atual)
        throw new ErroDeSolicitacao("status_mudou", "A situação desta solicitação já mudou.");

      const [registrada] = await tx
        .insert(decisoes)
        .values({ solicitacaoId, usuarioId, status, observacao: observacao.trim() })
        .returning({ id: decisoes.id });

      if (status !== "pendente") {
        await tx
          .insert(comunicacoes)
          .values({ decisaoId: registrada.id, destinatario: atual.email });
        return;
      }
      // Ao reabrir, o resultado anterior que ainda não saiu deixa de valer.
      await tx
        .update(comunicacoes)
        .set({ situacao: "cancelada" })
        .where(
          and(
            inArray(comunicacoes.situacao, ["pendente", "falhou"]),
            inArray(
              comunicacoes.decisaoId,
              tx
                .select({ id: decisoes.id })
                .from(decisoes)
                .where(eq(decisoes.solicitacaoId, solicitacaoId)),
            ),
          ),
        );
    });
  } catch (erro) {
    // Reabrir um pedido rejeitado esbarra no índice único se a pessoa já fez outro.
    const causa = (erro as { cause?: { code?: string; constraint?: string } }).cause;
    if (causa?.code === "23505" && causa.constraint === "solicitacoes_cpf_ativo")
      throw cpfRepetido();
    throw erro;
  }
}

/** Todos os pedidos, dos mais novos aos mais antigos, com a última decisão. */
export async function listarSolicitacoes(banco: Banco): Promise<Solicitacao[]> {
  const ultima = banco
    .selectDistinctOn([decisoes.solicitacaoId], {
      solicitacaoId: decisoes.solicitacaoId,
      por: usuariosSecom.nome,
      em: decisoes.decididaEm,
      observacao: decisoes.observacao,
    })
    .from(decisoes)
    .innerJoin(usuariosSecom, eq(usuariosSecom.id, decisoes.usuarioId))
    .orderBy(decisoes.solicitacaoId, desc(decisoes.decididaEm))
    .as("ultima");

  const linhas = await banco
    .select({
      id: solicitacoes.id,
      protocolo: solicitacoes.protocolo,
      recebidaEm: solicitacoes.recebidaEm,
      status: solicitacoes.status,
      nomeCompleto: solicitacoes.nomeCompleto,
      nomeCracha: solicitacoes.nomeCracha,
      funcao: solicitacoes.funcao,
      veiculo: solicitacoes.veiculo,
      email: solicitacoes.email,
      telefone: solicitacoes.telefone,
      por: ultima.por,
      em: ultima.em,
      observacao: ultima.observacao,
    })
    .from(solicitacoes)
    .leftJoin(ultima, eq(ultima.solicitacaoId, solicitacoes.id))
    .orderBy(desc(solicitacoes.numero));

  return linhas.map(({ por, em, observacao, ...linha }) => ({
    ...linha,
    recebidaEm: linha.recebidaEm.toISOString(),
    telefone: formatarTelefone(linha.telefone),
    decisao: por && em ? { por, em: em.toISOString(), observacao: observacao ?? "" } : null,
  }));
}

export async function lerCpf(banco: Banco, cpf: ProtecaoCpf, id: string): Promise<string | null> {
  const [linha] = await banco
    .select({ cifrado: solicitacoes.cpfCifrado })
    .from(solicitacoes)
    .where(eq(solicitacoes.id, id));
  return linha ? formatarCpf(cpf.decifrar(linha.cifrado)) : null;
}

export async function lerFoto(banco: Banco, id: string) {
  const [foto] = await banco
    .select({ tipo: fotos.tipo, conteudo: fotos.conteudo })
    .from(fotos)
    .where(eq(fotos.solicitacaoId, id));
  return foto ?? null;
}

export function listarComunicacoes(banco: Banco): Promise<Comunicacao[]> {
  return banco
    .select({
      id: comunicacoes.id,
      protocolo: solicitacoes.protocolo,
      email: comunicacoes.destinatario,
      status: decisoes.status,
      situacao: comunicacoes.situacao,
    })
    .from(comunicacoes)
    .innerJoin(decisoes, eq(decisoes.id, comunicacoes.decisaoId))
    .innerJoin(solicitacoes, eq(solicitacoes.id, decisoes.solicitacaoId))
    .orderBy(desc(comunicacoes.criadaEm));
}
