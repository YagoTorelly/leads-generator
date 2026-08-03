# 🚀 INÍCIO RÁPIDO - Leads Generator

## ⚡ Como Usar (ATUALIZADO)

### 1️⃣ Backend

```bash
cd backend

# Criar .env
cp .env.example .env

# Editar .env e adicionar sua CNPJA_API_KEY
# Obtenha em: https://open.cnpja.com/

# Instalar
npm install

# Iniciar
npm start
```

✅ Backend: http://localhost:3000

---

### 2️⃣ Frontend (NOVO TERMINAL)

```bash
cd frontend

# Instalar
npm install

# Iniciar
npm run dev
```

✅ Frontend: http://localhost:5173

---

## 🎯 Como Funciona Agora

### ✨ NOVIDADE: Busca Automática!

**Você NÃO precisa mais de CNPJs!**

1. Abra http://localhost:5173
2. Preencha os filtros:
   - **Estado:** São Paulo
   - **Zona:** Zona Sul
   - **Ramo:** Escola
   - **Min Colaboradores:** 5
   - **Max Colaboradores:** 50

3. Clique em **"Buscar Leads"**

4. O sistema busca automaticamente empresas! 🎉

---

## 📋 Resultado

Você receberá:
- ✅ Nome da empresa
- ✅ Telefone
- ✅ Email
- ✅ Setor
- ✅ Número de colaboradores
- ✅ Endereço completo
- ✅ Site
- ✅ Status

---

## ⚠️ Importante

**Limitações da API Gratuita:**
- Máximo de ~50 empresas por busca
- ~3 buscas por minuto

📖 Leia `docs/AVISO-BUSCA-AUTOMATICA.md` para mais detalhes e soluções.

---

## 🆘 Problemas?

**Backend não inicia:**
- Verifique se criou o arquivo `.env`
- Verifique se adicionou a API key

**Nenhuma empresa encontrada:**
- Tente filtros mais amplos (ex: só Estado)
- Verifique se a API key está válida
- Limite de ~50 resultados por busca

**Erro CORS:**
- Configure `CORS_ORIGIN=http://localhost:5173` no backend `.env`

---

**Pronto! 🎉**
