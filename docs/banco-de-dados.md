# Banco de dados

PostgreSQL, com o esquema em `src/db/esquema.ts` (Drizzle) e as migrações em `drizzle/`. Serve em qualquer hospedagem de PostgreSQL 13 ou mais recente.

```mermaid
erDiagram
  solicitacoes ||--|| fotos : "tem"
  solicitacoes ||--o{ decisoes : "recebe"
  usuarios_secom ||--o{ decisoes : "toma"
  decisoes ||--o| comunicacoes : "gera"
  usuarios_secom ||--o{ sessoes_secom : "abre"

  solicitacoes {
    uuid id PK
    text protocolo UK "PE-2027-0001"
    enum status "pendente, aprovado, rejeitado"
    text nome_completo
    text nome_cracha
    text cpf_cifrado
    text cpf_resumo "acha CPF repetido"
    enum funcao
    text veiculo
    text email
    text telefone
    text aviso_versao "aviso de privacidade lido"
    timestamptz ciente_em
    timestamptz recebida_em
  }
  fotos {
    uuid solicitacao_id PK, FK
    text tipo "JPG ou PNG"
    bytea conteudo "até 5 MB"
  }
  usuarios_secom {
    uuid id PK
    text nome
    text email UK
    boolean ativo
    boolean administrador
    text senha_hash "scrypt"
    boolean senha_provisoria
    int falhas_login
    timestamptz bloqueado_ate
  }
  sessoes_secom {
    text codigo_resumo PK
    uuid usuario_id FK
    timestamptz expira_em
  }
  decisoes {
    uuid id PK
    uuid solicitacao_id FK
    uuid usuario_id FK
    enum status "pendente significa reaberta"
    text observacao "interna"
    timestamptz decidida_em
  }
  comunicacoes {
    uuid id PK
    uuid decisao_id FK
    text destinatario
    enum situacao "pendente, enviada, falhou, cancelada"
    timestamptz enviada_em
    text erro
  }
```

## Regras

- **Um pedido ativo por CPF.** Quem foi rejeitado pode pedir de novo.
- **Histórico.** Cada aprovação, rejeição ou reabertura vira uma linha em `decisoes`, com quem decidiu e quando.
- **Decisões simultâneas.** Se duas pessoas analisam o mesmo pedido, vale a primeira e a segunda recebe um erro.
- **E-mails.** A decisão entra na fila `comunicacoes`. Reabrir cancela a mensagem que ainda não saiu.
- **CPF e foto.** Não vão na lista da SECOM. São lidos um a um, ao abrir a análise, por quem tem sessão.
- **Protocolo.** O banco numera em sequência. Pode haver saltos quando um envio é recusado.

- **Usuários.** São desativados, nunca apagados, para o histórico manter quem decidiu.

## Proteção de dados

- Das senhas e das sessões, o banco guarda só resumos que não permitem recuperar o original.
- O CPF é cifrado pela aplicação com `CPF_CHAVE`, que fica fora do banco e do repositório. **Se a chave se perder, os CPFs não podem ser recuperados.**
- Nome, e-mail, telefone e foto não são cifrados pela aplicação. A hospedagem precisa oferecer disco e cópias de segurança criptografados e acesso restrito.
- Apagar uma solicitação apaga também foto, decisões e comunicações. O prazo de retenção ainda precisa ser definido pela SECOM.

## Configurar

Crie `.env` (ignorado pelo git) com as duas variáveis:

```bash
DATABASE_URL=postgres://usuario:senha@servidor:5432/credenciamento
CPF_CHAVE=   # gere com: openssl rand -base64 32
```

```bash
npm run db:migrate    # cria ou atualiza as tabelas
npm run secom:admin -- "Nome" email   # cria o primeiro administrador
npm run db:generate   # gera uma migração depois de mudar o esquema
npm test              # usa um PostgreSQL embutido, sem instalar nada
```

Para testar em um servidor, aponte `TEST_DATABASE_URL` para um banco vazio e descartável.
