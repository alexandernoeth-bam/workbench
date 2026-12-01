/* Tests für mappen.html — node MP_tests.js
   Lädt das Skript aus mappen.html in eine Sandbox mit nachgebautem
   DOM, localStorage und Google Drive (fetch). */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ORDNER = __dirname;
const QUELLE = fs.readFileSync(path.join(ORDNER, 'mappen.html'), 'utf8');
const SKRIPT = (QUELLE.match(/<script>([\s\S]*?)<\/script>/) || [])[1] || '';

let anzOk = 0, anzFail = 0, anzWarn = 0;
function ok(t) { anzOk++; console.log('  ok   ' + t); }
function fail(t) { anzFail++; console.log('  FAIL ' + t); }
function warn(t) { anzWarn++; console.log('  WARN ' + t); }
function pruefe(b, t) { if (b) { ok(t); } else { fail(t); } }

/* ---------- Sandbox ---------- */
function element(id) {
  return { id: id, _html: '', value: '', checked: false, hidden: false, textContent: '', className: '',
    get innerHTML() { return this._html; },
    set innerHTML(h) { this._html = String(h); felderFuellen(this._sb, this._html); } };
}
/* Formularfelder aus dem gezeichneten HTML übernehmen, wie ein Browser es täte */
function felderFuellen(sb, html) {
  if (!sb) { return; }
  let m;
  const inp = /<input id="([^"]+)"([^>]*)>/g;
  while ((m = inp.exec(html))) {
    const e = sb.el(m[1]);
    const v = (m[2].match(/value="([^"]*)"/) || [])[1];
    e.value = v === undefined ? '' : sb.entEsc(v);
    e.checked = /\schecked/.test(m[2]);
  }
  const ta = /<textarea id="([^"]+)"[^>]*>([\s\S]*?)<\/textarea>/g;
  while ((m = ta.exec(html))) { sb.el(m[1]).value = sb.entEsc(m[2]); }
  const se = /<select id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g;
  while ((m = se.exec(html))) {
    const opts = [...m[2].matchAll(/<option value="([^"]*)"( selected)?/g)];
    const sel = opts.filter(o => o[2])[0] || opts[0];
    sb.el(m[1]).value = sel ? sb.entEsc(sel[1]) : '';
  }
}

function sandbox(start) {
  const els = {};
  const speicher = {};
  const sitzung = {};
  const drive = { datei: null, zeit: 1, schreibAnzahl: 0, vorDemSchreiben: null, gefunden: true };
  const sb = {
    els, drive,
    el(id) { if (!els[id]) { els[id] = element(id); els[id]._sb = sb; } return els[id]; },
    entEsc(t) { return String(t).replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&'); }
  };
  ['leiste', 'inhalt', 'fenster', 'meldung', 'standKnopf'].forEach(id => sb.el(id));
  const stamp = () => '2026-12-01T10:00:' + String(drive.zeit).padStart(2, '0') + '.000Z';
  const antwort = (status, body) => Promise.resolve({ ok: status < 300, status, url: '', json: () => Promise.resolve(JSON.parse(body)), text: () => Promise.resolve(body) });
  const fetch = (url, opt) => {
    opt = opt || {};
    if (/drive\/v3\/files\?q=/.test(url)) { return antwort(200, JSON.stringify({ files: drive.gefunden ? [{ id: 'f1', modifiedTime: stamp() }] : [] })); }
    if (/fields=modifiedTime/.test(url)) { return antwort(200, JSON.stringify({ modifiedTime: stamp() })); }
    if (/alt=media/.test(url)) { return antwort(200, drive.datei); }
    if (opt.method === 'PATCH') {
      if (drive.vorDemSchreiben) { const f = drive.vorDemSchreiben; drive.vorDemSchreiben = null; f(); }
      drive.datei = opt.body; drive.zeit++; drive.schreibAnzahl++;
      return antwort(200, JSON.stringify({ id: 'f1', modifiedTime: stamp() }));
    }
    return antwort(404, 'unbekannt');
  };
  const ctx = {
    console, JSON, Math, Date, Object, Array, String, Number, RegExp, Promise, Error, encodeURIComponent,
    MAPPEN_TEST: true,
    setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0,
    fetch,
    localStorage: { getItem: k => (k in speicher ? speicher[k] : null), setItem: (k, v) => { speicher[k] = String(v); }, removeItem: k => { delete speicher[k]; } },
    sessionStorage: { getItem: k => (k in sitzung ? sitzung[k] : null), setItem: (k, v) => { sitzung[k] = String(v); }, removeItem: k => { delete sitzung[k]; } },
    document: { getElementById: id => sb.el(id), hidden: false, addEventListener: () => {}, createElement: () => ({}), head: { appendChild: () => {} } },
    open: () => {}, location: { href: '' }, scrollTo: () => {}
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SKRIPT, ctx);
  sb.S = ctx;
  sb.speicher = speicher;
  if (start) { start(sb); }
  return sb;
}

/* Ein Bestand wie in der echten workbench.json */
function bestand() {
  const heute = isoHeute();
  return {
    version: '0.156.0',
    einstellungen: { stempel: 5, gespeichert: 'x' },
    grabsteine: [],
    kurs: [
      { id: 'kb-haus', typ: 'bereich', name: 'Haus & Projekte', rang: 1, geaendert: 1 },
      { id: 'kb-gesundheit', typ: 'bereich', name: 'Gesundheit', rang: 2, geaendert: 1 },
      { id: 'kb-arbeit', typ: 'bereich', name: 'Arbeit', rang: 3, geaendert: 1 },
      { id: 'kb-alt', typ: 'bereich', name: 'Ausgeblendet', rang: 4, aus: true, geaendert: 1 }
    ],
    projekte: [
      { id: 'p-pv', name: 'PV, Speicher, Wallbox', kontext: 'privat', bereich: 'kb-haus', status: 'laufend', meilensteine: [
        { id: 'ms1', titel: 'Vertrag', datum: '2026-10-20', erreicht: true },
        { id: 'ms2', titel: 'Verkabelung', datum: plus(heute, 5), erreicht: false }], zielzustaende: [], anlagen: [], geaendert: 10 },
      { id: 'p-carport', name: 'Carport & Pflaster', kontext: 'privat', bereich: 'kb-haus', status: 'laufend', meilensteine: [], geaendert: 10 },
      { id: 'p-terr', name: 'Terrassendach', kontext: 'privat', bereich: 'kb-haus', status: 'ruht', meilensteine: [], geaendert: 10 },
      { id: 'p-smax', name: 'SMAX ALM-Support', kontext: 'beruflich', status: 'laufend', meilensteine: [], geaendert: 10 },
      { id: 'p-lauf', name: 'Laufen bis Marathon', kontext: 'privat', bereich: 'kb-gesundheit', status: 'laufend', meilensteine: [], geaendert: 10 },
      { id: 'p-alt', name: 'Seehoflauf', kontext: 'privat', bereich: 'kb-gesundheit', status: 'abgeschlossen', ende: '2026-11-02', meilensteine: [], geaendert: 10 }
    ],
    ziele: [
      { id: 'z-78', name: '78 kg bis Mitte 2027', kontext: 'privat', zieltermin: '2027-06-30', status: 'laufend', geaendert: 10 },
      { id: 'z-job', name: 'Berufliches Ziel', kontext: 'beruflich', status: 'laufend', geaendert: 10 }
    ],
    aufgaben: [
      { id: 'a1', titel: 'Montagetermin bestätigen', projektId: 'p-carport', status: 'offen', planung: 'backlog', geaendert: 10 },
      { id: 'a2', titel: 'Angebot unterschreiben', projektId: 'p-pv', status: 'erledigt', erledigtAm: '2026-10-20', planung: 'backlog', geaendert: 10 },
      { id: 'a3', titel: 'Routine', projektId: 'p-pv', status: 'offen', wiederholung: { takt: 'woche' }, geaendert: 10 }
    ],
    followups: [{ id: 'fu1', aufgabeId: 'a1', datum: plus(heute, 3), status: 'offen', geaendert: 10 }],
    impact: [{ id: 'impact-pin', art: 'pin', salz: 'x', pruef: 'y' }],
    unbekannteSammlung: [{ id: 'u1', wert: 'bleibt' }],
    einFeldDasKeinerKennt: { tief: [1, 2, 3] }
  };
}
function isoHeute() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function plus(t, n) { const p = t.split('-').map(Number); const d = new Date(p[0], p[1] - 1, p[2]); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

function mitBestand(b) {
  return sandbox(sb => {
    sb.speicher['mappen-roh'] = JSON.stringify(b || bestand());
    sb.S.lokalLaden();
    sb.S.zeichne();
  });
}
const inhalt = sb => sb.el('inhalt').innerHTML;
const fenster = sb => sb.el('fenster').innerHTML;
const warte = () => new Promise(r => setImmediate(r));
async function fertig(p) { const r = await p; for (let i = 0; i < 5; i++) { await warte(); } return r; }

(async function () {
  console.log('Mappen — Tests');

  /* ============================================================ */
  console.log('\n1. Fassung, Syntax, Aufbau');
  /* die Fassung selbst prüft die jüngste Kategorie */
  pruefe(/<title>Mappen \d+\.\d+\.\d+<\/title>/.test(QUELLE), 'Fassung steht im Titel');
  pruefe((QUELLE.match(/<div/g) || []).length === (QUELLE.match(/<\/div/g) || []).length, 'div-Balance stimmt');
  {
    const sb = mitBestand();
    pruefe(new RegExp('Mappen<small>' + sb.S.APP_VERSION.replace(/\./g, '\\.') + '</small>').test(sb.el('leiste').innerHTML), 'Fassung steht im Hauptfenster');
    /* Alle Aufrufe aus onclick= sind definierte Funktionen */
    const namen = new Set([...SKRIPT.matchAll(/onclick="(?:\\')?([a-zA-Z_]\w*)\(/g)].map(m => m[1]).concat([...SKRIPT.matchAll(/onclick=\\?"([a-zA-Z_]\w*)\(/g)].map(m => m[1])));
    const fehlend = [...namen].filter(n => typeof sb.S[n] !== 'function');
    pruefe(namen.size > 20 && !fehlend.length, 'jede Funktion in onclick ist definiert' + (fehlend.length ? ': ' + fehlend.join(', ') : ''));
    const ruf = [...SKRIPT.matchAll(/'([a-zA-Z_]\w*)\(\\''/g)].map(m => m[1]).filter(n => !/^(ruecken|knopf)$/.test(n));
    const fehl2 = [...new Set(ruf)].filter(n => typeof sb.S[n] !== 'function');
    pruefe(!fehl2.length, 'auch zusammengesetzte Aufrufe sind definiert' + (fehl2.length ? ': ' + fehl2.join(', ') : ''));
    /* Keine Funktion doppelt */
    const defs = [...SKRIPT.matchAll(/\nfunction (\w+)\(/g)].map(m => m[1]);
    const doppelt = defs.filter((n, i) => defs.indexOf(n) !== i);
    pruefe(!doppelt.length, 'keine Funktion doppelt' + (doppelt.length ? ': ' + doppelt.join(', ') : ''));
  }

  /* ============================================================ */
  console.log('\n2. Regal');
  {
    const sb = mitBestand();
    const h = inhalt(sb);
    pruefe(/Plan &amp; Ziele/.test(h) && /12-Monats-Plan/.test(h) && /Private Ziele/.test(h), 'oben Plan und Private Ziele');
    pruefe(h.indexOf('Haus &amp; Projekte') < h.indexOf('Gesundheit') && h.indexOf('Gesundheit') < h.indexOf('>Arbeit<'), 'Bretter je Lebensbereich in der Reihenfolge von CLIE');
    pruefe(!/Ausgeblendet/.test(h), 'ausgeblendete Bereiche ohne Brett');
    const haus = h.slice(h.indexOf('Haus &amp; Projekte'), h.indexOf('Gesundheit'));
    pruefe(haus.indexOf('title="Carport') < haus.indexOf('title="PV, Speicher') && haus.indexOf('title="PV, Speicher') < haus.indexOf('class="stuetze"') && haus.indexOf('class="stuetze"') < haus.indexOf('title="Terrassendach"'), 'vor der Buchstütze: Carport (Deadline in 3 Tagen), dann PV (Meilenstein in 5 Tagen); dahinter der Rest');
    pruefe(/ruecken[^"]*ruht[^"]*"[^>]*title="Terrassendach"/.test(haus), 'ruhende Mappe ist blasser (Klasse ruht)');
    pruefe(/SMAX/.test(h.slice(h.indexOf('>Arbeit<'))), 'beruflich ohne Kategorie steht bei Arbeit');
    pruefe(!/title="Seehoflauf"/.test(h) && /class="karton/.test(h) && /2026<small>1 Ordner/.test(h), 'Abgeschlossenes steht nicht im Regal, sondern im Archivkarton 2026');
    pruefe(/Vor der Buchstütze/.test(h) && /PV, Speicher, Wallbox · Verkabelung/.test(h), 'Kurzübersicht „Vor der Buchstütze“');
    /* Deadline einer Aufgabe zieht vor */
    sb.S.filterSetzen('privat');
    const h2 = inhalt(sb);
    pruefe(!/SMAX/.test(h2) && /Carport/.test(h2), 'Filter Privat blendet Berufliches aus');
    const haus2 = h2.slice(h2.indexOf('Haus &amp; Projekte'), h2.indexOf('Gesundheit'));
    pruefe((haus2.match(/class="stuetze"/g) || []).length === 1, 'eine Buchstütze je Brett');
    sb.S.filterSetzen('beruf');
    pruefe(!/Private Ziele/.test(inhalt(sb)) && /SMAX/.test(inhalt(sb)), 'Filter Beruf: keine privaten Ziele');
    sb.S.filterSetzen('alle');
    /* Von Hand vorziehen */
    sb.S.vorziehenUm('p-lauf');
    const ges = inhalt(sb).slice(inhalt(sb).indexOf('>Gesundheit<'));
    pruefe(/class="stuetze"/.test(ges.slice(0, ges.indexOf('>Arbeit<'))) && sb.S.mappeSatz('mp-p-lauf').vorgezogen === true, 'von Hand vor die Stütze — gemerkt in der Mappe');
    sb.S.vorziehenUm('p-lauf');
    pruefe(!sb.S.mappeSatz('mp-p-lauf').vorgezogen, 'und wieder zurückgestellt');
  }

  /* ============================================================ */
  console.log('\n3. Ordner: Deckblatt und Bearbeiten');
  {
    const sb = mitBestand();
    sb.S.mappeOeffnen('p-pv');
    let h = inhalt(sb);
    pruefe(/<h2>PV, Speicher, Wallbox<\/h2>/.test(h) && /LÄUFT/.test(h) && /Haus &amp; Projekte · privat/.test(h), 'Deckblatt: Name, Stempel, Bereich');
    pruefe(/Noch nicht beschrieben/.test(h) && /Ablage verbinden/.test(h), 'ohne Mappen-Daten: Zielzustand und Ablage fehlen sichtbar');
    pruefe(h.indexOf('Vertrag') < h.indexOf('Verkabelung') && /class="ms ok"/.test(h) && /class="ms jetzt"/.test(h), 'Verlauf als Zeitstrahl, erreicht und nächster');
    pruefe(/class="trenn"/.test(h) && /reiterWahl\('aufgaben'\)/.test(h) && /reiterWahl\('dokumente'\)/.test(h), 'Trennblätter Deckblatt, Aufgaben, Dokumente');
    /* Bearbeiten ohne Änderung legt nichts an */
    sb.S.mappeBearbeiten('p-pv');
    pruefe(/id="fZiel"/.test(fenster(sb)) && /id="fAblage"/.test(fenster(sb)) && /id="fPlan"/.test(fenster(sb)), 'Bearbeiten: Zielzustand, Ablage, Plan, Ziel');
    sb.S.mappeOk('p-pv');
    pruefe(!sb.S.mappeSatz('mp-p-pv') && !Object.keys(sb.S.OFFEN).length, 'unverändert: keine Mappe angelegt, nichts offen');
    sb.S.mappeBearbeiten('p-pv');
    sb.el('fZiel').value = 'Anlage läuft, Auto lädt zu Hause.';
    sb.el('fAblage').value = 'Seite in OneNote onenote:https://d.docs.live.net/x/PV.one#Abschnitt&end ([Webansicht](https://onedrive.live.com/x))';
    sb.el('fPlan').checked = true;
    sb.el('fZielId').value = 'z-78';
    sb.S.mappeOk('p-pv');
    const m = sb.S.mappeSatz('mp-p-pv');
    pruefe(m && m.art === 'projekt' && m.projektId === 'p-pv' && m.zielzustand === 'Anlage läuft, Auto lädt zu Hause.' && m.imPlan === true && m.zielId === 'z-78' && m.geaendert, 'Mappe angelegt: mp-<Projekt> in der Sammlung „mappen“');
    pruefe(m.ablage === 'onenote:https://d.docs.live.net/x/PV.one#Abschnitt&end', 'aus dem OneNote-Text wird genau der onenote:-Link');
    pruefe(sb.S.finde('projekte', 'p-pv').geaendert === 10, 'das Projekt selbst bleibt unberührt, wenn nur Mappen-Felder sich ändern');
    h = inhalt(sb);
    pruefe(/Ablage öffnen/.test(h) && /OneNote/.test(h) && /12-Monats-Plan/.test(h) && /Ziel: 78 kg/.test(h), 'Deckblatt zeigt Ablage und „Gehört zu“');
    sb.S.mappeBearbeiten('p-pv');
    sb.el('fAblage').value = 'kein Link';
    sb.S.mappeOk('p-pv');
    pruefe(!!sb.S.mp.fenster && sb.S.mappeSatz('mp-p-pv').ablage.indexOf('onenote:') === 0, 'ungültiger Link: Fenster bleibt offen, nichts überschrieben');
    sb.el('fAblage').value = 'https://drive.google.com/drive/folders/abc';
    sb.el('fZustand').value = 'ruht';
    sb.S.mappeOk('p-pv');
    pruefe(sb.S.finde('projekte', 'p-pv').status === 'ruht' && sb.S.finde('projekte', 'p-pv').geaendert > 10, 'Zustand „ruht“ geht ans Projekt (wie in CLIE)');
    /* Meilenstein */
    sb.S.meilensteinFenster('projekte', 'p-pv', '');
    sb.el('fTitel').value = 'Inbetriebnahme';
    sb.el('fDatum').value = '2027-01-15';
    sb.S.meilensteinOk('projekte', 'p-pv', '');
    const ms = sb.S.finde('projekte', 'p-pv').meilensteine;
    const neu = ms.filter(x => x.titel === 'Inbetriebnahme')[0];
    pruefe(neu && /^ms-/.test(neu.id) && neu.datum === '2027-01-15' && neu.erreicht === false && Object.keys(neu).sort().join(',') === 'datum,erreicht,id,titel', 'Meilenstein im Format der Workbench: id, titel, datum, erreicht');
    sb.S.meilensteinFenster('projekte', 'p-pv', neu.id);
    sb.el('fErreicht').checked = true;
    sb.S.meilensteinOk('projekte', 'p-pv', neu.id);
    pruefe(sb.S.finde('projekte', 'p-pv').meilensteine.filter(x => x.id === neu.id)[0].erreicht === true, 'Meilenstein abhaken');
    sb.S.meilensteinFenster('projekte', 'p-pv', neu.id);
    sb.S.meilensteinWeg('projekte', 'p-pv', neu.id);
    pruefe(!sb.S.finde('projekte', 'p-pv').meilensteine.some(x => x.id === neu.id), 'Meilenstein löschen');
  }

  /* ============================================================ */
  console.log('\n4. Ordner: Aufgaben');
  {
    const sb = mitBestand();
    sb.S.mappeOeffnen('p-carport', 'aufgaben');
    let h = inhalt(sb);
    pruefe(/Montagetermin bestätigen/.test(h) && /bis \d\d\.\d\d\./.test(h), 'Aufgabe mit Deadline aus „followups“');
    sb.S.mappeOeffnen('p-pv', 'aufgaben');
    h = inhalt(sb);
    pruefe(/Angebot unterschreiben/.test(h.slice(h.indexOf('Erledigt'))) && !/Routine/.test(h), 'Erledigtes unten, Routinen gehören nicht in die Mappe');
    sb.S.aufgabeFenster('p-pv', '');
    sb.el('fTitel').value = 'Zählerschrank fotografieren';
    sb.el('fDatum').value = isoHeute();
    sb.S.aufgabeOk('p-pv', '');
    const a = sb.S.liste('aufgaben').filter(x => x.titel === 'Zählerschrank fotografieren')[0];
    const felder = ['id', 'titel', 'beschreibung', 'kontext', 'projektId', 'frist', 'planung', 'uhrzeit', 'art', 'wiederholung', 'status', 'erledigtAm', 'zuletztErledigt', 'ablaufSchritt', 'ab', 'geaendert'];
    pruefe(a && a.projektId === 'p-pv' && a.planung === isoHeute() && a.status === 'offen' && felder.every(f => f in a) && a.bereich === 'kb-haus' && a.kontext === 'privat', 'neue Aufgabe in der Gestalt von CLIE, mit Projekt und Kategorie');
    sb.S.aufgabeHaken(a.id);
    pruefe(a.status === 'erledigt' && a.erledigtAm === isoHeute(), 'abhaken setzt erledigtAm');
    sb.S.aufgabeHaken(a.id);
    pruefe(a.status === 'offen' && a.erledigtAm === null, 'und zurück');
    sb.S.aufgabeHaken('a3');
    pruefe(sb.S.finde('aufgaben', 'a3').status === 'offen', 'Routinen werden hier nicht abgehakt');
  }

  /* ============================================================ */
  console.log('\n5. Ordner: Dokumente');
  {
    const sb = mitBestand();
    sb.S.mappeOeffnen('p-pv', 'dokumente');
    pruefe(/Noch keine Schlüsseldokumente/.test(inhalt(sb)) && /Ablage verbinden/.test(inhalt(sb)), 'leer: Hinweis und Ablage verbinden');
    sb.S.dokumentFenster('mp-p-pv', '');
    sb.el('fName').value = 'Vertrag ZEO Solar';
    sb.el('fTyp').value = 'vertrag';
    sb.el('fDatum').value = '2026-10-20';
    sb.el('fLink').value = 'ftp://falsch';
    sb.S.dokumentOk('mp-p-pv', '');
    pruefe(!sb.S.mappeSatz('mp-p-pv') && sb.S.mp.fenster, 'ungültiger Link: kein Dokument, keine Mappe');
    sb.el('fLink').value = 'https://drive.google.com/file/d/123/view';
    sb.S.dokumentOk('mp-p-pv', '');
    const m = sb.S.mappeSatz('mp-p-pv');
    const d = m && m.dokumente[0];
    pruefe(d && /^dok-/.test(d.id) && d.name === 'Vertrag ZEO Solar' && d.typ === 'vertrag' && d.datum === '2026-10-20' && d.link === 'https://drive.google.com/file/d/123/view', 'Dokument: Name, Typ, Datum, Link');
    pruefe(/Vertrag ZEO Solar/.test(inhalt(sb)) && /20\.10\.2026/.test(inhalt(sb)), 'steht in der Liste');
    sb.S.zumRegal();
    pruefe(/Zuletzt abgelegt[\s\S]*Vertrag ZEO Solar/.test(inhalt(sb)), 'und im Regal unter „Zuletzt abgelegt“');
    sb.S.dokumentFenster('mp-p-pv', d.id);
    sb.S.dokumentWeg('mp-p-pv', d.id);
    pruefe(!sb.S.mappeSatz('mp-p-pv').dokumente.length, 'Dokument löschen');
  }

  /* ============================================================ */
  console.log('\n6. Archiv');
  {
    const sb = mitBestand();
    sb.S.archivFenster('p-carport');
    pruefe(/1 Aufgabe ist noch offen/.test(fenster(sb)) && /id="fGrund"/.test(fenster(sb)), 'Archivieren fragt nach dem Abschluss und nennt offene Aufgaben');
    sb.el('fGrund').value = 'uebergegangen';
    sb.el('fWohin').value = 'Haus & Grundstück 2027';
    sb.el('fSatz').value = 'Teil des größeren Vorhabens.';
    sb.S.archivOk('p-carport');
    const p = sb.S.finde('projekte', 'p-carport');
    const m = sb.S.mappeSatz('mp-p-carport');
    pruefe(p.status === 'abgeschlossen' && m.archiv.grund === 'uebergegangen' && m.archiv.wohin === 'Haus & Grundstück 2027' && m.archiv.datum === isoHeute(), 'archiviert: Projekt abgeschlossen, Abschluss in der Mappe');
    pruefe(sb.S.mp.sicht === 'archiv' && /übergegangen in „Haus &amp; Grundstück 2027“ — Teil des größeren Vorhabens\./.test(inhalt(sb)), 'Archivkarton zeigt den Abschluss');
    sb.S.zumRegal();
    pruefe(!/title="Carport/.test(inhalt(sb)), 'nicht mehr im Regal');
    sb.S.mappeOeffnen('p-carport');
    pruefe(/ARCHIV/.test(inhalt(sb)) && /zurueckInsRegal/.test(inhalt(sb)) && !/archivFenster/.test(inhalt(sb)), 'archivierter Ordner bleibt lesbar, mit „Zurück ins Regal“');
    sb.S.zurueckInsRegal('p-carport');
    pruefe(sb.S.finde('projekte', 'p-carport').status === 'laufend' && !sb.S.mappeSatz('mp-p-carport').archiv, 'zurück ins Regal');
    sb.S.archivOeffnen('2026');
    pruefe(/Seehoflauf/.test(inhalt(sb)) && /abgeschlossen/.test(inhalt(sb)), 'früher Abgeschlossenes steht im Karton seines Jahres');
  }

  /* ============================================================ */
  console.log('\n7. Plan und Private Ziele');
  {
    const sb = mitBestand();
    sb.S.mappeOeffnen('mp-ziele');
    let h = inhalt(sb);
    pruefe(/78 kg bis Mitte 2027/.test(h) && !/Berufliches Ziel/.test(h) && /bis 30\.06\.2027/.test(h), 'Private Ziele: nur private, mit Termin');
    sb.S.zielFenster('');
    sb.el('fName').value = 'Halbmarathon unter 2 Stunden';
    sb.el('fDatum').value = '2027-06-20';
    sb.el('fBereich').value = 'kb-gesundheit';
    sb.S.zielOk('');
    const z = sb.S.liste('ziele').filter(x => x.name === 'Halbmarathon unter 2 Stunden')[0];
    pruefe(z && z.zieltermin === '2027-06-20' && z.bereich === 'kb-gesundheit' && z.kontext === 'privat' && Array.isArray(z.einzahler) && z.status === 'laufend', 'neues Ziel in der Gestalt der Workbench');
    pruefe(!sb.S.mappeSatz('mp-ziele'), 'die Ziele-Mappe selbst wird erst angelegt, wenn man sie bearbeitet');
    sb.S.mappeOeffnen('mp-plan');
    h = inhalt(sb);
    pruefe(/12-Monats-Plan/.test(h) && /Mappen im Plan · 0/.test(h), 'Plan: noch keine Mappe darin');
    sb.S.meilensteinFenster('mappen', 'mp-plan', '');
    sb.el('fTitel').value = 'Q1-Review';
    sb.el('fDatum').value = '2027-02-26';
    sb.S.meilensteinOk('mappen', 'mp-plan', '');
    const plan = sb.S.mappeSatz('mp-plan');
    pruefe(plan && plan.art === 'plan' && plan.meilensteine[0].titel === 'Q1-Review', 'Reviews als Meilensteine des Plans');
    sb.S.mappeBearbeiten('p-lauf');
    sb.el('fPlan').checked = true;
    sb.S.mappeOk('p-lauf');
    sb.S.mappeOeffnen('mp-plan');
    pruefe(/Mappen im Plan · 1/.test(inhalt(sb)) && /Laufen bis Marathon/.test(inhalt(sb)), 'Mappe dem Plan zugeordnet — steht im Plan');
  }

  /* ============================================================ */
  console.log('\n8. Abgleich: datensatzweise, nichts Fremdes geht verloren');
  {
    const server = bestand();
    const sb = mitBestand(JSON.parse(JSON.stringify(server)));
    sb.drive.datei = JSON.stringify(server, null, 2);
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000;
    /* hier: Mappe und Aufgabe ändern */
    sb.S.mappeBearbeiten('p-pv');
    sb.el('fZiel').value = 'Läuft.';
    sb.S.mappeOk('p-pv');
    sb.S.aufgabeHaken('a1');
    /* inzwischen auf einem anderen Gerät: eine andere Aufgabe neu, ein Impact-Eintrag, Carport umbenannt */
    const anderes = JSON.parse(sb.drive.datei);
    anderes.aufgaben.push({ id: 'a-neu', titel: 'Von CLIE', status: 'offen', geaendert: 50 });
    anderes.impact.push({ id: 'im-1', art: 'eintrag', datum: '2026-12-01', text: 'geheim', geaendert: 50 });
    anderes.projekte.filter(p => p.id === 'p-carport')[0].name = 'Carport (CLIE)';
    anderes.projekte.filter(p => p.id === 'p-carport')[0].geaendert = 50;
    sb.drive.datei = JSON.stringify(anderes, null, 2);
    sb.drive.zeit++;
    const gut = await fertig(sb.S.abgleichen());
    const f = JSON.parse(sb.drive.datei);
    pruefe(gut === true && sb.drive.schreibAnzahl === 1, 'einmal hochgeladen');
    pruefe(f.mappen && f.mappen.some(m => m.id === 'mp-p-pv' && m.zielzustand === 'Läuft.') && f.aufgaben.filter(a => a.id === 'a1')[0].status === 'erledigt', 'eigene Änderungen sind auf dem Server');
    pruefe(f.aufgaben.some(a => a.id === 'a-neu') && f.impact.some(x => x.id === 'im-1') && f.projekte.filter(p => p.id === 'p-carport')[0].name === 'Carport (CLIE)', 'was ein anderes Gerät inzwischen schrieb, bleibt');
    pruefe(JSON.stringify(f.unbekannteSammlung) === JSON.stringify(server.unbekannteSammlung) && JSON.stringify(f.einFeldDasKeinerKennt) === JSON.stringify(server.einFeldDasKeinerKennt)
      && JSON.stringify(f.einstellungen) === JSON.stringify(server.einstellungen) && f.version === '0.156.0', 'unbekannte Sammlungen, Felder, Einstellungen und Fassung bleiben unangetastet');
    pruefe(!Object.keys(sb.S.OFFEN).length && sb.S.finde('aufgaben', 'a-neu'), 'danach nichts mehr offen, der neue Serverstand ist hier');
  }
  {
    /* Jüngerer Stand auf dem Server gewinnt */
    const server = bestand();
    const sb = mitBestand(JSON.parse(JSON.stringify(server)));
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000;
    sb.S.aufgabeHaken('a1');
    const a = sb.S.finde('aufgaben', 'a1');
    const anderes = JSON.parse(JSON.stringify(server));
    anderes.aufgaben.filter(x => x.id === 'a1')[0].titel = 'Später geändert';
    anderes.aufgaben.filter(x => x.id === 'a1')[0].geaendert = a.geaendert + 1000;
    sb.drive.datei = JSON.stringify(anderes);
    await fertig(sb.S.abgleichen());
    const f = JSON.parse(sb.drive.datei);
    pruefe(f.aufgaben.filter(x => x.id === 'a1')[0].titel === 'Später geändert' && /jünger/.test(sb.el('meldung').textContent), 'jüngerer Serverstand gewinnt — mit Hinweis');
  }
  {
    /* Löschen als Grabstein; gelöschtes Dokument ist nur ein Feld, Meilenstein löschen ändert das Projekt */
    const server = bestand();
    server.mappen = [{ id: 'mp-p-lauf', art: 'projekt', projektId: 'p-lauf', dokumente: [], geaendert: 10 }];
    const sb = mitBestand(JSON.parse(JSON.stringify(server)));
    sb.drive.datei = JSON.stringify(server);
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000;
    sb.S.entfernen('mappen', 'mp-p-lauf');
    await fertig(sb.S.abgleichen());
    const f = JSON.parse(sb.drive.datei);
    pruefe(!f.mappen.some(m => m.id === 'mp-p-lauf') && f.grabsteine.some(g => g.s === 'mappen' && g.id === 'mp-p-lauf'), 'Löschen: weg vom Server, mit Grabstein');
  }
  {
    /* Änderung während des Abgleichs bleibt offen */
    const server = bestand();
    const sb = mitBestand(JSON.parse(JSON.stringify(server)));
    sb.drive.datei = JSON.stringify(server);
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000;
    sb.S.aufgabeHaken('a1');
    sb.drive.vorDemSchreiben = () => { sb.S.vorziehenUm('p-lauf'); };
    await fertig(sb.S.abgleichen());
    pruefe(sb.S.OFFEN['mappen|mp-p-lauf'] === true && !sb.S.OFFEN['aufgaben|a1'] && sb.S.mappeSatz('mp-p-lauf').vorgezogen === true, 'was während des Hochladens geändert wurde, bleibt offen und sichtbar');
  }
  {
    /* Jemand schreibt zwischen Holen und Hochladen: noch einmal holen */
    const server = bestand();
    const sb = mitBestand(JSON.parse(JSON.stringify(server)));
    sb.drive.datei = JSON.stringify(server);
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000;
    sb.S.aufgabeHaken('a1');
    let einmal = true;
    const holen = sb.S.serverHolen;
    sb.S.serverHolen = function () {
      return holen().then(f => {
        if (einmal) { einmal = false; const x = JSON.parse(sb.drive.datei); x.aufgaben.push({ id: 'a-zwischen', titel: 'dazwischen', geaendert: 60 }); sb.drive.datei = JSON.stringify(x); sb.drive.zeit++; }
        return f;
      });
    };
    await fertig(sb.S.abgleichen());
    const f = JSON.parse(sb.drive.datei);
    pruefe(f.aufgaben.some(a => a.id === 'a-zwischen') && f.aufgaben.filter(a => a.id === 'a1')[0].status === 'erledigt', 'Datei ändert sich während des Abgleichs: neu geholt, nichts überschrieben');
  }
  {
    /* Unlesbarer Server / Datei fehlt: nichts schreiben */
    const sb = mitBestand();
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000;
    sb.drive.datei = '{ kaputt';
    sb.S.aufgabeHaken('a1');
    await fertig(sb.S.abgleichen());
    pruefe(sb.drive.schreibAnzahl === 0 && /nicht lesbar/.test(sb.S.sync.fehler) && sb.S.OFFEN['aufgaben|a1'], 'unlesbarer Serverstand: nichts geschrieben, Änderung bleibt offen');
    const sb2 = mitBestand();
    sb2.S.sync.token = 't'; sb2.S.sync.ablauf = Date.now() + 3600000;
    sb2.drive.gefunden = false;
    sb2.S.aufgabeHaken('a1');
    await fertig(sb2.S.abgleichen());
    pruefe(sb2.drive.schreibAnzahl === 0 && /nicht gefunden/.test(sb2.S.sync.fehler), 'Datei nicht gefunden: es wird keine neue angelegt');
  }

  /* ============================================================ */
  console.log('\n9. Ohne Netz: Änderungen bleiben auf dem Gerät');
  {
    const sb = mitBestand();
    sb.S.aufgabeHaken('a1');
    sb.S.vorziehenUm('p-lauf');
    pruefe(/Verbinden · 2 offen/.test(sb.S.standText()), 'Kopfleiste zeigt: nicht verbunden, 2 offen');
    const gemerkt = sb.speicher['mappen-offen'];
    const sb2 = sandbox(x => { x.speicher['mappen-roh'] = JSON.stringify(bestand()); x.speicher['mappen-offen'] = gemerkt; x.S.lokalLaden(); });
    pruefe(sb2.S.finde('aufgaben', 'a1').status === 'erledigt' && sb2.S.mappeSatz('mp-p-lauf').vorgezogen && sb2.S.OFFEN['aufgaben|a1'], 'nach dem Neuladen sind die Änderungen wieder da und offen');
  }

  /* ============================================================ */
  console.log('\n10. Rückenschild (0.1.1) — Ordnerrücken lesbar');
  {
    /* Fehlerart: lange Projektnamen waren auf dem Rücken nicht lesbar —
       mittig gesetzt und an beiden Enden abgeschnitten. */
    const lang = 'KONTROLLIERTE UMGEBUNGEN - EINE LÖSUNG FINDEN FÜR DAS PROBLEM';
    const b = bestand();
    b.projekte.filter(p => p.id === 'p-smax')[0].name = lang;
    const sb = mitBestand(b);
    let h = inhalt(sb);
    const r = (h.match(new RegExp('<button type="button" class="ruecken[^"]*"[^>]*title="' + lang + '">[\\s\\S]*?</button>')) || [''])[0];
    pruefe(/<span class="schild"><span>KONTROLLIERTE UMGEBUNGEN/.test(r), 'ohne Rückentext: der volle Name, von oben gesetzt (Variante A)');
    pruefe(/\.ruecken \.schild\{[^}]*bottom:44px/.test(QUELLE) && !/\.ruecken \.schild\{[^}]*justify-content:center/.test(QUELLE), 'Schild über fast den ganzen Rücken, Text von oben statt mittig');
    const k3 = sb.S.rueckenKuerzen(lang, 3), k2 = sb.S.rueckenKuerzen(lang, 2);
    pruefe(k3.length <= 42 && /…$/.test(k3) && k3.indexOf('KONTROLLIERTE') === 0 && k2.length <= 28 && /…$/.test(k2), 'lange Namen: an einer Wortgrenze gekürzt, mit „…“ (3 Zeilen, schmal 2)');
    pruefe(sb.S.rueckenKuerzen('SOLAR EINBAUEN LASSEN', 3) === 'SOLAR EINBAUEN LASSEN', 'was passt, bleibt ganz');
    pruefe(r.indexOf('>' + k3 + '<') > 0 || r.indexOf('>' + k2 + '<') > 0, 'auf dem Rücken steht der gekürzte Name');
    sb.S.mappeBearbeiten('p-smax');
    pruefe(/id="fRuecken"[^>]*maxlength="30"/.test(fenster(sb)), 'Bearbeiten: Feld „Rückenschild“, höchstens 30 Zeichen');
    sb.el('fRuecken').value = '  Kontroll. Umgeb.  ';
    sb.S.mappeOk('p-smax');
    const m = sb.S.mappeSatz('mp-p-smax');
    pruefe(m && m.ruecken === 'Kontroll. Umgeb.', 'Rückentext gespeichert, in der Mappe (getrimmt)');
    pruefe(sb.S.finde('projekte', 'p-smax').name === lang && sb.S.finde('projekte', 'p-smax').geaendert === 10, 'der Projektname in CLIE bleibt unverändert');
    h = inhalt(sb);
    pruefe(/<span class="schild eigen lang"><span>Kontroll\. Umgeb\.<\/span>/.test(h) && new RegExp('title="' + lang + '"').test(h), 'Rücken zeigt den eigenen Text; der volle Name bleibt im Tooltip');
    sb.S.mappeBearbeiten('p-smax');
    sb.el('fRuecken').value = 'SMAX';
    sb.S.mappeOk('p-smax');
    pruefe(/<span class="schild eigen"><span>SMAX<\/span>/.test(inhalt(sb)), 'kurzer Text: groß und einzeilig');
    sb.S.mappeBearbeiten('p-smax');
    sb.el('fRuecken').value = '';
    sb.S.mappeOk('p-smax');
    pruefe(!('ruecken' in sb.S.mappeSatz('mp-p-smax')) && /<span class="schild"><span>KONTROLLIERTE/.test(inhalt(sb)), 'leer: zurück zum Projektnamen');
    pruefe(/class="ruecken breit mitjahr"[^>]*title="12-Monats-Plan"/.test(inhalt(sb)), 'Plan und Ziele: Jahr unter dem Schild, nicht darüber');
    pruefe(/<title>Mappen 0\.1\.1<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.1\.1'/.test(SKRIPT), 'Fassung 0.1.1 im Titel und in APP_VERSION');
  }

  console.log('\nERGEBNIS: ' + anzOk + ' ok, ' + anzFail + ' fehlgeschlagen, ' + anzWarn + ' Warnungen');
  process.exit(anzFail ? 1 : 0);
})();
