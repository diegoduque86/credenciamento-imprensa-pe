CREATE TABLE "sessoes_secom" (
	"codigo_resumo" text PRIMARY KEY NOT NULL,
	"usuario_id" uuid NOT NULL,
	"expira_em" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "usuarios_secom" ADD COLUMN "administrador" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "usuarios_secom" ADD COLUMN "senha_hash" text;--> statement-breakpoint
ALTER TABLE "usuarios_secom" ADD COLUMN "senha_provisoria" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "usuarios_secom" ADD COLUMN "falhas_login" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "usuarios_secom" ADD COLUMN "bloqueado_ate" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sessoes_secom" ADD CONSTRAINT "sessoes_secom_usuario_id_usuarios_secom_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios_secom"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sessoes_secom_usuario" ON "sessoes_secom" USING btree ("usuario_id");