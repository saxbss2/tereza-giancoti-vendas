/* Configuração do site. Edite aqui os dados da corretora. */
window.TG_CONFIG = {
  nome: 'Tereza Giancoti',
  cidade: 'Betim – MG',
  creci: 'CRECI-MG 41464',

  // Os únicos canais oficiais da corretora
  instagram: {
    url: 'https://www.instagram.com/terezagiancoti/',
    exibir: '@terezagiancoti'
  },
  whatsapp: {
    numero: '553199972533',          // formato wa.me: país + DDD + número
    exibir: '+55 31 9997-2533'
  },

  // Backend Supabase (chave pública: segura no navegador; as regras de acesso ficam no banco)
  supabase: {
    url: 'https://boavofxwvjojsreqbuiw.supabase.co',
    chavePublica: 'sb_publishable_dBwi4pKuWOselXJWG5PHsQ_kPFec634'
  },

  // Dados de exemplo (imóveis e perfumes fictícios) para ver o layout.
  // Coloque false antes de publicar para começar com a lista vazia.
  DADOS_EXEMPLO: true,

  // Dias da semana liberados por padrão na agenda (0 = domingo ... 6 = sábado)
  diasPadrao: [1, 2, 3, 4, 5],

  // Meses que o cliente vê à frente no calendário
  mesesAdiante: 3,

  // Acesso ao painel /admin. A senha não fica em texto puro: é o hash SHA-256.
  // Para trocar: node -e "console.log(require('crypto').createHash('sha256').update('SUA_SENHA').digest('hex'))"
  admin: {
    usuario: 'tereza',
    senhaHash: '918d8d19f484b0bf903249a131ddbb50b100853f3228ece48e89e53886f108e9'
  }
};
