CREATE TYPE "public"."funcao_profissional" AS ENUM('Repórter', 'Fotógrafo(a)', 'Cinegrafista', 'Produtor(a)', 'Editor(a)', 'Outra');--> statement-breakpoint
CREATE TYPE "public"."situacao_comunicacao" AS ENUM('pendente', 'enviada', 'falhou', 'cancelada');--> statement-breakpoint
CREATE TYPE "public"."status_solicitacao" AS ENUM('pendente', 'aprovado', 'rejeitado');--> statement-breakpoint
CREATE TABLE "comunicacoes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"decisao_id" uuid NOT NULL,
	"destinatario" text NOT NULL,
	"situacao" "situacao_comunicacao" DEFAULT 'pendente' NOT NULL,
	"criada_em" timestamp with time zone DEFAULT now() NOT NULL,
	"enviada_em" timestamp with time zone,
	"erro" text,
	CONSTRAINT "comunicacoes_decisao_id_unique" UNIQUE("decisao_id"),
	CONSTRAINT "envio_datado" CHECK (("comunicacoes"."situacao" = 'enviada') = ("comunicacoes"."enviada_em" is not null))
);
--> statement-breakpoint
CREATE TABLE "decisoes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"solicitacao_id" uuid NOT NULL,
	"usuario_id" uuid NOT NULL,
	"status" "status_solicitacao" NOT NULL,
	"observacao" text DEFAULT '' NOT NULL,
	"decidida_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "observacao_tamanho" CHECK (length("decisoes"."observacao") <= 500)
);
--> statement-breakpoint
CREATE TABLE "fotos" (
	"solicitacao_id" uuid PRIMARY KEY NOT NULL,
	"tipo" text NOT NULL,
	"conteudo" "bytea" NOT NULL,
	CONSTRAINT "foto_tipo" CHECK ("fotos"."tipo" in ('image/jpeg', 'image/png')),
	CONSTRAINT "foto_tamanho" CHECK (octet_length("fotos"."conteudo") between 1 and 5242880)
);
--> statement-breakpoint
CREATE TABLE "solicitacoes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"numero" integer GENERATED ALWAYS AS IDENTITY (sequence name "solicitacoes_numero_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"protocolo" text GENERATED ALWAYS AS ('PE-2027-' || lpad(numero::text, greatest(4, length(numero::text)), '0')) STORED NOT NULL,
	"status" "status_solicitacao" DEFAULT 'pendente' NOT NULL,
	"nome_completo" text NOT NULL,
	"nome_cracha" text NOT NULL,
	"cpf_cifrado" text NOT NULL,
	"cpf_resumo" text NOT NULL,
	"funcao" "funcao_profissional" NOT NULL,
	"veiculo" text NOT NULL,
	"email" text NOT NULL,
	"telefone" text NOT NULL,
	"aviso_versao" text NOT NULL,
	"ciente_em" timestamp with time zone DEFAULT now() NOT NULL,
	"recebida_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "solicitacoes_numero_unique" UNIQUE("numero"),
	CONSTRAINT "solicitacoes_protocolo_unique" UNIQUE("protocolo"),
	CONSTRAINT "nome_completo_tamanho" CHECK (length("solicitacoes"."nome_completo") between 1 and 150),
	CONSTRAINT "nome_cracha_tamanho" CHECK (length("solicitacoes"."nome_cracha") between 1 and 32),
	CONSTRAINT "veiculo_tamanho" CHECK (length("solicitacoes"."veiculo") between 1 and 60),
	CONSTRAINT "email_tamanho" CHECK (length("solicitacoes"."email") between 3 and 254),
	CONSTRAINT "telefone_formato" CHECK ("solicitacoes"."telefone" ~ '^[0-9]{10,11}$')
);
--> statement-breakpoint
CREATE TABLE "usuarios_secom" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nome" text NOT NULL,
	"email" text NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usuarios_secom_email_unique" UNIQUE("email"),
	CONSTRAINT "email_minusculo" CHECK ("usuarios_secom"."email" = lower("usuarios_secom"."email"))
);
--> statement-breakpoint
ALTER TABLE "comunicacoes" ADD CONSTRAINT "comunicacoes_decisao_id_decisoes_id_fk" FOREIGN KEY ("decisao_id") REFERENCES "public"."decisoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decisoes" ADD CONSTRAINT "decisoes_solicitacao_id_solicitacoes_id_fk" FOREIGN KEY ("solicitacao_id") REFERENCES "public"."solicitacoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decisoes" ADD CONSTRAINT "decisoes_usuario_id_usuarios_secom_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios_secom"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fotos" ADD CONSTRAINT "fotos_solicitacao_id_solicitacoes_id_fk" FOREIGN KEY ("solicitacao_id") REFERENCES "public"."solicitacoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "decisoes_solicitacao" ON "decisoes" USING btree ("solicitacao_id","decidida_em");--> statement-breakpoint
CREATE UNIQUE INDEX "solicitacoes_cpf_ativo" ON "solicitacoes" USING btree ("cpf_resumo") WHERE "solicitacoes"."status" <> 'rejeitado';