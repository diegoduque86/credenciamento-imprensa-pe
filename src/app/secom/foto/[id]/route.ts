import { obterBanco } from "@/db/banco";
import { lerFoto } from "@/db/solicitacoes";
import { analistaAtual } from "@/lib/sessao";
import { idValido } from "@/lib/solicitacao";

/** Foto de um pedido, só para quem está com a sessão da SECOM aberta. */
export async function GET(_: Request, { params }: RouteContext<"/secom/foto/[id]">) {
  if (!(await analistaAtual())) return new Response(null, { status: 401 });
  const { id } = await params;
  const foto = idValido(id) ? await lerFoto(await obterBanco(), id) : null;
  if (!foto) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(foto.conteudo), {
    headers: {
      "Content-Type": foto.tipo,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
