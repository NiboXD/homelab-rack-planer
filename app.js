(() => {
  const root = document.getElementById('homelab-showcase');
  const get = id => root.querySelector('#hl-' + id);
  const { products, racks, shippingCents } = JSON.parse(document.getElementById('hl-products').textContent);
  const money = cents => new Intl.NumberFormat('de-DE', {style:'currency',currency:'EUR'}).format(cents / 100);
  const berlin = new Intl.DateTimeFormat('de-DE', {
    dateStyle:'short', timeStyle:'short', timeZone:'Europe/Berlin'
  });
  let rack = 't2';
  let selected = rack;
  let step = 0;
  let snapshot = null;
  const included = () => rack === 't2' && get('included').checked;
  const bundled = id => id === 'panel' && included();
  const amount = () => racks[rack].reduce((sum,id) => sum + (bundled(id) ? 0 : products[id].planningCents), shippingCents);

  function price(id) {
    const item = products[id];
    const entry = snapshot?.[id];
    if (!entry) return { text:'Preisquelle nicht verbunden' };
    const checked = Date.parse(entry.checkedAt);
    const expiry = Date.parse(entry.expiresAt);
    const now = Date.now();
    const failed = entry.status === 'failed';
    if (entry.productUrl !== item.url || entry.currency !== item.currency ||
        !Number.isFinite(checked) || checked > now || !(expiry > now && expiry > checked)) {
      return { text:'Kein aktueller Preis verfügbar' + (failed ? ' · Abruf fehlgeschlagen' : '') };
    }
    const timestamp = ' · geprüft am ' + berlin.format(checked) + ' (Berlin)';
    const validAmount = Number.isSafeInteger(entry.cents) && entry.cents >= 0;
    if (failed) {
      return { text:(validAmount && entry.availability === 'in_stock'
        ? 'Letzter bestätigter Preis ' + money(entry.cents) + timestamp
        : 'Kein aktueller Preis verfügbar') + ' · Abruf fehlgeschlagen' };
    }
    if (entry.status === 'ok' && entry.availability === 'out_of_stock') {
      return { text:'Ausverkauft' + timestamp };
    }
    if (entry.status === 'ok' && entry.availability === 'in_stock' && validAmount) {
      return { cents:entry.cents, text:'Händlerpreis ' + money(entry.cents) + ' · lieferbar' + timestamp };
    }
    return { text:'Kein aktueller Preis verfügbar' + timestamp };
  }

  function select(id) {
    selected = id;
    const item = products[id];
    const link = get('link');
    const target = bundled(id) ? products.t2 : item;
    const variant = item.variant ? ' ' + item.variant + '.' : '';
    get('detail').textContent = bundled(id)
      ? 'Das mitgelieferte T2-Patchpanel ersetzt das separat ausgewählte Patchpanel.'
      : item.description + variant + (id === 'dell' && rack === 't2' ? ' Die ICY BOX ist per USB angeschlossen.' : '');
    link.hidden = !target.url;
    if (target.url) link.href = target.url;
    else link.removeAttribute('href');
    link.textContent = bundled(id) ? 'Direkt zum T2 bei Amazon DE' : 'Direkt zum Produkt bei ' + target.merchant;
    link.setAttribute('aria-label',link.textContent + ' · ' + target.name);
    get('price-detail').textContent = bundled(id) || !item.url ? '' : price(id).text;
    root.querySelectorAll('[data-part]').forEach(part =>
      part.classList.toggle('hl-lit', part.dataset.part === (id === rack ? 'rack' : id)));
    get('rows').querySelectorAll('button').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.product === id)));
  }

  const fit = {
    t1:'Mit getrennten Ablagen sind es 8,5 HE mit Blende und 6,5 HE ohne Blende. Die Skizze mit Blende setzt eine geteilte Ablage voraus. Bei getrennten Ablagen muss die Blende entfallen.',
    t2:'Etwa 5 HE für ICY BOX, Ablage und etwas Luft. Die separate 2-HE-Blende entfällt.'
  };

  function showSlide(highlight = true) {
    const slides = [
      ['Der Aufbau', 'Touchscreen, Patchpanel und Switch sitzen oben. Zwei der fünf weißen Patchkabel sind aktiv, drei dienen der Optik. ' + fit[rack], rack],
      ['Zwei Rechner, zwei Aufgaben', 'Der Dell betreibt Minecraft mit Playit, Jellyfin, Immich, Paperless, den Musikserver und Test-VMs. ' +
        (rack === 't2' ? 'Die ICY BOX hängt per USB am Dell. ' : '') +
        'Der Pi übernimmt Home Assistant und den DNS-Filter mit Pi-hole oder AdGuard Home. Beide Dienste bleiben beim Dell-Neustart erreichbar, solange Pi und Netzwerk laufen.', 'dell'],
      ['Das Budget', rack.toUpperCase() + ' · Planungsstand ' + money(amount()) +
        (included() ? ' mit mitgeliefertem Patchpanel.' : ' mit separat ausgewähltem Patchpanel.') +
        ' 5,95 € Reichelt-Versand enthalten. Dell mit kostenlosem Standardversand angesetzt. Amazon-Versand und zusätzliche Rackböden bleiben offen.', rack === 't2' ? 'icy' : rack]
    ];
    const [title, body, id] = slides[step];
    get('slide-title').textContent = title;
    get('slide-text').textContent = body;
    get('step').textContent = (step + 1) + ' von 3';
    get('prev').disabled = step === 0;
    get('next').disabled = step === 2;
    if (highlight) select(id);
  }

  function render() {
    get('total').textContent = money(amount());
    get('height').textContent = rack === 't2' ? 'ca. 11,5 / 12 HE' : 'ca. 8,5 / 8 HE mit Blende · 6,5 HE ohne Blende';
    get('fit').textContent = fit[rack];
    get('t1').setAttribute('aria-pressed', String(rack === 't1'));
    get('t2').setAttribute('aria-pressed', String(rack === 't2'));
    root.querySelector('[data-part="rack"]').setAttribute('aria-label',
      'Schwarzes Rack mit Touchscreen, Patchpanel, fünf Kabeln, Switch, Dell, Pi und Steckdosenleiste. ' +
      (rack === 't1' ? 'Mit 2-HE-Blindblende.' : 'Mit ICY BOX und zwei Schächten, einer bei passender SATA-Festplatte belegt.'));
    for (const id of ['icy','blank']) root.querySelector('[data-part="' + id + '"]').hidden = !racks[rack].includes(id);
    get('option').hidden = rack === 't1';
    get('ports').hidden = included();
    get('panel-label').textContent = included() ? 'Mitgeliefertes Patchpanel' : 'Patchpanel';

    const required = racks[rack].filter(id => products[id].url && !bundled(id));
    const available = required.map(price).filter(result => result.cents !== undefined);
    const missing = required.length - available.length;
    const subtotal = money(available.reduce((sum,result) => sum + result.cents, 0));
    const shipping = ' · aktueller Versand offen';
    const sourceStatus = snapshot ? '' : 'Preisquelle nicht verbunden · ';
    get('live').textContent = sourceStatus + (missing
      ? 'Händlerpreis-Teilsumme ' + subtotal + ' · ' + missing + ' von ' + required.length + ' Preisen fehlen'
      : 'Aktuelle Artikelsumme ' + subtotal) + shipping;

    get('rows').replaceChildren(...racks[rack].map(id => {
      const item = products[id];
      const row = document.createElement('div');
      const button = document.createElement('button');
      const value = document.createElement('strong');
      row.className = 'hl-row';
      button.type = 'button';
      button.dataset.product = id;
      button.textContent = bundled(id) ? 'Mitgeliefertes Patchpanel' : item.name;
      button.addEventListener('click', () => select(id));
      value.textContent = bundled(id) ? 'Inklusive' : item.url ? money(item.planningCents) : 'Vorhanden';
      row.append(button,value);
      if (item.url && !bundled(id)) {
        const status = document.createElement('small');
        status.textContent = item.merchant + ' · ' + price(id).text;
        row.append(status);
      }
      return row;
    }));
    const current = racks[rack].includes(selected) ? selected : rack;
    select(current);
    showSlide(false);
  }

  for (const id of ['t1','t2']) {
    get(id).addEventListener('click', () => {
      if (rack === id) return;
      rack = selected = id;
      step = 0;
      render();
    });
  }
  get('included').addEventListener('change',render);
  get('talk').addEventListener('click', () => {
    const panel = get('present');
    panel.hidden = !panel.hidden;
    get('talk').setAttribute('aria-expanded', String(!panel.hidden));
    get('talk').textContent = panel.hidden ? 'Vortragsansicht öffnen' : 'Vortragsansicht schließen';
    if (!panel.hidden) {
      showSlide();
      panel.scrollIntoView({block:'nearest'});
    }
  });
  get('prev').addEventListener('click', () => { step--; showSlide(); });
  get('next').addEventListener('click', () => { step++; showSlide(); });
  render();

  // The inline version and the double-click version use only the embedded planning data.
  if (root.hasAttribute('data-prices') && /^https?:$/.test(location.protocol)) {
    fetch('./prices.json', {cache:'no-store'})
      .then(response => {
        if (!response.ok) throw new Error('Price snapshot unavailable');
        return response.json();
      })
      .then(data => {
        if (!data || Array.isArray(data) || typeof data !== 'object') throw new Error('Invalid price snapshot');
        snapshot = Object.keys(data).length ? data : null;
        render();
        if (snapshot) setInterval(render, 60_000);
      })
      .catch(() => { get('live').textContent += ' · Preisstand konnte nicht geladen werden'; });
  }
})();
