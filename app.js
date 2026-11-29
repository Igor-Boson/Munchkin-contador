'use strict';

/* ============================================================
   Contador Munchkin — PWA sem dependências.
   Estado salvo no aparelho (localStorage). Sem servidor.
   ============================================================ */

const KEY = 'munchkin-contador:v1';
const COLORS = ['#f4b942', '#ff7a6b', '#59d49a', '#62b0ff', '#c48bff', '#ff8fc7', '#4fd8d0', '#d6e05a', '#ffa25c', '#9aa8ff'];
const HOLD_MS = 900;
const UNDO_MAX = 60;

/* ---------- storage ---------- */
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* sem armazenamento: segue em memória */ } },
};
const fresh = () => ({ roster: [], game: null, history: [], lastLineup: [], lastResult: null, settings: { maxLevel: 10 } });
let db = Object.assign(fresh(), store.get() || {});
db.settings = Object.assign({ maxLevel: 10 }, db.settings);
const save = () => store.set(db);

if (window.MK_DEMO && !db.roster.length && !db.demoSeeded) {
  const names = [['Ana', 'f', 7, 3], ['Bruno', 'm', 9, 2], ['Caio', 'm', 4, 1], ['Duda', 'f', 6, 2], ['Léo', 'm', 2, 0], ['Marina', 'f', 1, 0]];
  const now = Date.now();
  db.roster = names.map(([name, gender, games, wins], i) => ({ id: uid(), name, gender, color: COLORS[i], games, wins, last: now - i * 86400000 }));
  db.lastLineup = db.roster.slice(0, 4).map(r => r.id);
  db.demoSeeded = true;
  save();
}

/* ---------- helpers ---------- */
function uid() { return Math.random().toString(36).slice(2, 10); }
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const vib = (p = 8) => { try { navigator.vibrate && navigator.vibrate(p); } catch { } };
const initial = n => (n.trim()[0] || '?').toUpperCase();
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const power = p => p.level + p.gear;
const byId = id => db.roster.find(r => r.id === id);
const gp = id => db.game && db.game.players.find(p => p.id === id);

const I = {
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  undo: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/></svg>',
  more: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  dice: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>',
  swords: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4M19 21l2-2"/><path d="M14.5 6.5L18 3h3v3l-3.5 3.5"/><path d="M5 14l4 4M7 17l-3 3M3 19l2 2"/></svg>',
  pen: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg>',
  crown: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5L3 7z"/></svg>',
  crownBig: '<svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5L3 7z"/></svg>',
  m: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10" cy="14" r="5.5"/><path d="M14 10l6-6M15 4h5v5"/></svg>',
  f: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="9" r="5.5"/><path d="M12 14.5V22M8.5 18.5h7"/></svg>',
  userPlus: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="8" r="4"/><path d="M3 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5M19 8v6M16 11h6"/></svg>',
  shuffle: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
  flag: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
const sexLabel = g => g === 'f' ? 'feminino' : 'masculino';

/* ---------- ui state ---------- */
const app = $('#app');
const layer = $('#layer');
const ui = {
  screen: db.game ? 'game' : 'setup',
  sel: (db.lastLineup || []).filter(byId),
  editRoster: false,
  sheet: null,      // função que devolve o html do sheet aberto
  combat: null,
};

function sortedRoster() {
  return [...db.roster].sort((a, b) => (b.last || 0) - (a.last || 0) || (b.games || 0) - (a.games || 0) || (a.created || 0) - (b.created || 0));
}
function freeColor() {
  const used = db.roster.map(r => r.color);
  return COLORS.find(c => !used.includes(c)) || COLORS[db.roster.length % COLORS.length];
}

/* ============================================================
   SETUP
   ============================================================ */
function renderSetup() {
  const list = sortedRoster();
  const n = ui.sel.length;
  const g = db.game;
  let resume = '';
  if (g) {
    const lead = leader();
    resume = `
      <div class="resume">
        <div>
          <b>Partida em andamento</b>
          <small>${plural(g.players.length, 'jogador', 'jogadores')}${lead ? ` · ${esc(lead.name)} lidera no nível ${lead.level}` : ''}</small>
          <div class="mini">${g.players.map(p => `<span style="--pc:${p.color}"><i class="dot"></i>${esc(p.name)} ${p.level}</span>`).join('')}</div>
        </div>
        <button class="btn primary" data-act="resume">Continuar</button>
      </div>`;
  }
  const chips = list.map(r => {
    const idx = ui.sel.indexOf(r.id);
    const on = idx > -1;
    const stats = r.games ? `${plural(r.games, 'partida', 'partidas')}${r.wins ? ` · ${plural(r.wins, 'vitória', 'vitórias')}` : ''}` : 'novo por aqui';
    return `<button class="chip ${on && !ui.editRoster ? 'on' : ''} ${ui.editRoster ? 'editing' : ''}" style="--pc:${r.color}"
      data-act="${ui.editRoster ? 'edit-person' : 'toggle'}" data-id="${r.id}" aria-pressed="${on}">
        <span class="av">${esc(initial(r.name))}</span>
        <span class="chip-t"><b>${esc(r.name)}</b><small>${stats}</small></span>
        ${ui.editRoster ? `<span class="pen">${I.pen}</span>` : on ? `<span class="ord">${idx + 1}</span>` : ''}
      </button>`;
  }).join('');

  app.className = 'screen setup';
  app.innerHTML = `
    <header class="brand">
      <div><p class="eyebrow">Contador de níveis</p><h1>Munchkin</h1></div>
      <button class="btn ghost install" data-act="install" ${deferredInstall ? '' : 'hidden'}>Instalar app</button>
    </header>
    ${resume}
    <section class="block">
      <div class="block-h">
        <h2>Quem vai jogar?</h2>
        ${list.length ? `<button class="link" data-act="edit-roster">${ui.editRoster ? 'Pronto' : 'Editar nomes'}</button>` : ''}
      </div>
      ${list.length ? `<p class="hint">${ui.editRoster ? 'Toque em alguém para renomear, trocar a cor ou apagar dos salvos.' : 'Toque para escolher. A ordem dos toques vira a ordem dos turnos.'}</p>` : ''}
      ${window.MK_DEMO && db.demoSeeded ? '<p class="demo-note">Protótipo: estes nomes são exemplos. Apague ou adicione os seus à vontade.</p>' : ''}
      ${list.length ? `<div class="roster">${chips}</div>` : `<div class="empty"><b>Ninguém salvo ainda.</b>Adicione o nome da galera uma vez. Nas próximas partidas é só tocar.</div>`}
      <form class="add" data-form="add-roster" autocomplete="off">
        <input id="new-name" name="name" maxlength="18" placeholder="Nome de quem é novo" enterkeyhint="done" aria-label="Nome do novo jogador">
        <button class="btn sm" type="submit">Adicionar</button>
      </form>
    </section>
    <section class="block">
      <h2>Nível para vencer</h2>
      <div class="seg" role="group" aria-label="Nível para vencer">
        <button data-act="max" data-v="10" aria-pressed="${db.settings.maxLevel === 10}">Nível 10<small>jogo normal</small></button>
        <button data-act="max" data-v="20" aria-pressed="${db.settings.maxLevel === 20}">Nível 20<small>modo épico</small></button>
      </div>
    </section>
    <div class="cta-dock">
      <button class="btn primary big" data-act="start" ${n < 2 ? 'disabled' : ''}>
        ${n === 0 ? 'Escolha quem vai jogar' : n === 1 ? 'Escolha mais 1 jogador' : `Começar com ${n} jogadores`}
      </button>
    </div>`;
}

function addToRoster(name, opts = {}) {
  name = name.trim().replace(/\s+/g, ' ');
  if (!name) return null;
  const dup = db.roster.find(r => r.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'));
  if (dup) {
    if (opts.select && !ui.sel.includes(dup.id)) ui.sel.push(dup.id);
    if (opts.select) toast(`${dup.name} já estava salvo, então só marquei pra jogar.`);
    return dup;
  }
  const r = { id: uid(), name, gender: 'm', color: freeColor(), games: 0, wins: 0, last: 0, created: Date.now() };
  db.roster.push(r);
  if (opts.select) ui.sel.push(r.id);
  save();
  return r;
}

function deleteFromRoster(id) {
  const idx = db.roster.findIndex(r => r.id === id);
  if (idx < 0) return;
  const [removed] = db.roster.splice(idx, 1);
  const selIdx = ui.sel.indexOf(id);
  if (selIdx > -1) ui.sel.splice(selIdx, 1);
  save();
  closeSheet();
  render();
  toast(`${removed.name} foi apagado dos salvos`, {
    action: 'Desfazer', ms: 8000,
    onAction() {
      db.roster.splice(idx, 0, removed);
      if (selIdx > -1) ui.sel.splice(selIdx, 0, id);
      save(); render();
      toast(`${removed.name} voltou`);
    },
  });
}

function startGame(force) {
  if (db.game && !force) return openSheet(sheetReplaceGame);
  const chosen = [...ui.sel];
  if (db.game) finalize(null, { silent: true });
  ui.sel = chosen;
  const players = ui.sel.map(byId).filter(Boolean).map(r => ({ id: r.id, name: r.name, color: r.color, gender: r.gender || 'm', level: 1, gear: 0 }));
  if (players.length < 2) return;
  db.game = { startedAt: Date.now(), players, turn: 0, maxLevel: db.settings.maxLevel, winShownFor: null };
  db.history = [];
  db.lastLineup = players.map(p => p.id);
  save();
  closeSheet();
  go('game');
}

/* ============================================================
   GAME
   ============================================================ */
function leader() {
  const g = db.game;
  if (!g) return null;
  const sorted = [...g.players].sort((a, b) => b.level - a.level || power(b) - power(a));
  const [a, b] = sorted;
  if (!a || a.level <= 1) return null;
  if (b && b.level === a.level && power(b) === power(a)) return null;
  return a;
}

function cardHTML(p) {
  return `
    <article class="card" data-pid="${p.id}" style="--pc:${p.color}">
      <div class="who-row">
        <button class="who" data-act="player" aria-label="Opções de ${esc(p.name)}">
          <span class="av">${esc(initial(p.name))}</span>
          <span class="nm"><b>${esc(p.name)}</b>
            <span class="tags">
              <span class="tag tag-turn">na vez</span>
              <span class="tag tag-lead">${I.crown}lidera</span>
              <span class="tag tag-near">falta 1</span>
            </span>
          </span>
        </button>
        <button class="sex" data-act="sex"></button>
      </div>
      <div class="power"><output class="v-pow"></output><small>força</small></div>
      <div class="stats">
        <div class="step">
          <button data-act="lvl" data-d="-1" aria-label="Diminuir nível de ${esc(p.name)}">${I.minus}</button>
          <div class="val"><small>Nível</small><output class="v-lvl"></output></div>
          <button data-act="lvl" data-d="1" aria-label="Aumentar nível de ${esc(p.name)}">${I.plus}</button>
        </div>
        <div class="step">
          <button data-act="gear" data-d="-1" data-repeat aria-label="Diminuir equipamento de ${esc(p.name)}">${I.minus}</button>
          <div class="val"><small>Equip.</small><output class="v-gear"></output></div>
          <button data-act="gear" data-d="1" data-repeat aria-label="Aumentar equipamento de ${esc(p.name)}">${I.plus}</button>
        </div>
      </div>
    </article>`;
}

function renderGame() {
  const g = db.game;
  if (!g) return go('setup');
  app.className = 'screen game';
  app.innerHTML = `
    <header class="bar">
      <button class="icon" data-act="go-setup" aria-label="Voltar para a tela inicial">${I.back}</button>
      <div class="bar-t"><b>Partida</b><small>Nível ${g.maxLevel} vence · ${plural(g.players.length, 'jogador', 'jogadores')}</small></div>
      <button class="icon" data-act="undo" id="undo-btn" aria-label="Desfazer última mudança">${I.undo}</button>
      <button class="icon" data-act="menu" aria-label="Mais opções">${I.more}</button>
    </header>
    <main class="cards">${g.players.map(cardHTML).join('')}</main>
    <nav class="dock"><div class="dock-in">
      <button class="dock-b" data-act="dice">${I.dice}<span>Dado</span></button>
      <button class="dock-b" data-act="combat">${I.swords}<span>Combate</span></button>
      <div class="turn"><small>Vez de</small><b id="turn-name"></b></div>
      <button class="btn primary" data-act="next-turn">Passar vez</button>
    </div></nav>`;
  paintGame();
}

function paintGame(bumpId, bumpField) {
  const g = db.game;
  if (!g || ui.screen !== 'game') return;
  const lead = leader();
  g.turn = clamp(g.turn, 0, g.players.length - 1);
  g.players.forEach((p, i) => {
    const el = $(`.card[data-pid="${p.id}"]`);
    if (!el) return;
    el.classList.toggle('is-turn', i === g.turn);
    el.classList.toggle('is-lead', lead === p);
    el.classList.toggle('near-win', p.level === g.maxLevel - 1);
    $('.v-lvl', el).textContent = p.level;
    $('.v-gear', el).textContent = p.gear > 0 ? `+${p.gear}` : p.gear;
    $('.v-pow', el).textContent = power(p);
    const sx = $('.sex', el);
    sx.innerHTML = I[p.gender === 'f' ? 'f' : 'm'];
    sx.setAttribute('aria-label', `Sexo de ${p.name}: ${sexLabel(p.gender)}. Toque para trocar.`);
    $('[data-act="lvl"][data-d="-1"]', el).disabled = p.level <= 1;
    if (p.id === bumpId) {
      [bumpField, '.v-pow'].forEach(sel => { const o = $(sel, el); if (!o) return; o.classList.remove('bump'); void o.offsetWidth; o.classList.add('bump'); });
    }
  });
  const tn = $('#turn-name');
  if (tn) tn.textContent = g.players[g.turn]?.name || '';
  const ub = $('#undo-btn');
  if (ub) ub.disabled = !db.history.length;
}

/* Toda mudança na partida passa aqui: guarda um retrato para o Desfazer. */
function mutate(label, fn, key) {
  const last = db.history[db.history.length - 1];
  const now = Date.now();
  if (key && last && last.key === key && now - last.t < 1800) {
    fn(last);
    last.t = now;
    last.label = typeof label === 'function' ? label(last) : label;
  } else {
    const entry = { key, t: now, snap: JSON.stringify(db.game) };
    fn(entry);
    entry.label = typeof label === 'function' ? label(entry) : label;
    db.history.push(entry);
    if (db.history.length > UNDO_MAX) db.history.shift();
  }
  save();
}

function changeLevel(id, d, why) {
  const p = gp(id); const g = db.game;
  if (!p) return;
  const to = clamp(p.level + d, 1, g.maxLevel);
  if (to === p.level) { vib([20, 40, 20]); return; }
  const from = p.level;
  mutate(why ? `${p.name} ${why}: nível ${from} → ${to}` : `${p.name}: nível ${from} → ${to}`, () => { p.level = to; });
  vib();
  paintGame(id, '.v-lvl');
  if (to === g.maxLevel) showWin(p);
}

function changeGear(id, d) {
  const p = gp(id);
  if (!p) return;
  const to = clamp(p.gear + d, -20, 99);
  if (to === p.gear) return;
  mutate(e => `${p.name}: equipamento ${fmtGear(e.from)} → ${fmtGear(p.gear)}`, e => { if (e.from === undefined) e.from = p.gear; p.gear = to; }, `gear:${id}`);
  vib(5);
  paintGame(id, '.v-gear');
}
const fmtGear = v => v > 0 ? `+${v}` : `${v}`;

function toggleSex(id) {
  const p = gp(id);
  if (!p) return;
  const to = p.gender === 'f' ? 'm' : 'f';
  mutate(`${p.name}: sexo trocado para ${sexLabel(to)}`, () => { p.gender = to; });
  const r = byId(id); if (r) { r.gender = to; save(); }
  vib();
  paintGame();
  toast(`${p.name} agora é do sexo ${sexLabel(to)}`, { action: 'Desfazer', onAction: undo });
}

function nextTurn() {
  const g = db.game;
  mutate(`Vez passada para ${g.players[(g.turn + 1) % g.players.length].name}`, () => { g.turn = (g.turn + 1) % g.players.length; });
  vib();
  paintGame();
  const el = $('.card.is-turn');
  el && el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function undo() {
  const e = db.history.pop();
  if (!e) return;
  db.game = JSON.parse(e.snap);
  save();
  closeWin();
  closeSheet();
  renderGame();
  vib([10, 30, 10]);
  toast(`Desfeito: ${e.label}`);
}

function removeFromGame(id) {
  const g = db.game;
  const idx = g.players.findIndex(p => p.id === id);
  if (idx < 0) return;
  const p = g.players[idx];
  if (g.players.length <= 2) { closeSheet(); return toast('A partida precisa de pelo menos 2 jogadores. Para parar, use Encerrar partida.'); }
  mutate(`${p.name} saiu da partida`, () => {
    g.players.splice(idx, 1);
    if (g.turn > idx) g.turn--;
    if (g.turn >= g.players.length) g.turn = 0;
  });
  closeSheet();
  renderGame();
  toast(`${p.name} saiu da partida (estava no nível ${p.level})`, { action: 'Desfazer', ms: 8000, onAction: undo });
}

function addToGame(id) {
  const r = byId(id); const g = db.game;
  if (!r || gp(id)) return;
  mutate(`${r.name} entrou na partida`, () => { g.players.push({ id: r.id, name: r.name, color: r.color, gender: r.gender || 'm', level: 1, gear: 0 }); });
  closeSheet();
  renderGame();
  toast(`${r.name} entrou no nível 1`, { action: 'Desfazer', onAction: undo });
}

function finalize(winnerId, opts = {}) {
  const g = db.game;
  if (!g) return;
  const now = Date.now();
  let winner = winnerId ? gp(winnerId) : null;
  if (!winner && !opts.silent) winner = g.players.find(p => p.level >= g.maxLevel) || null;
  g.players.forEach(p => {
    const r = byId(p.id);
    if (!r) return;
    r.games = (r.games || 0) + 1;
    r.last = now;
    if (winner && winner.id === p.id) r.wins = (r.wins || 0) + 1;
  });
  db.lastResult = {
    at: now, maxLevel: g.maxLevel, winner: winner ? winner.id : null,
    players: [...g.players].sort((a, b) => b.level - a.level || power(b) - power(a)).map(p => ({ id: p.id, name: p.name, color: p.color, level: p.level })),
  };
  db.lastLineup = g.players.map(p => p.id);
  ui.sel = db.lastLineup.filter(byId);
  db.game = null;
  db.history = [];
  save();
  releaseWake();
  if (!opts.silent) {
    clearToast();
    closeWin();
    closeSheet();
    go('setup');
    openSheet(sheetResult);
  }
}

/* ============================================================
   SHEETS
   ============================================================ */
function openSheet(fn) {
  ui.sheet = fn;
  layer.hidden = false;
  layer.innerHTML = `<div class="backdrop" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grip"></div><div class="sheet-c"></div></div>`;
  refreshSheet();
  const f = $('.sheet [autofocus]');
  if (f && matchMedia('(pointer:fine)').matches) f.focus();
}
function refreshSheet() {
  if (!ui.sheet) return;
  const c = $('.sheet-c', layer);
  if (c) c.innerHTML = ui.sheet();
}
function closeSheet() {
  ui.sheet = null;
  ui.combat = null;
  layer.hidden = true;
  layer.innerHTML = '';
}

function personForm(p, ctx) {
  const swatches = COLORS.map(c => `<button data-act="color" data-c="${c}" style="--pc:${c}" aria-label="Cor" aria-pressed="${p.color === c}"></button>`).join('');
  return `
    <label class="field"><span>Nome</span>
      <input id="p-name" value="${esc(p.name)}" maxlength="18" data-input="rename" data-id="${p.id}" enterkeyhint="done">
    </label>
    <div class="field"><span>Cor</span><div class="swatches" data-id="${p.id}">${swatches}</div></div>
    <div class="field"><span>Sexo do personagem</span>
      <div class="seg">
        <button data-act="set-sex" data-v="m" aria-pressed="${p.gender !== 'f'}">Masculino</button>
        <button data-act="set-sex" data-v="f" aria-pressed="${p.gender === 'f'}">Feminino</button>
      </div>
    </div>`;
}

function sheetPlayer() {
  const p = gp(ui.sheetId);
  if (!p) return '';
  const r = byId(p.id);
  return `
    <h3>${esc(p.name)}</h3>
    <p class="sub">Nível ${p.level} · equipamento ${fmtGear(p.gear)} · força ${power(p)}</p>
    <div class="stack">
      ${personForm(p, 'game')}
      <hr class="sep">
      <button class="btn primary wide" data-act="close">Pronto</button>
      <div class="danger-zone">
        <button class="btn danger-ghost wide hold" data-hold="remove-player" style="--hold-ms:${HOLD_MS}ms">
          Segure para tirar da partida
        </button>
        <p>${r ? `${esc(p.name)} continua salvo para as próximas partidas.` : ''} Dá pra desfazer depois.</p>
      </div>
    </div>`;
}

function sheetPerson() {
  const r = byId(ui.sheetId);
  if (!r) return '';
  const inGame = gp(r.id);
  return `
    <h3>${esc(r.name)}</h3>
    <p class="sub">${r.games ? `${plural(r.games, 'partida', 'partidas')} · ${plural(r.wins || 0, 'vitória', 'vitórias')}` : 'Ainda não jogou nenhuma partida'}</p>
    <div class="stack">
      ${personForm(r, 'roster')}
      <hr class="sep">
      <button class="btn primary wide" data-act="close">Pronto</button>
      <div class="danger-zone">
        ${inGame
          ? `<p>${esc(r.name)} está na partida em andamento. Tire da partida antes de apagar.</p>`
          : `<button class="btn danger-ghost wide hold" data-hold="delete-person" style="--hold-ms:${HOLD_MS}ms">Segure para apagar dos salvos</button>
             <p>Apaga o nome e o histórico de vitórias. Dá pra desfazer logo depois.</p>`}
      </div>
    </div>`;
}

function sheetReplaceGame() {
  const g = db.game;
  return `
    <h3>Já tem uma partida rolando</h3>
    <p class="sub">${g.players.map(p => `${esc(p.name)} (${p.level})`).join(', ')}. Começar outra encerra essa sem registrar vencedor.</p>
    <div class="stack">
      <button class="btn primary wide" data-act="resume">Voltar pra partida</button>
      <button class="btn danger-ghost wide hold" data-hold="force-start" style="--hold-ms:${HOLD_MS}ms">Segure para encerrar e começar nova</button>
    </div>`;
}

function sheetMenu() {
  const g = db.game;
  const out = db.roster.filter(r => !gp(r.id));
  return `
    <h3>Partida</h3>
    <p class="sub">Começou às ${new Date(g.startedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
    <div class="menu-list">
      <button class="menu-item" data-act="open-add">${I.userPlus}<span>Adicionar jogador<small>${out.length ? `${plural(out.length, 'pessoa salva', 'pessoas salvas')} fora da partida` : 'Alguém chegou atrasado'}</small></span></button>
      <button class="menu-item" data-act="random-first">${I.shuffle}<span>Sortear quem começa<small>Escolhe a vez aleatoriamente</small></span></button>
      <hr class="sep">
      <button class="btn danger-ghost wide hold" data-hold="end-game" style="--hold-ms:${HOLD_MS}ms">Segure para encerrar a partida</button>
    </div>`;
}

function sheetAdd() {
  const out = sortedRoster().filter(r => !gp(r.id));
  return `
    <h3>Adicionar à partida</h3>
    <p class="sub">Entra no nível 1, no fim da ordem de turnos.</p>
    <div class="stack">
      ${out.length ? `<div class="roster">${out.map(r => `
        <button class="chip" style="--pc:${r.color}" data-act="add-to-game" data-id="${r.id}">
          <span class="av">${esc(initial(r.name))}</span><span class="chip-t"><b>${esc(r.name)}</b><small>salvo</small></span>
        </button>`).join('')}</div>` : ''}
      <form class="add" data-form="add-ingame" autocomplete="off">
        <input id="ingame-name" maxlength="18" placeholder="Nome de alguém novo" enterkeyhint="done" aria-label="Nome do novo jogador">
        <button class="btn sm" type="submit">Adicionar</button>
      </form>
    </div>`;
}

function sheetResult() {
  const r = db.lastResult;
  if (!r) return '';
  const w = r.players.find(p => p.id === r.winner);
  return `
    <h3>${w ? `${esc(w.name)} venceu!` : 'Partida encerrada'}</h3>
    <p class="sub">${w ? 'Vitória registrada no histórico.' : 'Sem vencedor registrado.'}</p>
    <ol class="rank">${r.players.map((p, i) => `
      <li style="--pc:${p.color}"><span class="pos">${i + 1}</span><span class="av">${esc(initial(p.name))}</span><b>${esc(p.name)}</b><span class="lv">nv ${p.level}</span></li>`).join('')}
    </ol>
    <div class="stack">
      <button class="btn primary wide" data-act="rematch">Revanche com a mesma galera</button>
      <button class="btn ghost wide" data-act="close">Fechar</button>
    </div>`;
}

/* ---------- combat ---------- */
function openCombat() {
  const g = db.game;
  ui.combat = { fighter: g.players[g.turn].id, helper: null, pBonus: 0, monsters: [{ lvl: 1, bonus: 0 }], warrior: false, reward: 1, flee: '' };
  openSheet(sheetCombat);
}
function combatCalc() {
  const c = ui.combat;
  const f = gp(c.fighter); const h = c.helper ? gp(c.helper) : null;
  const ps = (f ? power(f) : 0) + (h ? power(h) : 0) + c.pBonus;
  const ms = c.monsters.reduce((s, m) => s + m.lvl + m.bonus, 0);
  const win = c.warrior ? ps >= ms : ps > ms;
  return { f, h, ps, ms, win, need: win ? 0 : ms - ps + (c.warrior ? 0 : 1) };
}
function stepper(act, val, label, idx, opts = {}) {
  const shown = opts.sign && val > 0 ? `+${val}` : val;
  return `<div class="step slim">
    <button data-act="${act}" data-d="-1" ${idx != null ? `data-i="${idx}"` : ''} data-repeat aria-label="Diminuir ${label}">${I.minus}</button>
    <div class="val"><small>${label}</small><output>${shown}</output></div>
    <button data-act="${act}" data-d="1" ${idx != null ? `data-i="${idx}"` : ''} data-repeat aria-label="Aumentar ${label}">${I.plus}</button>
  </div>`;
}
function sheetCombat() {
  const c = ui.combat; const g = db.game;
  const r = combatCalc();
  const pick = (act, chosen, includeNone) => `<div class="pick">
    ${includeNone ? `<button class="none" data-act="${act}" data-id="" aria-pressed="${!chosen}">Ninguém</button>` : ''}
    ${g.players.filter(p => act !== 'c-helper' || p.id !== c.fighter).map(p => `<button style="--pc:${p.color}" data-act="${act}" data-id="${p.id}" aria-pressed="${chosen === p.id}"><span class="av">${esc(initial(p.name))}</span>${esc(p.name)} <small>${power(p)}</small></button>`).join('')}
  </div>`;
  return `
    <h3>Combate</h3>
    <div class="versus">
      <div class="side p"><small>Jogadores</small><output>${r.ps}</output></div>
      <span class="vs">vs</span>
      <div class="side m"><small>${c.monsters.length > 1 ? `${c.monsters.length} monstros` : 'Monstro'}</small><output>${r.ms}</output></div>
    </div>
    <div class="verdict ${r.win ? 'ok' : 'bad'}">
      ${r.win ? `Vencendo${r.ps > r.ms ? ` por ${r.ps - r.ms}` : ' no empate'}` : r.ps === r.ms ? 'Empate: o monstro vence' : `Perdendo por ${r.ms - r.ps}`}
      <small>${r.win ? 'Se ninguém atrapalhar, é vitória.' : `Precisa de +${r.need} para vencer`}</small>
    </div>

    <div class="cgroup"><div class="lbl">Quem luta</div>${pick('c-fighter', c.fighter)}</div>
    <div class="cgroup"><div class="lbl">Quem ajuda</div>${pick('c-helper', c.helper, true)}</div>
    <div class="cgroup"><div class="lbl">Bônus dos jogadores <span>poções, cartas de uso único</span></div>${stepper('c-pbonus', c.pBonus, 'Bônus', null, { sign: true })}</div>

    <div class="cgroup">
      <div class="lbl">Monstros <button class="link" data-act="c-add-m">+ monstro</button></div>
      ${c.monsters.map((m, i) => `<div class="mline">
        ${stepper('c-mlvl', m.lvl, 'Nível', i)}
        ${stepper('c-mbonus', m.bonus, 'Bônus', i, { sign: true })}
        ${c.monsters.length > 1 ? `<button class="x" data-act="c-del-m" data-i="${i}" aria-label="Tirar monstro">${I.x}</button>` : '<span></span>'}
      </div>`).join('')}
    </div>

    <div class="cgroup">
      <button class="toggle" data-act="c-warrior" aria-pressed="${c.warrior}"><span class="box">${c.warrior ? '✓' : ''}</span>Quem luta é Guerreiro (vence empates)</button>
    </div>

    <div class="cgroup"><div class="lbl">Níveis ganhos se vencer</div>${stepper('c-reward', c.reward, 'Níveis', null)}</div>

    <div class="stack">
      <button class="btn good wide" data-act="c-win" ${r.f ? '' : 'disabled'}>Venceu! ${esc(r.f ? r.f.name : '')} sobe ${plural(c.reward, 'nível', 'níveis')}</button>
      <div class="row">
        <button class="btn ghost" data-act="c-flee">Fugir (rolar dado)</button>
        <button class="btn ghost" data-act="close">Fechar</button>
      </div>
      <div class="flee-out" aria-live="polite">${c.flee}</div>
    </div>`;
}

/* ---------- dice ---------- */
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
let lastRoll = null;
function dieFace(n) { return [...Array(9)].map((_, i) => `<i class="${PIPS[n].includes(i) ? 'on' : ''}"></i>`).join(''); }
function sheetDice() {
  return `
    <h3>Dado</h3>
    <div class="die-wrap"><button class="die" id="die" data-act="roll" aria-label="Rolar dado">${dieFace(lastRoll || 6)}</button></div>
    <p class="die-note" id="die-note" aria-live="polite">${lastRoll ? `Saiu ${lastRoll}. ${lastRoll >= 5 ? 'Fuga garantida!' : 'Para fugir precisa de 5 ou 6.'}` : 'Toque no dado para rolar.'}</p>
    <div class="stack"><button class="btn primary wide" data-act="roll">Rolar</button></div>`;
}
function rollDie(cb) {
  const n = 1 + Math.floor(Math.random() * 6);
  const die = $('#die');
  vib(15);
  if (die) {
    die.classList.remove('rolling'); void die.offsetWidth; die.classList.add('rolling');
    let k = 0;
    const t = setInterval(() => { die.innerHTML = dieFace(1 + Math.floor(Math.random() * 6)); if (++k > 6) { clearInterval(t); die.innerHTML = dieFace(n); cb && cb(n); } }, 70);
  } else cb && cb(n);
  return n;
}

/* ---------- win ---------- */
function clearToast() { const t = $('.toast'); t && t.remove(); clearTimeout(toastTimer); }
function showWin(p) {
  closeSheet();
  clearToast();
  const g = db.game;
  g.winShownFor = p.id; save();
  const w = document.createElement('div');
  w.className = 'win';
  w.id = 'win';
  w.style.setProperty('--pc', p.color);
  w.setAttribute('role', 'dialog');
  w.innerHTML = `<canvas></canvas>
    <div class="win-in">
      <span class="crown">${I.crownBig}</span>
      <div class="big-lv">${g.maxLevel}</div>
      <h2>${esc(p.name)} venceu!</h2>
      <p>Chegou ao nível ${g.maxLevel}. Confere se foi matando um monstro, como manda a regra.</p>
      <div class="stack">
        <button class="btn primary big" data-act="win-confirm" data-id="${p.id}">Registrar vitória</button>
        <button class="btn ghost wide" data-act="undo">Foi engano, desfazer</button>
        <button class="btn ghost wide" data-act="win-close">Continuar jogando</button>
      </div>
    </div>`;
  document.body.appendChild(w);
  vib([40, 60, 40, 60, 120]);
  confetti($('canvas', w), p.color);
}
function closeWin() { const w = $('#win'); w && w.remove(); }

function confetti(cv, color) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = cv.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.width = cv.clientWidth * dpr; const H = cv.height = cv.clientHeight * dpr;
  const cols = [color, '#f4b942', '#f4f0fa', '#ff7a6b', '#59d49a'];
  const parts = [...Array(140)].map(() => ({
    x: W / 2 + (Math.random() - .5) * W * .3, y: H * .38, vx: (Math.random() - .5) * 16 * dpr, vy: (-Math.random() * 15 - 5) * dpr,
    s: (4 + Math.random() * 6) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[Math.floor(Math.random() * cols.length)],
  }));
  const t0 = performance.now();
  (function frame(t) {
    if (!cv.isConnected) return;
    ctx.clearRect(0, 0, W, H);
    parts.forEach(p => { p.vy += .45 * dpr; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
    if (t - t0 < 3500) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
  })(t0);
}

/* ============================================================
   TOAST
   ============================================================ */
let toastTimer = null;
function toast(msg, opts = {}) {
  const old = $('.toast'); old && old.remove();
  clearTimeout(toastTimer);
  const ms = opts.ms || (opts.action ? 6000 : 2600);
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.style.setProperty('--toast-b', ui.screen === 'game' && !ui.sheet ? 'calc(var(--dock-h) + 14px)' : ui.screen === 'setup' && !ui.sheet ? '90px' : '24px');
  t.innerHTML = `<span>${esc(msg)}</span>${opts.action ? `<button>${esc(opts.action)}</button>` : ''}<i class="tbar" style="animation-duration:${ms}ms"></i>`;
  if (opts.action) $('button', t).addEventListener('click', () => { t.remove(); clearTimeout(toastTimer); opts.onAction(); });
  document.body.appendChild(t);
  toastTimer = setTimeout(() => t.remove(), ms);
}

/* ============================================================
   NAV + EVENTS
   ============================================================ */
function go(screen) {
  ui.screen = screen;
  window.scrollTo(0, 0);
  render();
  if (screen === 'game') requestWake(); else releaseWake();
}
function render() { ui.screen === 'game' && db.game ? renderGame() : (ui.screen = 'setup', renderSetup()); }

const actions = {
  toggle(el) {
    const id = el.dataset.id; const i = ui.sel.indexOf(id);
    i > -1 ? ui.sel.splice(i, 1) : ui.sel.push(id);
    vib(5); renderSetup();
  },
  'edit-roster'() { ui.editRoster = !ui.editRoster; renderSetup(); },
  'edit-person'(el) { ui.sheetId = el.dataset.id; openSheet(sheetPerson); },
  max(el) { db.settings.maxLevel = +el.dataset.v; save(); renderSetup(); },
  start() { startGame(false); },
  resume() { closeSheet(); go('game'); },
  rematch() { closeSheet(); startGame(false); },
  'go-setup'() { go('setup'); },
  install() { if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; renderSetup(); } },

  lvl(el) { changeLevel(el.closest('[data-pid]').dataset.pid, +el.dataset.d); },
  sex(el) { toggleSex(el.closest('[data-pid]').dataset.pid); },
  player(el) { ui.sheetId = el.closest('[data-pid]').dataset.pid; openSheet(sheetPlayer); },
  'next-turn'() { nextTurn(); },
  undo() { undo(); },
  menu() { openSheet(sheetMenu); },
  'open-add'() { openSheet(sheetAdd); },
  'add-to-game'(el) { addToGame(el.dataset.id); },
  'random-first'() {
    const g = db.game; const i = Math.floor(Math.random() * g.players.length);
    mutate(`Sorteio: ${g.players[i].name} começa`, () => { g.turn = i; });
    closeSheet(); paintGame(); toast(`${g.players[i].name} começa!`, { action: 'Desfazer', onAction: undo });
  },
  dice() { openSheet(sheetDice); },
  roll() { rollDie(n => { lastRoll = n; const note = $('#die-note'); if (note) note.textContent = `Saiu ${n}. ${n >= 5 ? 'Fuga garantida!' : 'Para fugir precisa de 5 ou 6.'}`; }); },
  combat() { openCombat(); },
  close() { closeSheet(); },
  'win-close'() { closeWin(); },
  'win-confirm'(el) { finalize(el.dataset.id); },

  color(el) {
    const id = ui.sheetId; const c = el.dataset.c;
    const r = byId(id); if (r) r.color = c;
    const p = gp(id); if (p) p.color = c;
    save(); refreshSheet(); if (ui.screen === 'game') renderGame(); else renderSetup();
  },
  'set-sex'(el) {
    const id = ui.sheetId; const v = el.dataset.v;
    const p = gp(id);
    if (p && ui.screen === 'game' && p.gender !== v) { toggleSex(id); refreshSheet(); return; }
    const r = byId(id); if (r) { r.gender = v; save(); }
    refreshSheet();
  },

  'c-fighter'(el) { const c = ui.combat; c.fighter = el.dataset.id; if (c.helper === c.fighter) c.helper = null; refreshSheet(); },
  'c-helper'(el) { ui.combat.helper = el.dataset.id || null; refreshSheet(); },
  'c-add-m'() { ui.combat.monsters.push({ lvl: 1, bonus: 0 }); ui.combat.reward = ui.combat.monsters.length; refreshSheet(); },
  'c-del-m'(el) { ui.combat.monsters.splice(+el.dataset.i, 1); ui.combat.reward = Math.max(1, ui.combat.monsters.length); refreshSheet(); },
  'c-warrior'() { ui.combat.warrior = !ui.combat.warrior; refreshSheet(); },
  'c-win'() {
    const c = ui.combat; const f = gp(c.fighter); if (!f) return;
    const reward = c.reward; const id = f.id;
    closeSheet();
    changeLevel(id, reward, 'venceu o combate');
  },
  'c-flee'() {
    ui.combat.flee = 'Rolando…'; refreshSheet();
    setTimeout(() => {
      if (!ui.combat) return;
      const n = 1 + Math.floor(Math.random() * 6);
      ui.combat.flee = n >= 5 ? `Tirou ${n}: escapou!` : `Tirou ${n}: não escapou. Coisa Ruim acontece.`;
      vib(15); refreshSheet();
    }, 350);
  },
};

/* repeatable steppers (seguram para acelerar) */
const repeatActs = {
  gear: (el, d) => changeGear(el.closest('[data-pid]').dataset.pid, d),
  'c-pbonus': (el, d) => { ui.combat.pBonus = clamp(ui.combat.pBonus + d, -50, 99); refreshSheet(); },
  'c-mlvl': (el, d) => { const m = ui.combat.monsters[+el.dataset.i]; m.lvl = clamp(m.lvl + d, 1, 99); refreshSheet(); },
  'c-mbonus': (el, d) => { const m = ui.combat.monsters[+el.dataset.i]; m.bonus = clamp(m.bonus + d, -50, 99); refreshSheet(); },
  'c-reward': (el, d) => { ui.combat.reward = clamp(ui.combat.reward + d, 1, 5); refreshSheet(); },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  if (el.hasAttribute('data-repeat')) {
    if (e.detail === 0) repeatActs[act]?.(el, +el.dataset.d); // teclado
    return;
  }
  actions[act]?.(el, e);
});

let rep = null;
function stopRepeat() { if (rep) { clearTimeout(rep.t); clearInterval(rep.i); rep.btn?.classList.remove('pressing'); rep = null; } }
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('[data-repeat]');
  if (!el || el.disabled || e.button > 0) return;
  const fn = repeatActs[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  const d = +el.dataset.d; const act = el.dataset.act; const i = el.dataset.i;
  const pid = el.closest('[data-pid]')?.dataset.pid;
  // o botão pode ser recriado ao redesenhar o sheet: reencontra pelo seletor
  const find = () => {
    const sel = `[data-act="${act}"][data-d="${d}"]${i != null ? `[data-i="${i}"]` : ''}`;
    return pid ? $(`.card[data-pid="${pid}"] ${sel}`) : $(`.sheet ${sel}`);
  };
  fn(el, d);
  stopRepeat();
  rep = { btn: el };
  el.classList.add('pressing');
  rep.t = setTimeout(() => {
    let n = 0;
    rep.i = setInterval(() => {
      const b = find(); if (!b) return stopRepeat();
      b.classList.add('pressing'); rep.btn = b;
      fn(b, d * (++n > 12 ? 2 : 1));
    }, 110);
  }, 420);
});
['pointerup', 'pointercancel', 'blur'].forEach(t => window.addEventListener(t, stopRepeat));
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-repeat],[data-hold]')) e.preventDefault(); });

/* hold-to-confirm: o que destrói precisa ser segurado */
const holdActs = {
  'remove-player': () => removeFromGame(ui.sheetId),
  'delete-person': () => deleteFromRoster(ui.sheetId),
  'end-game': () => finalize(null),
  'force-start': () => startGame(true),
};
let hold = null;
function startHold(el) {
  cancelHold();
  el.classList.add('holding');
  hold = { el, done: false, at: Date.now(), t: setTimeout(() => { hold.done = true; vib(30); const fn = holdActs[el.dataset.hold]; hold = null; fn && fn(); }, HOLD_MS) };
  vib(5);
}
function cancelHold() {
  if (!hold) return;
  clearTimeout(hold.t);
  const el = hold.el;
  el.classList.remove('holding');
  if (!hold.done) {
    el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge');
    if (Date.now() - hold.at < 450) toast('Segure o botão até a barra encher');
  }
  hold = null;
}
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('[data-hold]');
  if (!el || e.button > 0) return;
  startHold(el);
});
['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, cancelHold));
document.addEventListener('pointerout', e => { if (hold && e.target.closest('[data-hold]') === hold.el && !hold.el.contains(e.relatedTarget)) cancelHold(); });
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-hold]') && !e.repeat) { e.preventDefault(); startHold(e.target); }
  if (e.key === 'Escape') { if ($('#win')) closeWin(); else closeSheet(); }
});
document.addEventListener('keyup', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-hold]')) cancelHold(); });

document.addEventListener('submit', e => {
  e.preventDefault();
  const form = e.target;
  const input = $('input', form);
  const name = input.value;
  if (!name.trim()) { input.focus(); return; }
  if (form.dataset.form === 'add-roster') {
    addToRoster(name, { select: true });
    renderSetup();
    $('#new-name')?.focus();
  } else if (form.dataset.form === 'add-ingame') {
    const r = addToRoster(name);
    if (r && gp(r.id)) { toast(`${r.name} já está na partida`); return; }
    if (r) addToGame(r.id);
  }
});

document.addEventListener('input', e => {
  if (e.target.dataset.input !== 'rename') return;
  const id = e.target.dataset.id;
  const v = e.target.value.trim().replace(/\s+/g, ' ');
  if (!v) return;
  const r = byId(id); if (r) r.name = v;
  const p = gp(id); if (p) p.name = v;
  const h = $('.sheet h3'); if (h) h.textContent = v;
  save();
});
document.addEventListener('change', e => { if (e.target.dataset.input === 'rename') render(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.input === 'rename') { e.target.blur(); render(); } });

/* ============================================================
   PWA: instalar, offline, tela acesa
   ============================================================ */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (ui.screen === 'setup') renderSetup(); });

let wake = null;
async function requestWake() {
  try { if ('wakeLock' in navigator && !wake && document.visibilityState === 'visible') { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch { wake = null; }
}
function releaseWake() { try { wake && wake.release(); } catch { } wake = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ui.screen === 'game') requestWake(); });

if (!window.MK_DEMO && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
}

render();
if (ui.screen === 'game') requestWake();
