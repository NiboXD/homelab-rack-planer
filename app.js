(() => {
  const root = document.getElementById('homelab-showcase');
  const get = id => root.querySelector('#hl-' + id);
  const { products, racks, shippingCents } = JSON.parse(document.getElementById('hl-products').textContent);
  const eur = new Intl.NumberFormat('de-DE', {style:'currency',currency:'EUR'});
  const money = cents => eur.format(cents / 100);
  const dateFormat = new Intl.DateTimeFormat('de-DE', {dateStyle:'medium', timeZone:'UTC'});
  const storageKey = 'homelab-rack-planer:v1';
  const themes = [...get('theme').options].map(option => option.value);
  let preferences;
  try { preferences = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Storage is optional. */ }
  const owned = new Set(Array.isArray(preferences?.owned) ? preferences.owned.filter(id => Object.hasOwn(products,id)) : ['switch','hdd']);
  let theme = themes.includes(preferences?.theme) ? preferences.theme : 'dark';
  let rack = 't1';
  let selected = rack;

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify({theme, owned:[...owned]})); } catch { /* State still works for this session. */ }
  }

  function setTheme() {
    root.dataset.theme = theme;
    get('theme').value = theme;
  }

  const parts = [...root.querySelectorAll('[data-part]')];
  const hardware = Object.fromEntries(parts.map(part => [part.dataset.part, part]));
  const partFor = id => id === 't1' || id === 't2' ? hardware.rack : hardware[id];
  const fit = {
    t1:'Bei getrennten Ablagen muss die 2-HE-Blindblende entfallen. Die gezeigte Variante mit Blende setzt eine geteilte Ablage voraus.',
    t2:'Rund 5 HE für ICY BOX, Ablage und Belüftung. Die Festplatte muss 3,5-Zoll-SATA sein.'
  };

  function select(id) {
    selected = id;
    const item = products[id];
    const link = get('link');
    get('product-name').textContent = id === 'hdd' ? '1-TB-HDD' : item.name;
    get('variant').textContent = item.variant ?? '';
    get('detail').textContent = id === 'switch' ? '8-Port-Gigabit-Switch fürs lokale Netzwerk.'
      : id === 'hdd' ? 'Belegt einen Schacht der ICY BOX, sofern sie 3,5-Zoll-SATA ist.'
      : item.description + (id === 'dell' && rack === 't2' ? ' Die ICY BOX ist per USB angeschlossen.' : '');
    get('owned').setAttribute('aria-pressed', String(owned.has(id)));
    link.hidden = !item.url;
    if (item.url) link.href = item.url;
    else link.removeAttribute('href');
    get('merchant').textContent = item.merchant ?? '';
    const checked = /^\d{4}-\d{2}-\d{2}$/.test(item.checkedOn ?? '') ? Date.parse(item.checkedOn) : NaN;
    const priceDate = Number.isFinite(checked) && new Date(checked).toISOString().slice(0,10) === item.checkedOn
      ? ' · manuell geprüft am ' + dateFormat.format(checked) : '';
    get('price-detail').textContent = owned.has(id) ? 'Gehört zu deinem Bestand.'
      : item.url ? 'Planungspreis ' + money(item.planningCents) + priceDate
      : 'Preis offen. Für diesen Artikel ist kein Händlerangebot hinterlegt.';

    parts.forEach(part => part.classList.toggle('hl-lit', part === partFor(id)));
    get('rows').querySelectorAll('button').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.product === id)));
  }

  function render() {
    const items = racks[rack];
    const remaining = items.filter(id => !owned.has(id));
    const priced = remaining.filter(id => products[id].url);
    const planningShipping = priced.some(id => products[id].merchant === 'Reichelt') ? shippingCents : 0;
    const planning = priced.reduce((sum,id) => sum + products[id].planningCents, planningShipping);
    const open = remaining.length - priced.length;
    const isT2 = rack === 't2';

    get('total').textContent = money(planning);
    get('shipping').textContent = (planningShipping ? 'Planungsstand inkl. ' + money(planningShipping) + ' Reichelt-Versand' : 'Planungsstand') +
      (open ? ' · ' + open + (open === 1 ? ' Preis offen' : ' Preise offen') : '');
    get('height').textContent = isT2 ? 'ca. 11,5 von 12 HE' : 'ca. 8,5 von 8 HE';
    get('height-note').textContent = isT2 ? 'Platzbedarf mit ICY BOX und Ablage' : 'Mit Blende und getrennten Ablagen. Ohne Blende: 6,5 HE.';
    get('inventory').textContent = (items.length - remaining.length) + ' von ' + items.length;
    get('fit').textContent = fit[rack];
    get('rack-size').textContent = '10 Zoll · ' + (isT2 ? '12 HE' : '8 HE');
    get('t1').setAttribute('aria-pressed', String(!isT2));
    get('t2').setAttribute('aria-pressed', String(isT2));
    hardware.rack.setAttribute('aria-label', 'Schematische Rackfront mit Touchscreen, Patchpanel, fünf Kabeln, Switch, Dell, Pi und Steckdosenleiste. ' +
      (isT2 ? 'Mit ICY BOX und zwei Laufwerksschächten.' : 'Mit 2-HE-Blindblende.'));
    hardware.icy.hidden = !isT2;
    hardware.blank.hidden = isT2;
    hardware.hdd.classList.toggle('is-loaded', owned.has('hdd'));
    get('drive-state').textContent = owned.has('hdd') ? '1 TB · bei passender SATA-HDD' : 'Schacht 1 · frei';

    const activeProduct = document.activeElement?.dataset.product;
    get('rows').replaceChildren(...items.map(id => {
      const item = products[id];
      const button = document.createElement('button');
      const name = document.createElement('strong');
      const value = document.createElement('small');
      button.className = owned.has(id) ? 'hl-row is-owned' : 'hl-row';
      button.type = 'button';
      button.dataset.product = id;
      name.textContent = id === 'hdd' ? '1-TB-HDD' : item.name;
      value.textContent = owned.has(id) ? 'Vorhanden' : item.url ? money(item.planningCents) : 'Preis offen';
      button.addEventListener('click', () => select(id));
      button.append(name,value);
      return button;
    }));
    select(selected);
    if (items.includes(activeProduct)) get('rows').querySelector('[data-product="' + activeProduct + '"]').focus();
  }

  for (const ports of root.querySelectorAll('[data-ports]')) {
    const count = Number(ports.dataset.ports);
    ports.style.setProperty('--ports', count);
    ports.append(...Array.from({length:count}, () => document.createElement('i')));
  }

  for (const id of ['t1','t2']) {
    get(id).addEventListener('click', () => {
      if (rack === id) return;
      rack = selected = id;
      render();
    });
  }
  get('owned').addEventListener('click', () => {
    if (owned.has(selected)) owned.delete(selected);
    else owned.add(selected);
    save();
    render();
  });
  get('theme').addEventListener('change', event => {
    theme = event.currentTarget.value;
    setTheme();
    save();
  });
  setTheme();
  render();
})();
