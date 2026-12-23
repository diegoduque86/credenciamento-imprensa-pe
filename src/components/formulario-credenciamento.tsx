"use client";

import {
  Button,
  Card,
  Checkbox,
  Dropdown,
  FileInput,
  InputText,
  Message,
  Typography,
} from "@uigovpe/components";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FORMULARIO_EXEMPLO } from "@/lib/exemplos";
import {
  CAMPOS,
  FORMULARIO_VAZIO,
  FUNCOES,
  formatarCpf,
  formatarTelefone,
  validar,
  validarFoto,
  type Campo,
  type DadosFormulario,
  type Erros,
  type Foto,
  type Solicitacao,
} from "@/lib/solicitacao";
import { AvisoPrivacidade } from "./aviso-privacidade";
import { Cracha } from "./cracha";
import { useSolicitacoes } from "./solicitacoes-provider";

const AJUDA_FOTO = "JPG ou PNG, até 5 MB. Prefira uma foto frontal, com fundo claro.";

function lerFoto(arquivo: File): Promise<Foto> {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onerror = () => rejeitar(leitor.error);
    leitor.onload = () => {
      const url = String(leitor.result);
      const imagem = new Image();
      imagem.onerror = () => rejeitar(new Error("Arquivo de imagem inválido"));
      imagem.onload = () =>
        resolver({ nome: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size, url });
      imagem.src = url;
    };
    leitor.readAsDataURL(arquivo);
  });
}

export function FormularioCredenciamento() {
  const { registrar } = useSolicitacoes();
  const [dados, setDados] = useState<DadosFormulario>(FORMULARIO_VAZIO);
  const [erros, setErros] = useState<Erros>({});
  const [enviada, setEnviada] = useState<Solicitacao | null>(null);
  const leituraAtual = useRef(0);

  function alterar<C extends Campo>(campo: C, valor: DadosFormulario[C]) {
    setDados((atuais) => ({ ...atuais, [campo]: valor }));
    setErros((atuais) => ({ ...atuais, [campo]: undefined }));
  }

  async function escolherFoto(arquivo: File | undefined) {
    const leitura = ++leituraAtual.current;
    alterar("foto", null);
    if (!arquivo) return;

    let erro = validarFoto({ tipo: arquivo.type, tamanho: arquivo.size });
    if (!erro) {
      try {
        const foto = await lerFoto(arquivo);
        if (leitura === leituraAtual.current) alterar("foto", foto);
        return;
      } catch {
        erro = "Não foi possível abrir esta imagem. Escolha outra.";
      }
    }
    if (leitura === leituraAtual.current) setErros((atuais) => ({ ...atuais, foto: erro }));
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const encontrados = validar(dados);
    // Mantém o motivo específico quando a foto escolhida foi recusada.
    if (encontrados.foto && erros.foto) encontrados.foto = erros.foto;
    setErros(encontrados);

    const primeiro = CAMPOS.find((campo) => encontrados[campo]);
    if (primeiro) {
      document.getElementById(primeiro)?.focus();
      return;
    }
    setEnviada(registrar(dados));
  }

  function recomecar() {
    leituraAtual.current++;
    setDados(FORMULARIO_VAZIO);
    setErros({});
    setEnviada(null);
  }

  if (enviada) return <Confirmacao solicitacao={enviada} aoRecomecar={recomecar} />;

  const quantidadeErros = CAMPOS.filter((campo) => erros[campo]).length;
  const estado = (campo: Campo, ajuda?: string) => ({
    invalid: Boolean(erros[campo]),
    "aria-invalid": Boolean(erros[campo]),
    supportText: erros[campo] ?? ajuda,
  });

  return (
    <div className="largura formulario-grade">
      <aside className="lateral" aria-label="Sobre o credenciamento">
        <h2 className="heading-h3">Sobre o credenciamento</h2>
        <p>
          No dia 6 de janeiro (quarta-feira), Raquel Lyra toma posse como governadora do Estado de
          Pernambuco. Reeleita, a gestora assume o mandato para os próximos quatro anos ao lado de
          sua vice, Priscila Krause.
        </p>
        <p>
          Os profissionais de imprensa que desejam fazer a cobertura jornalística da posse, no
          Palácio do Campo das Princesas, devem preencher o formulário de credenciamento.
        </p>
        <Message
          severity="info"
          className="mensagem"
          summary="Importante"
          text="A inscrição não garante o credenciamento. A aprovação será comunicada no e-mail cadastrado."
        />
        <div className="previa">
          <Cracha
            nome={dados.nomeCracha}
            funcao={dados.funcao}
            veiculo={dados.veiculo}
            foto={dados.foto}
          />
          <p className="legenda">Prévia ilustrativa. O modelo oficial pode mudar.</p>
        </div>
        <div className="ajuda">
          <h2 className="heading-h4">Precisa de ajuda?</h2>
          <p>Entre em contato com a equipe de imprensa da SECOM.</p>
          <a className="link" href="mailto:imprensa.secompe@gmail.com">
            imprensa.secompe@gmail.com
          </a>
        </div>
      </aside>

      <Card className="formulario-cartao">
        <form noValidate onSubmit={enviar} aria-labelledby="titulo-formulario">
          <div className="formulario-topo">
            <div>
              <h2 id="titulo-formulario" className="heading-h3">
                Solicitar credenciamento
              </h2>
              <p>Preencha os dados do profissional de imprensa. Todos os campos são obrigatórios.</p>
            </div>
            <Button
              type="button"
              outlined
              label="Preencher exemplo"
              onClick={() => {
                leituraAtual.current++;
                setDados(FORMULARIO_EXEMPLO);
                setErros({});
              }}
            />
          </div>

          <div role="alert">
            {quantidadeErros > 0 && (
              <Message
                severity="error"
                className="mensagem"
                summary={
                  quantidadeErros === 1
                    ? "Há 1 campo para corrigir"
                    : `Há ${quantidadeErros} campos para corrigir`
                }
              />
            )}
          </div>

          <fieldset>
            <legend className="heading-h4">Identificação</legend>
            <div className="campos">
              <div className="campo-largo">
                <InputText
                  inputId="nomeCompleto"
                  label="Nome completo"
                  placeholder="Informe o nome completo"
                  autoComplete="name"
                  value={dados.nomeCompleto}
                  onChange={(e) => alterar("nomeCompleto", e.target.value)}
                  {...estado("nomeCompleto")}
                />
              </div>
              <InputText
                inputId="nomeCracha"
                label="Nome para crachá"
                placeholder="Nome no crachá"
                maxLength={32}
                value={dados.nomeCracha}
                onChange={(e) => alterar("nomeCracha", e.target.value)}
                {...estado("nomeCracha")}
              />
              <InputText
                inputId="cpf"
                label="CPF"
                inputMode="numeric"
                placeholder="000.000.000-00"
                value={dados.cpf}
                onChange={(e) => alterar("cpf", formatarCpf(e.target.value))}
                {...estado("cpf", "Somente dados fictícios nesta demonstração.")}
              />
              <div className="campo-largo">
                <FileInput
                  inputId="foto"
                  label="Foto para crachá"
                  accept="image/jpeg,image/png"
                  placeholder="Selecionar foto"
                  fileNameAttachment={dados.foto?.nome ?? null}
                  onChange={(arquivos) => escolherFoto(arquivos?.[0])}
                  onClear={() => escolherFoto(undefined)}
                  invalid={Boolean(erros.foto)}
                  supportText={erros.foto ?? AJUDA_FOTO}
                />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend className="heading-h4">Informações profissionais</legend>
            <div className="campos">
              <Dropdown
                inputId="funcao"
                label="Função"
                placeholder="Selecione"
                options={[...FUNCOES]}
                value={dados.funcao || null}
                onChange={(e) => alterar("funcao", e.value ?? "")}
                scrollHeight="16rem"
                ariaLabel="Função"
                invalid={Boolean(erros.funcao)}
                supportText={erros.funcao}
              />
              <InputText
                inputId="veiculo"
                label="Veículo de imprensa"
                placeholder="Nome do veículo"
                autoComplete="organization"
                maxLength={60}
                value={dados.veiculo}
                onChange={(e) => alterar("veiculo", e.target.value)}
                {...estado("veiculo")}
              />
            </div>
          </fieldset>

          <fieldset>
            <legend className="heading-h4">Contato</legend>
            <div className="campos">
              <InputText
                inputId="email"
                type="email"
                label="E-mail"
                placeholder="exemplo@example.com"
                autoComplete="email"
                value={dados.email}
                onChange={(e) => alterar("email", e.target.value)}
                {...estado("email")}
              />
              <InputText
                inputId="telefone"
                type="tel"
                label="Telefone"
                autoComplete="tel-national"
                placeholder="(00) 00000-0000"
                value={dados.telefone}
                onChange={(e) => alterar("telefone", formatarTelefone(e.target.value))}
                {...estado("telefone")}
              />
            </div>
          </fieldset>

          <div className="ciencia">
            <Checkbox
              inputId="ciente"
              checked={dados.ciente}
              onChange={(e) => alterar("ciente", Boolean(e.checked))}
              invalid={Boolean(erros.ciente)}
              aria-describedby={erros.ciente ? "ciente-erro" : undefined}
            />
            <div className="ciencia-texto">
              <label htmlFor="ciente">Li o</label> <AvisoPrivacidade rotulo="aviso de privacidade" />{" "}
              <label htmlFor="ciente">
                e estou ciente de que este ambiente é exclusivamente demonstrativo.
              </label>
            </div>
            {erros.ciente && (
              <small id="ciente-erro" className="texto-erro">
                {erros.ciente}
              </small>
            )}
          </div>

          <Button type="submit" label="Enviar solicitação" className="botao-enviar" />
        </form>
      </Card>

    </div>
  );
}

function Confirmacao({
  solicitacao,
  aoRecomecar,
}: {
  solicitacao: Solicitacao;
  aoRecomecar: () => void;
}) {
  const titulo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    titulo.current?.focus();
    titulo.current?.scrollIntoView({ block: "center" });
  }, []);

  return (
    <div className="largura confirmacao">
      <Card>
        <div ref={titulo} tabIndex={-1} className="confirmacao-texto">
          <Typography variant="h2">Solicitação recebida</Typography>
          <p>O credenciamento fictício de {solicitacao.nomeCompleto} foi registrado nesta demonstração.</p>
          <dl className="protocolo">
            <dt>Protocolo da solicitação</dt>
            <dd>{solicitacao.protocolo}</dd>
          </dl>
          <p>
            A equipe da SECOM analisará o pedido. Na versão definitiva, a decisão será enviada por
            e-mail.
          </p>
        </div>
        <div className="acoes">
          <Link href="/secom" className="p-button p-component">
            <span className="p-button-label">Ver na área da SECOM</span>
          </Link>
          <Button outlined label="Nova solicitação" onClick={aoRecomecar} />
        </div>
      </Card>
    </div>
  );
}
