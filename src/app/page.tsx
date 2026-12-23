import { Icon } from "@uigovpe/components";
import { FormularioCredenciamento } from "@/components/formulario-credenciamento";

export default function Pagina() {
  return (
    <>
      <section className="abertura">
        <div className="largura">
          <h1 className="heading-h1">Credenciamento de imprensa</h1>
          <p className="abertura-texto">
            Cobertura jornalística da posse de Raquel Lyra como governadora de Pernambuco
          </p>
          <ul className="abertura-dados">
            <li>
              <Icon icon="calendar_month" outline aria-hidden />
              <time dateTime="2027-01-06">Quarta-feira, 6 de janeiro de 2027</time>
            </li>
            <li>
              <Icon icon="location_on" outline aria-hidden />
              Palácio do Campo das Princesas, Recife
            </li>
          </ul>
          <p className="abertura-aviso">
            A inscrição não garante o credenciamento. A aprovação será comunicada por e-mail.
          </p>
        </div>
      </section>
      <FormularioCredenciamento />
    </>
  );
}
