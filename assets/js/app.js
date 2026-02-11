(() => {
  const state = {
    session: JSON.parse(localStorage.getItem('tmc-session') || 'null'),
    selectedBrand: localStorage.getItem('tmc-brand') || '',
    selection: JSON.parse(localStorage.getItem('tmc-selection') || '[]'),
    viewMode: 'grid',
    drawer: false,
    data: { brands: [], models: {}, contents: [], users: [] },
    filters: { query: '', year: '', fileType: '', model: '', language: '', only2026: false }
  };

  const view = document.getElementById('view');
  const topbar = document.getElementById('topbar');
  const sidebar = document.getElementById('sidebar');
  const toastStack = document.getElementById('toastStack');

  const roleLabel = {
    staff: 'Personnel Trigano VDL', dealer: 'Distributeur / Agent', 'press-specialized': 'Presse spécialisée', 'press-general': 'Presse généraliste'
  };

  const icon = (t) => ({ pdf:'📄', jpg:'🖼️', mp4:'🎞️', zip:'🗜️', tool:'🧮' }[t] || '📁');
  const persist = () => {
    localStorage.setItem('tmc-session', JSON.stringify(state.session));
    localStorage.setItem('tmc-brand', state.selectedBrand || '');
    localStorage.setItem('tmc-selection', JSON.stringify(state.selection));
  };
  const accentFor = () => state.data.brands.find(b => b.id === state.selectedBrand)?.accent || '#145fac';
  const toast = (msg) => {
    const n = document.createElement('div'); n.className = 'toast'; n.textContent = msg;
    toastStack.append(n); setTimeout(() => n.remove(), 2100);
  };

  const canAccess = (item) => item.access.includes(state.session.role);
  const visibleBrands = () => state.data.brands.filter((b) => state.session.role === 'staff' ? true : b.availableTo.includes(state.session.role));

  const renderLayout = () => {
    if (!state.session) { topbar.classList.add('hidden'); sidebar.classList.add('hidden'); return; }
    document.documentElement.style.setProperty('--accent', accentFor());
    topbar.classList.remove('hidden');
    topbar.innerHTML = `
      <button class="btn ghost mobile-toggle" id="openDrawer">☰</button>
      <div class="brandmark">Trigano VDL Media</div>
      <input id="globalSearch" class="search-spotlight" placeholder="Rechercher contenu, tag, modèle…" value="${state.filters.query || ''}" />
      <select class="chip" id="quickBrand"><option value="">Marque</option>${visibleBrands().map(b=>`<option ${b.id===state.selectedBrand?'selected':''} value="${b.id}">${b.name}</option>`).join('')}</select>
      <div class="user-badge">${state.session.name} · ${roleLabel[state.session.role]}</div>
      <button class="btn ghost" id="logoutBtn">Déconnexion</button>`;
    document.getElementById('logoutBtn').onclick = () => { state.session = null; state.selectedBrand=''; persist(); Router.navigate('/login'); };
    document.getElementById('quickBrand').onchange = (e) => { state.selectedBrand = e.target.value; persist(); if (state.selectedBrand) Router.navigate('/dashboard'); };
    document.getElementById('globalSearch').oninput = (e) => { state.filters.query = e.target.value; if (Router.parse().path === '/contents') Router.navigate('/contents'); };
    document.getElementById('openDrawer').onclick = () => { sidebar.classList.toggle('open'); };

    sidebar.classList.remove('hidden');
    const categories = [...new Set(state.data.contents.filter(c => !state.selectedBrand || c.brand === state.selectedBrand).map(c => c.category))].sort();
    const activeCat = new URLSearchParams(window.location.hash.split('?')[1] || '').get('category') || '';
    sidebar.innerHTML = `<div class="layout-side"><h4>Navigation</h4>
      <button class="nav-item ${Router.parse().path==='/dashboard'?'active':''}" data-route="/dashboard">Dashboard</button>
      <button class="nav-item ${Router.parse().path==='/brands'?'active':''}" data-route="/brands">Choix de marque</button>
      <button class="nav-item ${state.filters.only2026?'active':''}" id="quick2026">Uniquement 2026</button>
      <h4>Catégories</h4>
      ${categories.map(c=>`<button class="nav-item ${activeCat===c?'active':''}" data-cat="${c}">${c}</button>`).join('')}
      <h4>Outils</h4>
      <button class="nav-item ${Router.parse().path==='/price-tool'?'active':''}" data-route="/price-tool">Génération fiche prix</button>
    </div>`;
    sidebar.querySelectorAll('[data-route]').forEach(b => b.onclick = () => Router.navigate(b.dataset.route));
    sidebar.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => Router.navigate(`/contents?category=${encodeURIComponent(b.dataset.cat)}`));
    sidebar.querySelector('#quick2026').onclick = () => { state.filters.only2026 = !state.filters.only2026; Router.navigate('/contents'); };
  };

  const lockGuard = () => { if (!state.session) { Router.navigate('/login'); return false; } return true; };

  const renderLogin = () => {
    topbar.classList.add('hidden'); sidebar.classList.add('hidden');
    view.innerHTML = `<section class="panel view-enter" style="max-width:620px;margin:70px auto;">
      <h1>Connexion privée Trigano VDL</h1><p>Mode démo : sélectionnez un rôle.</p>
      <div class="field"><label>Email</label><input id="email" value="staff@trigano-vdl.demo"></div>
      <div class="field"><label>Mot de passe</label><input type="password" value="demo123"></div>
      <div class="field"><label>Rôle de démonstration</label><select id="role">${Object.entries(roleLabel).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
      <button class="btn primary" id="loginBtn">Se connecter</button>
    </section>`;
    document.getElementById('loginBtn').onclick = () => {
      const role = document.getElementById('role').value;
      const email = document.getElementById('email').value || `${role}@trigano-vdl.demo`;
      state.session = { name: email.split('@')[0], email, role };
      state.selectedBrand = visibleBrands()[0]?.id || 'challenger';
      persist();
      Router.navigate('/brands');
    };
  };

  const renderBrands = () => {
    if (!lockGuard()) return; renderLayout();
    const brands = visibleBrands();
    view.innerHTML = `<section class="view-enter"><div class="list-toolbar"><h1>Choix de marque</h1><input class="chip" id="brandQuery" placeholder="Rechercher une marque"></div>
      <div class="brand-grid" id="brandGrid"></div></section>`;
    const paint = (q='') => {
      const list = brands.filter(b => b.name.toLowerCase().includes(q.toLowerCase()));
      document.getElementById('brandGrid').innerHTML = list.map((b,i)=>`<article class="brand-card fade-stagger" style="--accent:${b.accent};animation-delay:${i*40}ms" tabindex="0" data-id="${b.id}"><h3>${b.name}</h3><p class="cta">Entrer dans l'espace</p></article>`).join('');
      document.querySelectorAll('.brand-card').forEach(card => {
        card.onclick = () => { state.selectedBrand = card.dataset.id; persist(); Router.navigate('/dashboard'); };
        card.onkeydown = (e) => e.key === 'Enter' && card.click();
      });
    };
    paint();
    document.getElementById('brandQuery').oninput = (e) => paint(e.target.value);
  };

  const renderDashboard = () => {
    if (!lockGuard()) return; renderLayout();
    const b = state.data.brands.find(x => x.id === state.selectedBrand) || visibleBrands()[0];
    if (!b) return Router.navigate('/brands');
    state.selectedBrand = b.id;
    const list = state.data.contents.filter(c => c.brand === b.id && canAccess(c));
    const byCat = Object.entries(list.reduce((acc, c) => ((acc[c.category] = (acc[c.category] || 0) + 1), acc), {}));
    view.innerHTML = `<section class="view-enter"><h1>${b.name} — Dashboard</h1><p>Ressources accessibles : ${list.length}</p>
      <div class="actions"><button class="btn secondary" id="downloadSelection">Télécharger ma sélection (${state.selection.length})</button><button class="btn ghost" id="clearSelection">Vider ma sélection</button></div>
      <div class="panel" style="margin-bottom:16px"><strong>Filtres globaux :</strong> année, type, modèle, langue · <button class="chip ${state.filters.only2026?'active':''}" id="dash2026">2026 uniquement</button></div>
      <div class="card-grid">${byCat.map(([cat,count],i)=>`<article class="category-card fade-stagger" style="animation-delay:${i*40}ms"><h3>${cat}</h3><div class="kpi">${count}</div><button class="btn ghost" data-cat="${cat}">Ouvrir</button></article>`).join('')}</div>
    </section>`;
    document.querySelectorAll('[data-cat]').forEach(btn => btn.onclick = () => Router.navigate(`/contents?category=${encodeURIComponent(btn.dataset.cat)}`));
    document.getElementById('dash2026').onclick = () => { state.filters.only2026 = !state.filters.only2026; renderDashboard(); };
    document.getElementById('clearSelection').onclick = () => { state.selection = []; persist(); toast('Sélection vidée'); renderDashboard(); };
    document.getElementById('downloadSelection').onclick = () => {
      const blob = new Blob([`ZIP de démonstration\n${state.selection.join('\n')}`], {type:'application/zip'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'selection-demo.zip'; a.click();
      toast('Préparation du ZIP simulée');
    };
  };

  const renderContents = () => {
    if (!lockGuard()) return; renderLayout();
    const { params } = Router.parse();
    const category = params.category || '';
    const models = state.data.models[state.selectedBrand] || [];
    const source = state.data.contents.filter(c => (!state.selectedBrand || c.brand === state.selectedBrand));
    const results = source.filter(c => {
      const q = state.filters.query.trim().toLowerCase();
      if (category && c.category !== category) return false;
      if (state.filters.only2026 && c.year !== 2026) return false;
      if (state.filters.year && Number(state.filters.year) !== c.year) return false;
      if (state.filters.fileType && state.filters.fileType !== c.fileType) return false;
      if (state.filters.model && !c.models.includes(state.filters.model)) return false;
      if (state.filters.language && state.filters.language !== c.language) return false;
      if (!q) return true;
      const bag = `${c.title} ${c.description} ${c.tags.join(' ')} ${c.models.join(' ')}`.toLowerCase();
      return bag.includes(q);
    });
    const contentClass = state.viewMode === 'grid' ? 'card-grid' : '';
    view.innerHTML = `<section class="view-enter"><h1>${category || 'Tous les contenus'}</h1>
      <div class="list-toolbar"><div class="filters">
      ${['2026','2025','2024','2023','2022'].map(y=>`<button class="chip ${String(state.filters.year)===y?'active':''}" data-filter="year" data-val="${y}">${y}</button>`).join('')}
      ${['pdf','jpg','mp4','zip','tool'].map(t=>`<button class="chip ${state.filters.fileType===t?'active':''}" data-filter="fileType" data-val="${t}">${t}</button>`).join('')}
      ${models.map(m=>`<button class="chip ${state.filters.model===m?'active':''}" data-filter="model" data-val="${m}">${m}</button>`).join('')}
      ${['FR','EN','DE','ES','IT','NL','SE','NO','FI'].map(l=>`<button class="chip ${state.filters.language===l?'active':''}" data-filter="language" data-val="${l}">${l}</button>`).join('')}
      <button class="chip ${state.filters.only2026?'active':''}" id="only2026">Filtre rapide 2026</button>
      </div>
      <div><button class="chip ${state.viewMode==='grid'?'active':''}" id="gridView">Grille</button><button class="chip ${state.viewMode==='list'?'active':''}" id="listView">Liste</button></div></div>
      <div class="${contentClass}" id="resultWrap">${results.length?results.map((c,i)=>cardTpl(c,i)).join(''):'<div class="panel empty">Aucun résultat avec ces filtres.</div>'}</div></section>`;

    function cardTpl(c, i){
      const locked = !canAccess(c);
      return `<article class="content-card fade-stagger ${locked?'locked':''}" style="animation-delay:${i*40}ms"><div class="checkbox-row"><input type="checkbox" ${state.selection.includes(c.id)?'checked':''} ${locked?'disabled':''} data-select="${c.id}"><div style="flex:1"><h3>${icon(c.fileType)} ${c.title}</h3><p>${c.description}</p><div class="meta"><span>${c.fileSize}</span><span>${c.date}</span><span>${c.language}</span><span>${c.models.join(', ')}</span></div><div class="filters">${c.tags.map(t=>`<button class="chip" data-tag="${t}">${t}</button>`).join('')}</div><div class="actions"><button class="btn ghost" ${locked?'disabled':''} data-detail="${c.id}">Détail</button><button class="btn secondary" ${locked?'disabled':''} data-download="${c.id}">Télécharger</button>${locked?'<span>🔒 accès non autorisé</span>':''}</div></div></div></article>`;
    }

    document.querySelectorAll('[data-filter]').forEach(el => el.onclick = () => {
      const f = el.dataset.filter; const v = el.dataset.val;
      state.filters[f] = state.filters[f] === v ? '' : v; renderContents();
    });
    document.querySelectorAll('[data-tag]').forEach(el => el.onclick = () => { state.filters.query = el.dataset.tag; renderContents(); });
    document.querySelectorAll('[data-select]').forEach(el => el.onchange = () => {
      const id = el.dataset.select;
      state.selection = el.checked ? [...new Set([...state.selection, id])] : state.selection.filter(x => x !== id);
      persist(); toast('Sélection mise à jour'); renderLayout();
    });
    document.querySelectorAll('[data-detail]').forEach(el => el.onclick = () => Router.navigate(`/detail?id=${el.dataset.detail}`));
    document.querySelectorAll('[data-download]').forEach(el => el.onclick = () => {
      const blob = new Blob([`Fichier démo ${el.dataset.download}`], {type:'application/octet-stream'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${el.dataset.download}.txt`; a.click();
    });
    document.getElementById('only2026').onclick = () => { state.filters.only2026 = !state.filters.only2026; renderContents(); };
    document.getElementById('gridView').onclick = () => { state.viewMode = 'grid'; renderContents(); };
    document.getElementById('listView').onclick = () => { state.viewMode = 'list'; renderContents(); };
  };

  const renderDetail = () => {
    if (!lockGuard()) return; renderLayout();
    const { params } = Router.parse();
    const item = state.data.contents.find(c => c.id === params.id);
    if (!item) { view.innerHTML = '<div class="panel empty">Contenu introuvable.</div>'; return; }
    const locked = !canAccess(item);
    const media = item.fileType === 'mp4' ? `<video class="preview" controls poster="assets/img/video-poster.svg"><source src="" type="video/mp4"></video>` : `<img class="preview" src="assets/img/placeholder-${item.fileType==='jpg'?'image':'pdf'}.svg" alt="Aperçu" />`;
    view.innerHTML = `<section class="view-enter detail-grid"><div class="panel">${media}</div>
      <aside class="panel"><h1>${item.title}</h1><p>${item.description}</p>
      <div class="meta"><span>Marque: ${item.brand}</span><span>Catégorie: ${item.category}</span><span>Millésime: ${item.year}</span><span>Langue: ${item.language}</span><span>Taille: ${item.fileSize}</span><span>Date: ${item.date}</span></div>
      <div class="filters">${item.tags.map(t=>`<span class="chip active">${t}</span>`).join('')}</div>
      <div class="actions"><button class="btn primary" ${locked?'disabled':''} id="addSel">Ajouter à la sélection</button><button class="btn secondary" ${locked?'disabled':''} id="download">Télécharger</button></div>
      ${locked?'<p>🔒 Vous n\'avez pas les droits.</p>':''}
      </aside></section>`;
    if (!locked) {
      document.getElementById('addSel').onclick = () => { state.selection = [...new Set([...state.selection, item.id])]; persist(); toast('Ajouté à la sélection'); renderLayout(); };
      document.getElementById('download').onclick = () => { const a = document.createElement('a'); a.href = 'data:text/plain,download'; a.download = `${item.id}.txt`; a.click(); };
    }
  };

  const renderPriceTool = () => {
    if (!lockGuard()) return; renderLayout();
    if (!['staff','dealer'].includes(state.session.role)) { view.innerHTML = '<div class="panel empty">Accès non autorisé à cet outil.</div>'; return; }
    const models = state.data.models[state.selectedBrand] || [];
    view.innerHTML = `<section class="view-enter"><h1>Outil génération de fiche prix 2026</h1><div class="detail-grid"><form class="panel" id="toolForm">
      <div class="field"><label>Pays</label><select name="country"><option>France</option><option>Belgique</option><option>Allemagne</option></select></div>
      <div class="field"><label>Langue</label><select name="language"><option>FR</option><option>EN</option><option>DE</option></select></div>
      <div class="field"><label>Modèle</label><select name="model">${models.map(m=>`<option>${m}</option>`).join('')}</select></div>
      <div class="field"><label>Finition</label><select name="trim"><option>Start</option><option>Plus</option><option>Premium</option></select></div>
      <div class="field"><label>Porteur</label><select name="base"><option>Ford</option><option>Fiat</option><option>Peugeot</option></select></div>
      ${[1,2,3,4,5].map(i=>`<div class="field"><label>Option ${i} (prix € / poids kg)</label><input type="text" name="opt${i}" value="Option ${i};${i*450};${i*8}"></div>`).join('')}
      <button class="btn primary" type="submit">Générer PDF (simulé)</button></form>
      <aside class="panel"><div class="total-box"><h3>Total dynamique</h3><div id="totalPrice" class="kpi">0 € TTC</div><div id="totalWeight">0 kg</div></div>
      <div id="preview" class="panel" style="margin-top:12px">Aperçu de fiche prix en attente.</div></aside></div></section>`;
    const form = document.getElementById('toolForm');
    const compute = () => {
      const values = new FormData(form);
      const opts = [1,2,3,4,5].map(i => String(values.get(`opt${i}`)).split(';')).map(([name,price,weight]) => ({ name, price: Number(price)||0, weight: Number(weight)||0 }));
      const basePrice = 52990;
      const totalPrice = basePrice + opts.reduce((s,o)=>s+o.price,0);
      const totalWeight = 2980 + opts.reduce((s,o)=>s+o.weight,0);
      document.getElementById('totalPrice').textContent = `${totalPrice.toLocaleString('fr-FR')} € TTC`;
      document.getElementById('totalWeight').textContent = `${totalWeight} kg`;
      return { values: Object.fromEntries(values.entries()), opts, totalPrice, totalWeight };
    };
    form.oninput = compute;
    form.onsubmit = (e) => {
      e.preventDefault();
      const data = compute();
      document.getElementById('preview').innerHTML = `<h3>Fiche prix 2026 — ${data.values.model}</h3><p>${data.values.country} · ${data.values.language} · ${data.values.trim}</p><ul>${data.opts.map(o=>`<li>${o.name} : ${o.price} € · ${o.weight} kg</li>`).join('')}</ul><p><strong>Total: ${data.totalPrice.toLocaleString('fr-FR')} € TTC</strong></p><p><strong>Poids total: ${data.totalWeight} kg</strong></p><button class="btn secondary" id="printSheet">Télécharger PDF (print)</button>`;
      document.getElementById('printSheet').onclick = () => window.print();
      toast('Fiche prix générée (simulation)');
    };
    compute();
  };

  const render404 = () => { view.innerHTML = '<section class="panel empty"><h1>404</h1><p>Page non trouvée.</p></section>'; };

  const init = async () => {
    view.innerHTML = '<section class="panel">Chargement…</section>';
    try {
      const [brands, models, contents, users] = await Promise.all([DataService.getBrands(), DataService.getModels(), DataService.getContents(), DataService.getUsers()]);
      state.data = { brands, models, contents, users };
      Router.register('/login', renderLogin);
      Router.register('/brands', renderBrands);
      Router.register('/dashboard', renderDashboard);
      Router.register('/contents', renderContents);
      Router.register('/detail', renderDetail);
      Router.register('/price-tool', renderPriceTool);
      Router.register('/404', render404);
      if (!window.location.hash) Router.navigate(state.session ? '/brands' : '/login');
      Router.start();
    } catch (e) {
      view.innerHTML = `<section class="panel empty"><h1>Erreur</h1><p>${e.message}</p></section>`;
    }
  };
  init();
})();
