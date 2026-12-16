const AUTH_URL = '/api/auth';
const IRRIGATION_URL = '/api/irrigation';
const REPORTING_URL = '/api/reporting';

const $ = (id) => document.getElementById(id);
let token = sessionStorage.getItem('token');

function showMessage(text, isError = false) {
  const el = $('message');
  el.textContent = text;
  el.className = isError ? 'error' : 'success';
}

function render() {
  const connected = Boolean(token);
  $('auth-section').hidden = connected;
  $('app-section').hidden = !connected;
  $('logout').hidden = !connected;
  if (connected) refresh();
}

function logout(text = 'Vous êtes déconnecté.') {
  token = null;
  sessionStorage.removeItem('token');
  render();
  showMessage(text);
}

async function api(url, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && token) {
    logout('Session expirée, reconnectez-vous.');
  }
  if (!res.ok) {
    throw new Error(data.error || `Erreur ${res.status}`);
  }
  return data;
}

const get = (url) => api(url);
const post = (url, body) => api(url, { method: 'POST', body: JSON.stringify(body) });
const patch = (url, body) => api(url, { method: 'PATCH', body: JSON.stringify(body) });

function cell(text) {
  const td = document.createElement('td');
  td.textContent = text;
  return td;
}

function emptyRow(columns, text) {
  const tr = document.createElement('tr');
  const td = cell(text);
  td.colSpan = columns;
  td.className = 'empty';
  tr.append(td);
  return tr;
}

function renderParcelles(parcelles) {
  const body = $('parcelles-body');
  body.replaceChildren();
  if (parcelles.length === 0) {
    body.append(emptyRow(5, 'Aucune parcelle pour le moment.'));
  }
  parcelles.forEach((p) => {
    const tr = document.createElement('tr');

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'small danger';
    deleteButton.textContent = 'Supprimer';
    deleteButton.addEventListener('click', () => deleteParcelle(p));
    const actionCell = document.createElement('td');
    actionCell.append(deleteButton);

    tr.append(cell(p.id), cell(p.nom), cell(p.surface_ha), cell(p.culture), actionCell);
    body.append(tr);
  });

  const select = $('a-parcelle');
  select.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Choisir une parcelle';
  select.append(placeholder);
  parcelles.forEach((p) => {
    const option = document.createElement('option');
    option.value = p.id;
    option.textContent = `${p.nom} (n° ${p.id})`;
    select.append(option);
  });
}

function renderArrosages(arrosages) {
  const body = $('arrosages-body');
  body.replaceChildren();
  if (arrosages.length === 0) {
    body.append(emptyRow(6, 'Aucun arrosage planifié.'));
  }
  arrosages.forEach((a) => {
    const tr = document.createElement('tr');

    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.step = '0.01';
    input.value = a.volume_reel_l ?? '';
    input.setAttribute('aria-label', `Consommation réelle de l'arrosage ${a.id}`);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'small';
    button.textContent = 'Enregistrer';
    button.addEventListener('click', () => saveReal(a.id, input.value));

    const box = document.createElement('div');
    box.className = 'reel-box';
    box.append(input, button);
    const reelCell = document.createElement('td');
    reelCell.append(box);

    const ecart =
      a.volume_reel_l === null
        ? '—'
        : (Number(a.volume_reel_l) - Number(a.volume_l)).toFixed(2);

    tr.append(
      cell(a.date_arrosage),
      cell(a.parcelle_nom),
      cell(a.duree_min),
      cell(a.volume_l),
      reelCell,
      cell(ecart)
    );
    body.append(tr);
  });
}

function barre(type, valeur, maximum) {
  const track = document.createElement('div');
  track.className = 'bar-track';

  const bar = document.createElement('div');
  bar.className = `bar ${type}`;
  bar.style.width = valeur === null ? '0%' : `${(valeur / (maximum || 1)) * 70}%`;

  const text = document.createElement('span');
  text.className = 'bar-value';
  text.textContent = valeur === null ? 'non saisi' : `${valeur} L`;

  track.append(bar, text);
  return track;
}

function renderRapport(lignes) {
  const body = $('rapport-body');
  const chart = $('rapport-chart');
  body.replaceChildren();
  chart.replaceChildren();

  if (lignes.length === 0) {
    body.append(emptyRow(6, 'Aucune donnée de consommation pour le moment.'));
    return;
  }

  const maximum = Math.max(...lignes.map((l) => Math.max(l.prevu_l, l.reel_l ?? 0)));

  lignes.forEach((l) => {
    const tr = document.createElement('tr');
    tr.append(
      cell(l.mois),
      cell(l.parcelle),
      cell(l.nb_arrosages),
      cell(l.prevu_l),
      cell(l.reel_l ?? '—'),
      cell(l.ecart_l ?? '—')
    );
    body.append(tr);

    const row = document.createElement('div');
    row.className = 'bar-row';
    const label = document.createElement('div');
    label.className = 'bar-label';
    label.textContent = `${l.mois} · ${l.parcelle}`;
    row.append(label, barre('prevu', l.prevu_l, maximum), barre('reel', l.reel_l, maximum));
    chart.append(row);
  });
}

async function loadParcelles() {
  renderParcelles(await get(`${IRRIGATION_URL}/parcelles`));
}

async function loadArrosages() {
  renderArrosages(await get(`${IRRIGATION_URL}/arrosages`));
}

async function loadRapport() {
  renderRapport(await get(`${REPORTING_URL}/rapports/consommation`));
}

async function refresh() {
  const resultats = await Promise.allSettled([
    loadParcelles(),
    loadArrosages(),
    loadRapport(),
  ]);
  const echec = resultats.find((r) => r.status === 'rejected');
  if (echec) showMessage(echec.reason.message, true);
}

async function saveReal(id, value) {
  if (value === '') {
    showMessage('Saisissez le volume réellement consommé.', true);
    return;
  }
  try {
    await patch(`${IRRIGATION_URL}/arrosages/${id}`, { volume_reel_l: Number(value) });
    showMessage('Consommation réelle enregistrée.');
    await Promise.all([loadArrosages(), loadRapport()]);
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function deleteParcelle(parcelle) {
  const question = `Supprimer la parcelle « ${parcelle.nom} » et tous ses arrosages ?`;
  if (!window.confirm(question)) return;
  try {
    await api(`${IRRIGATION_URL}/parcelles/${parcelle.id}`, { method: 'DELETE' });
    showMessage(`Parcelle « ${parcelle.nom} » supprimée.`);
    await Promise.all([loadParcelles(), loadArrosages(), loadRapport()]);
  } catch (err) {
    showMessage(err.message, true);
  }
}

function credentials() {
  return { email: $('email').value.trim(), password: $('password').value };
}

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await post(`${AUTH_URL}/login`, credentials());
    token = data.token;
    sessionStorage.setItem('token', token);
    render();
    showMessage('Connexion réussie.');
  } catch (err) {
    showMessage(err.message, true);
  }
});

$('register-btn').addEventListener('click', async () => {
  try {
    await post(`${AUTH_URL}/register`, credentials());
    showMessage('Compte créé. Vous pouvez maintenant vous connecter.');
  } catch (err) {
    showMessage(err.message, true);
  }
});

$('parcelle-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const parcelle = await post(`${IRRIGATION_URL}/parcelles`, {
      nom: $('p-nom').value.trim(),
      surface_ha: Number($('p-surface').value),
      culture: $('p-culture').value.trim(),
    });
    showMessage(`Parcelle « ${parcelle.nom} » créée.`);
    e.target.reset();
    await loadParcelles();
  } catch (err) {
    showMessage(err.message, true);
  }
});

$('arrosage-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const arrosage = await post(`${IRRIGATION_URL}/arrosages`, {
      parcelle_id: Number($('a-parcelle').value),
      date_arrosage: $('a-date').value,
      duree_min: Number($('a-duree').value),
      volume_l: Number($('a-volume').value),
    });
    showMessage(`Arrosage planifié le ${arrosage.date_arrosage}.`);
    e.target.reset();
    await Promise.all([loadArrosages(), loadRapport()]);
  } catch (err) {
    showMessage(err.message, true);
  }
});

$('logout').addEventListener('click', () => logout());

render();