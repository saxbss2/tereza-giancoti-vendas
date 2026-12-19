/* Armazenamento do site (imóveis, perfumes, agenda, leads, pedidos, métricas).
   Hoje fica no navegador (localStorage). Para dados compartilhados entre
   dispositivos, troque as funções deste arquivo por chamadas a um backend. */
(function () {
  'use strict';

  const KEY = 'tg_site_v1';
  const cfg = window.TG_CONFIG;
  let LS = null;
  try {
    LS = window.localStorage;
    LS.setItem('__tg_test', '1');
    LS.removeItem('__tg_test');
  } catch (e) { LS = null; }

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const EXEMPLO_IMOVEIS = [
    { id: 'ex-1', exemplo: true, status: 'ativo', titulo: 'Apartamento 2 quartos com varanda', bairro: 'Centro', cidade: 'Betim', valor: 285000, area: 62, quartos: 2, vagas: 1, foto: '', descricao: 'Imóvel de exemplo. Substitua pelos dados reais no painel.' },
    { id: 'ex-2', exemplo: true, status: 'ativo', titulo: 'Casa 3 quartos com quintal', bairro: 'Jardim Alterosa', cidade: 'Betim', valor: 520000, area: 140, quartos: 3, vagas: 2, foto: '', descricao: 'Imóvel de exemplo. Substitua pelos dados reais no painel.' },
    { id: 'ex-3', exemplo: true, status: 'ativo', titulo: 'Apartamento 3 quartos, sol da manhã', bairro: 'Petrovale', cidade: 'Betim', valor: 410000, area: 84, quartos: 3, vagas: 1, foto: '', descricao: 'Imóvel de exemplo. Substitua pelos dados reais no painel.' }
  ];

  const EXEMPLO_PERFUMES = [
    { id: 'pf-1', exemplo: true, status: 'ativo', nome: 'Perfume Exemplo Amadeirado', marca: 'Marca Exemplo', familia: 'Amadeirado', genero: 'Masculino', concentracao: 'Eau de Parfum', notas: 'Bergamota, cedro, âmbar', descricao: 'Produto de exemplo. Substitua pelos dados reais.', preco: 189.9, volumeMl: 100, estoque: 12, foto: '' },
    { id: 'pf-2', exemplo: true, status: 'ativo', nome: 'Perfume Exemplo Floral', marca: 'Marca Exemplo', familia: 'Floral', genero: 'Feminino', concentracao: 'Eau de Toilette', notas: 'Pera, rosa, baunilha', descricao: 'Produto de exemplo. Substitua pelos dados reais.', preco: 149.9, volumeMl: 75, estoque: 2, foto: '' }
  ];

  function novoEstado() {
    return {
      imoveis: cfg.DADOS_EXEMPLO ? EXEMPLO_IMOVEIS.map(x => ({ ...x })) : [],
      perfumes: cfg.DADOS_EXEMPLO ? EXEMPLO_PERFUMES.map(x => ({ ...x })) : [],
      agenda: {},        // { 'AAAA-MM-DD': 'disponivel' | 'indisponivel' }
      leads: [],         // agendamentos
      pedidos: [],       // compras de perfumes
      eventos: [],       // contatos e ações para métricas
      leadsVistos: 0     // quantos leads o painel já mostrou
    };
  }

  let estado = null;

  function carregar() {
    try {
      const bruto = LS && LS.getItem(KEY);
      estado = bruto ? Object.assign(novoEstado(), JSON.parse(bruto)) : novoEstado();
      // perfumes de exemplo salvos antes das etiquetas: completa marca, cheiro etc.
      estado.perfumes.forEach(p => {
        const ex = p.exemplo && EXEMPLO_PERFUMES.find(x => x.id === p.id);
        if (ex) Object.keys(ex).forEach(k => { if (p[k] === undefined) p[k] = ex[k]; });
      });
    } catch (e) {
      estado = novoEstado();
    }
    return estado;
  }

  function salvar() {
    if (!LS) return;
    try { LS.setItem(KEY, JSON.stringify(estado)); }
    catch (e) { console.warn('Não foi possível salvar os dados neste navegador.'); }
  }

  if (!estado) carregar();

  /* ---------- Datas ---------- */
  function chaveData(d) {
    const dt = d instanceof Date ? d : new Date(d);
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const dia = String(dt.getDate()).padStart(2, '0');
    return `${dt.getFullYear()}-${m}-${dia}`;
  }
  function dataDeChave(k) {
    const [a, m, d] = k.split('-').map(Number);
    return new Date(a, m - 1, d);
  }
  function hojeChave() { return chaveData(new Date()); }

  function statusDia(k) {
    if (k < hojeChave()) return 'passado';
    const manual = estado.agenda[k];
    if (manual) return manual;
    return cfg.diasPadrao.includes(dataDeChave(k).getDay()) ? 'disponivel' : 'indisponivel';
  }

  function definirDia(k, status) {
    if (!status) delete estado.agenda[k];
    else estado.agenda[k] = status;
    salvar();
  }

  /* ---------- Imóveis ---------- */
  function imoveis(apenasAtivos) {
    return apenasAtivos ? estado.imoveis.filter(i => i.status === 'ativo') : estado.imoveis.slice();
  }
  function salvarImovel(dados) {
    if (dados.id) {
      const i = estado.imoveis.findIndex(x => x.id === dados.id);
      if (i >= 0) estado.imoveis[i] = { ...estado.imoveis[i], ...dados, exemplo: false };
    } else {
      estado.imoveis.push({ ...dados, id: uid(), status: dados.status || 'ativo', exemplo: false });
    }
    salvar();
  }
  function removerImovel(id) { estado.imoveis = estado.imoveis.filter(i => i.id !== id); salvar(); }

  /* ---------- Perfumes ---------- */
  function perfumes(apenasAtivos) {
    return apenasAtivos ? estado.perfumes.filter(p => p.status === 'ativo') : estado.perfumes.slice();
  }
  function salvarPerfume(dados) {
    if (dados.id) {
      const i = estado.perfumes.findIndex(x => x.id === dados.id);
      if (i >= 0) estado.perfumes[i] = { ...estado.perfumes[i], ...dados, exemplo: false };
    } else {
      estado.perfumes.push({ ...dados, id: uid(), status: dados.status || 'ativo', exemplo: false });
    }
    salvar();
  }
  function removerPerfume(id) { estado.perfumes = estado.perfumes.filter(p => p.id !== id); salvar(); }

  /* ---------- Agendamentos ---------- */
  function novoLead(dados) {
    const lead = { id: uid(), criadoEm: new Date().toISOString(), ...dados };
    estado.leads.push(lead);
    registrarEvento('agendamento');
    salvar();
    return lead;
  }

  /* ---------- Pedidos ---------- */
  function novoPedido(dados) {
    const p = estado.perfumes.find(x => x.id === dados.produtoId);
    if (!p || p.estoque < dados.quantidade) return { erro: 'Sem estoque suficiente agora.' };
    p.estoque -= dados.quantidade;
    const pedido = { id: uid(), criadoEm: new Date().toISOString(), status: 'aguardando', ...dados };
    estado.pedidos.push(pedido);
    registrarEvento('pedido');
    salvar();
    return { pedido };
  }
  function mudarStatusPedido(id, status) {
    const p = estado.pedidos.find(x => x.id === id);
    if (p) { p.status = status; salvar(); }
  }

  /* ---------- Eventos e métricas ---------- */
  function registrarEvento(tipo, canal) {
    estado.eventos.push({ tipo, canal: canal || null, ts: new Date().toISOString() });
    if (estado.eventos.length > 5000) estado.eventos = estado.eventos.slice(-5000);
    salvar();
  }

  function metricas(dias) {
    const labels = [];
    const indices = {};
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    for (let i = dias - 1; i >= 0; i--) {
      const d = new Date(hoje);
      d.setDate(hoje.getDate() - i);
      const k = chaveData(d);
      indices[k] = labels.length;
      labels.push(d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
    }
    const serie = () => new Array(dias).fill(0);
    const agendamentos = serie(), pedidos = serie(), contatos = serie();
    const contar = (lista, alvo) => {
      lista.forEach(item => {
        const k = chaveData(item.ts || item.criadoEm);
        if (k in indices) alvo[indices[k]]++;
      });
    };
    contar(estado.eventos.filter(e => e.tipo === 'agendamento'), agendamentos);
    contar(estado.eventos.filter(e => e.tipo === 'pedido'), pedidos);
    contar(estado.eventos.filter(e => e.tipo === 'contato'), contatos);
    const soma = a => a.reduce((s, v) => s + v, 0);
    return {
      labels,
      agendamentos, pedidos, contatos,
      totais: { agendamentos: soma(agendamentos), pedidos: soma(pedidos), contatos: soma(contatos) }
    };
  }

  function leadsNovos() { return Math.max(0, estado.leads.length - estado.leadsVistos); }
  function marcarLeadsVistos() { estado.leadsVistos = estado.leads.length; salvar(); }

  window.TGStore = {
    carregar, salvar, chaveData, dataDeChave, hojeChave, statusDia, definirDia,
    imoveis, salvarImovel, removerImovel,
    perfumes, salvarPerfume, removerPerfume,
    OPCOES_PERFUME: {
      familia: ['Amadeirado', 'Floral', 'Cítrico', 'Oriental', 'Frutado', 'Fresco', 'Aquático', 'Gourmand', 'Aromático', 'Especiado', 'Chipre', 'Fougère'],
      genero: ['Feminino', 'Masculino', 'Compartilhável'],
      concentracao: ['Parfum', 'Eau de Parfum', 'Eau de Toilette', 'Eau de Cologne', 'Body splash']
    },
    novoLead, novoPedido, mudarStatusPedido,
    registrarEvento, metricas, leadsNovos, marcarLeadsVistos,
    get estado() { return estado; },
    get leads() { return estado.leads; },
    get pedidos() { return estado.pedidos; }
  };
})();
