const LABELS = {
  en: { power: 'Main switch', laser: 'Laser switch', light: 'Lamp', name: 'Name',
    power_icon: 'Main button icon', laser_icon: 'Laser button icon', light_icon: 'Lamp button icon' },
  hu: { power: 'Főkapcsoló', laser: 'Lézer kapcsoló', light: 'Lámpa', name: 'Név',
    power_icon: 'Főkapcsoló ikon', laser_icon: 'Lézer ikon', light_icon: 'Lámpa ikon' },
};

const toggle = { entity: { domain: ['switch', 'light', 'input_boolean'] } };
const SCHEMA = [
  { name: 'power', required: true, selector: toggle },
  { name: 'laser', required: true, selector: toggle },
  { name: 'light', required: true, selector: { entity: { domain: 'light' } } },
  { name: 'name', selector: { text: {} } },
  { name: 'power_icon', selector: { icon: { placeholder: 'mdi:power' } } },
  { name: 'laser_icon', selector: { icon: { placeholder: 'mdi:laser-pointer' } } },
  { name: 'light_icon', selector: { icon: { placeholder: 'mdi:lightbulb' } } },
];

class StarProjectorCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _render() {
    if (!this._config || !this._hass) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (field) =>
        (LABELS[this._hass.language] || LABELS.en)[field.name];
      this._form.addEventListener('value-changed', (ev) => {
        ev.stopPropagation();
        this.dispatchEvent(new CustomEvent('config-changed', {
          bubbles: true, composed: true, detail: { config: ev.detail.value },
        }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = SCHEMA;
    this._form.data = this._config;
  }
}

customElements.define('star-projector-card-editor', StarProjectorCardEditor);
