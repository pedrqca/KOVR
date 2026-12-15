<p align="center">
  <img src="../public/banner.svg" alt="KOVR — Disciplina gera progresso." width="100%" />
</p>

<p align="center">
  <img alt="Java 21" src="https://img.shields.io/badge/Java-21-713D59?style=for-the-badge&labelColor=17171C&logo=openjdk&logoColor=white" />
  <img alt="Spring Boot 3.4.3" src="https://img.shields.io/badge/Spring_Boot-3.4.3-713D59?style=for-the-badge&labelColor=17171C&logo=springboot&logoColor=white" />
  <img alt="PostgreSQL 16" src="https://img.shields.io/badge/PostgreSQL-16-713D59?style=for-the-badge&labelColor=17171C&logo=postgresql&logoColor=white" />
  <img alt="Flyway" src="https://img.shields.io/badge/Flyway-migrations-713D59?style=for-the-badge&labelColor=17171C&logo=flyway&logoColor=white" />
</p>
<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-web-3A3F4A?style=for-the-badge&labelColor=17171C&logo=react&logoColor=8FD3D6" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3A3F4A?style=for-the-badge&labelColor=17171C&logo=typescript&logoColor=8FD3D6" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-build-3A3F4A?style=for-the-badge&labelColor=17171C&logo=vite&logoColor=8FD3D6" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-UI-3A3F4A?style=for-the-badge&labelColor=17171C&logo=tailwindcss&logoColor=8FD3D6" />
  <img alt="Docker Compose" src="https://img.shields.io/badge/Docker-Compose-3A3F4A?style=for-the-badge&labelColor=17171C&logo=docker&logoColor=8FD3D6" />
</p>

<p align="center">
  Registre treinos na academia de forma <strong>rápida</strong>, <strong>objetiva</strong> e <strong>sem ruído</strong>.<br/>
  Planos, séries, cargas e volume em um só lugar.
</p>

<p align="center">
  <a href="#sobre-o-projeto">Sobre</a> ·
  <a href="#funcionalidades">Funcionalidades</a> ·
  <a href="#arquitetura">Arquitetura</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="#identidade-visual">Identidade visual</a> ·
  <a href="#stack-tecnológica">Stack</a> ·
  <a href="#como-executar-localmente">Como executar</a>
</p>

---

## Sobre o projeto

O **KOVR** nasceu para tirar o atrito do registro de treino. Na academia, entre uma série e outra, a pessoa precisa anotar carga e repetições em poucos toques e voltar a treinar, sem telas confusas pelo caminho.

O projeto está dividido em fases para evoluir de forma limpa até o aplicativo mobile. Hoje ele entrega uma **API REST** em Java e uma **aplicação web** responsiva em React, com tema escuro e claro.

---

## Funcionalidades

| Recurso | O que faz |
|---|---|
| **Catálogo de exercícios** | Exercícios globais, já disponíveis para uso, e exercícios personalizados criados por você |
| **Planos de treino** | Séries, repetições alvo e tempo de descanso definidos por exercício |
| **Treino ativo** | Sessão em andamento com registro de carga e repetições por série |
| **Cronômetro de descanso** | Baseado em um horário-alvo (`restEndsAt`) e não em contagem em memória, então continua correto ao voltar para o app |
| **Volume** | Cálculo automático de `carga × repetições` |
| **Sequência** | Contagem de dias treinados em sequência |
| **Histórico** | Registro detalhado das sessões anteriores |

A navegação é responsiva para desktop e mobile, com cinco áreas: **Visão geral**, **Planos**, **Treino ativo**, **Exercícios** e **Histórico**.

---

## Arquitetura

<p align="center">
  <img src="../public/architecture.svg" alt="Arquitetura do KOVR: cliente web React consome a API Spring Boot em /api/v1, que persiste no PostgreSQL com migrations Flyway" width="100%" />
</p>

- A API é versionada em `/api/v1` e documentada com **SpringDoc OpenAPI** (Swagger UI).
- O schema do banco é controlado exclusivamente por **Flyway**; o Hibernate roda com `ddl-auto: validate`, apenas conferindo o que as migrations criaram.
- Os erros seguem o padrão **`ProblemDetail`** (RFC 7807 / 9457), com respostas consistentes para o cliente.
- O **Spring Boot Actuator** expõe a saúde da aplicação.

---

## Roadmap

<p align="center">
  <img src="../public/roadmap.svg" alt="Roadmap do KOVR em três fases: API e web, autenticação com JWT, sincronização para mobile" width="100%" />
</p>

- [x] **Fase 1:** API REST em `/api/v1` sem autenticação (`CurrentUserProvider` com usuário padrão local) e aplicação web em React, TypeScript, Vite e Tailwind CSS com temas escuro e claro
- [ ] **Fase 2:** autenticação com Spring Security e JWT (access + refresh token) e isolamento multiusuário
- [ ] **Fase 3:** idempotência em operações de escrita, paginação via `PageResponse<T>` e sincronização preparada para o aplicativo mobile

---

## Identidade visual

A interface segue a identidade **Plum Tech**: uma base grafite sóbria, o plum como assinatura da marca e o gelo reservado para o que está em andamento, como progresso, status ativo e cronômetro.

<p align="center">
  <img src="../public/palette.svg" alt="Paleta Plum Tech: Plum, Graphite, Steel, Cloud e Ice" width="100%" />
</p>

| Token | Hex | Papel na interface |
|---|---|---|
| **Plum** | `#713D59` | Cor principal da marca, ações primárias e assinatura visual |
| **Graphite** | `#17171C` | Fundo principal no tema escuro |
| **Steel** | `#3A3F4A` | Superfícies, cartões e painéis no tema escuro |
| **Cloud** | `#C9CDD3` | Textos e elementos neutros no tema escuro |
| **Ice** | `#8FD3D6` | Destaques pontuais de progresso, status ativo e cronômetro |

**Tipografia**

- **Barlow Condensed:** títulos, números, cargas e indicadores
- **Archivo:** textos, rótulos e formulários

A marca e o favicon oficiais estão em [`kovr-logo.png`](../public/kovr-logo.png).

---

## Stack tecnológica

<table>
  <tr>
    <th align="left" width="50%">Backend</th>
    <th align="left" width="50%">Frontend web</th>
  </tr>
  <tr valign="top">
    <td>

- **Java 21** e **Spring Boot 3.4.3**
- Spring Web
- Spring Data JPA / Hibernate
- Jakarta Validation
- Spring Boot Actuator
- **PostgreSQL 16** (`postgres:16-alpine` via Docker Compose)
- **Flyway** (`V1__init_schema.sql` e `V2__seed_default_data.sql`, com `ddl-auto: validate`)
- **SpringDoc OpenAPI** (Swagger UI e OpenAPI JSON)
- Erros padronizados em `ProblemDetail` (RFC 7807 / 9457)

</td>
    <td>

- **React**
- **TypeScript**
- **Vite**
- **Tailwind CSS**
- Consumo da API em `/api/v1`, com proxy local para o backend em `http://localhost:8080`
- Navegação responsiva para desktop e mobile
- Temas escuro e claro

</td>
  </tr>
</table>

---

## Como executar localmente

### Pré-requisitos

- **JDK 21** e **Maven** (`mvn`)
- **Docker** e **Docker Compose**
- **Node.js** e **npm** (para o frontend web)

### 1. Subir o banco e iniciar o backend

Na pasta do backend:

```bash
docker compose up -d
mvn clean test
mvn spring-boot:run
```

### 2. Iniciar o frontend

Em outro terminal, na pasta do frontend:

```bash
npm install
npm run dev
```

### 3. Acessar

| Serviço | Endereço |
|---|---|
| Aplicação web | http://localhost:5173 |
| API | http://localhost:8080/api/v1 |
| Swagger UI | http://localhost:8080/swagger-ui/index.html |
| Saúde da aplicação | http://localhost:8080/actuator/health |

---

<p align="center">
  <img src="../public/kovr-logo.png" alt="Logo KOVR" width="56" /><br/>
  <strong>Disciplina gera progresso.</strong>
</p>