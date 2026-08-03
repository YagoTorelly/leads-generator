# ⚠️ AVISO IMPORTANTE - Busca Automática

## 🔍 Como Funciona a Busca Automática

O sistema agora busca empresas automaticamente baseado nos filtros que você preenche, **SEM precisar de CNPJs**.

## ⚠️ LIMITAÇÕES DA API CNPJA

### Problema: Endpoint `/companies` Limitado

A API CNPJA **gratuita** tem limitações severas no endpoint de busca de empresas:

1. **Resultados Limitados**: Retorna no máximo 50 empresas por busca
2. **Filtros Limitados**: Nem todos os filtros funcionam como esperado
3. **Dados Incompletos**: Algumas empresas podem não ter todos os dados

### Soluções Alternativas

#### Opção 1: Upgrade para Plano Pago (Recomendado)

A versão paga da CNPJA oferece:
- ✅ Acesso ilimitado
- ✅ Mais filtros disponíveis
- ✅ Dados mais completos
- ✅ Rate limit maior

**Preços:** https://open.cnpja.com/pricing

#### Opção 2: Usar Outros Serviços de Dados

Serviços alternativos que oferecem busca de empresas:

1. **Brasil API** (https://brasilapi.com.br/)
   - Gratuito
   - Dados públicos da Receita Federal
   - Limitações similares

2. **Receita WS** (https://receitaws.com.br/)
   - Planos pagos acessíveis
   - Dados confiáveis
   - Boa documentação

3. **API Minha Receita** (https://minhareceita.org/)
   - Gratuito para pequeno volume
   - Código aberto
   - Comunidade ativa

#### Opção 3: Manter Busca por CNPJs Conhecidos

Se você já tem uma lista de CNPJs de interesse:
- Use o endpoint `/api/search` (antigo)
- Mais confiável
- Dados mais completos
- Você controla quais empresas buscar

#### Opção 4: Web Scraping da Receita Federal

**ATENÇÃO**: Isso é mais complexo e pode violar termos de uso.

- Fazer scraping do site da Receita Federal
- Requer conhecimento técnico avançado
- Pode ser bloqueado
- Considere questões legais

#### Opção 5: Bancos de Dados Próprios

Criar seu próprio banco de dados:

1. **Comprar Base de Dados**
   - Empresas vendem bases de CNPJs
   - One-time payment
   - Dados podem ficar desatualizados

2. **Construir Gradualmente**
   - Salvar empresas encontradas em banco local (MongoDB)
   - Acumular dados ao longo do tempo
   - Sempre ter controle dos dados

## 🎯 Implementação Recomendada

### Para Produção Real:

```javascript
// backend-nodejs.js

// 1. Implementar cache de longo prazo
const MongoClient = require('mongodb').MongoClient;

// Salvar empresas encontradas
async function saveCompany(companyData) {
    await db.collection('companies').updateOne(
        { cnpj: companyData.cnpj },
        { $set: companyData },
        { upsert: true }
    );
}

// Buscar primeiro no banco local
async function searchCompanies(filters) {
    // Buscar no banco local
    const localResults = await db.collection('companies')
        .find(buildMongoQuery(filters))
        .limit(50)
        .toArray();
    
    // Se não encontrou suficiente, buscar na API
    if (localResults.length < 10) {
        const apiResults = await fetchFromCNPJA(filters);
        
        // Salvar novos resultados
        for (const company of apiResults) {
            await saveCompany(company);
        }
        
        return [...localResults, ...apiResults];
    }
    
    return localResults;
}
```

### 2. Rate Limiting Inteligente

```javascript
const rateLimit = require('express-rate-limit');

// Limitar buscas por usuário
const searchLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 5, // 5 buscas por janela
    message: 'Muitas buscas. Aguarde alguns minutos.'
});

app.post('/api/search-auto', searchLimiter, async (req, res) => {
    // ...
});
```

## 📊 Estatísticas Realistas

Com a API gratuita da CNPJA, você consegue:
- ✅ ~50 empresas por busca
- ✅ ~3 buscas por minuto
- ✅ ~500 buscas por dia (no plano gratuito)

**Para produção séria**: Considere upgrade ou serviços alternativos.

## 💡 Dica de Ouro

**Combine Múltiplas Fontes:**

```javascript
// Buscar em várias APIs
async function searchMultipleSources(filters) {
    const results = [];
    
    // 1. Banco local
    results.push(...await searchLocal(filters));
    
    // 2. CNPJA
    try {
        results.push(...await searchCNPJA(filters));
    } catch (e) {}
    
    // 3. Brasil API
    try {
        results.push(...await searchBrasilAPI(filters));
    } catch (e) {}
    
    // 4. Receita WS
    try {
        results.push(...await searchReceitaWS(filters));
    } catch (e) {}
    
    // Remover duplicatas
    return uniqueBy(results, 'cnpj');
}
```

## 🎓 Para Aprender/Testar

A implementação atual funciona perfeitamente para:
- ✅ Aprendizado
- ✅ Protótipos
- ✅ Demonstrações
- ✅ Testes

## 🚀 Para Produção

Você precisará:
- 💰 Upgrade para API paga, OU
- 🔧 Implementar múltiplas fontes de dados, OU
- 💾 Construir banco de dados próprio, OU
- 🤝 Combinar todas as opções acima

## 📚 Recursos

- [CNPJA Docs](https://open.cnpja.com/docs)
- [Brasil API](https://brasilapi.com.br/)
- [Receita WS](https://receitaws.com.br/)
- [Minha Receita](https://minhareceita.org/)

---

**Resumo**: A busca automática funciona, mas com limitações da API gratuita. Para produção real, considere upgrades ou fontes alternativas de dados.
