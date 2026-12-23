# Credenciamento de imprensa: posse 2027

Aplicação Next.js para o credenciamento de jornalistas na cobertura da posse da governadora de Pernambuco, com o Design System do estado (`@uigovpe/components` e `@uigovpe/styles`).

- `/`: formulário de solicitação, com prévia do crachá e protocolo.
- `/secom`: indicadores, busca, filtros, análise com confirmação e exportação em CSV.
- `/secom/comunicacoes`: prévia das mensagens de aprovação e rejeição.
- `/secom/usuarios`: cadastro de quem entra na área da SECOM, só para administradores.

## Rodar

```bash
npm install
npm run dev
```

Requer Node.js 22.18 ou mais recente. Não é preciso instalar um banco: sem `DATABASE_URL`, `npm run dev` usa um PostgreSQL embutido, gravado em `.banco-local/`. Ao abrir `/secom` pela primeira vez, o terminal mostra o e-mail e a senha provisória do administrador.

Outros comandos: `npm test`, `npm run lint`, `npm run typecheck` e `npm run build`.

## Acesso à área da SECOM

Não há cadastro aberto. Em um servidor, configure o [banco](docs/banco-de-dados.md#configurar) e crie o primeiro administrador:

```bash
npm run secom:admin -- "Nome da pessoa" pessoa@secom.pe.gov.br
```

O comando mostra uma senha provisória, trocada no primeiro acesso. Os demais usuários são cadastrados em `/secom/usuarios`. Se um administrador perder a senha, rode o comando de novo com o mesmo e-mail.

- A sessão dura 8 horas. Trocar a senha ou desativar a pessoa encerra os acessos abertos.
- Cinco erros seguidos bloqueiam o usuário por 15 minutos.
- Em produção o cookie de sessão exige HTTPS. Limite também as tentativas por endereço IP na hospedagem.
- Toda página nova da SECOM deve usar `AreaRestrita`; toda ação ou rota deve conferir `usuarioAtual()`.

## Limites desta versão

É um protótipo para validação, com dados fictícios. Antes de receber pedidos reais, faltam:

- **Armazenamento:** a [estrutura do banco](docs/banco-de-dados.md) está pronta, mas as telas ainda não a usam: as solicitações ficam na memória da página e somem ao recarregar. A troca acontece em `src/components/solicitacoes-provider.tsx`.
- **E-mail:** nenhuma decisão é enviada ao jornalista.
- **Privacidade:** o aviso oficial precisa ser validado pela SECOM e pela área de proteção de dados.
