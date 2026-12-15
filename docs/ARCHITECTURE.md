# Arquitetura técnica do KOVR

## 1. Visão geral e stack tecnológica

O KOVR acompanha treinos de academia: catálogo de exercícios, planos, sessões, séries registradas e métricas de progresso. Este repositório contém a API REST que valida as operações e persiste os dados, além da interface web React que consome os contratos JSON em `/api/v1`. Um futuro aplicativo mobile poderá consumir os mesmos contratos.

| Tecnologia | Versão configurada | Responsabilidade |
|---|---:|---|
| Java | 21 | Linguagem da aplicação; DTOs usam `record` e as implementações usam `UUID`, `BigDecimal`, `LocalDate` e `Instant`. |
| Spring Boot | 3.4.3 | Inicialização e configuração da aplicação e integração dos starters. |
| Spring Web | Gerenciada pelo Spring Boot | Controllers REST e serialização JSON. |
| Spring Security | Gerenciada pelo Spring Boot | Autenticação stateless por JWT e proteção das rotas da API. |
| JJWT | 0.12.6 | Assinatura e validação de access tokens JWT. |
| Spring Data JPA / Hibernate | Gerenciados pelo Spring Boot | Persistência das entidades e consultas aos repositórios. |
| Jakarta Validation | Gerenciada pelo Spring Boot | Validação de payloads com anotações como `@NotBlank`, `@Min` e `@Digits`. |
| PostgreSQL | 16 Alpine no Compose | Banco relacional usado pela aplicação. |
| Flyway | Gerenciada pelo Spring Boot | Criação e evolução do schema e carga inicial. |
| SpringDoc OpenAPI | 2.8.5 | Geração da especificação OpenAPI e da interface Swagger UI. |
| Spring Boot Actuator | Gerenciado pelo Spring Boot | Endpoints de saúde e informação da aplicação. |
| Docker Compose | Imagem `postgres:16-alpine` | Inicialização local do PostgreSQL; não conteineriza a API. |
| React | 19.x | Interface web e componentes das telas. |
| TypeScript | 5.7+ | Tipagem estática da integração e da UI. |
| Vite | 6.x | Servidor de desenvolvimento, proxy para `/api` e build frontend. |
| Tailwind CSS | 3.4.x | Utilitários de estilo; tokens KOVR são expostos pelo tema. |

As dependências e versões estão declaradas em `pom.xml`. A configuração em `src/main/resources/application.yml` usa `ddl-auto: validate`: o Hibernate confere o schema, mas as alterações estruturais pertencem às migrations Flyway.

O frontend fica na raiz (`src/api`, `src/components`, `src/pages`, `src/theme` e `src/types`) e suas dependências/scripts estão em `package.json`. O Vite encaminha `/api` e `/actuator` para `http://localhost:8080`; `VITE_API_BASE_URL` pode sobrescrever a origem do backend, por exemplo via `.env` baseado em `.env.example`. `public/kovr-logo.png`, copiado de `KOVR.png`, é servido como favicon e marca do cabeçalho/avatar; os tokens Plum Tech ficam em `src/styles.css`.

## 2. Organização de pacotes e camadas

```text
src/
├── main/
│   ├── java/br/dev/kovr/api/
│   │   ├── KovrApiApplication.java
│   │   ├── common/
│   │   ├── config/
│   │   ├── auth/
│   │   ├── user/
│   │   ├── exercise/
│   │   ├── workoutplan/
│   │   └── session/
│   └── resources/
│       ├── application.yml
│       └── db/migration/
│           ├── V1__init_schema.sql
│           ├── V2__seed_default_data.sql
│           ├── V3__add_auth_and_refresh_tokens.sql
│           └── V4__add_password_reset_tokens.sql
└── test/java/br/dev/kovr/api/
    ├── auth/AuthControllerTest.java
    ├── exercise/ExercicioControllerTest.java
    └── session/
        ├── SessaoTreinoControllerTest.java
        └── SessaoTreinoServiceTest.java
```

Há também `docker-compose.yml` para o banco e `.gitignore` para artefatos locais, como `target/`.

| Pacote/camada | Responsabilidade |
|---|---|
| `config` | CORS, metadados OpenAPI, cadeia stateless Spring Security e providers do usuário atual (`AuthenticatedCurrentUserProvider` e `DefaultCurrentUserProvider` condicional). |
| `auth` | Registro, login, rotação/revogação de refresh tokens, redefinição segura de senha; assinatura e validação de JWT. |
| `common` | Exceções de domínio, conversão centralizada de erros em `ProblemDetail` e `PageResponse<T>`. O envelope de paginação existe, mas ainda não é usado pelos endpoints. |
| `user` | Preferências e consulta/atualização do usuário atual. |
| `exercise` | Catálogo global e exercícios personalizados. |
| `workoutplan` | Planos e seus itens ordenados. |
| `session` | Sessões, registros de séries, histórico e resumo de treino. |
| Controller | Define as rotas HTTP, recebe parâmetros/payloads e delega ao service. Não deve conter consultas ou regras de negócio. |
| Service | Orquestra regras, valida propriedade dos recursos, chama repositórios e converte entidades em respostas. Obtém o usuário somente por `CurrentUserProvider`. |
| Repository | Consultas e persistência JPA; consultas de recursos do usuário incluem o identificador do proprietário. |
| Entity | Mapeia tabelas e relacionamentos para uso interno. Não é retornada diretamente pela API. |
| DTO `record` | Define payloads de entrada e saída imutáveis e validações do contrato HTTP. |
| Mapper | Converte entidades em DTOs e, no caso de detalhes de sessão, agrupa séries por exercício. |
| `GlobalExceptionHandler` | Converte exceções conhecidas de validação, tipo, domínio e recurso inexistente em respostas HTTP consistentes. |

Fluxo principal: `Controller → Service → Repository → Entity/Banco`. A camada web retorna DTOs por meio dos mappers. Configuração e exceções comuns podem ser usadas pelos módulos; os services dependem da abstração de usuário, não de um `userId` vindo do cliente.

## 3. Modelagem de domínio e banco de dados

Todas as tabelas usam chave primária `UUID`. O schema está em `src/main/resources/db/migration/V1__init_schema.sql`; dados locais iniciais estão em `V2__seed_default_data.sql`.

| Tabela / entidade | Relacionamentos e regras |
|---|---|
| `users` / `Usuario` | Usuário e preferências (`tema_preferido`: `DARK` ou `LIGHT`; `descanso_padrao_seg`) e hash BCrypt opcional da senha. `email` é único; o descanso aceita de 0 a 3600 segundos. |
| `refresh_tokens` / `RefreshToken` | Refresh tokens guardados somente como hash SHA-256, com expiração e revogação; pertencem a um usuário e são removidos em cascata. Cada refresh válido é revogado antes da emissão de um novo par de tokens. |
| `password_reset_tokens` / `PasswordResetToken` | Tokens de redefinição guardados somente como hash SHA-256, com expiração e uso único; pertencem a um usuário e são removidos em cascata. Uma nova solicitação invalida tokens anteriores ainda ativos. |
| `exercises` / `Exercicio` | `usuario_id` pode ser `NULL`: significa exercício global. Um UUID preenchido identifica exercício personalizado e seu proprietário. Referência ao usuário com `ON DELETE CASCADE`. Índice `(usuario_id, nome)`. |
| `workout_plans` / `PlanoTreino` | Cada plano pertence a um usuário (`N:1`); usuário pode possuir vários planos (`1:N`). Índice em `usuario_id`. Nome obrigatório e timestamps de criação/atualização. |
| `workout_plan_items` / `ItemPlanoTreino` | Cada item referencia um plano (`N:1`) e um exercício (`N:1`). A ordem e a quantidade de séries devem ser positivas; `(plano_id, ordem)` é único; o descanso opcional aceita de 0 a 3600 segundos. Remover o plano apaga seus itens (`CASCADE`); remover exercício usado é impedido (`RESTRICT`). |
| `workout_sessions` / `SessaoTreino` | Pertence a um usuário (`N:1`) e pode referenciar um plano opcional (`N:1`). A exclusão do plano preserva a sessão e limpa `plano_id` (`SET NULL`). `data_referencia` é obrigatória; o índice `(usuario_id, data_referencia)` atende ao histórico. `volume_total` começa em zero e não pode ser negativo; o horário de término não pode anteceder o início. |
| `set_logs` / `RegistroSerie` | Cada série pertence a uma sessão e referencia um exercício (`N:1` em ambos). Exclusão da sessão apaga suas séries (`CASCADE`); exercício em uso não pode ser apagado (`RESTRICT`). Carga é `NUMERIC(8,2)`, repetições e número da série são positivos, RPE opcional fica entre 0 e 10. Índice `(sessao_id, exercicio_id)`. |

O catálogo inicial da `V2` cria o usuário local `local@kovr.dev` e 15 exercícios globais (`usuario_id = NULL`), distribuídos entre Peito, Costas, Pernas, Ombros e Braços. A migration `V3` deixa `password_hash` anulável para preservar esse seed, que não possui senha e não pode autenticar até uma credencial ser definida. A consulta do catálogo retorna exercícios globais e os pertencentes ao usuário atual. Ao criar exercício pela API, o service sempre atribui o usuário fornecido por `CurrentUserProvider`.

### Cálculos de treino

- Ao finalizar uma sessão, `SessaoTreinoService.finish` soma `cargaKg × repeticoes` de suas séries e persiste o resultado em `workout_sessions.volume_total`, com duas casas decimais. A finalização também grava `finalizado_em`. Sessões finalizadas continuam permitindo editar carga, repetições e RPE; cada edição recalcula e persiste o volume total. Adicionar ou remover séries permanece bloqueado após a finalização.
- O resumo considera somente sessões finalizadas. `diasTreinados` é a contagem de datas distintas dessas sessões; `sessoesConcluidas` conta sessões; `volumeTotal` soma o `volume_total` persistido; `sequenciaAtual` percorre datas consecutivas e só considera a sequência ativa se o treino mais recente foi hoje ou ontem no fuso de negócio configurado.
- O histórico pode filtrar `month` e `year`, que precisam ser informados juntos. A listagem atualmente retorna os resultados em uma lista completa, sem paginação.

## 4. Decisões arquiteturais e implicações

### Identidade autenticada e fallback local

`CurrentUserProvider` é a abstração consumida pelos services. Com `kovr.security.enabled=true` (padrão), `AuthenticatedCurrentUserProvider` obtém o UUID do subject do JWT verificado e carrega o registro em `UsuarioRepository`. `DefaultCurrentUserProvider` só é registrado se `kovr.security.enabled=false`; ele lê `kovr.default-user-id` (padrão `00000000-0000-0000-0000-000000000001`) para desenvolvimento/testes sem segurança.

**Implicação:** a identidade é validada pelo backend e não pode ser escolhida pelo payload do cliente. As consultas ainda devem filtrar pelo proprietário; JWT identifica o usuário, mas não substitui autorização. O seed `local@kovr.dev` é preservado sem senha e não deve ser compartilhado como uma conta autenticável de produção.

### UUID como identificador primário

As tabelas usam `UUID` como chave; os novos exercícios, planos, itens, sessões e séries recebem UUIDs aleatórios no backend, enquanto o usuário local seed usa um UUID fixo configurável. UUIDs são práticos para expor nos contratos HTTP e para identificar registros criados em clientes/dispositivos diferentes sem coordenar sequências centrais. UUIDs aleatórios também tornam a enumeração de identificadores menos previsível do que IDs sequenciais.

**Implicação:** UUID não é autorização nem segredo; endpoints precisam continuar verificando a propriedade, como fazem as consultas dos services atuais. UUIDs ocupam mais espaço que inteiros e índices sobre UUID aleatório podem ter pior localidade de escrita/cache. Volume de dados maior pode justificar avaliar UUID ordenável, índices e estratégia de geração, sem mudar o contrato sem planejamento.

### DTOs `record`, não entidades JPA

Os endpoints recebem e retornam DTOs declarados como `record`, agrupados em `UserDtos`, `ExerciseDtos`, `PlanDtos` e `SessionDtos`; mappers fazem a conversão. Isso impede que o formato interno das entidades e associações JPA seja serializado acidentalmente, e oferece payloads imutáveis e explícitos para web e mobile.

**Implicação:** mudanças de payload devem ser tratadas como mudanças de contrato e documentadas/versionadas; acrescentar campos a DTOs requer atenção à compatibilidade com clientes existentes. `record` não substitui validação: os campos de entrada usam Jakarta Validation e regras adicionais ficam no service.

### Erros em `ProblemDetail`

`GlobalExceptionHandler` produz corpos `ProblemDetail` com status, título e detalhe, alinhados ao formato RFC 7807 (atualizado pela RFC 9457). Erros de validação de payload e parâmetros inválidos retornam `400`; recurso não encontrado retorna `404`; regras de negócio retornam `409`. Clientes devem usar o status e `title` para classificar o erro e exibir/registrar `detail` sem depender de texto exato para lógica de negócio. Um cliente web ou mobile deve, por exemplo, apresentar os campos inválidos após `400`, tratar `404` como recurso indisponível e permitir nova tentativa ou correção adequada para `409`.

**Implicação:** conservar o formato e os códigos como parte do contrato. O handler cobre exceções conhecidas; erros inesperados não devem ser interpretados pelo cliente como sucesso.

### Flyway e evolução do schema

Flyway aplica `V1__init_schema.sql` a `V4__add_password_reset_tokens.sql`; Hibernate está em modo `validate`. Cada alteração estrutural deve ser uma nova migration versionada e revisada junto com o código que a exige.

**Implicação:** não editar migrations já aplicadas em ambientes compartilhados, pois o Flyway controla checksums e os outros ambientes podem já ter executado aquele conteúdo. Para corrigir ou ampliar schema/dados, criar uma nova migration. A seed atual é inserida uma vez na instalação inicial; futuras alterações em catálogo precisam de uma estratégia explícita de seed/atualização idempotente, sem duplicar ou sobrescrever dados de usuários.

### Datas, timestamps e fusos horários

`data_referencia` usa `LocalDate`: é o dia lógico ao qual o treino pertence e serve ao calendário e aos filtros por mês. O fuso de negócio configurável `kovr.business-timezone` (variável `KOVR_BUSINESS_TIMEZONE`, padrão `America/Sao_Paulo`) define o relógio de negócio injetado nos cálculos de datas civis. A configuração cria o relógio com `ZoneId.of`, portanto um identificador inválido impede a inicialização. Ao omitir a data ao iniciar sessão, e ao avaliar hoje/ontem para a sequência, `SessaoTreinoService` usa `LocalDate.now(businessClock)`.

`iniciado_em`, `finalizado_em` e `concluida_em` usam `Instant`, que representa um instante global, independente do fuso de negócio. PostgreSQL armazena os timestamps como `TIMESTAMPTZ`; a configuração usa UTC para JDBC e Jackson e serializa datas em formato ISO-8601, sem timestamps numéricos.

**Implicação:** clientes devem tratar `dataReferencia` como data civil sem conversão de fuso e os campos `Instant` como instantes UTC. A entidade não usa `OffsetDateTime`; caso a regra de negócio passe a exigir o fuso local do usuário para decidir o dia de treino ou a sequência, armazenar/configurar explicitamente o fuso e definir a regra antes de alterar o cálculo.

## 5. Mapa de endpoints da API (`/api/v1`)

Os endpoints de negócio exigem `Authorization: Bearer <accessToken>`. Registro, login, refresh, logout, solicitação/redefinição de senha, saúde e documentação OpenAPI são públicos. Payloads são JSON; os campos obrigatórios e limites são descritos pelas validações dos DTOs. Códigos abaixo listam os resultados esperados principais; erros conhecidos seguem o `ProblemDetail` da seção anterior.

| Método e rota | Responsabilidade / parâmetros e payload principal | Respostas principais |
|---|---|---|
| `POST /auth/register` | Criar conta com `email` e `senha` (8–72 caracteres); senha é armazenada com BCrypt. | `201` com tokens e dados básicos do usuário; `400` validação; `409` email existente |
| `POST /auth/login` | Autenticar `email` e `senha`. | `200` com access e refresh tokens; `401` credenciais inválidas |
| `POST /auth/refresh` | Validar `refreshToken`, revogá-lo e emitir um novo par de tokens. | `200`; `401` token inválido, expirado ou revogado |
| `POST /auth/logout` | Revogar o `refreshToken` informado; operação idempotente. | `204` |
| `POST /auth/forgot-password` | Solicitar link de redefinição com `email`; retorna resposta neutra caso o usuário exista ou não. | `202` |
| `POST /auth/reset-password` | Trocar senha com `token` e `novaSenha`; consome o token e revoga refresh tokens ativos da conta. | `204`, `400` validação/token malformado, `409` token inválido, expirado ou usado |
| `GET /users/me` | Consultar perfil e preferências do usuário atual. | `200` |
| `PATCH /users/me` | Atualizar `temaPreferido` e/ou `descansoPadraoSeg` (0–3600). Ao menos um campo. | `200`, `400` validação, `409` payload sem campos |
| `DELETE /users/me` | Excluir permanentemente a conta após confirmar `senhaAtual`. | `204`, `400` validação, `401` senha inválida, `409` conta seed protegida no modo sem segurança |
| `GET /exercises` | Listar exercícios globais e do usuário atual. | `200` |
| `POST /exercises` | Criar exercício personalizado: `nome`, `grupoMuscular`, `descricao` opcional. | `201`, `400` validação |
| `PUT /exercises/{id}` | Atualizar `nome`, `grupoMuscular` e `descricao` de exercício personalizado próprio. Exercícios globais são somente leitura; itens de outro usuário aparecem como inexistentes. | `200`, `400`, `404`, `409` exercício global |
| `DELETE /exercises/{id}` | Excluir exercício personalizado próprio não referenciado por plano ou série. O catálogo global é protegido e referências existentes impedem a exclusão. | `204`, `404`, `409` global ou em uso |
| `GET /workout-plans` | Listar planos do usuário atual com itens. | `200` |
| `GET /workout-plans/{id}` | Buscar plano próprio e seus itens. | `200`, `404` |
| `POST /workout-plans` | Criar plano com `nome`, `descricao` e lista `itens` (exercício, ordem, séries, repetições e descanso opcional). | `201`, `400` validação, `404` exercício inválido/invisível |
| `PUT /workout-plans/{id}` | Substituir dados e itens do plano próprio. | `200`, `400`, `404` |
| `DELETE /workout-plans/{id}` | Remover plano próprio; itens são removidos em cascata e sessão mantém o histórico sem o vínculo do plano. | `204`, `404` |
| `POST /sessions` | Iniciar sessão com corpo JSON opcional: `planoId`, `dataReferencia` e `observacoes` são opcionais. Sem corpo, equivale a `{}`; sem data, usa hoje no fuso de negócio configurado (padrão `America/Sao_Paulo`). | `201`, `404` se o plano não pertence ao usuário/existe |
| `GET /sessions` | Listar histórico; filtros opcionais `month` e `year` devem ser usados juntos. Sem filtros lista todo o histórico, sem paginação. | `200`, `400` filtro inválido |
| `GET /sessions/{id}` | Obter sessão própria com exercícios e séries agrupadas. | `200`, `404` |
| `DELETE /sessions/{id}` | Excluir sessão própria, em andamento ou finalizada; o banco apaga suas séries em cascata e o resumo deixa de contá-la. | `204`, `404` |
| `PATCH /sessions/{id}/finish` | Finalizar sessão, persistir horário e consolidar volume das séries. | `200`, `404`, `409` sessão já finalizada |
| `POST /sessions/{sessionId}/sets` | Registrar série: `exercicioId`, `numeroSerie`, `cargaKg`, `repeticoes` e `rpe` opcional. | `201`, `400` validação, `404` sessão/exercício, `409` sessão finalizada |
| `PATCH /sessions/{sessionId}/sets/{setId}` | Editar `cargaKg`, `repeticoes` e/ou `rpe` (`limparRpe: true` remove o RPE); em sessão finalizada recalcula `volume_total`. | `200`, `400`, `404` série/sessão, `409` payload vazio |
| `DELETE /sessions/{sessionId}/sets/{setId}` | Remover série de sessão ainda ativa. | `204`, `404`, `409` sessão finalizada |
| `GET /sessions/summary` | Retornar `diasTreinados`, `sessoesConcluidas`, `sequenciaAtual` e `volumeTotal`. | `200` |

O catálogo global (`usuario_id = NULL`) não pode ser alterado ou removido. Para exercícios personalizados, os services restringem leitura de escrita ao proprietário fornecido pelo `CurrentUserProvider`; exercícios ausentes e de outro usuário retornam `404`. A exclusão de exercícios referenciados em `workout_plan_items` ou `set_logs` é protegida pelas FKs `ON DELETE RESTRICT` e convertida em `409 Conflict` com uma mensagem orientada ao usuário. A navegação web inclui uma tela de catálogo com busca, filtro de grupo e operações de criação, edição e exclusão.

## 6. Roteiro de evolução

### Fase 2 — autenticação e multiusuário (implementada)

Spring Security opera sem sessão; somente `/api/v1/auth/**`, `/actuator/health`, Swagger UI e OpenAPI são públicos, e as demais rotas `/api/v1/**` exigem JWT Bearer válido. A configuração CORS mantém as origens locais `localhost` e `127.0.0.1`; ambientes de produção devem configurar suas origens permitidas. O esquema `BearerAuth` está disponível no Swagger UI.

Registro e login usam email normalizado e senha BCrypt. O access token JWT usa o UUID do usuário como subject e tem duração padrão de 15 minutos. Refresh tokens aleatórios têm validade padrão de 30 dias, são persistidos apenas como SHA-256, rotacionados no refresh e revogados no logout. Ajuste `KOVR_JWT_SECRET` com uma chave Base64 de ao menos 256 bits em produção, além de `KOVR_ACCESS_TOKEN_TTL_MS` e `KOVR_REFRESH_TOKEN_TTL_MS`; o segredo configurado por padrão é somente para desenvolvimento local.

Recuperação usa tokens aleatórios com validade padrão de 20 minutos, persistidos apenas como SHA-256 e consumidos atomicamente uma única vez. `KOVR_PASSWORD_RESET_TOKEN_TTL_MS` ajusta a validade e `KOVR_FRONTEND_BASE_URL` define a origem do link. `PasswordResetMailer` abstrai a entrega; os perfis `local`, `dev` e `test` usam `LogPasswordResetMailer` para expor link/token no log. Perfis não locais devem fornecer um mailer real.

`DELETE /api/v1/users/me` exige a senha atual e remove permanentemente a conta. Os `set_logs` das sessões próprias e `workout_plan_items` dos planos próprios são removidos primeiro para liberar as FKs `ON DELETE RESTRICT` dos exercícios personalizados; em seguida, a exclusão do usuário aciona as cascatas de planos, sessões e tokens. Exercícios personalizados são filtrados por `usuario_id`, preservando o catálogo global (`usuario_id IS NULL`). A conta seed (`local@kovr.dev` / `kovr.default-user-id`) é protegida quando a segurança está desabilitada.

`CurrentUserProvider` permanece a dependência dos services, sem aceitar `usuarioId` dos clientes. A migration `V3` adiciona o hash de senha anulável e a tabela de refresh tokens; `V4` adiciona tokens de redefinição. A conta seed não ganha credencial automaticamente. A Fase 2 está coberta pelos testes dos endpoints de autenticação e pelos testes de controller protegidos com usuário autenticado.

### Fase 3 — preparação para aplicativo mobile

- **Idempotência de escrita:** o registro de série hoje não recebe chave idempotente e não tem restrição única que impeça duplicação de um retry. Clientes mobile podem reenviar após perda de conexão. Introduzir uma chave de idempotência por operação, persistir o resultado/chave com unicidade por usuário, e devolver o mesmo resultado em repetição segura.
- **Paginação:** `PageResponse<T>` já existe, mas nenhum endpoint o utiliza; listagens retornam `List` completa. Adicionar parâmetros e respostas paginadas, especialmente no histórico e no catálogo, com ordenação estável e limites máximos de página.
- **Cache e sincronização offline:** definir versão de recurso/`updatedAt` confiável, ou ETag e `If-Match`, para identificar alterações e conflitos. As entidades atuais não usam `@Version` e o contrato não fornece cursor incremental de sincronização; isso precisa ser especificado antes de suportar escrita offline concorrente.
- **Contratos:** manter payloads DTO independentes das entidades, documentar campos e erros no OpenAPI e planejar mudanças compatíveis. O versionamento atual é por caminho (`/api/v1`).
- **Datas e rede:** preservar `LocalDate` para o dia de treino, calculado no fuso de negócio `kovr.business-timezone` (padrão `America/Sao_Paulo`), e ISO-8601 UTC para instantes. O CORS atual atende apenas frontends locais em `localhost`/`127.0.0.1`; clientes mobile nativos não dependem de CORS do navegador, mas a aplicação web de produção exigirá origens explicitamente configuradas.

## 7. Execução e manutenção local

Pré-requisitos: JDK 21, Maven instalado e Docker em execução. A partir da raiz do repositório:

```bash
docker compose up -d
mvn clean test
mvn spring-boot:run
```

Por padrão, a API conecta a `jdbc:postgresql://localhost:5432/kovr`, usuário/senha `kovr`, porta `8080`. `docker-compose.yml` usa volume persistente para os dados do PostgreSQL. Os valores podem ser substituídos por `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` e `SERVER_PORT`.

- Swagger UI: `http://localhost:8080/swagger-ui.html`

## 8. Deploy online para testes

### Backend

O `Dockerfile` da raiz compila a API com Maven/Java 21 e executa o JAR em uma imagem Eclipse Temurin JRE 21 como usuário sem privilégios. Configure o serviço de deploy para usar a raiz do repositório como contexto de build e publique a porta indicada por `SERVER_PORT` (padrão `8080`). A API requer um PostgreSQL acessível pela rede do serviço; as migrations Flyway são aplicadas na inicialização.

Configure estas variáveis no serviço, sem colocar segredos no repositório:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | URL JDBC, por exemplo `jdbc:postgresql://HOST:5432/kovr?sslmode=require` |
| `DATABASE_USERNAME` / `DATABASE_PASSWORD` | Credenciais do PostgreSQL |
| `KOVR_JWT_SECRET` | Chave em Base64 com pelo menos 32 bytes aleatórios; não use o padrão local em deploy |
| `KOVR_CORS_ALLOWED_ORIGINS` | Origens exatas do frontend, separadas por vírgula e sem caminhos, por exemplo `https://kovr.vercel.app` |
| `KOVR_FRONTEND_BASE_URL` | Origem do frontend, usada nos links de redefinição de senha |
| `KOVR_BUSINESS_TIMEZONE` | Fuso IANA, padrão `America/Sao_Paulo` |
| `SERVER_PORT` | Porta fornecida pela plataforma; padrão `8080` |

### Frontend na Vercel

Crie um projeto Vercel apontando para a raiz do repositório, com `npm run build` como comando de build e `dist` como diretório de saída. Defina `VITE_API_BASE_URL` como a origem pública do backend (por exemplo, `https://kovr-api.example.com`), sem adicionar `/api/v1`. O cliente adiciona esse caminho automaticamente e remove barras finais, portanto a URL também pode terminar em `/`. Depois de definir ou alterar a variável, faça um novo deploy, pois variáveis `VITE_*` são incorporadas no build.

Após os dois serviços estarem disponíveis, confirme `https://BACKEND/actuator/health`, abra o frontend e teste cadastro/login. Se a chamada do navegador for bloqueada por CORS, confira se `KOVR_CORS_ALLOWED_ORIGINS` contém exatamente a origem Vercel (`https://...`, sem `/` final ou caminho) e reinicie/republique a API.
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`
- Actuator: `http://localhost:8080/actuator/health` e `http://localhost:8080/actuator/info`

O Actuator expõe apenas `health` e `info` pela configuração atual. As migrations Flyway são aplicadas automaticamente na inicialização; se Hibernate reportar divergência, revisar o schema e criar uma migration corretiva em vez de alterar manualmente um ambiente compartilhado.

Para executar a interface web, em outro terminal na raiz:

```bash
npm install
npm run dev
```

O Vite disponibiliza o frontend em `http://localhost:5173`; `npm run build` executa a verificação TypeScript e gera a versão de produção em `dist/`.
