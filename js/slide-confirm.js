/* ==========================================================================
   <tg-slide-confirm> · Deslize para confirmar
   Versão em JavaScript puro do "Slide to Confirm" da Kokonut UI
   (o original é React + Tailwind + Motion; este site não usa React).

   Uso:
     <tg-slide-confirm texto="Deslize para enviar" texto-ok="Enviado"></tg-slide-confirm>

     const s = document.querySelector('tg-slide-confirm');
     s.addEventListener('confirmar', ev => {
       if (!formularioOk()) ev.preventDefault();   // volta com um tremidinho
     });
     s.reset();                                     // volta ao início

   Atributos: texto, texto-ok, disabled.
   Teclado: Enter, Espaço ou seta → confirma.
   ========================================================================== */
(function () {
  'use strict';
  if (customElements.get('tg-slide-confirm')) return;

  const LIMITE = 0.9; // arrastar 90% do caminho confirma

  class TGSlideConfirm extends HTMLElement {
    connectedCallback() {
      if (this._pronto) return;
      this._pronto = true;
      const texto = this.getAttribute('texto') || 'Deslize para confirmar';
      this.classList.add('slide-confirm');
      this.innerHTML = `
        <div class="sc-track">
          <div class="sc-fill" aria-hidden="true"></div>
          <span class="sc-text" aria-hidden="true"><span class="sc-label"></span></span>
          <button type="button" class="sc-handle">
            <svg class="sc-ico sc-ico-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h12M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <svg class="sc-ico sc-ico-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <span class="sc-spin" aria-hidden="true"></span>
          </button>
        </div>`;
      this._track = this.querySelector('.sc-track');
      this._fill = this.querySelector('.sc-fill');
      this._label = this.querySelector('.sc-label');
      this._handle = this.querySelector('.sc-handle');
      this._label.textContent = texto;
      this._handle.setAttribute('aria-label', texto + ' (ou aperte Enter)');
      this._x = 0;
      this._ligar();
      this._aplicarDisabled();
    }

    static get observedAttributes() { return ['disabled', 'texto']; }
    attributeChangedCallback(nome) {
      if (!this._pronto) return;
      if (nome === 'disabled') this._aplicarDisabled();
      if (nome === 'texto' && this.dataset.estado !== 'ok') {
        const t = this.getAttribute('texto');
        this._label.textContent = t;
        this._handle.setAttribute('aria-label', t + ' (ou aperte Enter)');
      }
    }

    _aplicarDisabled() { this._handle.disabled = this.hasAttribute('disabled'); }

    _max() { return Math.max(1, this._track.clientWidth - this._handle.offsetWidth - 12); }

    _mover(x, animar) {
      const max = this._max();
      this._x = Math.min(Math.max(0, x), max);
      const p = this._x / max;
      this.classList.toggle('sc-anim', !!animar);
      this._handle.style.transform = `translateX(${this._x}px)`;
      this._fill.style.width = `calc(${this._x}px + ${this._handle.offsetWidth + 12}px)`;
      this._label.style.opacity = String(Math.max(0, 1 - p * 1.6));
      this.style.setProperty('--sc-p', p.toFixed(3));
    }

    _ligar() {
      let inicio = null;
      const h = this._handle;

      h.addEventListener('pointerdown', ev => {
        if (h.disabled || this.dataset.estado) return;
        inicio = { px: ev.clientX, x: this._x };
        this._moveu = false;
        h.setPointerCapture(ev.pointerId);
        this.classList.add('sc-drag');
      });
      h.addEventListener('pointermove', ev => {
        if (!inicio) return;
        if (Math.abs(ev.clientX - inicio.px) > 4) this._moveu = true;
        this._mover(inicio.x + (ev.clientX - inicio.px), false);
      });
      const soltar = () => {
        if (!inicio) return;
        inicio = null;
        this.classList.remove('sc-drag');
        if (this._x / this._max() >= LIMITE) this._confirmar();
        else this._mover(0, true);
      };
      h.addEventListener('pointerup', soltar);
      h.addEventListener('pointercancel', soltar);
      h.addEventListener('lostpointercapture', soltar);

      // Teclado: Enter / Espaço / seta para a direita confirmam
      h.addEventListener('keydown', ev => {
        if (this.dataset.estado) return;
        if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowRight') {
          ev.preventDefault();
          this._confirmar();
        }
      });
      // Clique simples (sem arrastar) só dá uma dica visual
      h.addEventListener('click', ev => {
        if (ev.detail === 0) return; // veio do teclado, já tratado
        if (!this.dataset.estado && !this._moveu) this._dica();
      });

      window.addEventListener('resize', () => {
        if (this.dataset.estado === 'ok') this._mover(this._max(), false);
        else if (!this.dataset.estado) this._mover(0, false);
      });
    }

    _dica() {
      this._mover(this._max() * 0.22, true);
      setTimeout(() => { if (!this.dataset.estado) this._mover(0, true); }, 260);
    }

    _confirmar() {
      this._mover(this._max(), true);
      this.dataset.estado = 'enviando';
      const ev = new CustomEvent('confirmar', { cancelable: true, bubbles: true });
      const seguiu = this.dispatchEvent(ev);
      if (!seguiu) { this.recusar(); return; }
      setTimeout(() => this.concluir(), 450);
    }

    /** Volta ao início com um tremido (ex.: formulário com erro). */
    recusar() {
      delete this.dataset.estado;
      this.classList.remove('sc-shake'); void this.offsetWidth; this.classList.add('sc-shake');
      setTimeout(() => this._mover(0, true), 120);
    }

    /** Mostra o estado de sucesso. */
    concluir() {
      this.dataset.estado = 'ok';
      this._mover(this._max(), true);
      this._label.textContent = this.getAttribute('texto-ok') || 'Confirmado';
      this._label.style.opacity = '1';
      this._handle.setAttribute('aria-label', this._label.textContent);
    }

    /** Volta ao estado inicial. */
    reset() {
      if (!this._pronto) return;
      delete this.dataset.estado;
      this.classList.remove('sc-shake');
      this._label.textContent = this.getAttribute('texto') || 'Deslize para confirmar';
      this._mover(0, false);
    }
  }

  customElements.define('tg-slide-confirm', TGSlideConfirm);
})();
