# Leads Generator

Ferramenta fullstack (Node.js + React) para busca e qualificação de leads empresariais brasileiros a partir do CNPJ. O sistema consulta dados públicos/oficiais de empresas (razão social, contato, endereço, porte, situação cadastral), aplica filtros de segmentação e permite exportar os resultados em CSV — resolvendo o problema de montar listas de prospecção comercial sem depender de planilhas manuais ou bases compradas.

## O que o sistema faz

O frontend (React) apresenta um formulário de busca com os filtros **Estado**, **Ramo de atividade** (palavra-chave livre, ex: "restaurante", "tecnologia") e faixa de **número de colaboradores** (mínimo/máximo). Ao submeter, o backend (Express) tenta localizar empresas que combinem com os critérios através de três estratégias, implementadas como endpoints distintos em `backend/backend-nodejs.js`:

- **`GET /api/company/:cnpj`** — consulta os dados completos de uma empresa específica a partir do CNPJ, usando a API pública gratuita [minhareceita.org](https://minhareceita.org/).
- **`POST /api/search-smart`** — busca "inteligente": se houver uma `CNPJA_API_KEY` configurada, usa o SDK oficial `@cnpja/sdk` para pesquisar empresas por estado/cidade e nome/atividade diretamente na base da CNPJA; caso contrário, cai automaticamente para descoberta via busca na web (DuckDuckGo) seguida de enriquecimento via `minhareceita.org`.
- **`POST /api/search-free`** — busca 100% gratuita: descobre CNPJs candidatos fazendo scraping de resultados do DuckDuckGo (com palavras-chave como `"CNPJ" site:cnpj.biz`) e depois consulta cada CNPJ no `minhareceita.org` para trazer os dados completos.

Cada empresa encontrada passa por um filtro (`filterCompany`) que aplica estado, faixa de colaboradores e correspondência de ramo (com um dicionário de sinônimos, ex: "escola" também casa com "colégio", "creche", "ensino fundamental" etc.), e por um ranqueador simples (`mlScore`/`rankResults`) que pontua resultados por relevância de palavras-chave, correspondência de estado e presença de e-mail/telefone/status ativo.

O sistema também **detecta automaticamente a zona geográfica** (Norte/Sul/Leste/Oeste/Centro) da empresa a partir do endereço, usando um dicionário interno de bairros de São Paulo e Rio de Janeiro, além de identificar se a empresa está em capital ou interior.

Os dados retornados por empresa incluem: nome, CNPJ formatado, e-mail, telefone, site, setor/CNAE, número de colaboradores, porte, estado, cidade, bairro, endereço completo, status cadastral e zona. No frontend, os resultados são exibidos em cards e podem ser **exportados para CSV** com um clique (gerado client-side via Blob, sem passar pelo backend).

Há cache em memória (`Map`, 24h de duração) para evitar reconsultas repetidas do mesmo CNPJ, e rate limiting (100 requisições/15min) para proteger a API.

**Limitação conhecida (documentada em `docs/AVISO-BUSCA-AUTOMATICA.md`)**: a busca automática depende de APIs públicas/gratuitas com limites baixos (ex: ~50 resultados por busca, poucas buscas por minuto), então em uso real a quantidade de leads por busca é modesta. Não há persistência em banco de dados — não há CRM, histórico de buscas ou armazenamento de leads entre sessões; tudo é processado em memória por requisição.

## Arquitetura

Monorepo simples com dois serviços independentes que se comunicam via HTTP/REST:

```
leads-generator/
├── backend/     # Node.js + Express (API REST), porta 3000
│   └── backend-nodejs.js   # ponto de entrada único, todas as rotas
├── frontend/    # React + Vite (SPA), porta 5173
│   └── src/App.jsx         # componente único com formulário, chamadas fetch e export CSV
└── docs/        # notas sobre limitações da busca automática
```

- O **frontend** faz `fetch` direto para `http://localhost:3000/api/*` (URL hardcoded em `frontend/src/App.jsx`, linha 8 — não usa variável de ambiente).
- O **backend** expõe endpoints REST, aplica CORS (origens configuráveis via `CORS_ORIGIN`) e rate limiting, e atua como proxy/agregador para duas fontes de dados externas: a API oficial **CNPJA** (`@cnpja/sdk`, requer chave paga/gratuita) e a API pública **minhareceita.org**, além de scraping de resultados do **DuckDuckGo** como mecanismo de descoberta de CNPJs quando não há chave CNPJA disponível.
- **Não há banco de dados.** Toda a "persistência" é um cache em memória (`Map`) que se perde ao reiniciar o processo — não há MongoDB, PostgreSQL ou qualquer outro storage configurado, embora o `.env` tenha um placeholder comentado para uma futura `MONGODB_URI`.

## Stack

**Backend** (`backend/package.json`):
- Node.js (>=18)
- Express 4
- Axios (requisições HTTP para APIs externas e scraping)
- `@cnpja/sdk` (cliente oficial da API CNPJA)
- `cors`
- `express-rate-limit`
- `dotenv`
- `nodemon` (dev)

**Frontend** (`frontend/package.json`):
- React 18
- Vite 5
- Tailwind CSS 3
- `lucide-react` (ícones)
- `prop-types`
- ESLint (React hooks/refresh plugins)

## Como rodar localmente

Pré-requisito: Node.js 18+.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # crie o .env manualmente se não houver .env.example
npm run dev             # ou: npm start
```

Variáveis de ambiente usadas pelo backend (ver `backend/.env`):

| Variável | Obrigatória | Descrição |
|---|---|---|
| `PORT` | não (default 3000) | Porta do servidor Express |
| `CNPJA_API_KEY` | não* | Chave da API CNPJA. Sem ela, `/api/search-smart` cai automaticamente para o modo gratuito (DuckDuckGo + minhareceita.org) |
| `NODE_ENV` | não | `development` habilita detalhes de erro nas respostas |
| `CORS_ORIGIN` | não (default `*`) | Origens permitidas para CORS, separadas por vírgula |
| `CACHE_DURATION` | não | Duração do cache em memória (ms) — atualmente hardcoded em 24h no código, variável presente no `.env` mas não lida por `backend-nodejs.js` |
| `RATE_LIMIT_WINDOW` / `RATE_LIMIT_MAX_REQUESTS` | não | Presentes no `.env`, mas o rate limit também está hardcoded no código (100 req/15min) |

\* Sem `CNPJA_API_KEY`, o sistema funciona apenas no modo gratuito/scraping, com mais limitações.

Backend disponível em `http://localhost:3000`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend disponível em `http://localhost:5173`. A URL do backend está fixa em `frontend/src/App.jsx` (`const API_URL = 'http://localhost:3000/api'`) — para apontar a outro backend, edite essa constante diretamente no código.

### Scripts disponíveis

- Backend: `npm start` (produção), `npm run dev` (nodemon)
- Frontend: `npm run dev`, `npm run build`, `npm run preview`, `npm run lint`

## Aviso de segurança

O arquivo `backend/.env` deste projeto contém uma `CNPJA_API_KEY` real, não um placeholder. Antes de publicar este repositório publicamente, revogue/regere essa chave na conta CNPJA e garanta que `.env` nunca seja commitado (já coberto pelo `.gitignore`).
