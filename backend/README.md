# Backend - Leads Generator

## 🚀 Início Rápido

### 1. Instalar Dependências

```bash
npm install
```

### 2. Configurar Variáveis de Ambiente

```bash
cp .env.example .env
```

Edite `.env` e adicione:
```env
CNPJA_API_KEY=sua_api_key_aqui
PORT=3000
CORS_ORIGIN=http://localhost:5173
```

### 3. Obter API Key

1. Acesse: https://open.cnpja.com/
2. Crie uma conta gratuita
3. Gere uma API Key
4. Cole no `.env`

### 4. Iniciar Servidor

```bash
npm start
```

✅ Backend rodando em: `http://localhost:3000`

## 🔍 Endpoints da API

### 1. Busca Automática (NOVO)
```
POST /api/search-auto
```

Busca empresas automaticamente baseado em filtros, **SEM precisar de CNPJs**.

**Body:**
```json
{
  "estado": "SP",
  "zona": "sul",
  "ramo": "tecnologia",
  "minColaboradores": 10,
  "maxColaboradores": 100,
  "limit": 50
}
```

### 2. Buscar Empresa por CNPJ
```
GET /api/company/:cnpj
```

### 3. Buscar com Lista de CNPJs
```
POST /api/search
```

**Body:**
```json
{
  "estado": "SP",
  "zona": "sul",
  "cnpjs": ["00000000000191", "33000167000101"]
}
```

## ⚠️ Importante

Leia `../docs/AVISO-BUSCA-AUTOMATICA.md` para entender limitações da API gratuita.

## 📚 Documentação Completa

Veja `../docs/` para documentação detalhada.
