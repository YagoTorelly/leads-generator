# Frontend - Leads Generator

## 🚀 Início Rápido

### 1. Instalar Dependências

```bash
npm install
```

### 2. Configurar URL do Backend

Abra `src/App.jsx` e ajuste a linha 5:

```javascript
const API_URL = 'http://localhost:3000/api';
```

### 3. Iniciar Desenvolvimento

```bash
npm run dev
```

✅ Frontend rodando em: `http://localhost:5173`

## 🎯 Como Funciona

### Busca Automática (NOVO)

Agora você **NÃO precisa mais de CNPJs**!

1. Preencha os filtros:
   - Estado (SP, RJ, etc)
   - Zona (Capital, Interior, Norte, Sul, Leste, Oeste, Centro)
   - Ramo de atividade (Escola, Tecnologia, etc)
   - Mín/Máx de colaboradores

2. Clique em "Buscar Leads"

3. O sistema busca automaticamente empresas que correspondem aos filtros!

## 📋 Comandos

```bash
npm run dev       # Desenvolvimento
npm run build     # Build de produção
npm run preview   # Preview do build
```

## ⚠️ Importante

A busca automática tem limitações da API gratuita. Veja `../docs/AVISO-BUSCA-AUTOMATICA.md` para mais informações.

## 📚 Documentação

Veja `../docs/` para documentação completa.
