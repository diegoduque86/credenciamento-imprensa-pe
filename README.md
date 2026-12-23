# Credenciamento de imprensa: posse 2027

Aplicação Next.js para o credenciamento de jornalistas na cobertura da posse da governadora de Pernambuco, com o Design System do estado (`@uigovpe/components` e `@uigovpe/styles`).

- `/`: formulário de solicitação, com prévia do crachá e protocolo.
- `/secom`: indicadores, busca, filtros, análise com confirmação e exportação em CSV.
- `/secom/comunicacoes`: prévia das mensagens de aprovação e rejeição.

## Rodar

```bash
npm install
npm run dev
```

Outros comandos: `npm test`, `npm run lint`, `npm run typecheck` e `npm run build`.

## Limites desta versão

É um protótipo para validação, com dados fictícios. Antes de receber pedidos reais, faltam:

- **Armazenamento:** a [estrutura do banco](docs/banco-de-dados.md) está pronta, mas as telas ainda não a usam: as solicitações ficam na memória da página e somem ao recarregar. A troca acontece em `src/components/solicitacoes-provider.tsx`.
- **Acesso:** `/secom` está aberta, sem login.
- **E-mail:** nenhuma decisão é enviada ao jornalista.
- **Privacidade:** o aviso oficial precisa ser validado pela SECOM e pela área de proteção de dados.
