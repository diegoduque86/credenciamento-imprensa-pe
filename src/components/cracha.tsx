import { Icon } from "@uigovpe/components";
import type { Foto } from "@/lib/solicitacao";

interface CrachaProps {
  nome: string;
  funcao: string;
  veiculo: string;
  foto: Foto | null;
}

/** Prévia ilustrativa do crachá, atualizada enquanto o formulário é preenchido. */
export function Cracha({ nome, funcao, veiculo, foto }: CrachaProps) {
  return (
    <div className="cracha">
      <span className="cracha-furo" aria-hidden />
      <p className="cracha-evento">
        Posse governamental <strong>2027</strong>
      </p>
      <div className="cracha-foto">
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagem local em data URL
          <img src={foto.url} alt="Foto escolhida para o crachá" />
        ) : (
          <Icon icon="person" aria-hidden />
        )}
      </div>
      <p className="cracha-nome">{nome.trim() || "Nome para crachá"}</p>
      <p className="cracha-detalhe">{funcao || "Função"}</p>
      <p className="cracha-detalhe">{veiculo.trim() || "Veículo de imprensa"}</p>
      <p className="cracha-tarja">Imprensa</p>
    </div>
  );
}
