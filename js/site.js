/* Site público: imóveis, agendamento, perfumes (BETA), contatos e efeitos de interface. */
(function () {
  'use strict';

  const cfg = window.TG_CONFIG;
  const TG = window.TGStore;
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const icone = (id, cls) => `<svg${cls ? ` class="${cls}"` : ''} aria-hidden="true"><use href="#${id}" /></svg>`;

  const PAGAMENTOS = { pix: 'PIX', credito: 'Cartão de crédito', debito: 'Cartão de débito', boleto: 'Boleto bancário' };
  const MAX_POR_PEDIDO = 5;

  const wa = texto => `https://wa.me/${cfg.whatsapp.numero}?text=${encodeURIComponent(texto)}`;
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  const soDigitos = v => String(v).replace(/\D/g, '');
  const telOk = v => { const d = soDigitos(v); return d.length === 10 || d.length === 11; };
  function mascaraTel(v) {
    const d = soDigitos(v).slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : '';
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  const dataBR = chave => { const [a, m, d] = chave.split('-'); return `${d}/${m}/${a}`; };
  const urlFotoOk = u => /^https?:\/\//.test(u || '');

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  function erroCampo(input, msgId, texto) {
    document.getElementById(msgId).textContent = texto || '';
    input.setAttribute('aria-invalid', texto ? 'true' : 'false');
  }

  /* ---------- Efeitos: revelar ao rolar ---------- */
  let observador = null;
  function prepararRevelar() {
    if (reduzMovimento || !('IntersectionObserver' in window)) {
      $$('[data-reveal]').forEach(el => el.classList.add('in'));
      return;
    }
    observador = new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); observador.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-reveal]').forEach(el => observador.observe(el));
  }
  function revelar(raiz) {
    const itens = Array.from(raiz.querySelectorAll('[data-reveal]'));
    itens.forEach((el, i) => {
      el.style.setProperty('--d', `${Math.min(i, 5) * 0.07}s`);
      if (observador) observador.observe(el); else el.classList.add('in');
    });
  }

  /* ---------- Imóveis ---------- */
  function mediaHtml(foto, iconeId, rotulo, extras) {
    const ok = urlFotoOk(foto);
    return `
      <div class="media ${ok ? '' : 'empty'}" role="img" aria-label="${esc(rotulo)}">
        ${ok ? `<div class="foto" data-foto="${esc(foto)}"></div>` : `<div class="ph">${icone(iconeId)}<span>Foto em breve</span></div>`}
        ${extras || ''}
      </div>`;
  }

  function cardImovel(i) {
    const quartos = `${i.quartos} quarto${i.quartos === 1 ? '' : 's'}`;
    const vagas = `${i.vagas} vaga${i.vagas === 1 ? '' : 's'}`;
    return `
      <article class="card" data-reveal>
        ${mediaHtml(i.foto, 'i-casa', i.titulo, `
          <span class="loc-chip">${icone('i-pin')}${esc(i.bairro)} · ${esc(i.cidade)}</span>
          ${i.exemplo ? '<span class="badge badge-ex">Exemplo</span>' : ''}`)}
        <div class="card-body">
          <h3 class="card-title">${esc(i.titulo)}</h3>
          <ul class="card-meta" aria-label="Características">
            <li>${icone('i-cama')}${quartos}</li>
            <li>${icone('i-carro')}${vagas}</li>
            ${i.area ? `<li>${icone('i-area')}${i.area} m²</li>` : ''}
          </ul>
          <div class="price"><small>VALOR</small>${BRL.format(i.valor)}</div>
          <div class="card-actions">
            <button type="button" class="btn" data-agendar="${esc(i.id)}">${icone('i-cal')}Agendar sua Consultoria</button>
            <details class="more">
              <summary>Ver detalhes</summary>
              <p>${esc(i.descricao || 'Consulte a corretora para mais detalhes.')}</p>
            </details>
          </div>
        </div>
      </article>`;
  }

  function aplicarFotos(raiz) {
    raiz.querySelectorAll('.foto[data-foto]').forEach(el => {
      el.style.backgroundImage = `url("${el.dataset.foto.replace(/"/g, '%22')}")`;
    });
  }

  function renderImoveis() {
    const busca = $('#f-busca').value.trim().toLowerCase();
    const minQuartos = Number($('#f-quartos').value);
    const maxValor = Number($('#f-valor').value);
    const ordem = $('#f-ordem').value;

    const todos = TG.imoveis(true);
    const lista = todos.filter(i => {
      const texto = `${i.titulo} ${i.bairro} ${i.cidade}`.toLowerCase();
      return (!busca || texto.includes(busca))
        && (!minQuartos || i.quartos >= minQuartos)
        && (!maxValor || i.valor <= maxValor);
    }).sort((a, b) => ordem === 'maior' ? b.valor - a.valor : a.valor - b.valor);

    const raiz = $('#lista-imoveis');
    $('#contagem-imoveis').textContent = lista.length
      ? `${lista.length} ${lista.length > 1 ? 'imóveis encontrados' : 'imóvel encontrado'}`
      : '';

    if (!lista.length) {
      const temAlgum = todos.length > 0;
      raiz.innerHTML = `
        <div class="empty-state">
          <h3>${temAlgum ? 'Nenhum imóvel com esses filtros' : 'Novos imóveis em breve'}</h3>
          <p>${temAlgum ? 'Tente outro bairro ou amplie o valor.' : 'A lista está sendo atualizada. Fale com a Tereza no WhatsApp.'}</p>
          ${temAlgum ? '<button type="button" class="btn btn-ghost" id="limpar-filtros">Limpar filtros</button>' : ''}
        </div>`;
      const limpar = $('#limpar-filtros');
      if (limpar) limpar.addEventListener('click', limparFiltros);
      return;
    }
    raiz.innerHTML = lista.map(cardImovel).join('');
    aplicarFotos(raiz);
    revelar(raiz);
  }

  function limparFiltros() {
    $('#f-busca').value = '';
    $('#f-quartos').value = '0';
    $('#f-valor').value = '0';
    renderImoveis();
  }

  /* ---------- Agendamento ---------- */
  const agenda = { imovel: null, email: '', telefone: '', ano: 0, mes: 0, dia: null, minimo: null, maximo: null };

  function etapa(n) {
    $('#ag-etapa-1').hidden = n !== 1;
    $('#ag-etapa-2').hidden = n !== 2;
    $('#pg-2').classList.toggle('on', n === 2);
  }

  function abrirAgendamento(id) {
    const imovel = TG.imoveis(true).find(i => i.id === id);
    if (!imovel) { toast('Este imóvel não está mais disponível.'); return; }
    agenda.imovel = imovel;
    agenda.dia = null;
    const hoje = new Date();
    agenda.ano = hoje.getFullYear();
    agenda.mes = hoje.getMonth();
    agenda.minimo = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    agenda.maximo = new Date(hoje.getFullYear(), hoje.getMonth() + cfg.mesesAdiante, 0);

    $('#ag-imovel').textContent = `${imovel.titulo} · ${imovel.bairro}`;
    etapa(1);
    erroCampo($('#ag-email'), 'ag-email-erro', '');
    erroCampo($('#ag-tel'), 'ag-tel-erro', '');
    $('#ag-email').value = agenda.email;
    $('#ag-tel').value = agenda.telefone;
    const btn = $('#ag-confirmar');
    btn.innerHTML = `${icone('i-whats')}Confirmar e abrir WhatsApp`;
    $('#dlg-agendar').showModal();
    $('#ag-email').focus();
  }

  function irParaCalendario() {
    renderCalendarioPublico();
    etapa(2);
    atualizarResumo();
    const primeiroLivre = document.querySelector('#ag-cal .day.free');
    if (primeiroLivre) primeiroLivre.focus();
  }

  function renderCalendarioPublico() {
    window.renderCalendario($('#ag-cal'), {
      ano: agenda.ano,
      mes: agenda.mes,
      statusDe: k => TG.statusDia(k),
      podeEscolher: status => status === 'disponivel',
      selecionado: agenda.dia,
      minimo: agenda.minimo,
      maximo: agenda.maximo,
      onNavegar(delta) {
        const novo = new Date(agenda.ano, agenda.mes + delta, 1);
        agenda.ano = novo.getFullYear();
        agenda.mes = novo.getMonth();
        renderCalendarioPublico();
        const b = document.querySelector(`#ag-cal [data-nav="${delta}"]`);
        if (b && !b.disabled) b.focus();
      },
      onEscolher(chave) {
        agenda.dia = chave;
        renderCalendarioPublico();
        atualizarResumo();
        const sel = document.querySelector('#ag-cal .day.selected');
        if (sel) sel.focus();
      }
    });
  }

  function atualizarResumo() {
    const btn = $('#ag-confirmar');
    if (agenda.dia) {
      const d = TG.dataDeChave(agenda.dia);
      const semana = d.toLocaleDateString('pt-BR', { weekday: 'long' });
      $('#ag-resumo').innerHTML = `Dia escolhido: <strong>${esc(semana)}, ${dataBR(agenda.dia)}</strong>`;
      btn.disabled = false;
    } else {
      $('#ag-resumo').textContent = 'Nenhum dia escolhido ainda.';
      btn.disabled = true;
    }
  }

  function confirmarAgendamento() {
    if (!agenda.dia || !agenda.imovel) return;
    TG.novoLead({
      email: agenda.email,
      telefone: soDigitos(agenda.telefone),
      imovelId: agenda.imovel.id,
      imovelTitulo: agenda.imovel.titulo,
      imovelLocal: `${agenda.imovel.bairro}, ${agenda.imovel.cidade}`,
      data: agenda.dia
    });
    const msg = [
      'Olá, Tereza! Quero agendar minha consultoria.',
      '',
      `Imóvel: ${agenda.imovel.titulo} (${agenda.imovel.bairro}, ${agenda.imovel.cidade})`,
      `Dia escolhido: ${dataBR(agenda.dia)}`,
      `E-mail: ${agenda.email}`,
      `WhatsApp: ${agenda.telefone}`
    ].join('\n');
    const btn = $('#ag-confirmar');
    btn.textContent = 'Abrindo WhatsApp…';
    btn.disabled = true;
    setTimeout(() => { window.location.href = wa(msg); }, 300);
  }

  /* ---------- Perfumes ---------- */
  let produtoAtual = null;
  const quantidades = new Map();
  const maxDe = p => Math.max(1, Math.min(MAX_POR_PEDIDO, p.estoque));

  function cardPerfume(p) {
    const esgotado = p.estoque <= 0;
    const baixo = !esgotado && p.estoque <= 3;
    const qtd = Math.min(quantidades.get(p.id) || 1, maxDe(p));
    quantidades.set(p.id, qtd);
    const estoqueTxt = esgotado ? 'Esgotado' : baixo ? `Últimas ${p.estoque}` : `${p.estoque} em estoque`;
    return `
      <article class="card" data-perfume="${esc(p.id)}" data-reveal>
        ${mediaHtml(p.foto, 'i-frasco', p.nome, `
          <span class="badge badge-beta">BETA</span>
          ${p.exemplo ? '<span class="badge badge-ex">Exemplo</span>' : ''}`)}
        <div class="card-body">
          ${p.marca ? `<p class="pf-marca">${esc(p.marca)}</p>` : ''}
          <h3 class="card-title">${esc(p.nome)}</h3>
          ${p.descricao ? `<p class="desc">${esc(p.descricao)}</p>` : ''}
          <ul class="card-meta" aria-label="Características">
            ${p.familia ? `<li title="Cheiro">${icone('i-folha')}${esc(p.familia)}</li>` : ''}
            ${p.genero ? `<li title="Para quem">${icone('i-pessoas')}${esc(p.genero)}</li>` : ''}
            ${p.concentracao ? `<li title="Concentração">${icone('i-frasco')}${esc(p.concentracao)}</li>` : ''}
            ${p.volumeMl ? `<li title="Volume">${icone('i-gota')}${esc(p.volumeMl)} ml</li>` : ''}
            <li class="${esgotado ? 'out' : baixo ? 'low' : ''}">${icone('i-caixa')}${estoqueTxt}</li>
          </ul>
          ${p.notas ? `<p class="pf-notas"><span>Notas</span>${esc(p.notas)}</p>` : ''}
          <div class="price"><small>PREÇO UNITÁRIO</small>${BRL.format(p.preco)}</div>
          <div class="perfume-foot">
            <div class="stepper" role="group" aria-label="Quantidade de ${esc(p.nome)}">
              <button type="button" data-menos="${esc(p.id)}" aria-label="Diminuir quantidade" ${qtd <= 1 || esgotado ? 'disabled' : ''}>−</button>
              <output aria-live="polite">${esgotado ? 0 : qtd}</output>
              <button type="button" data-mais="${esc(p.id)}" aria-label="Aumentar quantidade" ${qtd >= maxDe(p) || esgotado ? 'disabled' : ''}>+</button>
            </div>
            <span class="total"><small>TOTAL</small><span data-total>${BRL.format(esgotado ? 0 : p.preco * qtd)}</span></span>
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-gold btn-block" data-comprar="${esc(p.id)}" ${esgotado ? 'disabled' : ''}>${esgotado ? 'Esgotado' : `${icone('i-sacola')}Comprar`}</button>
          </div>
        </div>
      </article>`;
  }

  const filtroPerfume = { familia: '', genero: '' };

  function chipsHtml(campo, valores, rotuloTodos) {
    const atual = filtroPerfume[campo];
    return [['', rotuloTodos], ...valores.map(v => [v, v])].map(([v, t]) =>
      `<button type="button" class="chip" data-filtro-${campo}="${esc(v)}" aria-pressed="${atual === v}">${esc(t)}</button>`).join('');
  }

  function renderFiltrosPerfume(todos) {
    const uniq = campo => [...new Set(todos.map(p => p[campo]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const familias = uniq('familia'), generos = uniq('genero');
    if (!familias.includes(filtroPerfume.familia)) filtroPerfume.familia = '';
    if (!generos.includes(filtroPerfume.genero)) filtroPerfume.genero = '';
    $('#pf-chips-familia').innerHTML = familias.length > 1 ? `<span class="chips-label">Cheiro</span>${chipsHtml('familia', familias, 'Todos')}` : '';
    $('#pf-chips-genero').innerHTML = generos.length > 1 ? `<span class="chips-label">Para quem</span>${chipsHtml('genero', generos, 'Todos')}` : '';
    $('#pf-filtros').hidden = familias.length < 2 && generos.length < 2;
  }

  function renderPerfumes() {
    const todos = TG.perfumes(true);
    renderFiltrosPerfume(todos);
    const lista = todos.filter(p => (!filtroPerfume.familia || p.familia === filtroPerfume.familia) && (!filtroPerfume.genero || p.genero === filtroPerfume.genero));
    const raiz = $('#lista-perfumes');
    if (!lista.length && todos.length) {
      raiz.innerHTML = `
        <div class="empty-state">
          <h3>Nenhum perfume com esse filtro</h3>
          <p>Tente outro cheiro ou veja todos.</p>
          <button type="button" class="btn btn-gold" data-limpar-pf>Ver todos os perfumes</button>
        </div>`;
      return;
    }
    if (!lista.length) {
      raiz.innerHTML = `
        <div class="empty-state">
          <h3>Perfumes em breve</h3>
          <p>A loja está sendo preparada. Quer ser avisado? Fale com a Tereza no WhatsApp.</p>
        </div>`;
      return;
    }
    raiz.innerHTML = lista.map(cardPerfume).join('');
    aplicarFotos(raiz);
    revelar(raiz);
  }

  // Atualiza só o cartão, sem redesenhar a lista (animação suave)
  function mudarQuantidade(id, delta) {
    const p = TG.perfumes(true).find(x => x.id === id);
    if (!p) return;
    const atual = quantidades.get(id) || 1;
    const nova = Math.max(1, Math.min(maxDe(p), atual + delta));
    if (nova === atual) return;
    quantidades.set(id, nova);
    const card = document.querySelector(`[data-perfume="${CSS.escape(id)}"]`);
    if (!card) return;
    const out = card.querySelector('output');
    out.textContent = nova;
    out.classList.remove('bump'); void out.offsetWidth; out.classList.add('bump');
    card.querySelector('[data-total]').textContent = BRL.format(p.preco * nova);
    card.querySelector('[data-menos]').disabled = nova <= 1;
    card.querySelector('[data-mais]').disabled = nova >= maxDe(p);
  }

  function abrirCompra(id) {
    const p = TG.perfumes(true).find(x => x.id === id);
    if (!p || p.estoque <= 0) { toast('Este perfume está esgotado.'); return; }
    produtoAtual = p;
    $('#cp-produto').textContent = p.nome;
    const sel = $('#cp-qtd');
    sel.innerHTML = '';
    for (let q = 1; q <= maxDe(p); q++) {
      const o = document.createElement('option');
      o.value = q; o.textContent = q;
      sel.appendChild(o);
    }
    $('#cp-form').reset();
    sel.value = String(Math.min(quantidades.get(p.id) || 1, maxDe(p)));
    $('#cp-form').hidden = false;
    $('#cp-ok').hidden = true;
    ['cp-nome', 'cp-email', 'cp-tel'].forEach(x => erroCampo($('#' + x), x + '-erro', ''));
    $('#cp-slide').reset();
    atualizarTotal();
    $('#dlg-compra').showModal();
    $('#cp-nome').focus();
  }

  function atualizarTotal() {
    if (!produtoAtual) return;
    const q = Number($('#cp-qtd').value || 1);
    $('#cp-total').textContent = BRL.format(produtoAtual.preco * q);
  }

  // Chamado quando o cliente desliza o botão até o fim.
  // ev.preventDefault() faz o botão voltar com um tremido.
  function enviarPedido(ev) {
    if (!produtoAtual) { ev.preventDefault(); return; }
    const nome = $('#cp-nome').value.trim();
    const email = $('#cp-email').value.trim();
    const tel = $('#cp-tel').value;
    erroCampo($('#cp-nome'), 'cp-nome-erro', nome.length < 3 ? 'Informe seu nome completo.' : '');
    erroCampo($('#cp-email'), 'cp-email-erro', emailOk(email) ? '' : 'Confira o e-mail. Ex.: nome@dominio.com');
    erroCampo($('#cp-tel'), 'cp-tel-erro', telOk(tel) ? '' : 'Informe DDD e número. Ex.: (31) 99999-9999');
    const invalido = $('#cp-form').querySelector('[aria-invalid="true"]');
    if (invalido) { ev.preventDefault(); invalido.focus(); return; }

    const quantidade = Number($('#cp-qtd').value);
    const pagamento = document.querySelector('input[name="cp-pag"]:checked').value;
    const total = produtoAtual.preco * quantidade;
    const res = TG.novoPedido({
      produtoId: produtoAtual.id,
      produtoNome: produtoAtual.nome,
      quantidade,
      precoUnit: produtoAtual.preco,
      total,
      pagamento,
      cliente: { nome, email, telefone: soDigitos(tel) }
    });
    if (res.erro) { ev.preventDefault(); toast(res.erro); renderPerfumes(); return; }

    const texto = `Olá, Tereza! Fiz um pedido de perfume (BETA).\n\nProduto: ${produtoAtual.nome}\nQuantidade: ${quantidade}\nTotal: ${BRL.format(total)}\nPagamento: ${PAGAMENTOS[pagamento]}\nNome: ${nome}`;
    $('#cp-ok-texto').textContent = `${quantidade}× ${produtoAtual.nome} · ${PAGAMENTOS[pagamento]} · total ${BRL.format(total)}. A Tereza confirma o pagamento e a entrega pelo WhatsApp.`;
    $('#cp-ok-wa').href = wa(texto);
    quantidades.set(produtoAtual.id, 1);
    // deixa o cliente ver o "Pedido enviado" no botão antes de trocar a tela
    setTimeout(() => {
      $('#cp-form').hidden = true;
      $('#cp-ok').hidden = false;
      renderPerfumes();
    }, 1100);
  }

  /* ---------- Cabeçalho, menu e barra do celular ---------- */
  function ligarCabecalho() {
    const header = $('.site-header');
    const barra = $('#mobile-bar');
    const hero = $('.hero');
    const aoRolar = () => {
      const y = window.scrollY;
      header.classList.toggle('scrolled', y > 8);
      barra.classList.toggle('show', y > (hero ? hero.offsetHeight * 0.6 : 300));
    };
    window.addEventListener('scroll', aoRolar, { passive: true });
    aoRolar();

    // Link da seção atual em destaque
    if ('IntersectionObserver' in window) {
      const links = $$('.nav a[href^="#"]');
      const io = new IntersectionObserver(es => {
        es.forEach(e => {
          if (!e.isIntersecting) return;
          links.forEach(a => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + e.target.id)));
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      ['imoveis', 'como-funciona', 'perfumes', 'contato'].forEach(id => { const s = document.getElementById(id); if (s) io.observe(s); });
    }

    const menu = $('#menu-celular');
    const abrir = $('#abrir-menu');
    const fechar = $('#fechar-menu');
    const setMenu = aberto => {
      menu.classList.toggle('open', aberto);
      menu.setAttribute('aria-hidden', String(!aberto));
      abrir.setAttribute('aria-expanded', String(aberto));
      document.body.style.overflow = aberto ? 'hidden' : '';
      (aberto ? fechar : abrir).focus();
    };
    abrir.addEventListener('click', () => setMenu(true));
    fechar.addEventListener('click', () => setMenu(false));
    menu.addEventListener('click', ev => { if (ev.target.closest('nav a')) setMenu(false); });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && menu.classList.contains('open')) setMenu(false); });
  }

  // Brilho que segue o cursor dentro dos botões
  function ligarBrilhoBotoes() {
    if (reduzMovimento) return;
    document.addEventListener('pointermove', ev => {
      const b = ev.target.closest && ev.target.closest('.btn');
      if (!b) return;
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', `${ev.clientX - r.left}px`);
      b.style.setProperty('--my', `${ev.clientY - r.top}px`);
    }, { passive: true });
  }

  /* ---------- Eventos ---------- */
  function ligarEventos() {
    $('#lista-imoveis').addEventListener('click', ev => {
      const b = ev.target.closest('[data-agendar]');
      if (b) abrirAgendamento(b.dataset.agendar);
    });
    $('#lista-perfumes').addEventListener('click', ev => {
      const b = ev.target.closest('[data-comprar]');
      if (b) { abrirCompra(b.dataset.comprar); return; }
      const m = ev.target.closest('[data-menos]');
      if (m) { mudarQuantidade(m.dataset.menos, -1); return; }
      const q = ev.target.closest('[data-mais]');
      if (q) mudarQuantidade(q.dataset.mais, 1);
    });

    $('#f-busca').addEventListener('input', renderImoveis);
    ['#f-quartos', '#f-valor', '#f-ordem'].forEach(s => $(s).addEventListener('change', renderImoveis));

    // Agendamento
    $('#ag-etapa-1').addEventListener('submit', ev => {
      ev.preventDefault();
      const email = $('#ag-email').value.trim();
      const tel = $('#ag-tel').value;
      erroCampo($('#ag-email'), 'ag-email-erro', emailOk(email) ? '' : 'Confira o e-mail. Ex.: nome@dominio.com');
      erroCampo($('#ag-tel'), 'ag-tel-erro', telOk(tel) ? '' : 'Informe DDD e número. Ex.: (31) 99999-9999');
      if (!emailOk(email)) { $('#ag-email').focus(); return; }
      if (!telOk(tel)) { $('#ag-tel').focus(); return; }
      agenda.email = email;
      agenda.telefone = tel;
      irParaCalendario();
    });
    $('#ag-email').addEventListener('blur', () => {
      const v = $('#ag-email').value.trim();
      if (v) erroCampo($('#ag-email'), 'ag-email-erro', emailOk(v) ? '' : 'Confira o e-mail. Ex.: nome@dominio.com');
    });
    $('#ag-email').addEventListener('input', () => {
      if ($('#ag-email').getAttribute('aria-invalid') === 'true' && emailOk($('#ag-email').value)) erroCampo($('#ag-email'), 'ag-email-erro', '');
    });
    $('#ag-tel').addEventListener('input', ev => {
      ev.target.value = mascaraTel(ev.target.value);
      if (ev.target.getAttribute('aria-invalid') === 'true' && telOk(ev.target.value)) erroCampo(ev.target, 'ag-tel-erro', '');
    });
    $('#ag-tel').addEventListener('blur', () => {
      const v = $('#ag-tel').value;
      if (v) erroCampo($('#ag-tel'), 'ag-tel-erro', telOk(v) ? '' : 'Informe DDD e número. Ex.: (31) 99999-9999');
    });
    $('#ag-voltar').addEventListener('click', () => { etapa(1); $('#ag-email').focus(); });
    $('#ag-confirmar').addEventListener('click', confirmarAgendamento);

    // Compra
    $('#cp-qtd').addEventListener('change', atualizarTotal);
    $('#cp-tel').addEventListener('input', ev => { ev.target.value = mascaraTel(ev.target.value); });
    $('#cp-slide').addEventListener('confirmar', enviarPedido);
    $('#perfumes').addEventListener('click', ev => {
      const f = ev.target.closest('[data-filtro-familia],[data-filtro-genero]');
      if (f) {
        const campo = 'filtroFamilia' in f.dataset ? 'familia' : 'genero';
        filtroPerfume[campo] = f.dataset[campo === 'familia' ? 'filtroFamilia' : 'filtroGenero'];
        renderPerfumes();
        return;
      }
      if (ev.target.closest('[data-limpar-pf]')) { filtroPerfume.familia = ''; filtroPerfume.genero = ''; renderPerfumes(); }
    });
    $('#cp-form').addEventListener('submit', ev => ev.preventDefault());

    // Fechar diálogos: botão com data-close ou toque no fundo
    $$('dialog').forEach(d => {
      d.addEventListener('click', ev => {
        if (ev.target.closest('[data-close]') || ev.target === d) d.close();
      });
    });

    // Contatos: conta cliques nos canais oficiais (dashboard)
    document.addEventListener('click', ev => {
      const a = ev.target.closest('[data-track]');
      if (a) TG.registrarEvento('contato', a.dataset.track);
    });
  }

  function iniciar() {
    $('#ano').textContent = new Date().getFullYear();
    prepararRevelar();
    ligarCabecalho();
    ligarBrilhoBotoes();
    ligarEventos();
    renderImoveis();
    renderPerfumes();
  }

  iniciar();
})();
