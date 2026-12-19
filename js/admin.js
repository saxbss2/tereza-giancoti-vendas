/* Painel administrativo: login, imóveis, perfumes, agenda, agendamentos, pedidos e dashboard. */
(function () {
  'use strict';

  const cfg = window.TG_CONFIG;
  const TG = window.TGStore;
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const SESSAO = 'tg_adm_ok';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const PAGAMENTOS = { pix: 'PIX', credito: 'Cartão de crédito', debito: 'Cartão de débito', boleto: 'Boleto bancário' };
  const STATUS_PEDIDO = { aguardando: 'Aguardando pagamento', pago: 'Pago', cancelado: 'Cancelado' };

  let vista = 'painel';
  let tipoGrafico = 'linha';
  let diaSelecionado = null;
  let mesAgenda = new Date();
  let editandoImovel = null;

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  const dataHora = iso => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const dataDia = chave => { const [a, m, d] = chave.split('-'); return `${d}/${m}/${a}`; }
  const mascaraTel = t => {
    const d = String(t || '').replace(/\D/g, '');
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return t || '';
  };

  /* ---------- Login ---------- */
  async function sha256Hex(texto) {
    if (!window.crypto || !crypto.subtle) throw new Error('sem-crypto');
    const bytes = new TextEncoder().encode(texto);
    const buf = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function entrar() {
    sessionStorage.setItem(SESSAO, '1');
    $('#adm-login').hidden = true;
    $('#adm-app').hidden = false;
    mostrarVista('painel');
  }

  function sair() {
    sessionStorage.removeItem(SESSAO);
    location.reload();
  }

  function ligarLogin() {
    $('#login-form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const usuario = $('#login-usuario').value.trim();
      const senha = $('#login-senha').value;
      const erro = $('#login-erro');
      erro.textContent = '';
      if (!usuario || !senha) { erro.textContent = 'Preencha usuário e senha.'; return; }
      $('#login-enviar').disabled = true;
      try {
        const hash = await sha256Hex(senha);
        if (usuario === cfg.admin.usuario && hash === cfg.admin.senhaHash) {
          entrar();
        } else {
          erro.textContent = 'Usuário ou senha não conferem. Tente de novo.';
          $('#login-senha').value = '';
          $('#login-senha').focus();
        }
      } catch (e) {
        erro.textContent = 'Abra o painel pelo endereço do site (https) para entrar.';
      } finally {
        $('#login-enviar').disabled = false;
      }
    });
  }

  /* ---------- Navegação ---------- */
  function mostrarVista(nome) {
    vista = nome;
    $$('section[data-view]').forEach(s => { s.hidden = s.dataset.view !== nome; });
    $$('.adm-side .tab[data-tab]').forEach(b => {
      if (b.dataset.tab === nome) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    renderVista();
    window.scrollTo({ top: 0 });
  }

  function renderVista() {
    if (vista === 'painel') renderPainel();
    if (vista === 'imoveis') renderImoveisAdm();
    if (vista === 'perfumes') renderPerfumesAdm();
    if (vista === 'agenda') renderAgenda();
    if (vista === 'leads') renderLeads();
    if (vista === 'pedidos') renderPedidos();
    atualizarBadges();
  }

  function atualizarBadges() {
    const n = TG.leadsNovos();
    const b = $('#badge-leads');
    b.textContent = n;
    b.hidden = n === 0;
  }

  /* ---------- Painel ---------- */
  function renderPainel() {
    const dias = Number($('#adm-periodo').value);
    const m = TG.metricas(dias);
    $('#kpi-agend').textContent = m.totais.agendamentos;
    $('#kpi-ped').textContent = m.totais.pedidos;
    $('#kpi-cont').textContent = m.totais.contatos;
    $('#kpi-imoveis').textContent = TG.imoveis(true).length;
    window.desenharGrafico($('#grafico'), {
      tipo: tipoGrafico,
      labels: m.labels,
      series: [
        { nome: 'Agendamentos', cor: '#4a3826', valores: m.agendamentos },
        { nome: 'Pedidos', cor: '#b8915a', valores: m.pedidos },
        { nome: 'Contatos', cor: '#5f8293', valores: m.contatos }
      ]
    });
  }

  function ligarPainel() {
    $('#adm-periodo').addEventListener('change', renderPainel);
    $$('.seg button[data-tipo]').forEach(b => {
      b.addEventListener('click', () => {
        tipoGrafico = b.dataset.tipo;
        $$('.seg button[data-tipo]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        renderPainel();
      });
    });
  }

  /* ---------- Imóveis ---------- */
  function renderImoveisAdm() {
    const lista = TG.imoveis(false);
    $('#lista-imoveis-adm').innerHTML = lista.length ? lista.map(i => `
      <div class="row">
        <div>
          <p class="r-title">${esc(i.titulo)} ${i.exemplo ? '<span class="badge-ex badge" style="position:static;font-size:.7rem">Exemplo</span>' : ''}</p>
          <p class="r-sub">${esc(i.bairro)}, ${esc(i.cidade)} · ${BRL.format(i.valor)} · ${i.quartos} quarto(s) · ${i.vagas} vaga(s)${i.area ? ` · ${i.area} m²` : ''}</p>
          <span class="pill ${i.status === 'ativo' ? 'ok' : 'off'}">${i.status === 'ativo' ? 'Ativo no site' : 'Pausado'}</span>
        </div>
        <div class="r-actions">
          <button class="btn btn-ghost btn-sm" data-editar-imovel="${esc(i.id)}">Editar</button>
          <button class="btn btn-ghost btn-sm" data-pausar-imovel="${esc(i.id)}">${i.status === 'ativo' ? 'Pausar' : 'Ativar'}</button>
          <button class="btn btn-danger btn-sm" data-remover-imovel="${esc(i.id)}">Remover</button>
        </div>
      </div>`).join('') : `<div class="empty-state"><h3>Nenhum imóvel cadastrado</h3><p>Cadastre o primeiro para aparecer no site.</p><button class="btn" data-novo="imovel">Novo imóvel</button></div>`;
  }

  function abrirFormImovel(i) {
    editandoImovel = i || null;
    $('#dlg-imovel-titulo').textContent = i ? 'Editar imóvel' : 'Novo imóvel';
    $('#imovel-id').value = i ? i.id : '';
    $('#imovel-titulo').value = i ? i.titulo : '';
    $('#imovel-bairro').value = i ? i.bairro : '';
    $('#imovel-cidade').value = i ? i.cidade : 'Betim';
    $('#imovel-valor').value = i ? i.valor : '';
    $('#imovel-area').value = i ? i.area : '';
    $('#imovel-quartos').value = i ? i.quartos : 1;
    $('#imovel-vagas').value = i ? i.vagas : 0;
    $('#imovel-status').value = i ? i.status : 'ativo';
    $('#imovel-foto').value = i ? (i.foto || '') : '';
    $('#imovel-desc').value = i ? (i.descricao || '') : '';
    limparErros('form-imovel');
    $('#dlg-imovel').showModal();
    $('#imovel-titulo').focus();
  }

  function salvarImovel(ev) {
    ev.preventDefault();
    const dados = {
      id: $('#imovel-id').value || undefined,
      titulo: $('#imovel-titulo').value.trim(),
      bairro: $('#imovel-bairro').value.trim(),
      cidade: $('#imovel-cidade').value.trim() || 'Betim',
      valor: Number($('#imovel-valor').value),
      area: Number($('#imovel-area').value) || 0,
      quartos: Math.max(0, Number($('#imovel-quartos').value) || 0),
      vagas: Math.max(0, Number($('#imovel-vagas').value) || 0),
      status: $('#imovel-status').value,
      foto: $('#imovel-foto').value.trim(),
      descricao: $('#imovel-desc').value.trim()
    };
    const erros = {
      'imovel-titulo': dados.titulo.length < 3 ? 'Dê um título com pelo menos 3 letras.' : '',
      'imovel-bairro': dados.bairro ? '' : 'Informe o bairro.',
      'imovel-valor': dados.valor > 0 ? '' : 'Informe um valor maior que zero.',
      'imovel-foto': !dados.foto || /^https:\/\//.test(dados.foto) ? '' : 'Use um link que comece com https://'
    };
    if (aplicarErros('form-imovel', erros)) return;
    TG.salvarImovel(dados);
    $('#dlg-imovel').close();
    toast('Imóvel salvo.');
    renderImoveisAdm();
    renderPainel();
  }

  /* ---------- Perfumes ---------- */
  function renderPerfumesAdm() {
    const lista = TG.perfumes(false);
    $('#lista-perfumes-adm').innerHTML = lista.length ? lista.map(p => `
      <div class="row">
        <div>
          <p class="r-title">${esc(p.nome)} ${p.exemplo ? '<span class="badge-ex badge" style="position:static;font-size:.7rem">Exemplo</span>' : ''}</p>
          <p class="r-sub">${[p.marca, p.familia, p.genero].filter(Boolean).map(esc).join(' · ')}${p.marca || p.familia || p.genero ? '<br>' : ''}${BRL.format(p.preco)} · ${esc(p.volumeMl)} ml · ${p.estoque} em estoque</p>
          <span class="pill ${p.status === 'ativo' ? 'ok' : 'off'}">${p.status === 'ativo' ? 'Ativo na loja' : 'Pausado'}</span>
        </div>
        <div class="r-actions">
          <button class="btn btn-ghost btn-sm" data-editar-perfume="${esc(p.id)}">Editar</button>
          <button class="btn btn-ghost btn-sm" data-pausar-perfume="${esc(p.id)}">${p.status === 'ativo' ? 'Pausar' : 'Ativar'}</button>
          <button class="btn btn-danger btn-sm" data-remover-perfume="${esc(p.id)}">Remover</button>
        </div>
      </div>`).join('') : `<div class="empty-state"><h3>Nenhum perfume cadastrado</h3><p>Cadastre produtos, preços e estoque.</p><button class="btn" data-novo="perfume">Novo perfume</button></div>`;
  }

  function abrirFormPerfume(p) {
    $('#dlg-perfume-titulo').textContent = p ? 'Editar perfume' : 'Novo perfume';
    $('#perfume-id').value = p ? p.id : '';
    $('#perfume-nome').value = p ? p.nome : '';
    const opc = TG.OPCOES_PERFUME;
    [['familia', 'Não informar'], ['genero', 'Não informar'], ['concentracao', 'Não informar']].forEach(([campo, vazio]) => {
      const sel = $('#perfume-' + campo);
      const valores = opc[campo].slice();
      if (p && p[campo] && !valores.includes(p[campo])) valores.push(p[campo]);
      sel.innerHTML = `<option value="">${vazio}</option>` + valores.map(v => `<option>${esc(v)}</option>`).join('');
      sel.value = p ? (p[campo] || '') : '';
    });
    $('#perfume-marca').value = p ? (p.marca || '') : '';
    $('#perfume-notas').value = p ? (p.notas || '') : '';
    $('#perfume-preco').value = p ? p.preco : '';
    $('#perfume-volume').value = p ? p.volumeMl : '';
    $('#perfume-estoque').value = p ? p.estoque : 0;
    $('#perfume-status').value = p ? p.status : 'ativo';
    $('#perfume-foto').value = p ? (p.foto || '') : '';
    $('#perfume-desc').value = p ? (p.descricao || '') : '';
    limparErros('form-perfume');
    $('#dlg-perfume').showModal();
    $('#perfume-nome').focus();
  }

  function salvarPerfume(ev) {
    ev.preventDefault();
    const dados = {
      id: $('#perfume-id').value || undefined,
      nome: $('#perfume-nome').value.trim(),
      marca: $('#perfume-marca').value.trim(),
      familia: $('#perfume-familia').value,
      genero: $('#perfume-genero').value,
      concentracao: $('#perfume-concentracao').value,
      notas: $('#perfume-notas').value.trim(),
      preco: Number($('#perfume-preco').value),
      volumeMl: Number($('#perfume-volume').value) || 0,
      estoque: Math.max(0, Math.floor(Number($('#perfume-estoque').value) || 0)),
      status: $('#perfume-status').value,
      foto: $('#perfume-foto').value.trim(),
      descricao: $('#perfume-desc').value.trim()
    };
    const erros = {
      'perfume-nome': dados.nome.length < 3 ? 'Informe o nome do perfume.' : '',
      'perfume-preco': dados.preco > 0 ? '' : 'Informe um preço maior que zero.',
      'perfume-foto': !dados.foto || /^https:\/\//.test(dados.foto) ? '' : 'Use um link que comece com https://'
    };
    if (aplicarErros('form-perfume', erros)) return;
    TG.salvarPerfume(dados);
    $('#dlg-perfume').close();
    toast('Perfume salvo.');
    renderPerfumesAdm();
    renderPainel();
  }

  /* ---------- Validação de formulário ---------- */
  function aplicarErros(formId, erros) {
    let primeiro = null;
    Object.entries(erros).forEach(([id, msg]) => {
      const campo = document.getElementById(id);
      const span = document.querySelector(`#${formId} [data-erro-de="${id}"]`);
      if (span) span.textContent = msg;
      if (campo) campo.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg && !primeiro) primeiro = campo;
    });
    if (primeiro) primeiro.focus();
    return !!primeiro;
  }
  function limparErros(formId) {
    document.querySelectorAll(`#${formId} [data-erro-de]`).forEach(s => { s.textContent = ''; });
    document.querySelectorAll(`#${formId} [aria-invalid]`).forEach(c => c.setAttribute('aria-invalid', 'false'));
  }

  /* ---------- Agenda ---------- */
  function renderAgenda() {
    const hoje = new Date();
    const minimo = new Date(hoje.getFullYear(), hoje.getMonth() - 0, 1);
    window.renderCalendario($('#adm-cal'), {
      ano: mesAgenda.getFullYear(),
      mes: mesAgenda.getMonth(),
      statusDe: k => TG.statusDia(k),
      podeEscolher: status => status !== 'passado',
      selecionado: diaSelecionado,
      minimo,
      maximo: null,
      onNavegar(delta) {
        mesAgenda = new Date(mesAgenda.getFullYear(), mesAgenda.getMonth() + delta, 1);
        renderAgenda();
      },
      onEscolher(chave) {
        diaSelecionado = chave;
        renderAgenda();
      }
    });
    renderDiaInfo();
  }

  function renderDiaInfo() {
    const btnL = $('#dia-liberar'), btnB = $('#dia-bloquear'), btnP = $('#dia-padrao');
    const info = $('#dia-info');
    if (!diaSelecionado) {
      info.textContent = 'Escolha um dia no calendário.';
      [btnL, btnB, btnP].forEach(b => { b.disabled = true; });
      $('#dia-leads').innerHTML = '<p class="muted small" style="margin:0">Nenhum agendamento.</p>';
      return;
    }
    const status = TG.statusDia(diaSelecionado);
    const d = TG.dataDeChave(diaSelecionado);
    const semana = d.toLocaleDateString('pt-BR', { weekday: 'long' });
    const mes = d.toLocaleDateString('pt-BR', { month: 'long' });
    const nome = `${semana.charAt(0).toUpperCase() + semana.slice(1)}, ${d.getDate()} de ${mes}`;
    const manual = TG.estado.agenda[diaSelecionado];
    info.innerHTML = `<strong>${esc(nome)}</strong>
      <span class="pill ${status === 'disponivel' ? 'ok' : status === 'indisponivel' ? 'cancel' : 'off'}">${status === 'disponivel' ? 'Disponível para clientes' : status === 'indisponivel' ? 'Indisponível para clientes' : 'Já passou'}</span>
      <p class="muted small" style="margin:.5rem 0 0">${manual ? 'Ajustado manualmente.' : 'Segue o padrão da semana.'}</p>`;
    btnL.disabled = status === 'passado';
    btnB.disabled = status === 'passado';
    btnP.disabled = !manual;

    const dia = TG.leads.filter(l => l.data === diaSelecionado);
    $('#dia-leads').innerHTML = dia.length ? dia.map(l => `
      <div class="row" style="padding:.7rem .8rem">
        <div>
          <p class="r-title" style="font-size:.95rem">${esc(l.imovelTitulo)}</p>
          <p class="r-sub">${esc(l.email)} · ${esc(mascaraTel(l.telefone))}</p>
        </div>
      </div>`).join('') : '<p class="muted small" style="margin:0">Nenhum agendamento neste dia.</p>';
  }

  function ligarAgenda() {
    $('#dia-liberar').addEventListener('click', () => { if (diaSelecionado) { TG.definirDia(diaSelecionado, 'disponivel'); toast('Dia liberado para os clientes.'); renderAgenda(); } });
    $('#dia-bloquear').addEventListener('click', () => { if (diaSelecionado) { TG.definirDia(diaSelecionado, 'indisponivel'); toast('Dia bloqueado.'); renderAgenda(); } });
    $('#dia-padrao').addEventListener('click', () => { if (diaSelecionado) { TG.definirDia(diaSelecionado, null); toast('Dia voltou ao padrão da semana.'); renderAgenda(); } });
  }

  /* ---------- Agendamentos (leads) ---------- */
  function renderLeads() {
    const novos = TG.leadsNovos();
    const lista = TG.leads.slice().reverse();
    $('#banner-novos').innerHTML = novos > 0 ? `
      <div class="banner-new" role="status">
        <span><strong>${novos} ${novos > 1 ? 'novos agendamentos' : 'novo agendamento'}</strong> desde a última vez que você abriu esta tela.</span>
      </div>` : '';
    $('#tbody-leads').innerHTML = lista.map(l => `
      <tr>
        <td>${esc(dataHora(l.criadoEm))}</td>
        <td>${esc(l.imovelTitulo)}<br /><span class="muted small">${esc(l.imovelLocal || '')}</span></td>
        <td>${esc(dataDia(l.data))}</td>
        <td>${esc(l.email)}</td>
        <td>${esc(mascaraTel(l.telefone))}</td>
      </tr>`).join('');
    $('#vazio-leads').hidden = lista.length > 0;
    TG.marcarLeadsVistos();
    atualizarBadges();
  }

  function exportarLeads() {
    const cab = ['recebido_em', 'imovel', 'local', 'dia_escolhido', 'email', 'telefone'];
    const linhas = TG.leads.map(l => [l.criadoEm, l.imovelTitulo, l.imovelLocal, l.data, l.email, l.telefone]
      .map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(';'));
    const blob = new Blob(['\ufeff' + [cab.join(';'), ...linhas].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'agendamentos.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- Pedidos ---------- */
  function renderPedidos() {
    const lista = TG.pedidos.slice().reverse();
    $('#lista-pedidos').innerHTML = lista.map(p => {
      const cls = p.status === 'pago' ? 'ok' : p.status === 'cancelado' ? 'cancel' : 'wait';
      return `
        <div class="row">
          <div>
            <p class="r-title">${p.quantidade}× ${esc(p.produtoNome)} · ${BRL.format(p.total)}</p>
            <p class="r-sub">${esc(p.cliente.nome)} · ${esc(p.cliente.email)} · ${esc(mascaraTel(p.cliente.telefone))}</p>
            <p class="r-sub">${esc(PAGAMENTOS[p.pagamento] || p.pagamento)} · ${esc(dataHora(p.criadoEm))}</p>
            <span class="pill ${cls}">${esc(STATUS_PEDIDO[p.status] || p.status)}</span>
          </div>
          <div class="r-actions">
            <label class="sr-only" for="st-${esc(p.id)}">Status do pedido de ${esc(p.cliente.nome)}</label>
            <select class="select" id="st-${esc(p.id)}" data-status-pedido="${esc(p.id)}" style="min-height:36px;width:auto">
              ${Object.entries(STATUS_PEDIDO).map(([v, t]) => `<option value="${v}" ${p.status === v ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
        </div>`;
    }).join('');
    $('#vazio-pedidos').hidden = lista.length > 0;
  }

  /* ---------- Ligações gerais ---------- */
  function ligarListas() {
    document.addEventListener('click', ev => {
      const t = ev.target;
      const tab = t.closest('.adm-side .tab[data-tab]');
      if (tab) { mostrarVista(tab.dataset.tab); return; }
      const novo = t.closest('[data-novo]');
      if (novo) { novo.dataset.novo === 'imovel' ? abrirFormImovel(null) : abrirFormPerfume(null); return; }

      const eImovel = t.closest('[data-editar-imovel]');
      if (eImovel) { abrirFormImovel(TG.imoveis(false).find(i => i.id === eImovel.dataset.editarImovel)); return; }
      const pImovel = t.closest('[data-pausar-imovel]');
      if (pImovel) {
        const i = TG.imoveis(false).find(x => x.id === pImovel.dataset.pausarImovel);
        if (i) { TG.salvarImovel({ ...i, status: i.status === 'ativo' ? 'pausado' : 'ativo' }); toast(i.status === 'ativo' ? 'Imóvel pausado. Saiu do site.' : 'Imóvel ativo no site.'); renderImoveisAdm(); renderPainel(); }
        return;
      }
      const rImovel = t.closest('[data-remover-imovel]');
      if (rImovel) {
        const i = TG.imoveis(false).find(x => x.id === rImovel.dataset.removerImovel);
        if (i && confirm(`Remover "${i.titulo}"? Isso não pode ser desfeito.`)) { TG.removerImovel(i.id); toast('Imóvel removido.'); renderImoveisAdm(); renderPainel(); }
        return;
      }

      const ePer = t.closest('[data-editar-perfume]');
      if (ePer) { abrirFormPerfume(TG.perfumes(false).find(p => p.id === ePer.dataset.editarPerfume)); return; }
      const pPer = t.closest('[data-pausar-perfume]');
      if (pPer) {
        const p = TG.perfumes(false).find(x => x.id === pPer.dataset.pausarPerfume);
        if (p) { TG.salvarPerfume({ ...p, status: p.status === 'ativo' ? 'pausado' : 'ativo' }); toast('Status do perfume atualizado.'); renderPerfumesAdm(); }
        return;
      }
      const rPer = t.closest('[data-remover-perfume]');
      if (rPer) {
        const p = TG.perfumes(false).find(x => x.id === rPer.dataset.removerPerfume);
        if (p && confirm(`Remover "${p.nome}"?`)) { TG.removerPerfume(p.id); toast('Perfume removido.'); renderPerfumesAdm(); renderPainel(); }
        return;
      }

      const fechar = t.closest('dialog [data-close]');
      if (fechar) fechar.closest('dialog').close();
    });

    document.addEventListener('change', ev => {
      const sel = ev.target.closest('[data-status-pedido]');
      if (sel) { TG.mudarStatusPedido(sel.dataset.statusPedido, sel.value); toast('Status do pedido atualizado.'); renderPedidos(); renderPainel(); }
    });

    $('#form-imovel').addEventListener('submit', salvarImovel);
    $('#form-perfume').addEventListener('submit', salvarPerfume);
    $('#exportar-leads').addEventListener('click', exportarLeads);
    $('#sair').addEventListener('click', sair);
  }

  /* Atualiza o painel quando o site grava algo (mesmo navegador, outra aba) */
  function ligarAtualizacoes() {
    window.addEventListener('storage', ev => {
      if (ev.key !== 'tg_site_v1') return;
      TG.carregar();
      if (vista === 'leads') { renderLeads(); }
      else renderVista();
    });
  }

  function iniciar() {
    TG.carregar();
    ligarLogin();
    ligarPainel();
    ligarAgenda();
    ligarListas();
    ligarAtualizacoes();
    $('#adm-periodo').value = '30';
    if (sessionStorage.getItem(SESSAO) === '1') entrar();
  }

  iniciar();
})();
