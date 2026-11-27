(() => {
  const root = document.getElementById('homelab-showcase');
  const get = id => root.querySelector('#hl-' + id);
  const { products, racks, shippingCents } = JSON.parse(document.getElementById('hl-products').textContent);
  const eur = new Intl.NumberFormat('de-DE', {style:'currency',currency:'EUR'});
  const money = cents => eur.format(cents / 100);
  const dateFormat = new Intl.DateTimeFormat('de-DE', {dateStyle:'medium', timeZone:'UTC'});
  const storageKey = 'homelab-rack-planer:v1';
  let preferences;
  try { preferences = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Storage is optional. */ }
  const owned = new Set(Array.isArray(preferences?.owned) ? preferences.owned.filter(id => Object.hasOwn(products,id)) : ['switch','hdd']);
  let rack = 't1';
  let selected = rack;

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify({owned:[...owned]})); } catch { /* State still works for this session. */ }
  }

  const viewer = createRackViewer(get('model'), get('view'), part => select(part === 'rack' ? rack : part), setZoom);
  const zoomOut = get('zoom-out');
  const zoomIn = get('zoom-in');
  let zoom = 100;

  function setZoom(percent) {
    zoom = Math.max(75, Math.min(175, percent));
    get('zoom').textContent = Math.round(zoom) + ' %';
    zoomOut.disabled = zoom <= 75;
    zoomIn.disabled = zoom >= 175;
    viewer.setZoom(zoom / 100);
  }

  zoomOut.addEventListener('click', () => setZoom(zoom - 25));
  zoomIn.addEventListener('click', () => setZoom(zoom + 25));
  const updateModel = () => viewer.update(rack, selected, owned.has('hdd'));

  const fit = {
    t1:'Bei getrennten Ablagen muss die 2-HE-Blindblende entfallen. Die gezeigte Variante mit Blende setzt eine geteilte Ablage voraus.',
    t2:'Rund 5 HE für ICY BOX, Ablage und Belüftung. Die Festplatte muss 3,5-Zoll-SATA sein.'
  };

  function select(id) {
    selected = id;
    const item = products[id];
    const link = get('link');
    get('product-name').textContent = id === 'hdd' ? '1-TB-HDD' : item.name;
    get('model-selection').textContent = get('product-name').textContent;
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

    updateModel();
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
  render();
})();
