// ============================================
// BACKEND NODE.JS + EXPRESS
// Gerador de Leads Empresariais
// ============================================

const express = require('express');
const axios = require('axios');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();

// ============================================
// MIDDLEWARES
// ============================================

// CORS - Permitir requisições do frontend (suporta múltiplas origens em CORS_ORIGIN separadas por vírgula)
const corsOriginEnv = process.env.CORS_ORIGIN || '*';
const whitelist = corsOriginEnv.split(',').map(s => s.trim()).filter(Boolean);
const corsOptions = {
    origin: function (origin, callback) {
        if (whitelist.includes('*') || !origin || whitelist.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    credentials: true
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate Limiting - Limitar requisições
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // máximo de 100 requisições por janela
    message: 'Muitas requisições deste IP, tente novamente mais tarde.'
});

app.use('/api/', limiter);

// ============================================
// CONFIGURAÇÕES
// ============================================

const PORT = process.env.PORT || 3000;

// Cache simples em memória
const cache = new Map();
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 horas

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function getCached(key) {
    const cached = cache.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        return cached.data;
    }
    cache.delete(key);
    return null;
}

function setCache(key, data) {
    cache.set(key, {
        data,
        timestamp: Date.now()
    });
}

function norm(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const ramoSynonyms = {
    'escola': ['escola', 'colegio', 'educacao', 'ensino', 'infantil', 'fundamental', 'medio', 'creche'],
    'restaurante': ['restaurante', 'lanchonete', 'bar', 'alimentacao', 'churrascaria', 'pizzaria', 'comida'],
};

// Banco de dados de bairros por zona (São Paulo e Rio de Janeiro)
const zoneMaps = {
    'São Paulo': {
        norte: ['Santana', 'Tucuruvi', 'Casa Verde', 'Jaçanã', 'Tremembé', 'Mandaqui', 'Vila Maria', 'Vila Guilherme', 'Vila Medeiros'],
        sul: ['Santo Amaro', 'Jabaquara', 'Campo Limpo', 'Capela do Socorro', 'Cidade Ademar', 'Pedreira', 'Jardim São Luís', 'Grajaú', 'Socorro', 'Cidade Dutra'],
        leste: ['Penha', 'Itaquera', 'São Mateus', 'São Miguel', 'Ermelino Matarazzo', 'Guaianases', 'Cidade Tiradentes', 'Sapopemba', 'Aricanduva', 'Carrão'],
        oeste: ['Pinheiros', 'Butantã', 'Lapa', 'Perdizes', 'Vila Leopoldina', 'Jaguaré', 'Rio Pequeno', 'Raposo Tavares', 'Vila Sônia', 'Morumbi'],
        centro: ['Sé', 'República', 'Consolação', 'Bela Vista', 'Liberdade', 'Santa Cecília', 'Bom Retiro', 'Brás', 'Pari', 'Cambuci']
    },
    'Rio de Janeiro': {
        norte: ['Tijuca', 'Méier', 'Vila Isabel', 'Grajaú', 'Maracanã', 'São Cristóvão', 'Benfica', 'Engenho Novo', 'Todos os Santos'],
        sul: ['Copacabana', 'Ipanema', 'Leblon', 'Botafogo', 'Flamengo', 'Laranjeiras', 'Urca', 'Leme', 'Gávea', 'Jardim Botânico'],
        oeste: ['Barra da Tijuca', 'Recreio', 'Jacarepaguá', 'Campo Grande', 'Bangu', 'Santa Cruz', 'Realengo', 'Padre Miguel'],
        leste: ['Ilha do Governador', 'Ramos', 'Penha', 'Bonsucesso', 'Olaria', 'Vigário Geral'],
        centro: ['Centro', 'Lapa', 'Santa Teresa', 'Glória', 'Catete', 'Cidade Nova', 'Estácio', 'Rio Comprido']
    }
};

function classifyNeighborhoodToZone(neighborhood, city) {
    const cityMap = zoneMaps[city];
    if (!cityMap) return null;
    
    const neighborhoodLower = neighborhood.toLowerCase();
    
    for (const [zone, neighborhoods] of Object.entries(cityMap)) {
        if (neighborhoods.some(n => neighborhoodLower.includes(n.toLowerCase()))) {
            return zone;
        }
    }
    
    return null;
}

function detectZoneFromAddress(address, district, city) {
    const fullAddress = `${address} ${district}`.toLowerCase();
    
    // Detectar por palavras-chave explícitas
    if (fullAddress.includes('zona norte') || fullAddress.includes(' zn ')) return 'norte';
    if (fullAddress.includes('zona sul') || fullAddress.includes(' zs ')) return 'sul';
    if (fullAddress.includes('zona leste') || fullAddress.includes(' zl ')) return 'leste';
    if (fullAddress.includes('zona oeste') || fullAddress.includes(' zo ')) return 'oeste';
    
    // Detectar por bairro
    if (district) {
        const zone = classifyNeighborhoodToZone(district, city);
        if (zone) return zone;
    }
    
    return 'centro'; // default
}

// Lista de capitais brasileiras
const capitais = [
    'São Paulo', 'Rio de Janeiro', 'Brasília', 'Salvador', 'Fortaleza',
    'Belo Horizonte', 'Manaus', 'Curitiba', 'Recife', 'Goiânia',
    'Belém', 'Porto Alegre', 'São Luís', 'Maceió', 'Natal',
    'Campo Grande', 'João Pessoa', 'Teresina', 'Cuiabá', 'Aracaju',
    'Florianópolis', 'Vitória', 'Macapá', 'Porto Velho', 'Boa Vista',
    'Palmas', 'Rio Branco'
];

const capitalByState = {
    'AC': 'Rio Branco', 'AL': 'Maceió', 'AP': 'Macapá', 'AM': 'Manaus',
    'BA': 'Salvador', 'CE': 'Fortaleza', 'DF': 'Brasília', 'ES': 'Vitória',
    'GO': 'Goiânia', 'MA': 'São Luís', 'MT': 'Cuiabá', 'MS': 'Campo Grande',
    'MG': 'Belo Horizonte', 'PA': 'Belém', 'PB': 'João Pessoa', 'PR': 'Curitiba',
    'PE': 'Recife', 'PI': 'Teresina', 'RJ': 'Rio de Janeiro', 'RN': 'Natal',
    'RS': 'Porto Alegre', 'RO': 'Porto Velho', 'RR': 'Boa Vista', 'SC': 'Florianópolis',
    'SP': 'São Paulo', 'SE': 'Aracaju', 'TO': 'Palmas'
};

const capitaisNorm = new Set(capitais.map(c => norm(c)));

function isCapitalCity(city, state) {
    const cityN = norm(city);
    if (state && capitalByState[state]) {
        return cityN === norm(capitalByState[state]);
    }
    return capitaisNorm.has(cityN);
}

const stateNames = {
    'AC': 'Acre','AL': 'Alagoas','AP': 'Amapá','AM': 'Amazonas','BA': 'Bahia','CE': 'Ceará','DF': 'Distrito Federal','ES': 'Espírito Santo','GO': 'Goiás','MA': 'Maranhão','MT': 'Mato Grosso','MS': 'Mato Grosso do Sul','MG': 'Minas Gerais','PA': 'Pará','PB': 'Paraíba','PR': 'Paraná','PE': 'Pernambuco','PI': 'Piauí','RJ': 'Rio de Janeiro','RN': 'Rio Grande do Norte','RS': 'Rio Grande do Sul','RO': 'Rondônia','RR': 'Roraima','SC': 'Santa Catarina','SP': 'São Paulo','SE': 'Sergipe','TO': 'Tocantins'
};

function buildFreeQueries({ estado, zona, ramo }) {
    const q = [];
    const syns = ramo ? (ramoSynonyms[norm(ramo)] || [ramo]) : [];
    const city = (zona === 'capital' && estado && capitalByState[estado]) ? capitalByState[estado] : null;
    const stName = estado ? stateNames[estado] : null;
    const locs = [];
    if (estado) locs.push(estado);
    if (stName) locs.push(stName);
    if (city) locs.push(city);
    const keywords = syns.length ? syns : (ramo ? [ramo] : []);
    const domains = ['', 'site:cnpj.biz', 'site:cnpj.info'];
    if (keywords.length === 0) {
        for (const loc of locs) for (const d of domains) q.push([loc, 'CNPJ', d].filter(Boolean).join(' '));
    } else {
        for (const k of keywords) {
            for (const loc of locs) {
                for (const d of domains) {
                    q.push([k, loc, 'CNPJ', d].filter(Boolean).join(' '));
                }
            }
        }
    }
    if (q.length === 0) q.push(['CNPJ', (city || stName || estado || '')].filter(Boolean).join(' '));
    return Array.from(new Set(q));
}

async function discoverCNPJsMulti(params, limitTotal = 30) {
    const queries = buildFreeQueries(params);
    const found = new Set();
    const perQ = Math.max(5, Math.ceil(limitTotal / Math.max(1, Math.min(queries.length, 6))));
    for (const q of queries.slice(0, 9)) {
        if (found.size >= limitTotal) break;
        try {
            const ids = await discoverCNPJsDuckDuckGo(q, perQ);
            for (const id of ids) {
                found.add(id);
                if (found.size >= limitTotal) break;
            }
        } catch (_) {}
        await new Promise(r => setTimeout(r, 200));
    }
    return Array.from(found).slice(0, limitTotal);
}

function mlExpandKeywords(text) {
    const toks = String(text || '').split(/\s+/).map(norm).filter(Boolean);
    const set = new Set(toks);
    for (const t of toks) {
        const syns = ramoSynonyms[t] || [];
        for (const s of syns) set.add(norm(s));
    }
    return Array.from(set);
}

function mlScore(query, estado, company) {
    const q = mlExpandKeywords(query);
    const hay = norm([company.setor, company.nome].filter(Boolean).join(' '));
    let score = 0;
    for (const term of q) if (term && hay.includes(term)) score += 2;
    if (estado && company.estado === estado) score += 3;
    if (company.email && company.email !== 'Não disponível') score += 1;
    if (company.telefone && company.telefone !== 'Não disponível') score += 1;
    const st = norm(company.status || '');
    if (st.includes('ativa') || st.includes('ativo')) score += 1;
    return score;
}

function rankResults(query, estado, arr) {
    return arr.map(it => ({ it, s: mlScore(query, estado, it) }))
        .sort((a, b) => b.s - a.s)
        .map(x => {
            x.it.score = x.s;
            return x.it;
        });
}

async function discoverCNPJsDuckDuckGo(query, limit = 10) {
    const found = new Set();
    const headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'
    };
    const url = `https://duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const resp = await axios.get(url, { timeout: 15000, headers });
    const html = String(resp.data || '');
    const links = [];
    const reA = /<a[^>]+class="[^"]*result__a[^"]*"[^>]+href="([^"]+)"/g;
    let m;
    while ((m = reA.exec(html)) !== null) {
        links.push(m[1]);
        if (links.length >= limit * 3) break;
    }
    for (const href of links) {
        let target = href;
        const mU = href.match(/[?&]uddg=([^&]+)/);
        if (mU) {
            try { target = decodeURIComponent(mU[1]); } catch (_) {}
        }
        if (!/^https?:\/\//i.test(target)) continue;
        try {
            const r2 = await axios.get(target, { timeout: 8000, headers });
            const page = String(r2.data || '');
            const cnpjRegex = /\b(\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2})\b/g;
            const it = page.matchAll(cnpjRegex);
            for (const mm of it) {
                found.add(mm[1].replace(/\D/g, ''));
                if (found.size >= limit) break;
            }
        } catch (_) {}
        if (found.size >= limit) break;
        await new Promise(r => setTimeout(r, 150));
    }
    return Array.from(found);
}

// ============================================
// ROTAS DA API
// ============================================

const CNPJA_API_KEY = process.env.CNPJA_API_KEY;
let cnpjaClient = null;
try {
    if (CNPJA_API_KEY) {
        const { Cnpja } = require('@cnpja/sdk');
        cnpjaClient = new Cnpja({ apiKey: CNPJA_API_KEY });
    }
} catch (_) {
    cnpjaClient = null;
}

// Rota de teste
app.get('/', (req, res) => {
    res.json({ 
        message: 'API Gerador de Leads - Online',
        version: '1.1.0',
        endpoints: {
            company: '/api/company/:cnpj',
            search_free: '/api/search-free',
            search_smart: '/api/search-smart'
        }
    });
});

// Buscar dados de uma empresa específica por CNPJ
app.get('/api/company/:cnpj', async (req, res) => {
    try {
        const { cnpj } = req.params;
        
        // Validar CNPJ
        const cnpjClean = cnpj.replace(/\D/g, '');
        if (cnpjClean.length !== 14) {
            return res.status(400).json({ error: 'CNPJ inválido' });
        }
        
        // Verificar cache
        const cacheKey = `company_${cnpjClean}`;
        const cached = getCached(cacheKey);
        if (cached) {
            console.log(`[CACHE HIT] CNPJ: ${cnpjClean}`);
            return res.json(cached);
        }
        
        console.log(`[BUSCA] CNPJ (minhareceita): ${cnpjClean}`);
        const r = await axios.get(`https://minhareceita.org/${cnpjClean}`, { timeout: 12000 });
        const d = r.data || {};
        const data = {
            taxId: cnpjClean,
            alias: d.nome_fantasia || d.razao_social,
            company: {
                name: d.razao_social || d.nome_fantasia || 'N/A',
                size: { text: d.descricao_porte || 'Não informado', quantity: 0 },
                nature: { text: d.natureza_juridica || 'N/A' }
            },
            address: {
                state: d.uf || 'N/A',
                city: d.municipio || 'N/A',
                district: d.bairro || 'N/A',
                street: d.logradouro || '',
                number: d.numero || '',
                zip: d.cep || ''
            },
            status: { text: d.descricao_situacao_cadastral || 'N/A' },
            mainActivity: { id: d.cnae_fiscal, text: d.cnae_fiscal_descricao || 'N/A' },
            emails: d.email ? [{ address: d.email }] : [],
            phones: d.telefone ? [{ number: d.telefone }] : [],
            founded: d.data_inicio_atividade || 'N/A'
        };
        
        // Detectar zona geográfica
        const zone = detectZoneFromAddress(
            data.address?.street || '',
            data.address?.district || '',
            data.address?.city || ''
        );
        
        // Formatar resposta
        const companyData = {
            cnpj: cnpjClean,
            nome: data.company?.name || data.alias || 'N/A',
            email: data.emails?.[0]?.address || 'Não disponível',
            telefone: data.phones?.[0]?.number || 'Não disponível',
            site: data.company?.members?.[0]?.person?.links?.website || 'Não disponível',
            setor: data.mainActivity?.text || 'N/A',
            cnae: data.mainActivity?.id || 'N/A',
            colaboradores: data.company?.size?.quantity || 0,
            porte: data.company?.size?.text || 'Não informado',
            estado: data.address?.state || 'N/A',
            cidade: data.address?.city || 'N/A',
            bairro: data.address?.district || 'N/A',
            endereco: `${data.address?.street || ''} ${data.address?.number || ''}, ${data.address?.district || ''}`.trim(),
            cep: data.address?.zip || 'N/A',
            status: data.status?.text || 'N/A',
            zona: zone,
            dataAbertura: data.founded || 'N/A',
            naturezaJuridica: data.company?.nature?.text || 'N/A'
        };
        
        // Salvar no cache
        setCache(cacheKey, companyData);
        
        res.json(companyData);
        
    } catch (error) {
        console.error('Erro ao buscar empresa:', error.message);
        
        if (error.response?.status === 404) {
            return res.status(404).json({ error: 'Empresa não encontrada' });
        }
        
        if (error.response?.status === 429) {
            return res.status(429).json({ error: 'Limite de requisições excedido. Tente novamente mais tarde.' });
        }
        
        res.status(500).json({ 
            error: 'Erro ao buscar dados da empresa',
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

app.post('/api/search-free', async (req, res) => {
    try {
        const { query, estado, zona, ramo, minColaboradores, maxColaboradores, limit } = req.body || {};
        const qParts = [];
        if (ramo) qParts.push(ramo);
        if (estado && estado !== 'indiferente') qParts.push(estado);
        if (zona && zona !== 'indiferente') {
            if (zona === 'capital' && estado && capitalByState[estado]) {
                qParts.push(capitalByState[estado]);
            } else if (zona !== 'interior') {
                qParts.push(zona);
            }
        }
        qParts.push('CNPJ');
        const finalQuery = (query && query.trim().length > 0) ? query : qParts.join(' ');
        let cnpjs = (await discoverCNPJsDuckDuckGo(finalQuery, Math.min(parseInt(limit || 10), 30)));
        if (!cnpjs || cnpjs.length === 0) {
            cnpjs = await discoverCNPJsMulti({ estado, zona, ramo }, Math.min(Math.max(parseInt(limit || 10), 10), 40));
        }
        cnpjs = cnpjs.slice(0, Math.min(parseInt(limit || 10), 20));
        const results = [];
        for (const cnpj of cnpjs) {
            try {
                const r = await axios.get(`https://minhareceita.org/${cnpj}`, { timeout: 12000 });
                const d = r.data || {};
                const data = {
                    taxId: cnpj,
                    alias: d.nome_fantasia || d.razao_social,
                    company: {
                        name: d.razao_social || d.nome_fantasia || 'N/A',
                        size: { text: d.descricao_porte || 'Não informado', quantity: 0 }
                    },
                    address: {
                        state: d.uf || 'N/A',
                        city: d.municipio || 'N/A',
                        district: d.bairro || 'N/A',
                        street: d.logradouro || '',
                        number: d.numero || '',
                        zip: d.cep || ''
                    },
                    status: { text: d.descricao_situacao_cadastral || 'N/A' },
                    mainActivity: { id: d.cnae_fiscal, text: d.cnae_fiscal_descricao || 'N/A' },
                    emails: d.email ? [{ address: d.email }] : [],
                    phones: d.telefone ? [{ number: d.telefone }] : []
                };
                const zone = detectZoneFromAddress(
                    data.address?.street || '',
                    data.address?.district || '',
                    data.address?.city || ''
                );
                const companyData = {
                    cnpj,
                    nome: data.company?.name || data.alias || 'N/A',
                    email: data.emails?.[0]?.address || 'Não disponível',
                    telefone: data.phones?.[0]?.number || 'Não disponível',
                    site: data.company?.members?.[0]?.person?.links?.website || 'Não disponível',
                    setor: data.mainActivity?.text || data.activities?.[0]?.text || 'N/A',
                    cnae: data.mainActivity?.id || data.activities?.[0]?.id || 'N/A',
                    colaboradores: data.company?.size?.quantity || 0,
                    porte: data.company?.size?.text || 'Não informado',
                    estado: data.address?.state || 'N/A',
                    cidade: data.address?.city || 'N/A',
                    bairro: data.address?.district || 'N/A',
                    endereco: `${data.address?.street || ''} ${data.address?.number || ''}, ${data.address?.district || ''}`.trim(),
                    status: data.status?.text || 'N/A',
                    zona: zone
                };
                if (!filterCompany(companyData, { estado, zona, ramo, minColaboradores, maxColaboradores })) {
                    continue;
                }
                results.push(companyData);
                await new Promise(r => setTimeout(r, 150));
            } catch (_) {}
        }
        const ranked = rankResults(finalQuery, estado, results);
        res.json({ success: true, total: ranked.length, results: ranked, source: 'duckduckgo+minhareceita' });
    } catch (error) {
        const status = error.response?.status || 500;
        let message = 'Erro ao realizar busca';
        if (status === 429) message = 'Limite de requisições excedido. Aguarde e tente novamente';
        res.status(status).json({
            error: message,
            details: process.env.NODE_ENV === 'development'
                ? (error.response?.data?.error?.message || error.response?.data?.message || error.message)
                : undefined
        });
    }
});

app.post('/api/search-smart', async (req, res) => {
    try {
        const { estado, zona, ramo, minColaboradores, maxColaboradores, limit } = req.body || {};
        const maxResults = Math.min(parseInt(limit || 20), 50);
        if (cnpjaClient) {
            const baseCriteria = { limit: Math.min(maxResults * 4, 100) };
            if (estado && estado !== 'indiferente') {
                baseCriteria['address.state.in'] = [estado];
                if (zona === 'capital' && capitalByState[estado]) {
                    baseCriteria['address.city.in'] = [capitalByState[estado]];
                }
            }
            const results = [];
            const candidates = [];
            if (ramo && ramo.trim()) {
                const r = norm(ramo.trim());
                const syns = ramoSynonyms[r] || [];
                for (const k of [ramo.trim(), ...syns]) {
                    if (k && !candidates.includes(k)) candidates.push(k);
                }
            }
            const searchOnce = async (criteria) => {
                for await (const page of cnpjaClient.office.search(criteria)) {
                    for (const data of page) {
                        const zone = detectZoneFromAddress(
                            data.address?.street || '',
                            data.address?.district || '',
                            data.address?.city || ''
                        );
                        const companyData = {
                            cnpj: data.taxId || data.cnpj,
                            nome: data.company?.name || data.alias || 'N/A',
                            email: data.emails?.[0]?.address || 'Não disponível',
                            telefone: data.phones?.[0]?.number || 'Não disponível',
                            site: data.company?.members?.[0]?.person?.links?.website || 'Não disponível',
                            setor: data.mainActivity?.text || data.activities?.[0]?.text || 'N/A',
                            cnae: data.mainActivity?.id || data.activities?.[0]?.id || 'N/A',
                            colaboradores: data.company?.size?.quantity || 0,
                            estado: data.address?.state || 'N/A',
                            cidade: data.address?.city || 'N/A',
                            bairro: data.address?.district || 'N/A',
                            endereco: `${data.address?.street || ''} ${data.address?.number || ''}, ${data.address?.district || ''}`.trim(),
                            status: data.status?.text || 'N/A',
                            zona: zone
                        };
                        if (!filterCompany(companyData, { estado, zona, ramo, minColaboradores, maxColaboradores })) {
                            continue;
                        }
                        results.push(companyData);
                        if (results.length >= maxResults) break;
                    }
                    if (results.length >= maxResults) break;
                }
            };
            await searchOnce({ ...baseCriteria });
            if (results.length < maxResults && candidates.length > 0) {
                for (const kw of candidates) {
                    if (results.length >= maxResults) break;
                    await searchOnce({ ...baseCriteria, 'names.in': [kw] });
                }
            }
            const ranked = rankResults(ramo || '', estado, results);
            return res.json({ success: true, total: ranked.length, results: ranked, source: 'cnpja' });
        }
        let cnpjs = await discoverCNPJsMulti({ estado, zona, ramo }, Math.min(maxResults * 2, 40));
        const results = [];
        for (const cnpj of cnpjs) {
            try {
                const r = await axios.get(`https://minhareceita.org/${cnpj}`, { timeout: 12000 });
                const d = r.data || {};
                const data = {
                    address: { state: d.uf || 'N/A', city: d.municipio || 'N/A', district: d.bairro || '', street: d.logradouro || '', number: d.numero || '' },
                    mainActivity: { id: d.cnae_fiscal, text: d.cnae_fiscal_descricao || 'N/A' },
                    emails: d.email ? [{ address: d.email }] : [],
                    phones: d.telefone ? [{ number: d.telefone }] : [],
                    status: { text: d.descricao_situacao_cadastral || 'N/A' },
                    company: { name: d.razao_social || d.nome_fantasia || 'N/A', size: { text: d.descricao_porte || 'Não informado', quantity: 0 } }
                };
                const zone = detectZoneFromAddress(
                    data.address?.street || '',
                    data.address?.district || '',
                    data.address?.city || ''
                );
                const companyData = {
                    cnpj,
                    nome: data.company?.name || 'N/A',
                    email: data.emails?.[0]?.address || 'Não disponível',
                    telefone: data.phones?.[0]?.number || 'Não disponível',
                    site: 'Não disponível',
                    setor: data.mainActivity?.text || 'N/A',
                    cnae: data.mainActivity?.id || 'N/A',
                    colaboradores: data.company?.size?.quantity || 0,
                    estado: data.address?.state || 'N/A',
                    cidade: data.address?.city || 'N/A',
                    bairro: data.address?.district || 'N/A',
                    endereco: `${data.address?.street || ''} ${data.address?.number || ''}, ${data.address?.district || ''}`.trim(),
                    status: data.status?.text || 'N/A',
                    zona: zone
                };
                if (!filterCompany(companyData, { estado, zona, ramo, minColaboradores, maxColaboradores })) continue;
                results.push(companyData);
                if (results.length >= maxResults) break;
            } catch (_) {}
            await new Promise(r => setTimeout(r, 120));
        }
        if (results.length === 0 && estado) {
            cnpjs = await discoverCNPJsMulti({ estado, zona: 'indiferente', ramo: '' }, Math.min(maxResults * 2, 40));
            for (const cnpj of cnpjs) {
                try {
                    const r = await axios.get(`https://minhareceita.org/${cnpj}`, { timeout: 12000 });
                    const d = r.data || {};
                    const data = {
                        address: { state: d.uf || 'N/A', city: d.municipio || 'N/A', district: d.bairro || '', street: d.logradouro || '', number: d.numero || '' },
                        mainActivity: { id: d.cnae_fiscal, text: d.cnae_fiscal_descricao || 'N/A' },
                        emails: d.email ? [{ address: d.email }] : [],
                        phones: d.telefone ? [{ number: d.telefone }] : [],
                        status: { text: d.descricao_situacao_cadastral || 'N/A' },
                        company: { name: d.razao_social || d.nome_fantasia || 'N/A', size: { text: d.descricao_porte || 'Não informado', quantity: 0 } }
                    };
                    const zone = detectZoneFromAddress(
                        data.address?.street || '',
                        data.address?.district || '',
                        data.address?.city || ''
                    );
                    const companyData = {
                        cnpj,
                        nome: data.company?.name || 'N/A',
                        email: data.emails?.[0]?.address || 'Não disponível',
                        telefone: data.phones?.[0]?.number || 'Não disponível',
                        site: 'Não disponível',
                        setor: data.mainActivity?.text || 'N/A',
                        cnae: data.mainActivity?.id || 'N/A',
                        colaboradores: data.company?.size?.quantity || 0,
                        estado: data.address?.state || 'N/A',
                        cidade: data.address?.city || 'N/A',
                        bairro: data.address?.district || 'N/A',
                        endereco: `${data.address?.street || ''} ${data.address?.number || ''}, ${data.address?.district || ''}`.trim(),
                        status: data.status?.text || 'N/A',
                        zona: zone
                    };
                    if (!filterCompany(companyData, { estado, zona: 'indiferente', ramo: '', minColaboradores, maxColaboradores })) continue;
                    results.push(companyData);
                    if (results.length >= maxResults) break;
                } catch (_) {}
                await new Promise(r => setTimeout(r, 120));
            }
        }
        const ranked = rankResults(ramo || '', estado, results);
        res.json({ success: true, total: ranked.length, results: ranked, source: 'duckduckgo+minhareceita' });
    } catch (error) {
        const status = error.response?.status || 500;
        let message = 'Erro ao realizar busca';
        if (status === 401 || status === 403) {
            message = 'Chave da API inválida ou ausente';
        } else if (status === 429) {
            message = 'Limite de requisições excedido. Aguarde e tente novamente';
        }
        res.status(status).json({
            error: message,
            details: process.env.NODE_ENV === 'development'
                ? (error.response?.data?.message || error.message)
                : undefined
        });
    }
});

// Função auxiliar para filtrar empresa
function filterCompany(company, filters) {
    const { estado, zona, ramo, minColaboradores, maxColaboradores } = filters;
    
    // Filtro estado
    if (estado && estado !== 'indiferente' && company.estado !== estado) {
        return false;
    }
    
    // Filtro zona
    if (zona && zona !== 'indiferente') {
        if (zona === 'capital') {
            if (!isCapitalCity(company.cidade, estado)) return false;
        } else if (zona === 'interior') {
            if (isCapitalCity(company.cidade, estado)) return false;
        } else if (['norte', 'sul', 'leste', 'oeste', 'centro'].includes(zona)) {
            if (company.zona !== zona) return false;
        }
    }
    
    // Filtro colaboradores
    const numColabs = parseInt(company.colaboradores) || 0;
    const minColab = parseInt(minColaboradores) || 0;
    const maxColab = parseInt(maxColaboradores) || 999999;
    
    if (numColabs < minColab || numColabs > maxColab) {
        return false;
    }
    
    // Filtro ramo
    if (ramo) {
        const setorN = norm(company.setor || '');
        const ramoN = norm(ramo);
        const keys = new Set([ramoN, ...((ramoSynonyms[ramoN] || []).map(norm))]);
        let ok = false;
        // Se não há setor informado, não bloqueia pelo ramo
        if (!setorN || setorN === 'n/a') return true;
        for (const k of keys) {
            if (k && setorN.includes(k)) { ok = true; break; }
        }
        if (!ok) return false;
    }
    
    return true;
}


// ============================================
// INICIAR SERVIDOR
// ============================================

app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════╗
║   🚀 Servidor Backend Iniciado!       ║
╠════════════════════════════════════════╣
║   Porta: ${PORT}                        
║   Ambiente: ${process.env.NODE_ENV || 'development'}       
║   CORS: ${process.env.CORS_ORIGIN || '*'}              
╚════════════════════════════════════════╝
    `);
});

// Tratamento de erros não capturados
process.on('unhandledRejection', (error) => {
    console.error('Erro não tratado:', error);
});

module.exports = app;
