import { useState } from 'react';
import PropTypes from 'prop-types';
import { Search, Download, MapPin, Building2, Users, TrendingUp, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';

// ============================================
// CONFIGURAÇÃO DA API
// ============================================
const API_URL = 'http://localhost:3000/api';

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
function App() {
  // Estados
  const [formData, setFormData] = useState({
    estado: '',
    ramo: '',
    minColaboradores: '',
    maxColaboradores: ''
  });

  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showResults, setShowResults] = useState(false);
 

  // ============================================
  // HANDLERS
  // ============================================

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setShowResults(false);

    setLoading(true);

    try {
      const endpoint = `${API_URL}/search-smart`;
      const body = {
        query: [formData.ramo, formData.estado].filter(Boolean).join(' '),
        estado: formData.estado,
        ramo: formData.ramo,
        limit: 10
      };
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

      if (!response.ok) {
        let errorMessage = 'Erro na requisição';
        try {
          const errorData = await response.json();
          if (errorData) {
            if (errorData.error && errorData.details) {
              errorMessage = `${errorData.error} (${errorData.details})`;
            } else if (errorData.error) {
              errorMessage = errorData.error;
            } else if (errorData.details) {
              errorMessage = errorData.details;
            }
          }
        } catch (_) { errorMessage += ''; }
        throw new Error(errorMessage);
      }

      const data = await response.json();

      if (data.results && data.results.length > 0) {
        setLeads(data.results);
        setShowResults(true);
        setSuccess(`✓ ${data.results.length} lead(s) encontrado(s) via busca gratuita!`);
      } else {
        setError('Nenhuma empresa encontrada com os filtros especificados. Tente ajustar os critérios.');
      }
    } catch (err) {
      setError(`Erro ao buscar leads gratuitos: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    if (leads.length === 0) {
      alert('Não há dados para exportar');
      return;
    }

    const headers = ['Nome', 'CNPJ', 'Email', 'Telefone', 'Site', 'Setor', 'Colaboradores', 'Estado', 'Cidade', 'Bairro', 'Zona', 'Endereço', 'Status'];
    
    let csv = headers.join(',') + '\n';

    leads.forEach(lead => {
      const row = [
        `"${lead.nome}"`,
        `"${formatCNPJ(lead.cnpj)}"`,
        `"${lead.email}"`,
        `"${lead.telefone}"`,
        `"${lead.site}"`,
        `"${lead.setor}"`,
        `"${lead.colaboradores}"`,
        `"${lead.estado}"`,
        `"${lead.cidade}"`,
        `"${lead.bairro}"`,
        `"${lead.zona || 'N/A'}"`,
        `"${lead.endereco}"`,
        `"${lead.status}"`
      ];
      csv += row.join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `leads_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setSuccess('✓ Arquivo CSV exportado com sucesso!');
  };

  const formatCNPJ = (cnpj) => {
    return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  };

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 to-purple-900 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-t-3xl shadow-2xl p-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <TrendingUp className="w-12 h-12 text-purple-600" />
            <h1 className="text-4xl font-bold text-gray-800">Gerador de Leads Empresariais</h1>
          </div>
          <p className="text-lg text-gray-600">Encontre empresas qualificadas para seu negócio</p>
        </div>

        <div className="bg-white shadow-2xl rounded-b-3xl p-8">
          {/* Alertas */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
              <p className="text-green-700">{success}</p>
            </div>
          )}

          {/* Formulário */}
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Seção Localização */}
            <div>
              <div className="flex items-center gap-2 mb-4 pb-2 border-b-2 border-purple-600">
                <MapPin className="w-6 h-6 text-purple-600" />
                <h2 className="text-2xl font-bold text-purple-600">Localização</h2>
              </div>
              
              <div className="grid md:grid-cols-1 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Estado
                  </label>
                  <select
                    name="estado"
                    value={formData.estado}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent transition"
                  >
                    <option value="">Selecione...</option>
                    <option value="indiferente">Indiferente</option>
                    <option value="AC">Acre</option>
                    <option value="AL">Alagoas</option>
                    <option value="AP">Amapá</option>
                    <option value="AM">Amazonas</option>
                    <option value="BA">Bahia</option>
                    <option value="CE">Ceará</option>
                    <option value="DF">Distrito Federal</option>
                    <option value="ES">Espírito Santo</option>
                    <option value="GO">Goiás</option>
                    <option value="MA">Maranhão</option>
                    <option value="MT">Mato Grosso</option>
                    <option value="MS">Mato Grosso do Sul</option>
                    <option value="MG">Minas Gerais</option>
                    <option value="PA">Pará</option>
                    <option value="PB">Paraíba</option>
                    <option value="PR">Paraná</option>
                    <option value="PE">Pernambuco</option>
                    <option value="PI">Piauí</option>
                    <option value="RJ">Rio de Janeiro</option>
                    <option value="RN">Rio Grande do Norte</option>
                    <option value="RS">Rio Grande do Sul</option>
                    <option value="RO">Rondônia</option>
                    <option value="RR">Roraima</option>
                    <option value="SC">Santa Catarina</option>
                    <option value="SP">São Paulo</option>
                    <option value="SE">Sergipe</option>
                    <option value="TO">Tocantins</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Seção Informações da Empresa */}
            <div>
              <div className="flex items-center gap-2 mb-4 pb-2 border-b-2 border-purple-600">
                <Building2 className="w-6 h-6 text-purple-600" />
                <h2 className="text-2xl font-bold text-purple-600">Informações da Empresa</h2>
              </div>

              <div className="space-y-6">
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Ramo de Atividade (CNAE ou palavra-chave)
                  </label>
                  <input
                    type="text"
                    name="ramo"
                    value={formData.ramo}
                    onChange={handleInputChange}
                    placeholder="Ex: Restaurantes, Tecnologia, Construção..."
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent transition"
                  />
                  <p className="text-sm text-gray-500 mt-1">Digite palavras-chave relacionadas ao setor</p>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Mínimo de Colaboradores
                    </label>
                    <div className="relative">
                      <Users className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                      <input
                        type="number"
                        name="minColaboradores"
                        value={formData.minColaboradores}
                        onChange={handleInputChange}
                        placeholder="Ex: 10"
                        min="0"
                        className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Máximo de Colaboradores
                    </label>
                    <div className="relative">
                      <Users className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                      <input
                        type="number"
                        name="maxColaboradores"
                        value={formData.maxColaboradores}
                        onChange={handleInputChange}
                        placeholder="Ex: 100"
                        min="0"
                        className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent transition"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Botão de Busca */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white py-4 px-6 rounded-lg font-semibold text-lg flex items-center justify-center gap-2 hover:from-purple-700 hover:to-purple-900 transform hover:-translate-y-0.5 transition-all shadow-lg disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Buscando...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  Buscar Leads
                </>
              )}
            </button>
          </form>

          {/* Loading */}
          {loading && (
            <div className="mt-8 text-center py-12">
              <Loader2 className="w-12 h-12 text-purple-600 animate-spin mx-auto mb-4" />
              <p className="text-gray-600 text-lg">Buscando empresas nos nossos bancos de dados...</p>
              <p className="text-gray-500 text-sm mt-2">Isso pode levar alguns segundos</p>
            </div>
          )}

          {/* Resultados */}
          {showResults && leads.length > 0 && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-800">
                  📊 Resultados (<span className="text-purple-600">{leads.length}</span> leads encontrados)
                </h2>
                <button
                  onClick={exportToCSV}
                  className="bg-gradient-to-r from-green-500 to-green-600 text-white py-2 px-6 rounded-lg font-semibold flex items-center gap-2 hover:from-green-600 hover:to-green-700 transition-all shadow-md"
                >
                  <Download className="w-5 h-5" />
                  Exportar CSV
                </button>
              </div>

              <div className="space-y-4">
                {leads.map((lead, index) => (
                  <LeadCard key={index} lead={lead} formatCNPJ={formatCNPJ} />
                ))}
              </div>
            </div>
          )}

          {/* Sem Resultados */}
          {!loading && showResults && leads.length === 0 && (
            <div className="mt-8 text-center py-12">
              <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">😕 Nenhum resultado encontrado</h3>
              <p className="text-gray-500">Tente ajustar os filtros de busca</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE DE CARD DE LEAD
// ============================================
function LeadCard({ lead, formatCNPJ }) {
  const getZonaBadgeColor = (zona) => {
    const colors = {
      norte: 'bg-blue-500',
      sul: 'bg-green-500',
      leste: 'bg-yellow-500',
      oeste: 'bg-orange-500',
      centro: 'bg-purple-500',
      capital: 'bg-pink-500',
      interior: 'bg-gray-600'
    };
    return colors[zona] || 'bg-gray-500';
  };

  return (
    <div className="bg-gray-50 border-l-4 border-purple-600 rounded-lg p-6 shadow-md hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-xl font-bold text-gray-800">{lead.nome}</h3>
        {lead.zona && (
          <span className={`${getZonaBadgeColor(lead.zona)} text-white text-xs font-semibold px-3 py-1 rounded-full`}>
            Zona {lead.zona.charAt(0).toUpperCase() + lead.zona.slice(1)}
          </span>
        )}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        <InfoItem label="CNPJ" value={formatCNPJ(lead.cnpj)} />
        <InfoItem label="Email" value={lead.email} />
        <InfoItem label="Telefone" value={lead.telefone} />
        <InfoItem label="Site" value={lead.site} link={lead.site !== 'Não disponível'} />
        <InfoItem label="Setor" value={lead.setor} />
        <InfoItem label="Colaboradores" value={lead.colaboradores} />
        <InfoItem label="Localização" value={`${lead.cidade} - ${lead.estado}`} />
        <InfoItem label="Bairro" value={lead.bairro} />
        <InfoItem label="Endereço" value={lead.endereco} fullWidth />
        <InfoItem label="Status" value={lead.status} />
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE DE ITEM DE INFORMAÇÃO
// ============================================
function InfoItem({ label, value, link, fullWidth }) {
  return (
    <div className={fullWidth ? 'col-span-full' : ''}>
      <p className="text-xs font-semibold text-gray-500 mb-1">{label}</p>
      {link && value !== 'Não disponível' ? (
        <a 
          href={value.startsWith('http') ? value : `https://${value}`} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-purple-600 hover:text-purple-800 hover:underline font-medium"
        >
          {value}
        </a>
      ) : (
        <p className="text-gray-800 font-medium">{value}</p>
      )}
    </div>
  );
}

export default App;

LeadCard.propTypes = {
  lead: PropTypes.shape({
    nome: PropTypes.string.isRequired,
    cnpj: PropTypes.string.isRequired,
    email: PropTypes.string.isRequired,
    telefone: PropTypes.string.isRequired,
    site: PropTypes.string.isRequired,
    setor: PropTypes.string.isRequired,
    colaboradores: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    estado: PropTypes.string.isRequired,
    cidade: PropTypes.string.isRequired,
    bairro: PropTypes.string.isRequired,
    endereco: PropTypes.string.isRequired,
    status: PropTypes.string.isRequired,
    zona: PropTypes.string
  }).isRequired,
  formatCNPJ: PropTypes.func.isRequired
};

InfoItem.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  link: PropTypes.bool,
  fullWidth: PropTypes.bool
};
