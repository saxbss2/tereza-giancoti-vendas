/* Calendário mensal acessível. Usado no site (agendar) e no painel (agenda). */
(function () {
  'use strict';

  const DOW = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const DOW_LONGO = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

  /*
    renderCalendario(raiz, {
      ano, mes (0-11),
      statusDe(chave) -> 'disponivel' | 'indisponivel' | 'passado',
      podeEscolher(status) -> boolean,
      selecionado (chave) | null,
      onEscolher(chave),
      onNavegar(delta),          // -1 ou +1
      minimo, maximo (Date)      // limites de navegação (opcionais)
    })
  */
  function renderCalendario(raiz, o) {
    const TG = window.TGStore;
    const hoje = TG.hojeChave();
    const primeiro = new Date(o.ano, o.mes, 1);
    const diasNoMes = new Date(o.ano, o.mes + 1, 0).getDate();
    const inicioSemana = primeiro.getDay();
    const nomeMes = primeiro.toLocaleDateString('pt-BR', { month: 'long' });
    const tituloMes = nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1) + ' ' + o.ano;

    const podeAnterior = !o.minimo || (o.ano > o.minimo.getFullYear() || (o.ano === o.minimo.getFullYear() && o.mes > o.minimo.getMonth()));
    const podeProximo = !o.maximo || (o.ano < o.maximo.getFullYear() || (o.ano === o.maximo.getFullYear() && o.mes < o.maximo.getMonth()));

    raiz.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'cal';

    const head = document.createElement('div');
    head.className = 'cal-head';
    head.innerHTML = `
      <button type="button" class="icon-btn" data-nav="-1" aria-label="Mês anterior" ${podeAnterior ? '' : 'disabled style="opacity:.35"'}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
      </button>
      <strong aria-live="polite">${tituloMes}</strong>
      <button type="button" class="icon-btn" data-nav="1" aria-label="Próximo mês" ${podeProximo ? '' : 'disabled style="opacity:.35"'}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
      </button>`;
    head.querySelectorAll('[data-nav]').forEach(b => {
      b.addEventListener('click', () => o.onNavegar && o.onNavegar(Number(b.dataset.nav)));
    });

    const grade = document.createElement('div');
    grade.className = 'cal-grid';
    grade.setAttribute('role', 'group');
    grade.setAttribute('aria-label', tituloMes);

    DOW.forEach(d => {
      const c = document.createElement('div');
      c.className = 'cal-dow';
      c.setAttribute('aria-hidden', 'true');
      c.textContent = d;
      grade.appendChild(c);
    });

    for (let i = 0; i < inicioSemana; i++) {
      const vazio = document.createElement('div');
      vazio.className = 'day out';
      grade.appendChild(vazio);
    }

    for (let dia = 1; dia <= diasNoMes; dia++) {
      const data = new Date(o.ano, o.mes, dia);
      const chave = TG.chaveData(data);
      const status = o.statusDe(chave);
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'day';
      botao.textContent = dia;
      const nomeStatus = status === 'disponivel' ? 'disponível' : status === 'indisponivel' ? 'indisponível' : 'já passou';
      botao.setAttribute('aria-label', `${DOW_LONGO[data.getDay()]}, ${dia} de ${data.toLocaleDateString('pt-BR', { month: 'long' })}, ${nomeStatus}`);
      if (status === 'disponivel') botao.classList.add('free');
      else if (status === 'indisponivel') botao.classList.add('busy');
      else botao.classList.add('past');
      if (chave === hoje) botao.classList.add('today');
      if (chave === o.selecionado) botao.classList.add('selected');
      if (chave === o.selecionado) botao.setAttribute('aria-pressed', 'true');

      const permitido = o.podeEscolher ? o.podeEscolher(status, chave) : status === 'disponivel';
      botao.disabled = !permitido;
      if (permitido) botao.addEventListener('click', () => o.onEscolher && o.onEscolher(chave));
      grade.appendChild(botao);
    }

    wrap.appendChild(head);
    wrap.appendChild(grade);
    raiz.appendChild(wrap);
  }

  window.renderCalendario = renderCalendario;
})();
