import { Icon } from "@uigovpe/components";
import { FormularioCredenciamento } from "@/components/formulario-credenciamento";

export default function Pagina() {
  return (
    <>
      <section className="abertura">
        <div className="largura abertura-grade">
          <div>
            <h1 className="abertura-titulo">Credenciamento de imprensa</h1>
            <p className="abertura-texto">
              Cobertura jornalística da posse de Raquel Lyra como governadora de Pernambuco
            </p>
          </div>
          <div className="evento">
            <time dateTime="2027-01-06" className="evento-data">
              <strong>06</strong>
              <span>
                Janeiro de 2027
                <br />
                Quarta-feira
              </span>
            </time>
            <p className="evento-local">
              <Icon icon="location_on" outline aria-hidden />
              <span>
                <strong>Palácio do Campo das Princesas</strong>
                <br />
                Recife, Pernambuco
              </span>
            </p>
          </div>
        </div>
      </section>
      <FormularioCredenciamento />
    </>
  );
}
