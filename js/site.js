/* Site público: imóveis, agendamento, perfumes (BETA) e contatos. */
(function () {
  'use strict';

  const cfg = window.TG_CONFIG;
  const TG = window.TGStore;
  const $ = sel => document.querySelector(sel);
  const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const ICONE_CASA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>';
  const ICONE_FRASCO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6v3l1 2v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V8l1-2z"/><path d="M10 3V2h4v1"/></svg>';

  const PAGAMENTOS = { pix: 'PIX', credito: 'Cartão de crédito', debito: 'Cartão de débito', boleto: 'Boleto bancário' };

  const wa = texto => `https://wa.me/${cfg.whatsapp.numero}?text=${encodeURIComponent(texto)}`;
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  const soDigitos = v => String(v).replace(/\D/g, '');
  const telOk = v => { const d = soDigitos(v); return d.length === 10 || d.length === 11; };
  function mascaraTel(v) {
    let d = soDigitos(v).slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : '';
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  function dataBR(chave) {
    const [a, m, d] = chave.split('-');
    return `${d}/${m}/${a}`;
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  function erroCampo(input, msgId, texto) {
    const span = document.getElementById(msgId);
    span.textContent = texto || '';
    input.setAttribute('aria-invalid', texto ? 'true' : 'false');
  }

  /* ---------- Imóveis ---------- */
  function cardImovel(i) {
    const temFoto = /^https?:\/\//.test(i.foto || '');
    return `
      <article class="card">
        <div class="media ${temFoto ? '' : 'empty'}" data-foto="${temFoto ? esc(i.foto) : ''}" role="img" aria-label="${esc(i.titulo)}">
          ${temFoto ? '' : ICONE_CASA + '<span>Foto em breve</span>'}
          ${i.exemplo ? '<span class="badge badge-ex">Exemplo</span>' : ''}
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(i.titulo)}</h3>
          <p class="card-loc">${esc(i.bairro)} · ${esc(i.cidade)}</p>
          <ul class="card-meta">
            <li>${i.quartos} quarto${i.quartos > 1 ? 's' : ''}</li>
            <li>${i.vagas} vaga${i.vagas !== 1 ? 's' : ''}</li>
            <li>${i.area} m²</li>
          </ul>
          <div class="price"><small>Valor</small>${BRL.format(i.valor)}</div>
          <div class="card-actions">
            <button type="button" class="btn" data-agendar="${esc(i.id)}">Agendar sua Consultoria</button>
            <details class="more">
              <summary>Ver detalhes</summary>
              <p>${esc(i.descricao || 'Consulte a corretora para mais detalhes.')}</p>
            </details>
          </div>
        </div>
      </article>`;
  }

  function aplicarFotos(raiz) {
    raiz.querySelectorAll('[data-foto]').forEach(m => {
      const url = m.getAttribute('data-foto');
      if (url) {
        m.style.backgroundImage = `url("${url.replace(/"/g, '%22')}")`;
        m.classList.remove('empty');
        m.querySelectorAll('svg, span:not(.badge)').forEach(x => x.remove());
      }
    });
  }

  function renderImoveis() {
    const busca = $('#f-busca').value.trim().toLowerCase();
    const minQuartos = Number($('#f-quartos').value);
    const maxValor = Number($('#f-valor').value);
    const ordem = $('#f-ordem').value;

    let lista = TG.imoveis(true).filter(i => {
      const texto = `${i.titulo} ${i.bairro} ${i.cidade}`.toLowerCase();
      return (!busca || texto.includes(busca))
        && (!minQuartos || i.quartos >= minQuartos)
        && (!maxValor || i.valor <= maxValor);
    });
    lista.sort((a, b) => ordem === 'maior' ? b.valor - a.valor : a.valor - b.valor);

    const raiz = $('#lista-imoveis');
    $('#contagem-imoveis').textContent = lista.length
      ? `${lista.length} imóvel${lista.length > 1 ? 'is' : ''} encontrado${lista.length > 1 ? 's' : ''}`
      : '';

    if (!lista.length) {
      const temAlgum = TG.imoveis(true).length > 0;
      raiz.innerHTML = `
        <div class="empty-state">
          <h3>${temAlgum ? 'Nenhum imóvel com esses filtros' : 'Novos imóveis em breve'}</h3>
          <p>${temAlgum ? 'Tente outro bairro ou amplie o valor.' : 'Estamos atualizando a lista. Fale com a Tereza no WhatsApp.'}</p>
          ${temAlgum ? '<button type="button" class="btn btn-ghost" id="limpar-filtros">Limpar filtros</button>' : ''}
        </div>`;
      const limpar = $('#limpar-filtros');
      if (limpar) limpar.addEventListener('click', limparFiltros);
      return;
    }
    raiz.innerHTML = lista.map(cardImovel).join('');
    aplicarFotos(raiz);
  }

  function limparFiltros() {
    $('#f-busca').value = '';
    $('#f-quartos').value = '0';
    $('#f-valor').value = '0';
    renderImoveis();
  }

  /* ---------- Agendamento ---------- */
  const agenda = { imovel: null, email: '', telefone: '', ano: 0, mes: 0, dia: null, minimo: null, maximo: null };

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
    $('#ag-etapa-1').hidden = false;
    $('#ag-etapa-2').hidden = true;
    $('#ag-email-erro').textContent = '';
    $('#ag-tel-erro').textContent = '';
    $('#ag-email').value = agenda.email;
    $('#ag-tel').value = agenda.telefone;
    $('#dlg-agendar').showModal();
    $('#ag-email').focus();
  }

  function irParaCalendario() {
    renderCalendarioPublico();
    $('#ag-etapa-1').hidden = true;
    $('#ag-etapa-2').hidden = false;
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
        const btn = document.querySelector('#ag-cal [data-nav="' + delta + '"]');
        if (btn && !btn.disabled) btn.focus();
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
      const diaSemana = d.toLocaleDateString('pt-BR', { weekday: 'long' });
      $('#ag-resumo').innerHTML = `Dia escolhido: <strong>${esc(diaSemana)}, ${dataBR(agenda.dia)}</strong>`;
      btn.disabled = false;
    } else {
      $('#ag-resumo').textContent = 'Nenhum dia escolhido ainda.';
      btn.disabled = true;
    }
  }

  function confirmarAgendamento() {
    if (!agenda.dia || !agenda.imovel) return;
    const lead = TG.novoLead({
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
    $('#ag-confirmar').textContent = 'Abrindo WhatsApp…';
    $('#ag-confirmar').disabled = true;
    setTimeout(() => { window.location.href = wa(msg); }, 250);
    return lead;
  }

  /* ---------- Perfumes ---------- */
  let produtoAtual = null;
  const quantidadesPerfume = new Map();

  function mudarQuantidade(id, delta) {
    const p = TG.perfumes(true).find(x => x.id === id);
    if (!p) return;
    const max = Math.min(5, p.estoque);
    const atual = quantidadesPerfume.get(id) || 1;
    quantidadesPerfume.set(id, Math.max(1, Math.min(max, atual + delta)));
    renderPerfumes();
  }

  function renderPerfumes() {
    const lista = TG.perfumes(true);
    const raiz = $('#lista-perfumes');
    if (!lista.length) {
      raiz.innerHTML = `
        <div class="empty-state">
          <h3>Perfumes em breve</h3>
          <p>A loja está sendo preparada. Quer ser avisado? Fale com a Tereza no WhatsApp.</p>
        </div>`;
      return;
    }
    raiz.innerHTML = lista.map(p => {
      const esgotado = p.estoque <= 0;
      const baixo = !esgotado && p.estoque <= 3;
      const qtd = Math.min(quantidadesPerfume.get(p.id) || 1, Math.max(1, p.estoque));
      quantidadesPerfume.set(p.id, qtd);
      return `
        <article class="card" data-perfume="${esc(p.id)}">
          <div class="media empty" data-foto="${/^https?:\/\//.test(p.foto || '') ? esc(p.foto) : ''}" role="img" aria-label="${esc(p.nome)}">
            ${ICONE_FRASCO}<span>Foto em breve</span>
            <span class="badge badge-beta">BETA</span>
            ${p.exemplo ? '<span class="badge badge-ex" style="top:auto;bottom:.75rem">Exemplo</span>' : ''}
          </div>
          <div class="card-body">
            <h3 class="card-title">${esc(p.nome)}</h3>
            <p class="muted small" style="margin:0">${esc(p.descricao || '')}</p>
            <ul class="card-meta">
              <li>${esc(p.volumeMl)} ml</li>
              <li class="${baixo ? 'stock low' : 'stock'}">${esgotado ? 'Esgotado' : baixo ? `Últimas ${p.estoque} unidades` : `${p.estoque} em estoque`}</li>
            </ul>
            <div class="price"><small>Preço unitário</small>${BRL.format(p.preco)}</div>
            <div class="perfume-foot">
              <div class="stepper" role="group" aria-label="Quantidade de ${esc(p.nome)}">
                <button type="button" data-menos="${esc(p.id)}" aria-label="Diminuir quantidade" ${qtd <= 1 ? 'disabled' : ''}>−</button>
                <output aria-live="polite">${qtd}</output>
                <button type="button" data-mais="${esc(p.id)}" aria-label="Aumentar quantidade" ${qtd >= Math.min(5, p.estoque) ? 'disabled' : ''}>+</button>
              </div>
              <span class="total"><small>Total</small>${BRL.format(p.preco * qtd)}</span>
            </div>
            <div class="card-actions">
              <button type="button" class="btn" data-comprar="${esc(p.id)}" ${esgotado ? 'disabled' : ''}>${esgotado ? 'Esgotado' : 'Comprar'}</button>
            </div>
          </div>
        </article>`;
    }).join('');
    aplicarFotos(raiz);
  }

  function abrirCompra(id) {
    const p = TG.perfumes(true).find(x => x.id === id);
    if (!p || p.estoque <= 0) { toast('Este perfume está esgotado.'); return; }
    produtoAtual = p;
    $('#cp-produto').textContent = p.nome;
    const sel = $('#cp-qtd');
    sel.innerHTML = '';
    for (let q = 1; q <= Math.min(p.estoque, 5); q++) {
      const o = document.createElement('option');
      o.value = q; o.textContent = q;
      sel.appendChild(o);
    }
    sel.value = String(Math.min(quantidadesPerfume.get(p.id) || 1, Math.min(p.estoque, 5)));
    $('#cp-form').reset();
    $('#cp-form').hidden = false;
    $('#cp-ok').hidden = true;
    ['cp-nome', 'cp-email', 'cp-tel'].forEach(x => $('#' + x).setAttribute('aria-invalid', 'false'));
    ['cp-nome-erro', 'cp-email-erro', 'cp-tel-erro'].forEach(x => $('#' + x).textContent = '');
    $('#cp-enviar').disabled = false;
    atualizarTotal();
    $('#dlg-compra').showModal();
    $('#cp-nome').focus();
  }

  function atualizarTotal() {
    if (!produtoAtual) return;
    const q = Number($('#cp-qtd').value || 1);
    $('#cp-total').textContent = BRL.format(produtoAtual.preco * q);
  }

  function enviarPedido(ev) {
    ev.preventDefault();
    if (!produtoAtual) return;
    const nome = $('#cp-nome').value.trim();
    const email = $('#cp-email').value.trim();
    const tel = $('#cp-tel').value;
    let ok = true;
    erroCampo($('#cp-nome'), 'cp-nome-erro', nome.length < 3 ? 'Informe seu nome completo.' : '');
    erroCampo($('#cp-email'), 'cp-email-erro', emailOk(email) ? '' : 'Confira o e-mail. Ex.: nome@dominio.com');
    erroCampo($('#cp-tel'), 'cp-tel-erro', telOk(tel) ? '' : 'Informe DDD e número. Ex.: (31) 99999-9999');
    if (nome.length < 3 || !emailOk(email) || !telOk(tel)) ok = false;
    if (!ok) { $('#cp-form').querySelector('[aria-invalid="true"]').focus(); return; }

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
    if (res.erro) {
      toast(res.erro);
      renderPerfumes();
      return;
    }

    const texto = `Olá, Tereza! Fiz um pedido de perfume (BETA).\n\nProduto: ${produtoAtual.nome}\nQuantidade: ${quantidade}\nTotal: ${BRL.format(total)}\nPagamento: ${PAGAMENTOS[pagamento]}\nNome: ${nome}`;
    $('#cp-ok-texto').textContent = `Pedido de ${quantidade}× ${produtoAtual.nome} (${PAGAMENTOS[pagamento]}), total ${BRL.format(total)}. Guarde este registro e confirme com a Tereza.`;
    $('#cp-ok-wa').href = wa(texto);
    $('#cp-form').hidden = true;
    $('#cp-ok').hidden = false;
    renderPerfumes();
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
      if (m) mudarQuantidade(m.dataset.menos, -1);
      const q = ev.target.closest('[data-mais]');
      if (q) mudarQuantidade(q.dataset.mais, 1);
    });

    ['#f-busca'].forEach(s => $(s).addEventListener('input', renderImoveis));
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
    $('#ag-tel').addEventListener('input', ev => { ev.target.value = mascaraTel(ev.target.value); });
    $('#ag-tel').addEventListener('blur', () => {
      const v = $('#ag-tel').value;
      if (v) erroCampo($('#ag-tel'), 'ag-tel-erro', telOk(v) ? '' : 'Informe DDD e número. Ex.: (31) 99999-9999');
    });
    $('#ag-voltar').addEventListener('click', () => {
      $('#ag-etapa-2').hidden = true;
      $('#ag-etapa-1').hidden = false;
      $('#ag-email').focus();
    });
    $('#ag-confirmar').addEventListener('click', confirmarAgendamento);

    // Compra
    $('#cp-qtd').addEventListener('change', atualizarTotal);
    $('#cp-tel').addEventListener('input', ev => { ev.target.value = mascaraTel(ev.target.value); });
    $('#cp-form').addEventListener('submit', enviarPedido);

    // Fechar diálogos (botões com data-close)
    document.querySelectorAll('dialog').forEach(d => {
      d.addEventListener('click', ev => {
        if (ev.target.closest('[data-close]')) d.close();
        // clique no fundo (fora do painel) fecha
        if (ev.target === d) d.close();
      });
    });

    // Contatos: conta cliques nos canais oficiais
    document.addEventListener('click', ev => {
      const a = ev.target.closest('[data-track]');
      if (a) TG.registrarEvento('contato', a.dataset.track);
    });
  }

  function iniciar() {
    $('#ano').textContent = new Date().getFullYear();
    ligarEventos();
    renderImoveis();
    renderPerfumes();
  }

  iniciar();
})();
