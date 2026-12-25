const HUE_START = 60; // a színsáv sárgánál kezdődik, mint a képen

class StarProjectorCard extends HTMLElement {
  static async getConfigElement() {
    const version = new URL(import.meta.url).search;
    await import(`./star-projector-card-editor.js${version}`);
    return document.createElement('star-projector-card-editor');
  }

  static getStubConfig(hass) {
    const find = (domain, match) => Object.keys(hass.states).find(
      (id) => id.startsWith(`${domain}.`) && id.includes('star') && match(id)) || '';
    return {
      power: find('switch', (id) => !id.includes('laser')),
      laser: find('switch', (id) => id.includes('laser')),
      light: find('light', () => true),
    };
  }

  setConfig(config) {
    for (const key of ['power', 'laser', 'light']) {
      if (!(key in config)) throw new Error(`Missing entity: ${key}`);
    }
    this._config = config;
    this._build();
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._config) this._update();
  }

  getCardSize() { return 3; }
  getGridOptions() { return { columns: 12, rows: 'auto' }; }

  _build() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `
      <style>
        ha-card { padding: 12px 16px; display: flex; flex-direction: column; gap: 14px; }
        .top { display: flex; align-items: center; gap: 6px; }
        .info { flex: 1; min-width: 0; cursor: pointer; }
        .name { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .bri { flex: 1.3 1 0; min-width: 0; }
        .name, .state { line-height: 1.4; }
        .state { font-size: 12px; color: var(--secondary-text-color); }
        button { --c: var(--state-inactive-color, #9e9e9e); width: 40px; height: 40px; flex: none;
          border: 0; border-radius: 50%; padding: 0; cursor: pointer; color: var(--c);
          background: color-mix(in srgb, var(--c) 22%, transparent); }
        button:disabled { opacity: .35; cursor: default; }
        button:focus-visible, input:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        input { -webkit-appearance: none; appearance: none; width: 100%; height: 42px; margin: 0;
          border-radius: 12px; overflow: hidden; cursor: pointer; touch-action: pan-y; }
        input[hidden] { display: none; }
        input::-webkit-slider-thumb { -webkit-appearance: none; box-sizing: border-box;
          width: 20px; height: 42px; border-radius: 10px; border: 3px solid #fff;
          background: transparent; box-shadow: 0 0 3px rgba(0,0,0,.4); }
        input::-moz-range-thumb { box-sizing: border-box; width: 20px; height: 48px;
          border-radius: 10px; border: 3px solid #fff; background: transparent; }
        .bri { position: relative; height: 42px; border-radius: 12px; overflow: hidden;
          background: color-mix(in srgb, var(--c) 20%, transparent); }
        .bri[hidden] { display: none; }
        .bri:has(input:focus-visible) { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        .bar { position: absolute; inset: 0 auto 0 0; border-radius: 0 8px 8px 0; background: var(--c);
          width: calc(14.5px + var(--v, 0) * (100% - 14.5px)); }
        .bar::after { content: ""; position: absolute; right: 5px; top: 25%; width: 4px; height: 50%;
          border-radius: 4px; background: #fff; }
        .bri input { position: absolute; inset: 0; opacity: 0; }
        .hue { background: linear-gradient(to right,
          #ff0, #0f0, #0ff, #00f, #f0f, #f00, #ff0); }
      </style>
      <ha-card>
        <div class="top">
          <button data-key="power"><ha-icon></ha-icon></button>
          <button data-key="laser"><ha-icon></ha-icon></button>
          <button data-key="light"><ha-icon></ha-icon></button>
          <div class="info"><div class="name"></div><div class="state"></div></div>
          <div class="bri" hidden><div class="bar"></div><input type="range" min="1" max="100"></div>
        </div>
        <input class="hue" type="range" min="0" max="359" hidden>
      </ha-card>`;

    const $ = (s) => this.shadowRoot.querySelector(s);
    this._briBox = $('.bri');
    this._bri = $('.bri input');
    this._hue = $('.hue');

    this.shadowRoot.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => this._hass.callService('homeassistant', 'toggle', {
        entity_id: this._config[b.dataset.key],
      }));
    });

    $('.info').addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('hass-more-info', {
        bubbles: true, composed: true, detail: { entityId: this._config.light },
      }));
    });

    for (const el of [this._bri, this._hue]) {
      el.addEventListener('pointerdown', () => { this._drag = el; });
      el.addEventListener('pointercancel', () => { this._drag = null; });
      el.addEventListener('pointerup', () => { this._drag = null; });
    }
    this._bri.addEventListener('input', () => {
      this._briBox.style.setProperty('--v', this._bri.value / 100);
    });
    this._bri.addEventListener('change', () => this._setLight({
      brightness_pct: Number(this._bri.value),
    }));
    this._hue.addEventListener('change', () => this._setLight({
      hs_color: [(Number(this._hue.value) + HUE_START) % 360, 100],
    }));
  }

  _text(key, fallback) {
    return this._hass.localize(key) || fallback;
  }

  _setLight(data) {
    this._hass.callService('light', 'turn_on', { entity_id: this._config.light, ...data });
  }

  _update() {
    const c = this._config;
    const icons = {
      power: c.power_icon || 'mdi:power',
      laser: c.laser_icon || 'mdi:laser-pointer',
      light: c.light_icon || 'mdi:lightbulb',
    };
    const colors = {
      power: 'var(--state-switch-on-color, var(--state-active-color, #ffc107))',
      laser: 'var(--success-color, #43a047)',
    };
    const light = this._hass.states[c.light];
    const on = light?.state === 'on';
    const rgb = light?.attributes.rgb_color;
    const lightColor = rgb ? `rgb(${rgb.join(',')})` : 'var(--state-light-on-color, #ffc107)';
    colors.light = lightColor;

    this.shadowRoot.querySelectorAll('button').forEach((b) => {
      const key = b.dataset.key;
      const st = this._hass.states[c[key]];
      const active = st?.state === 'on';
      b.disabled = !st || st.state === 'unavailable';
      b.setAttribute('aria-pressed', active);
      b.title = st?.attributes.friendly_name || c[key];
      b.querySelector('ha-icon').icon = icons[key];
      if (active) b.style.setProperty('--c', colors[key]);
      else b.style.removeProperty('--c');
    });

    const pct = Math.max(1, Math.round((light?.attributes.brightness || 0) / 2.55));
    this.shadowRoot.querySelector('.name').textContent =
      c.name || light?.attributes.friendly_name || 'Star projector';
    this.shadowRoot.querySelector('.state').textContent =
      !light ? this._text('state.default.unavailable', 'Unavailable')
        : on && light.attributes.brightness
          ? this._hass.formatEntityAttributeValue(light, 'brightness')
          : this._hass.formatEntityState(light);
    this._bri.setAttribute('aria-label', this._text('ui.card.light.brightness', 'Brightness'));
    this._hue.setAttribute('aria-label', this._text('ui.card.light.color', 'Color'));

    const modes = light?.attributes.supported_color_modes || [];
    this._briBox.hidden = !on || !modes.some((m) => m !== 'onoff');
    this._hue.hidden = !on || !modes.some((m) => ['hs', 'rgb', 'rgbw', 'rgbww', 'xy'].includes(m));

    this._briBox.style.setProperty('--c', lightColor);
    if (this._drag !== this._bri) {
      this._bri.value = pct;
      this._briBox.style.setProperty('--v', pct / 100);
    }
    const hs = light?.attributes.hs_color;
    if (hs && this._drag !== this._hue) {
      this._hue.value = Math.round((hs[0] - HUE_START + 360) % 360);
    }
  }
}

customElements.define('star-projector-card', StarProjectorCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'star-projector-card',
  name: 'Star projector card',
  description: 'Main switch, laser and color lamp on one card',
});
