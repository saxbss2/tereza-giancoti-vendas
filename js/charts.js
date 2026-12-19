/* Gráficos de linhas e colunas em SVG puro (sem bibliotecas). */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function teto(valor) {
    if (valor <= 4) return 4;
    const ordem = Math.pow(10, Math.floor(Math.log10(valor)));
    const passos = [1, 2, 2.5, 5, 10].map(p => p * ordem);
    return passos.find(p => p >= valor) || valor;
  }

  function el(nome, attrs, texto) {
    const n = document.createElementNS(SVG_NS, nome);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    if (texto != null) n.textContent = texto;
    return n;
  }

  /*
    desenharGrafico(raiz, { labels, series: [{ nome, cor, valores }], tipo: 'linha' | 'coluna' })
  */
  function desenharGrafico(raiz, dados) {
    raiz.innerHTML = '';
    const { labels, series, tipo } = dados;
    const total = series.reduce((s, x) => s + x.valores.reduce((a, b) => a + b, 0), 0);

    if (!labels.length || total === 0) {
      const v = document.createElement('div');
      v.className = 'chart-empty';
      v.textContent = 'Ainda não há movimento neste período. Os dados aparecem aqui conforme o site receber contatos, agendamentos e pedidos.';
      raiz.appendChild(v);
      return;
    }

    const W = 720, H = 300;
    const m = { t: 16, r: 12, b: 36, l: 40 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const maximo = teto(Math.max(...series.flatMap(s => s.valores), 1));
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Gráfico de ${tipo === 'linha' ? 'linhas' : 'colunas'} com ${series.length} séries nos últimos ${labels.length} dias` });

    // Eixo Y e grade
    const linhas = 4;
    for (let i = 0; i <= linhas; i++) {
      const valor = (maximo / linhas) * i;
      const y = m.t + ih - (ih * i) / linhas;
      svg.appendChild(el('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, stroke: '#e7e5df', 'stroke-width': 1 }));
      svg.appendChild(el('text', { x: m.l - 8, y: y + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#6b6b70' }, Math.round(valor)));
    }

    // Rótulos X (um a cada N para não embolar)
    const passo = Math.ceil(labels.length / 7);
    const xDe = i => m.l + (iw * (i + 0.5)) / labels.length;

    if (tipo === 'coluna') {
      const grupo = iw / labels.length;
      const larguraBarra = Math.max(3, (grupo * 0.78) / series.length);
      series.forEach((s, si) => {
        s.valores.forEach((v, i) => {
          const h = (v / maximo) * ih;
          const x = m.l + i * grupo + grupo * 0.11 + si * larguraBarra;
          const r = el('rect', { x, y: m.t + ih - h, width: Math.max(0, larguraBarra - 1), height: h, rx: 3, fill: s.cor });
          const t = el('title', {}, `${labels[i]} · ${s.nome}: ${v}`);
          r.appendChild(t);
          svg.appendChild(r);
        });
      });
    } else {
      series.forEach(s => {
        const pontos = s.valores.map((v, i) => [xDe(i), m.t + ih - (v / maximo) * ih]);
        svg.appendChild(el('polyline', {
          points: pontos.map(p => p.join(',')).join(' '),
          fill: 'none', stroke: s.cor, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'
        }));
        pontos.forEach((p, i) => {
          const c = el('circle', { cx: p[0], cy: p[1], r: 3.5, fill: '#fff', stroke: s.cor, 'stroke-width': 2 });
          c.appendChild(el('title', {}, `${labels[i]} · ${s.nome}: ${s.valores[i]}`));
          svg.appendChild(c);
        });
      });
    }

    labels.forEach((rot, i) => {
      if (i % passo !== 0 && i !== labels.length - 1) return;
      svg.appendChild(el('text', { x: xDe(i), y: H - 12, 'text-anchor': 'middle', 'font-size': 11, fill: '#6b6b70' }, rot));
    });

    const wrap = document.createElement('div');
    wrap.className = 'chart-wrap';
    wrap.appendChild(svg);
    raiz.appendChild(wrap);

    const legenda = document.createElement('div');
    legenda.className = 'chart-legend';
    series.forEach(s => {
      const item = document.createElement('span');
      const cor = document.createElement('i');
      cor.style.background = s.cor;
      item.appendChild(cor);
      item.appendChild(document.createTextNode(s.nome));
      legenda.appendChild(item);
    });
    raiz.appendChild(legenda);
  }

  window.desenharGrafico = desenharGrafico;
})();
