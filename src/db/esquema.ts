import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { FUNCOES } from "../lib/solicitacao.ts";

const bytea = customType<{ data: Uint8Array }>({ dataType: () => "bytea" });
const instante = (nome: string) => timestamp(nome, { withTimezone: true });

export const statusSolicitacao = pgEnum("status_solicitacao", [
  "pendente",
  "aprovado",
  "rejeitado",
]);
export const funcaoProfissional = pgEnum("funcao_profissional", FUNCOES);
export const situacaoComunicacao = pgEnum("situacao_comunicacao", [
  "pendente",
  "enviada",
  "falhou",
  "cancelada",
]);

/** Pedidos de credenciamento. O status atual é cópia da última linha de `decisoes`. */
export const solicitacoes = pgTable(
  "solicitacoes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    numero: integer("numero").notNull().unique().generatedAlwaysAsIdentity(),
    // greatest: lpad sozinho cortaria os números acima de 9999.
    protocolo: text("protocolo")
      .notNull()
      .unique()
      .generatedAlwaysAs(
        sql`'PE-2027-' || lpad(numero::text, greatest(4, length(numero::text)), '0')`,
      ),
    status: statusSolicitacao("status").notNull().default("pendente"),
    nomeCompleto: text("nome_completo").notNull(),
    nomeCracha: text("nome_cracha").notNull(),
    /** CPF cifrado pela aplicação. Ver `cpf.ts`. */
    cpfCifrado: text("cpf_cifrado").notNull(),
    /** Resumo com chave, só para achar pedidos repetidos sem abrir o CPF. */
    cpfResumo: text("cpf_resumo").notNull(),
    funcao: funcaoProfissional("funcao").notNull(),
    veiculo: text("veiculo").notNull(),
    email: text("email").notNull(),
    /** Só dígitos, com DDD. */
    telefone: text("telefone").notNull(),
    /** Versão do aviso de privacidade que a pessoa leu, e quando confirmou. */
    avisoVersao: text("aviso_versao").notNull(),
    cienteEm: instante("ciente_em").notNull().defaultNow(),
    recebidaEm: instante("recebida_em").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("solicitacoes_cpf_ativo")
      .on(t.cpfResumo)
      .where(sql`${t.status} <> 'rejeitado'`),
    check("nome_completo_tamanho", sql`length(${t.nomeCompleto}) between 1 and 150`),
    check("nome_cracha_tamanho", sql`length(${t.nomeCracha}) between 1 and 32`),
    check("veiculo_tamanho", sql`length(${t.veiculo}) between 1 and 60`),
    check("email_tamanho", sql`length(${t.email}) between 3 and 254`),
    check("telefone_formato", sql`${t.telefone} ~ '^[0-9]{10,11}$'`),
  ],
);

/** Separada dos pedidos para a listagem não carregar imagens. */
export const fotos = pgTable(
  "fotos",
  {
    solicitacaoId: uuid("solicitacao_id")
      .primaryKey()
      .references(() => solicitacoes.id, { onDelete: "cascade" }),
    tipo: text("tipo").notNull(),
    conteudo: bytea("conteudo").notNull(),
  },
  (t) => [
    check("foto_tipo", sql`${t.tipo} in ('image/jpeg', 'image/png')`),
    check("foto_tamanho", sql`octet_length(${t.conteudo}) between 1 and 5242880`),
  ],
);

/** Quem pode entrar na área da SECOM. Desative em vez de apagar, para manter o histórico. */
export const usuariosSecom = pgTable(
  "usuarios_secom",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    nome: text("nome").notNull(),
    email: text("email").notNull().unique(),
    ativo: boolean("ativo").notNull().default(true),
    /** Pode cadastrar, desativar e gerar senha para outras pessoas. */
    administrador: boolean("administrador").notNull().default(false),
    /** Ver `senha.ts`. Sem valor, a pessoa não consegue entrar. */
    senhaHash: text("senha_hash"),
    /** Senha criada por outra pessoa: precisa ser trocada no primeiro acesso. */
    senhaProvisoria: boolean("senha_provisoria").notNull().default(true),
    falhasLogin: integer("falhas_login").notNull().default(0),
    bloqueadoAte: instante("bloqueado_ate"),
    criadoEm: instante("criado_em").notNull().defaultNow(),
  },
  (t) => [check("email_minusculo", sql`${t.email} = lower(${t.email})`)],
);

/** Acessos abertos. Guarda só o resumo do código que fica no cookie. */
export const sessoesSecom = pgTable(
  "sessoes_secom",
  {
    codigoResumo: text("codigo_resumo").primaryKey(),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuariosSecom.id, { onDelete: "cascade" }),
    expiraEm: instante("expira_em").notNull(),
  },
  (t) => [index("sessoes_secom_usuario").on(t.usuarioId)],
);

/** Histórico de aprovações, rejeições e reaberturas (status `pendente`). */
export const decisoes = pgTable(
  "decisoes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    solicitacaoId: uuid("solicitacao_id")
      .notNull()
      .references(() => solicitacoes.id, { onDelete: "cascade" }),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuariosSecom.id),
    status: statusSolicitacao("status").notNull(),
    /** Anotação interna. Não vai para o profissional. */
    observacao: text("observacao").notNull().default(""),
    decididaEm: instante("decidida_em").notNull().defaultNow(),
  },
  (t) => [
    index("decisoes_solicitacao").on(t.solicitacaoId, t.decididaEm),
    check("observacao_tamanho", sql`length(${t.observacao}) <= 500`),
  ],
);

/** Fila de e-mails: uma mensagem por aprovação ou rejeição. */
export const comunicacoes = pgTable(
  "comunicacoes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    decisaoId: uuid("decisao_id")
      .notNull()
      .unique()
      .references(() => decisoes.id, { onDelete: "cascade" }),
    destinatario: text("destinatario").notNull(),
    situacao: situacaoComunicacao("situacao").notNull().default("pendente"),
    criadaEm: instante("criada_em").notNull().defaultNow(),
    enviadaEm: instante("enviada_em"),
    erro: text("erro"),
  },
  (t) => [
    check("envio_datado", sql`(${t.situacao} = 'enviada') = (${t.enviadaEm} is not null)`),
  ],
);
