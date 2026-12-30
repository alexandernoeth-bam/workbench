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
/* Seit 0.61.0 zeichnet Mappen Today und To-Do nicht mehr auf den Schreibtisch und die iPad-Seite „Tag“ —
   das macht CLIE im PDA. Prüfungen, die diese Sichten im Schreibtisch erwarten, zählen als „abgelöst“,
   wenn sie fehlschlagen. Was neu gilt, prüft Kategorie 85. */
const ABGELOEST_061 = new Set([
"quer: Landkarte, Schrank, Today | Teiler | To-Do, Akten (seit 0.25.0)",
"Heute: die Outlook-Termine von heute, nicht die von morgen",
"Heute: keine Aufgaben (seit 0.33.0 im To-Do); Liegengebliebenes nur als Hinweis",
"To-Do „Datum · Diese Woche“: Geplantes bis Sonntag, nichts aus drei Wochen",
"To-Do „Alle“: alles Offene, mit Routinen wie in CLIE, ohne Erledigtes",
"geöffnete Mappe liegt über Landkarte und Akten; Schrank, Today und To-Do bleiben",
"Outlook-Termin lässt sich öffnen",
"Routinen des Tages stehen im To-Do „Heute“, nicht in Today",
"ohne Kalenderrecht: Hinweis statt Abfrage",
"erscheinen in Heute — und landen nicht in der workbench.json",
"ohne Wahl: alle Kategorien",
"Haus & Projekte: nur deren Aufgaben — auch über das Projekt zugeordnete",
"die gewählte Kategorie steht in der Überschrift und ist in der Leiste markiert",
"Termine bleiben (sie haben keine Kategorie)",
"To-Do ebenso gefiltert",
"Beruf: die private Kategorie gilt nicht und wird nicht angeboten",
"„Alle Kategorien“ hebt den Filter auf",
"Fußzeile: Neu · Details… · Show…",
"Reiter: Datum · Kategorie · Alle · Woche",
"Start: Datum · Heute, nach Kategorien gruppiert",
"Datum · Diese Woche: Geplantes bis Sonntag, Überfälliges nur als Hinweis (seit 0.10.3), nichts ohne Datum",
"Geplantes und die Routine von heute stehen unter „heute“",
"Datum · Überfällig",
"Datum · Alle mit Datum",
"Kategorie: Balken mit Anzahl, in der Reihenfolge der Kategorien",
"Aufgabe ohne eigene Kategorie steht bei der ihres Projekts",
"Alle: ohne Erledigtes",
"Erledigte zeigen + Nur Fälliges wirken",
"Erledigtes steht unten; Kategorie wird gezeigt",
"erster Tipp wählt (hinterlegt)",
"Neu unter „Datum“: für heute geplant",
"Neu unter „Alle“: ohne Datum",
"Woche: Montag bis Sonntag, Erledigt/Vorschau",
"Erledigt: was in dieser Woche abgehakt wurde",
"Vorschau: Geplantes und fällige Routinen",
"je Tag die Anzahl privat und beruflich",
"▶ blättert zur nächsten Woche",
"Today: kleiner Hinweis auf die Überfälligen",
"To-Do · Diese Woche: Hinweis „⚠ 2 überfällig · anzeigen ›“",
"Diese Woche: Überfälliges nicht mehr unter heute",
"Datum · heute: Hinweis da, Überfälliges nicht in der Liste",
"Datum · 7: Hinweis da, Überfälliges nicht in der Liste",
"Reiter kategorie: Hinweis steht auch hier",
"Reiter alle: Hinweis steht auch hier",
"Reiter woche: Hinweis steht auch hier",
"Alle: Überfälliges bleibt in der Liste, Datum rot",
"„anzeigen ›“ wechselt zu Datum · Überfällig — dort ohne Hinweis",
"Filter Privat: nur die private zählt (Einzahl)",
"Kategorie Arbeit: nur die berufliche zählt",
"Seite „Tag“ (Standard): nur Heute | To-Do, über die ganze Höhe",
"Heute und To-Do mit allem wie auf dem Schreibtisch",
"Kalenderblatt: „Today“, große Tageszahl, Wochentag, „· heute“",
"◀ ▶, aber kein „Heute“, solange heute zu sehen ist",
"seit 0.52.0: nur der Balken „Termine“ (bis 0.51.0 auch „Deadlines“)",
"Termine: ganztägige zuerst, dann nach Uhrzeit — alle sichtbar",
"keine Aufgaben, Routinen oder Trainings in Today; Hinweis auf Überfälliges",
"To-Do „Heute“: Routine und Aufgabe mit Uhrzeit",
"▶ morgen: „Heute“-Knopf, kein Überfällig-Hinweis",
"„Heute“ springt zurück",
"Today nimmt 40 % der rechten Spalte, To-Do 60 % (seit 0.33.0)",
"To-Do „Heute“: Einheit des Tages in ihrer Kategorie (seit 0.33.0 nicht mehr in Today)",
"To-Do: gesetztes Ergebnis markiert",
"Gruppen nach Kategorien in deren Reihenfolge, „Ohne Kategorie“ am Ende: ",
"in der Gruppe: mit Uhrzeit zuerst, Zeit rechts",
"Vergangenes ausgeblendet, Hinweis „1 ausgeblendet · zeigen“",
"✓ auch an ganztägigen Terminen",
"weggeklickt: verschwindet, auf dem Gerät für diesen Tag gemerkt",
"„zeigen“: alles da, Vergangenes durchgestrichen, ↺ holt Weggeklicktes zurück",
"—"
]);
let anzAbgeloest = 0;
/* 0.62.0: Meilensteine, Aufgaben in Mappen, Ende und Zeitstrahl/Landkarte sind ausgebaut — alte Aufrufe laufen ins Leere */
const WEG062 = () => ({});
const ABGELOEST_062 = new Set([
"am Staffelblatt: Zahl der Mappen und nächste Frist (braun)",
"Verlauf als Zeitstrahl, erreicht und nächster",
"Trennblätter Deckblatt, Aufgaben, Dokumente",
"Aufgabe — seit 0.52.0 ohne „bis …“, auch wenn in „followups“ noch eine alte Deadline liegt",
"Erledigtes unten, Routinen gehören nicht in die Mappe",
"Doppelseite: links Aktendeckel, rechts zuerst das Deckblatt",
"rechts die Trennblätter Deckblatt | Aufgaben | Dokumente",
"Aufgaben rechts — der Aktendeckel bleibt links",
"Plan als Doppelseite: Aktendeckel und Deckblatt",
"quer seit 0.7.0: Startseite als Schreibtisch (seit 0.25.0 mit Schubladenschrank statt Register und Ablage)",
"Zeitraum aus „26/27“: Dezember 2026 bis November 2027",
"Reviews des Plans als Umsteigepunkte, nur im Zeitraum",
"„Du bist hier“ am heutigen Tag",
"„Als Nächstes“ führt die kommenden Stationen",
"Vorschau: neue Mappe mit allem, was dazukommt",
"Hinweise: schon da, nicht gefunden, unbekannter Bereich",
"Ergänzen: nur, was fehlt (Netzbetreiber ist schon offen)",
"neue Mappe in CLIE-Gestalt mit Meilenstein und Notizen",
"Aufgabe mit Datum und Uhrzeit, Gestalt wie CLIE",
"Ergänzen: vorhandene Aufgabe nicht doppelt, neue dazu",
"Notizen angehängt; Ende gesetzt, weil es leer war",
"bestehende Mappe über den Namen gefunden — ergänzt, nicht doppelt",
"Seite „Mappen“: Strahl, Akten, Schrank, Haftzettel — ohne Heute/To-Do",
"Meilensteine im Plan als Punkte, mit Weg zur Mappe — nichts außerhalb",
"Review als Quadrat, öffnet den Plan",
"„Du bist hier“ und „Monat n von 12“",
"Beschriftungen überdecken sich nicht (dichte Termine: nur so viele, wie Platz ist)",
"„Als Nächstes“ mit dem nächsten Termin (seit 0.52.0 der Meilenstein, keine Deadline)",
"rechte Seite und Reiter bleiben",
"ohne Näheres: das Ende ist der nächste Termin der Mappe",
"ein näherer Meilenstein bleibt vorn",
"Landkarte: Zielfahne je Mappe mit Ende, Legende „⚑ Ende“",
"überschrittenes Ende: rote Fahne",
"„Als Nächstes“ nennt das Ende",
"Deckblatt: „Ende … überschritten“ in Rot",
"Deckblatt: künftiges Ende unauffällig",
"Jahresstrahl (hochkant): Fahne ebenso",
"Plan angelegt und aufgeschlagen",
"12-Monats-Plan: Reiter Aufgaben und Notizen",
"Reiter Aufgaben mit „+ Aufgabe“",
"steht im Reiter Aufgaben"
]);
/* Namen mit wechselnder Zahl am Ende: per Anfang */
/* 0.64.0: die Gewohnheiten sind aus der Lebensweise raus (Sammlung in CLIE); Kategorie 88 prüft das Neue */
const ABGELOEST_064 = new Set(['Gerät höher als bisher (34:64), unten mittig im Platz', 'wenig Höhe: der PDA nutzt die ganze Höhe, ohne Abzug für einen Schalter',
  'Fassung 0.66.0 im Titel und in APP_VERSION','Register Plan & Ziele: Lebensweise mit Zahl in Übung', 'Reiter Gewohnheiten · Vision · Notizen, keine Aufgaben']);
/* 0.68.0 gab es die Projekte (Bonsai) in Mappen, seit 0.69.0 wieder ausgebaut. Kategorie 92 prüft das. */
const ABGELOEST_069 = new Set(['Fassung 0.67.0 im Titel und in APP_VERSION']);
/* Seit 0.70.0 ist das Deckblatt einer Projektmappe eine Notiz: kein Feld „Worum es geht“ mehr (weder auf dem
   Deckblatt noch in „Bearbeiten …“), und im Reiter Notizen steht das Deckblatt immer mit. Kategorie 93 prüft das Neue. */
const ABGELOEST_070 = new Set(['ohne Mappen-Daten: Zielzustand und Ablage fehlen sichtbar', 'Bearbeiten: Zielzustand, Ablage, Plan (seit 0.41.0 Auswahl), Ziel',
  'Mappe angelegt: mp-<Projekt> in der Sammlung „mappen“', 'eigene Änderungen sind auf dem Server', 'nur eine Notiz: gleich aufgeschlagen, mit „+ Notiz“',
  'ab zwei Notizen: Übersicht mit Mini-Vorschau', 'offene Notiz: zurück, blättern, Titel', 'Deckblatt: „Worum es geht“, kein Verlauf, keine Meilensteine, kein Ende',
  'Bearbeiten: kein „Ende geplant“', 'Fassung 0.69.0 im Titel und in APP_VERSION']);
/* Seit 0.71.0 ist das Deckblatt jeder Mappe nur Titel und Notiz (Stempel, Bereich, „Gehört zu“, Verweise,
   Ziele-Liste, Mappen im Plan, Lehrplan-Verweis und Knöpfe sind weg oder in Reitern bzw. im ⋯). Kategorie 94 prüft das Neue. */
const ABGELOEST_071 = new Set(["Deckblatt: Name, Stempel, Bereich","Deckblatt zeigt Ablage und „Gehört zu“","archivierter Ordner bleibt lesbar, mit „Zurück ins Regal“","Private Ziele: nur private, mit Termin","Plan: noch keine Mappe darin","Mappe dem Plan zugeordnet — steht im Plan","die archivierte Mappe bleibt lesbar, auch wenn der Ordner fehlt","stattdessen der Verweis: Zahl, Typen (je einmal), Ablage","Plan: ebenso nur der Verweis","Private Ziele: ebenso nur der Verweis","auf dem Deckblatt im Abschnitt „Notizen“","Deckblatt: Verweis mit erster Zeile statt der Zettel selbst (seit 0.62.0 ohne „auch in CLIE“)","★ Schlüsselnotiz steht im Deckblatt","steht im neuen Plan","Deckblatt „Gehört zu“: der neue Plan","Deckblatt: Notizen-Verweis","Ziel-Mappe: Notizen ohne erste (CLIE-)Seite","in den Plan verschoben","Plan-Deckblatt zählt die Notiz","Deckblatt: Reiter Lehrplan und Verweis auf die aktive Lektion","Deckblatt verweist auf die aktive Lektion","Planmappe: ohne Meilensteine und ohne Reiter „Aufgaben“","Hinweis: die Gewohnheiten stehen in CLIE (Collections)","Deckblatt zeigt den alten Text als Notiz — ohne das Feld „Worum es geht“","Werkzeuge: ✎ Bearbeiten, 📎, 📱 — kein Löschen, ★, Verschieben","Plan-Mappen behalten ihren Zielzustand","Fassung 0.70.0 im Titel und in APP_VERSION"]);
/* Seit 0.72.0 hat das iPad hochkant drei Seiten (Tag · Mappen · Haftzettel) — „Mappen“ ist nicht mehr die letzte. Kategorie 95 prüft das Wischen neu. */
const ABGELOEST_072 = new Set(['nach links wischen auf „Mappen“: bleibt (letzte Seite)', 'nach rechts wischen: „Tag“', 'eher senkrecht (Scrollen): kein Wechsel',
  'auf einem Zettel oder Eingabefeld: kein Wechsel', 'nach links wischen: „Mappen“', 'Fassung 0.71.0 im Titel und in APP_VERSION']);
/* Seit 0.73.0 ist auch die kleine Pinnwand am Schreibtisch eingeteilt (class "pinnwand wand klein"). Kategorie 96 prüft das. */
const ABGELOEST_073 = new Set(['Pinnwand mit fünf Farben', 'gezeichnet: die Pinnwand über die ganze Höhe', 'Fassung 0.72.0 im Titel und in APP_VERSION', 'Fassung 0.73.0 im Titel und in APP_VERSION']);
/* Seit 0.75.0 lassen sich auch die festen Mappen (12-Monats-Plan, Private Ziele, Lebensweise) löschen. Kategorie 98 prüft das. */
const ABGELOEST_075 = new Set(['12-Monats-Plan: kein Löschen', 'Ziel-Mappe weg, Ziele bleiben und stehen wieder bei Private Ziele', 'der 12-Monats-Plan: kein Löschen', 'Fassung 0.74.0 im Titel und in APP_VERSION', 'Fassung 0.75.0 im Titel und in APP_VERSION', 'Fassung 0.76.0 im Titel und in APP_VERSION', 'Fassung 0.77.0 im Titel und in APP_VERSION', 'Fassung 0.78.0 im Titel und in APP_VERSION', 'Überschriften # ## ###', 'Fassung 0.79.0 im Titel und in APP_VERSION', 'Fassung 0.80.0 im Titel und in APP_VERSION', 'Fassung 0.81.0 im Titel und in APP_VERSION', 'Fassung 0.82.0 im Titel und in APP_VERSION', 'Schreibblock: alle freien Notizen, antippen öffnet, „+ Notiz“ legt an', 'Fassung 0.83.0 im Titel und in APP_VERSION', 'Deckblatt zeigt die Schilder mit „+ Neues Fach“', 'Schild: Nummer, Name, Status', 'Fassung 0.84.0 im Titel und in APP_VERSION', 'Fassung 0.85.0 im Titel und in APP_VERSION', 'Fassung 0.86.0 im Titel und in APP_VERSION', 'Fassung 0.87.0 im Titel und in APP_VERSION', 'Knopf schickt „oeffne weekbook“ an CLIE', 'Knopf „Week Book“ neben dem PDA', 'Fassung 0.88.0 im Titel und in APP_VERSION', 'Fassung 0.89.0 im Titel und in APP_VERSION', 'Fassung 0.90.0 im Titel und in APP_VERSION', 'Fassung 0.91.0 im Titel und in APP_VERSION', 'Fassung 0.92.0 im Titel und in APP_VERSION', 'Fassung 0.93.0 im Titel und in APP_VERSION', 'Fassung 0.94.0 im Titel und in APP_VERSION',
    'Fenster mit Häkchen und Zeiträumen, Abgelaufenes fällt beim Speichern weg']);
const ABGELOEST_062_ANFANG = ['eine Linie je Lebensbereich mit Mappen (', 'Landkarte in der Größe ihres Felds gezeichnet ('];
function pruefe(b, t) { if (b) { ok(t); } else if (ABGELOEST_061.has(t) || ABGELOEST_062.has(t) || ABGELOEST_064.has(t) || ABGELOEST_069.has(t) || ABGELOEST_070.has(t) || ABGELOEST_071.has(t) || ABGELOEST_072.has(t) || ABGELOEST_073.has(t) || ABGELOEST_075.has(t) || ABGELOEST_062_ANFANG.some(a => t.indexOf(a) === 0)) { anzAbgeloest++; console.log('  abgelöst ' + t); } else { fail(t); } }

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
  const drive = { alleUrls: [], datei: null, zeit: 1, schreibAnzahl: 0, vorDemSchreiben: null, gefunden: true, ordner: {}, listAnzahl: 0, listFehler: 0 };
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
    drive.alleUrls.push(String(url));
    if (/in%20parents/.test(url)) {
      drive.listAnzahl++;
      if (drive.listFehler) { return antwort(drive.listFehler, 'File not found'); }
      const id = decodeURIComponent(url).match(/'([^']+)' in parents/)[1];
      return antwort(200, JSON.stringify({ files: drive.ordner[id] || [] }));
    }
    const einzel = url.match(/drive\/v3\/files\/([^?]+)\?fields=id/);
    if (einzel) {
      const id = decodeURIComponent(einzel[1]);
      const alle = Object.values(drive.ordner).flat().concat(Object.values(drive.einzeln || {}));
      const f = alle.filter(x => x.id === id)[0];
      return f ? antwort(200, JSON.stringify(f)) : antwort(404, 'not found');
    }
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
    navigator: {}, console, JSON, Math, Date, Object, Array, String, Number, RegExp, Promise, Error, encodeURIComponent,
    MAPPEN_TEST: true,
    setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0,
    fetch,
    localStorage: { getItem: k => (k in speicher ? speicher[k] : null), setItem: (k, v) => { speicher[k] = String(v); }, removeItem: k => { delete speicher[k]; } },
    sessionStorage: { getItem: k => (k in sitzung ? sitzung[k] : null), setItem: (k, v) => { sitzung[k] = String(v); }, removeItem: k => { delete sitzung[k]; } },
    document: { getElementById: id => sb.el(id), hidden: false, addEventListener: () => {}, createElement: () => ({}), head: { appendChild: () => {} },
      body: { klassen: new Set(), classList: { toggle(k, an) { if (an) { ctx.document.body.klassen.add(k); } else { ctx.document.body.klassen.delete(k); } } } },
      fullscreenEnabled: false, fullscreenElement: null, documentElement: {} },
    open: () => {}, location: { href: '' }, scrollTo: () => {}
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SKRIPT, ctx);
  sb.S = ctx;
  /* 0.47.0: In der App gibt es nur noch Privat oder Beruf. Die älteren Tests prüfen ihre Funktionen über beide
     Seiten hinweg und setzen dafür intern die Gesamtsicht — die Filter-Funktionen kennen sie weiterhin.
     Kategorie 76 prüft das neue Verhalten (Start mit dem gemerkten Filter, nur Privat | Beruf). */
  ctx.mp.filter = 'alle';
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
    /* seit 0.63.0: die Sammlung „Projekte“ ist in diesem Bestand schon erledigt (in CLIE gelöscht) — sonst legte jeder Abgleich sie an; Kategorie 87 prüft das Anlegen */
    grabsteine: [{ s: 'sammlungen', id: 'sa-mappen-projekte', z: 1 }],
    kurs: [
      { id: 'kb-haus', typ: 'bereich', name: 'Haus & Projekte', rang: 1, geaendert: 1 },
      { id: 'kb-gesundheit', typ: 'bereich', name: 'Gesundheit', rang: 2, geaendert: 1 },
      { id: 'kb-arbeit', typ: 'bereich', name: 'Arbeit', rang: 3, geaendert: 1 },
      { id: 'kb-alt', typ: 'bereich', name: 'Ausgeblendet', rang: 4, aus: true, geaendert: 1 }
    ],
    projekte: [
      /* seit 0.62.0 tragen Mappen keine Meilensteine mehr (der Bestand ist schon umgestellt; die Umstellung prüft Kategorie 86) */
      { id: 'p-pv', name: 'PV, Speicher, Wallbox', kontext: 'privat', bereich: 'kb-haus', status: 'laufend', meilensteine: [], zielzustaende: [], anlagen: [], geaendert: 10 },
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
  console.log('\n2. Pult und Staffelregister (0.6.0, früher Regal)');
  {
    const sb = mitBestand();
    let h = inhalt(sb);
    const staffeln = [...h.matchAll(/<button type="button" class="staffel"[^>]*><span>([^<]*)<\/span>/g)].map(x => x[1]);
    pruefe(staffeln[0] === 'Plan &amp; Ziele', 'erstes Staffelblatt: Plan & Ziele');
    pruefe(staffeln.indexOf('Haus &amp; Projekte') > 0 && staffeln.indexOf('Haus &amp; Projekte') < staffeln.indexOf('Gesundheit') && staffeln.indexOf('Gesundheit') < staffeln.indexOf('Arbeit'), 'Staffelblätter je Lebensbereich in der Reihenfolge von CLIE');
    pruefe(!/Ausgeblendet/.test(h), 'ausgeblendete Bereiche ohne Blatt');
    pruefe(/class="rdeckel"/.test(h) && !/class="rblatt"/.test(h), 'am Anfang zugeklappt: Deckel und Staffelblätter');
    pruefe(/<span>Haus &amp; Projekte<\/span><small class="frist">\d+ · \d\d\.\d\d\.<\/small>/.test(h), 'am Staffelblatt: Zahl der Mappen und nächste Frist (braun)');
    pruefe(/class="obenauf"[\s\S]*?<b>Carport/.test(h), 'obenauf liegt die Mappe mit der nächsten Frist (Carport)');
    pruefe(/class="obenauf"[^>]*onclick="mappeOeffnen\('p-carport'\)"/.test(h), 'die Mappe auf dem Pult schlägt sich mit einem Tippen auf');
    sb.S.blattWahl('kb-haus');
    h = inhalt(sb);
    const blatt = (h.match(/<div class="rblatt"[\s\S]*?<\/div>/) || [''])[0];
    const namen = [...blatt.matchAll(/class="eintrag[^"]*"[^>]*title="([^"]*)"/g)].map(x => x[1]);
    pruefe(/class="rdeckel zu"/.test(h) && /<h3>Haus &amp; Projekte/.test(blatt), 'aufgeschlagen: Deckel als Leiste, Blatt „Haus & Projekte“');
    pruefe(namen[0] && /^Carport/.test(namen[0]) && /^PV, Speicher/.test(namen[1]) && namen[namen.length - 1] === 'Terrassendach', 'Reihenfolge: Carport (Deadline in 3 Tagen), PV (Meilenstein in 5 Tagen), Rest nach Namen, ruhende zuletzt');
    pruefe(/class="eintrag ruht"[^>]*title="Terrassendach"/.test(blatt), 'ruhende Mappe ist blasser (Klasse ruht)');
    pruefe(!/<span>Haus &amp; Projekte<\/span>/.test(h) && /<span>Gesundheit<\/span>/.test(h) && /<span>Arbeit<\/span>/.test(h), 'die folgenden Staffelblätter bleiben darunter sichtbar');
    pruefe(!/title="Seehoflauf"/.test(h) && /class="karton/.test(h) && /2026<small>1 Ordner/.test(h), 'Abgeschlossenes steht nicht im Register, sondern im Archivkarton 2026');
    const arb = sb.S.registerBlaetter().filter(b => b.name === 'Arbeit')[0];
    pruefe(arb && arb.e.some(e => /SMAX/.test(e.name)), 'beruflich ohne Kategorie steht bei Arbeit');
    sb.S.aufsPult('p-lauf');
    pruefe(/class="obenauf"[\s\S]*?<b>Laufen/.test(inhalt(sb)) && JSON.parse(sb.S.localStorage.getItem('mappen-pult')).oben === 'p-lauf', 'Eintrag wählen legt die Mappe aufs Pult — nur auf diesem Gerät gemerkt');
    pruefe(sb.drive.schreibAnzahl === 0 && !Object.keys(sb.S.OFFEN).length, 'Pult und Register schreiben nichts in die workbench.json');
    sb.S.blattWahl('');
    pruefe(/class="rdeckel"/.test(inhalt(sb)) && !/class="rblatt"/.test(inhalt(sb)), 'zuklappen');
    sb.S.filterSetzen('privat');
    const p2 = sb.S.registerBlaetter();
    pruefe(!p2.some(b => b.e.some(e => /SMAX/.test(e.name))) && p2.some(b => b.e.some(e => /Carport/.test(e.name))), 'Filter Privat blendet Berufliches aus');
    sb.S.filterSetzen('beruf');
    pruefe(!sb.S.registerBlaetter()[0].e.some(e => e.id === 'mp-ziele') && sb.S.registerBlaetter().some(b => b.e.some(e => /SMAX/.test(e.name))), 'Filter Beruf: keine privaten Ziele');
    (sb.S.mp.filter = 'alle', sb.S.zeichne());
    /* Von Hand nach vorn */
    sb.S.vorziehenUm('p-lauf');
    const ges = sb.S.registerBlaetter().filter(b => b.name === 'Gesundheit')[0];
    pruefe(ges.e[0].id === 'p-lauf' && ges.e[0].frist && sb.S.mappeSatz('mp-p-lauf').vorgezogen === true, 'von Hand nach vorn — oben auf dem Blatt, gemerkt in der Mappe');
    sb.S.vorziehenUm('p-lauf');
    pruefe(!sb.S.mappeSatz('mp-p-lauf').vorgezogen, 'und wieder zurückgestellt');
    pruefe(!/stuetze|Buchstütze|Vor die Stütze/.test(SKRIPT.replace(/\/\*[\s\S]*?\*\//g, '')), 'keine Buchstütze mehr im Programm');
  }

  /* ============================================================ */
  console.log('\n3. Ordner: Deckblatt und Bearbeiten');
  {
    const sb = mitBestand();
    sb.S.mappeOeffnen('p-pv');
    let h = inhalt(sb);
    pruefe(/<h2>PV, Speicher, Wallbox<\/h2>/.test(h) && /LÄUFT/.test(h) && /Haus &amp; Projekte · privat/.test(h), 'Deckblatt: Name, Stempel, Bereich');
    pruefe(/Noch nicht beschrieben/.test(h) && /keine Ablage verbunden/.test(h), 'ohne Mappen-Daten: Zielzustand und Ablage fehlen sichtbar');
    pruefe(h.indexOf('Vertrag') < h.indexOf('Verkabelung') && /class="ms ok"/.test(h) && /class="ms jetzt"/.test(h), 'Verlauf als Zeitstrahl, erreicht und nächster');
    pruefe(/class="trenn"/.test(h) && /reiterWahl\('aufgaben'\)/.test(h) && /reiterWahl\('dokumente'\)/.test(h), 'Trennblätter Deckblatt, Aufgaben, Dokumente');
    /* Bearbeiten ohne Änderung legt nichts an */
    sb.S.mappeBearbeiten('p-pv');
    pruefe(/id="fZiel"/.test(fenster(sb)) && /id="fAblage"/.test(fenster(sb)) && /id="fPlanId"/.test(fenster(sb)), 'Bearbeiten: Zielzustand, Ablage, Plan (seit 0.41.0 Auswahl), Ziel');
    sb.S.mappeOk('p-pv');
    const mvb = sb.S.mappeSatz('mp-p-pv');
    pruefe(mvb && Object.keys(mvb).filter(k => ['id', 'art', 'projektId', 'dokumente', 'bearbeitet', 'geaendert'].indexOf(k) < 0).length === 0 && Object.keys(sb.S.OFFEN).every(k => k === 'mappen|mp-tisch' || k === 'mappen|mp-p-pv'), 'unverändert: die Mappe trägt nur den Tag des Ansehens (seit 0.27.1), sonst nichts');
    sb.S.mappeBearbeiten('p-pv');
    sb.el('fZiel').value = 'Anlage läuft, Auto lädt zu Hause.';
    sb.el('fAblage').value = 'Seite in OneNote onenote:https://d.docs.live.net/x/PV.one#Abschnitt&end ([Webansicht](https://onedrive.live.com/x))';
    sb.el('fPlanId').value = 'mp-plan';
    sb.el('fZielId').value = 'z-78';
    sb.S.mappeOk('p-pv');
    const m = sb.S.mappeSatz('mp-p-pv');
    pruefe(m && m.art === 'projekt' && m.projektId === 'p-pv' && m.zielzustand === 'Anlage läuft, Auto lädt zu Hause.' && m.imPlan === true && m.zielId === 'z-78' && m.geaendert, 'Mappe angelegt: mp-<Projekt> in der Sammlung „mappen“');
    pruefe(m.ablage === 'onenote:https://d.docs.live.net/x/PV.one#Abschnitt&end', 'aus dem OneNote-Text wird genau der onenote:-Link');
    pruefe(sb.S.finde('projekte', 'p-pv').geaendert === 10, 'das Projekt selbst bleibt unberührt, wenn nur Mappen-Felder sich ändern');
    h = inhalt(sb);
    pruefe(/Ablage in OneNote/.test(h) && /12-Monats-Plan/.test(h) && /Ziel: 78 kg/.test(h), 'Deckblatt zeigt Ablage und „Gehört zu“');
    sb.S.mappeBearbeiten('p-pv');
    sb.el('fAblage').value = 'kein Link';
    sb.S.mappeOk('p-pv');
    pruefe(!!sb.S.mp.fenster && sb.S.mappeSatz('mp-p-pv').ablage.indexOf('onenote:') === 0, 'ungültiger Link: Fenster bleibt offen, nichts überschrieben');
    sb.el('fAblage').value = 'https://drive.google.com/drive/folders/abc';
    sb.el('fZustand').value = 'ruht';
    sb.S.mappeOk('p-pv');
    pruefe(sb.S.finde('projekte', 'p-pv').status === 'ruht' && sb.S.finde('projekte', 'p-pv').geaendert > 10, 'Zustand „ruht“ geht ans Projekt (wie in CLIE)');
    /* Meilensteine anlegen, abhaken, löschen: seit 0.62.0 ausgebaut (Kategorie 86) */
  }

  /* ============================================================ */
  console.log('\n4. Ordner: Aufgaben');
  {
    const sb = mitBestand();
    sb.S.mappeOeffnen('p-carport', 'aufgaben');
    let h = inhalt(sb);
    pruefe(/Montagetermin bestätigen/.test(h) && !/bis \d\d\.\d\d\./.test(h), 'Aufgabe — seit 0.52.0 ohne „bis …“, auch wenn in „followups“ noch eine alte Deadline liegt');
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
    pruefe(!(sb.S.mappeSatz('mp-p-pv') || { dokumente: [] }).dokumente.length && sb.S.mp.fenster, 'ungültiger Link: kein Dokument');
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
    const zm = sb.S.mappeSatz('mp-ziele');
    pruefe(!zm || Object.keys(zm).filter(k => ['id', 'art', 'name', 'jahr', 'dokumente', 'bearbeitet', 'geaendert'].indexOf(k) < 0).length === 0, 'die Ziele-Mappe bekommt nur den Bearbeitungstag (0.22.0), sonst nichts');
    sb.S.mappeOeffnen('mp-plan');
    h = inhalt(sb);
    pruefe(/12-Monats-Plan/.test(h) && /Mappen im Plan · 0/.test(h), 'Plan: noch keine Mappe darin');
    /* Reviews als Meilensteine des Plans: seit 0.62.0 ausgebaut */
    sb.S.mappeBearbeiten('p-lauf');
    sb.el('fPlanId').value = 'mp-plan';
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
    pruefe(/Verbinden · 3 offen/.test(sb.S.standText()), 'Kopfleiste zeigt: nicht verbunden, 3 offen (zwei Änderungen + Bearbeitungstag auf dem Carport-Deckel, 0.22.0)');
    const gemerkt = sb.speicher['mappen-offen'];
    const sb2 = sandbox(x => { x.speicher['mappen-roh'] = JSON.stringify(bestand()); x.speicher['mappen-offen'] = gemerkt; x.S.lokalLaden(); });
    pruefe(sb2.S.finde('aufgaben', 'a1').status === 'erledigt' && sb2.S.mappeSatz('mp-p-lauf').vorgezogen && sb2.S.OFFEN['aufgaben|a1'], 'nach dem Neuladen sind die Änderungen wieder da und offen');
  }

  /* ============================================================ */
  console.log('\n10. Rückenschild (0.1.1) — seit 0.6.0 nur noch Dokumentenordner');
  {
    /* Fehlerart: lange Namen waren auf dem Rücken nicht lesbar. Seit 0.6.0
       haben Projektmappen keinen Rücken mehr; ein alter Rückentext bleibt
       aber in den Daten erhalten. */
    const lang = 'KONTROLLIERTE UMGEBUNGEN - EINE LÖSUNG FINDEN FÜR DAS PROBLEM';
    const b = bestand();
    b.projekte.filter(p => p.id === 'p-smax')[0].name = lang;
    const sb = mitBestand(b);
    const k3 = sb.S.rueckenKuerzen(lang, 3), k2 = sb.S.rueckenKuerzen(lang, 2);
    pruefe(k3.length <= 42 && /…$/.test(k3) && k3.indexOf('KONTROLLIERTE') === 0 && k2.length <= 28 && /…$/.test(k2), 'lange Namen: an einer Wortgrenze gekürzt, mit „…“ (3 Zeilen, schmal 2)');
    pruefe(sb.S.rueckenKuerzen('SOLAR EINBAUEN LASSEN', 3) === 'SOLAR EINBAUEN LASSEN', 'was passt, bleibt ganz');
    sb.S.mappeZumAendern(sb.S.finde('projekte', 'p-smax'));
    sb.S.mappeSatz('mp-p-smax').ruecken = 'SMAX';
    sb.S.mappeBearbeiten('p-smax');
    pruefe(!/id="fRuecken"/.test(fenster(sb)), 'Projektmappe bearbeiten: kein Feld „Rückenschild“ mehr');
    sb.S.mappeOk('p-smax');
    pruefe(sb.S.mappeSatz('mp-p-smax').ruecken === 'SMAX', 'ein früher gesetzter Rückentext bleibt in den Daten');
    const bl = sb.S.registerBlaetter().filter(x => x.e.some(e => e.id === 'p-smax'))[0];
    sb.S.blattWahl(bl.id);
    const h = inhalt(sb);
    pruefe(h.indexOf('title="' + lang + '"><span>' + lang + '</span>') > 0, 'im Register steht der volle Name (gekürzt nur per CSS mit „…“)');
    pruefe(/\.eintrag span\{[^}]*text-overflow:ellipsis/.test(QUELLE), 'zu lange Einträge enden mit „…“ statt umzubrechen');
  }

  /* ============================================================ */
  console.log('\n11. Inhalt der Ablage in Drive (0.2.0)');
  {
    /* Fehlerarten: der Ordner wird ohne das nötige Recht abgefragt; eine
       OneNote-Ablage wird wie ein Drive-Ordner behandelt; Kommentare landen
       in Drive statt in der Mappe; ★ legt Doppel an; jedes Zeichnen lädt
       den Ordner neu (Schleife). */
    const ORD = '1AbCdEfGhIjKlMnOp';
    const b = bestand();
    b.mappen = [{ id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', ablage: 'https://drive.google.com/drive/folders/' + ORD + '?usp=sharing', dokumente: [], geaendert: 10 },
                { id: 'mp-p-lauf', art: 'projekt', projektId: 'p-lauf', ablage: 'onenote:https://d.docs.live.net/x/Lauf.one', dokumente: [], geaendert: 10 }];
    const sb = mitBestand(b);
    sb.drive.datei = JSON.stringify(b);
    sb.drive.ordner[ORD] = [
      { id: 'sub1', name: 'Fotos Montage', mimeType: 'application/vnd.google-apps.folder', modifiedTime: '2026-11-25T10:00:00Z' },
      { id: 'f1', name: '2026-11-27 Abschlagsrechnung 1.pdf', mimeType: 'application/pdf', modifiedTime: '2026-11-27T10:00:00Z', webViewLink: 'https://drive.google.com/file/d/f1/view' },
      { id: 'f2', name: 'Konzept PV und Wallbox', mimeType: 'application/vnd.google-apps.document', modifiedTime: '2026-11-02T10:00:00Z', webViewLink: 'https://docs.google.com/document/d/f2' },
      { id: 'f3', name: 'Zählerschrank.jpg', mimeType: 'image/jpeg', modifiedTime: '2026-11-15T10:00:00Z' }];
    sb.drive.ordner.sub1 = [{ id: 'f9', name: 'Dach.jpg', mimeType: 'image/jpeg', modifiedTime: '2026-11-25T10:00:00Z' }];
    pruefe(sb.S.ordnerIdAus('https://drive.google.com/drive/folders/' + ORD + '?usp=sharing') === ORD && sb.S.ordnerIdAus('https://drive.google.com/drive/u/0/folders/' + ORD) === ORD
      && sb.S.ordnerIdAus('https://drive.google.com/open?id=' + ORD) === ORD && sb.S.ordnerIdAus('onenote:https://x') === '', 'Ordner-Kennung aus den üblichen Drive-Links, nicht aus OneNote');
    sb.S.mappeOeffnen('p-pv', 'dokumente');
    pruefe(/Inhalt der Ablage/.test(inhalt(sb)) && /Mit Google verbinden, um den Inhalt zu sehen/.test(inhalt(sb)) && sb.drive.listAnzahl === 0, 'nicht verbunden: Hinweis, keine Abfrage');
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000; sb.S.sync.rechte = 'https://www.googleapis.com/auth/drive.file';
    sb.S.zeichne();
    pruefe(/Inhalt anzeigen …/.test(inhalt(sb)) && /anmelden\(true\)/.test(inhalt(sb)) && /keine Inhalte, nichts ändern/.test(inhalt(sb)) && sb.drive.listAnzahl === 0, 'ohne Leserecht: einmal um Zustimmung bitten, vorher keine Abfrage');
    sb.S.sync.rechte = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.metadata.readonly';
    sb.S.zeichne();
    await fertig(Promise.resolve());
    let h = inhalt(sb);
    pruefe(sb.drive.listAnzahl === 1 && /Inhalt der Ablage · 4/.test(h), 'mit Recht: Ordner einmal geholt');
    sb.S.zeichne(); sb.S.zeichne();
    pruefe(sb.drive.listAnzahl === 1, 'erneutes Zeichnen lädt nicht neu');
    pruefe(/class="ic pdf">PDF</.test(h) && /class="ic doc">DOC</.test(h) && /class="ic bild">JPG</.test(h) && /class="ic ord"/.test(h), 'Datei-Icons nach Art: PDF, DOC, Bild, Ordner');
    pruefe(sb.S.dateiArt({ name: 'Ertrag.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })[0] === 'xls'
      && sb.S.dateiArt({ name: 'Folien.pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' })[0] === 'ppt'
      && sb.S.dateiArt({ name: 'Brief.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })[0] === 'doc', 'Office-Dateien: Excel, PowerPoint und Word richtig erkannt');
    pruefe(/27\.11\.26/.test(h) && !/<div class="datei"[\s\S]{0,400}<br>/.test(h), 'kompakt: eine Zeile je Datei mit kurzem Datum');
    /* Kommentar */
    sb.S.kommentarFenster('mp-p-pv', 'f1');
    pruefe(/id="fKommentar"/.test(fenster(sb)) && /nicht in Drive/.test(fenster(sb)), 'Kommentar-Fenster sagt, wo er steht');
    sb.el('fKommentar').value = '30 % bezahlt am 28.11.';
    const schreibVorher = sb.drive.schreibAnzahl;
    sb.S.kommentarOk('mp-p-pv', 'f1');
    pruefe(sb.S.mappeSatz('mp-p-pv').kommentare.f1 === '30 % bezahlt am 28.11.' && sb.S.OFFEN['mappen|mp-p-pv'], 'Kommentar in der Mappe gespeichert');
    pruefe(/<span class="kom">30 % bezahlt am 28\.11\.<\/span>/.test(inhalt(sb)), 'Kommentar klein unter dem Dateinamen');
    sb.S.kommentarFenster('mp-p-pv', 'f1'); sb.el('fKommentar').value = '';
    sb.S.kommentarOk('mp-p-pv', 'f1');
    pruefe(!('f1' in sb.S.mappeSatz('mp-p-pv').kommentare), 'leerer Kommentar wird entfernt');
    /* Stern */
    sb.S.dateiStern('mp-p-pv', 'f1');
    let m = sb.S.mappeSatz('mp-p-pv');
    pruefe(m.dokumente.length === 1 && m.dokumente[0].driveId === 'f1' && m.dokumente[0].typ === 'rechnung' && m.dokumente[0].name === '2026-11-27 Abschlagsrechnung 1' && m.dokumente[0].datum === '2026-11-27' && /f1/.test(m.dokumente[0].link), '★: Schlüsseldokument mit erratenem Typ, Name ohne Endung, Datum, Link');
    h = inhalt(sb);
    pruefe(/class="n stern">2026-11-27 Abschlagsrechnung 1\.pdf/.test(h) && /class="k an"[^>]*dateiStern\('mp-p-pv','f1'\)/.test(h.replace(/&#39;/g, "'")) && /RECHNUNG|Rechnung/.test(h), 'markiert in der Liste und oben bei den Schlüsseldokumenten');
    sb.S.dateiStern('mp-p-pv', 'f1');
    pruefe(!sb.S.mappeSatz('mp-p-pv').dokumente.length, 'noch einmal ★ nimmt es wieder heraus — kein Doppel');
    /* Unterordner */
    sb.S.ablageUnterordner('sub1');
    await fertig(Promise.resolve());
    h = inhalt(sb);
    pruefe(/Dach\.jpg/.test(h) && /ablageHoch\(0\)">Ablage/.test(h) && /<b>Fotos Montage<\/b>/.test(h), 'Unterordner öffnen, mit Pfad zurück');
    sb.S.ablageHoch(0);
    pruefe(/Abschlagsrechnung/.test(inhalt(sb)) && sb.drive.listAnzahl === 2, 'zurück zur Ablage ohne neue Abfrage');
    sb.S.ablageNeuLaden();
    await fertig(Promise.resolve());
    pruefe(sb.drive.listAnzahl === 3, '↻ lädt neu');
    pruefe(sb.drive.schreibAnzahl === schreibVorher, 'nichts davon schreibt in Drive (nur die workbench.json beim Abgleich)');
    /* Fehler und OneNote */
    sb.drive.listFehler = 404;
    sb.S.ablageNeuLaden();
    await fertig(Promise.resolve());
    pruefe(/nicht gefunden\. Stimmt der Link der Ablage/.test(inhalt(sb)), 'Ordner nicht gefunden: verständlicher Hinweis');
    sb.S.mappeOeffnen('p-lauf', 'dokumente');
    pruefe(!/Inhalt der Ablage/.test(inhalt(sb)) && /Ablage öffnen/.test(inhalt(sb)), 'OneNote-Ablage: kein Inhaltsverzeichnis, nur „Ablage öffnen“');
    pruefe(/drive\.metadata\.readonly/.test(SKRIPT) && !/auth\/drive'/.test(SKRIPT) && !/auth\/drive "/.test(SKRIPT), 'nur Leserecht auf Eckdaten, kein Schreibrecht auf Drive');
  }

  /* ============================================================ */
  console.log('\n12. Dokumentenordner und Übergabe (0.3.0)');
  {
    /* Fehlerarten: ein Dokumentenordner wird als Projekt angelegt (taucht in
       CLIE auf); er bekommt Aufgaben oder steht vor der Stütze; er landet im
       Archiv; beim Archivieren mit Übergabe gehen Schlüsseldokumente verloren
       oder werden doppelt übernommen; Entfernen löscht etwas in Drive. */
    const sb = mitBestand();
    const projVorher = sb.S.liste('projekte').length;
    sb.S.mappeNeuFenster();
    pruefe(/class="wahl2"/.test(fenster(sb)) && /<button type="button" class="an"[^>]*><b>Projektmappe/.test(fenster(sb)) && /id="fZiel"/.test(fenster(sb)), '„+ Mappe“: Wahl, Projektmappe vorgewählt (mit Zielzustand)');
    sb.S.mappeNeuFenster('dokumente');
    pruefe(/class="an"[^>]*><b>Dokumentenordner/.test(fenster(sb)) && !/id="fZiel"/.test(fenster(sb)) && /id="fAblage"/.test(fenster(sb)), 'Dokumentenordner gewählt: ohne Zielzustand, mit Ablage');
    sb.el('fName').value = 'Hausunterlagen';
    sb.el('fBereich').value = 'kb-haus';
    sb.el('fAblage').value = 'https://drive.google.com/drive/folders/1HausHausHausHaus';
    sb.S.mappeNeuOk();
    const dm = sb.S.dokOrdnerAlle()[0];
    pruefe(dm && /^mp-dok-/.test(dm.id) && dm.art === 'dokumente' && dm.bereich === 'kb-haus' && /1HausHaus/.test(dm.ablage) && sb.S.OFFEN['mappen|' + dm.id], 'angelegt in der Sammlung „mappen“');
    pruefe(sb.S.liste('projekte').length === projVorher, 'kein Projekt — erscheint nicht in CLIE');
    pruefe(sb.S.mp.sicht === 'ordner' && /<h2>Hausunterlagen<\/h2>/.test(inhalt(sb)) && /DOKUMENTE/.test(inhalt(sb)), 'öffnet sich gleich');
    let h = inhalt(sb);
    pruefe(!/class="trenn"/.test(h) && !/Meilenstein|Aufgabe|Zielzustand|Archivieren/.test(h) && /Schlüsseldokumente/.test(h) && /Ablage öffnen/.test(h), 'ein Blatt ohne Trennblätter: nur Ablage und Dokumente');
    sb.S.zumRegal();
    h = inhalt(sb);
    const dokteil = (h.match(/<div class="dokteil">[\s\S]*?<div class="brettboden"><\/div><\/div>/) || [''])[0];
    pruefe(/class="ruecken marmor"[^>]*title="Hausunterlagen"/.test(dokteil) && !sb.S.registerBlaetter().some(b => b.e.some(e => e.name === 'Hausunterlagen')), 'im Regal für Dokumentenordner: marmoriert, nicht im Register');
    pruefe(/class="band" style="background:var\(--kraft\)"/.test(dokteil), 'Farbband in der Farbe des Bereichs');
    sb.S.filterSetzen('beruf');
    pruefe(!/Hausunterlagen/.test(inhalt(sb)), 'Filter Beruf blendet private Dokumentenordner aus');
    (sb.S.mp.filter = 'alle', sb.S.zeichne());
    /* Dokument im Dokumentenordner */
    sb.S.dokumentFenster(dm.id, '');
    sb.el('fName').value = 'Kaufvertrag Haus'; sb.el('fTyp').value = 'vertrag'; sb.el('fDatum').value = '2014-03-14'; sb.el('fLink').value = 'https://drive.google.com/file/d/kv/view';
    sb.S.dokumentOk(dm.id, '');
    pruefe(sb.S.mappeSatz(dm.id).dokumente.length === 1, 'Schlüsseldokumente wie in jeder Mappe');
    /* Projektmappe mit Dokumenten archivieren — Übergabe */
    sb.S.dokumentFenster('mp-p-pv', '');
    sb.el('fName').value = 'Vertrag ZEO Solar'; sb.el('fTyp').value = 'vertrag'; sb.el('fLink').value = 'https://drive.google.com/file/d/zeo/view';
    sb.S.dokumentOk('mp-p-pv', '');
    sb.S.dokumentFenster('mp-p-pv', '');
    sb.el('fName').value = 'Kaufvertrag (Kopie)'; sb.el('fTyp').value = 'vertrag'; sb.el('fLink').value = 'https://drive.google.com/file/d/kv/view';
    sb.S.dokumentOk('mp-p-pv', '');
    sb.S.archivFenster('p-pv');
    pruefe(new RegExp('<option value="' + dm.id + '" selected>Hausunterlagen').test(fenster(sb)) && /id="fMitnehmen" type="checkbox" checked> Die 2 Schlüsseldokumente mitnehmen/.test(fenster(sb)), 'Archivieren: Dokumentenordner des Bereichs vorgeschlagen, Mitnehmen angehakt');
    sb.el('fGrund').value = 'uebergegangen';
    sb.el('fSatz').value = 'Läuft.';
    sb.S.archivOk('p-pv');
    const pvm = sb.S.mappeSatz('mp-p-pv');
    const hu = sb.S.mappeSatz(dm.id);
    pruefe(pvm.archiv.dokOrdner === dm.id && sb.S.finde('projekte', 'p-pv').status === 'abgeschlossen', 'archiviert, übergegangen in den Dokumentenordner');
    const zeo = hu.dokumente.filter(x => x.name === 'Vertrag ZEO Solar')[0];
    pruefe(hu.dokumente.length === 2 && zeo && zeo.herkunft && zeo.herkunft.projektId === 'p-pv' && zeo.id !== pvm.dokumente[0].id, 'Schlüsseldokument als Abschrift mit Herkunft übernommen — der doppelte Link nicht');
    pruefe(pvm.dokumente.length === 2, 'die archivierte Mappe behält ihre Dokumente');
    pruefe(/übergegangen in „Hausunterlagen“ — Läuft\./.test(inhalt(sb)), 'Archivkarton nennt den Dokumentenordner');
    sb.S.mappeOeffnen(dm.id);
    h = inhalt(sb);
    pruefe(/Vertrag ZEO Solar<span class="herkunft">aus PV, Speicher, Wallbox<\/span>/.test(h) && /Aus abgeschlossenen Mappen/.test(h) && /mappeOeffnen\(&#39;p-pv&#39;\)|mappeOeffnen\('p-pv'\)/.test(h), 'im Dokumentenordner: Herkunft und Verweis auf die archivierte Mappe');
    pruefe(sb.S.archivJahre().every(k => true) && !sb.S.archivierteMappen().some(p => /^mp-dok-/.test(p.id)), 'Dokumentenordner kommen nie ins Archiv');
    sb.S.zumRegal();
    pruefe(/Zuletzt abgelegt[\s\S]*Hausunterlagen/.test(inhalt(sb)), '„Zuletzt abgelegt“ kennt Dokumentenordner');
    /* Bearbeiten und Entfernen */
    sb.S.mappeBearbeiten(dm.id);
    sb.el('fName').value = 'Haus-Unterlagen'; sb.el('fRuecken').value = 'Haus';
    sb.S.dokOrdnerOk(dm.id);
    pruefe(sb.S.mappeSatz(dm.id).name === 'Haus-Unterlagen' && /<span class="schild eigen"><span>Haus<\/span>/.test(inhalt(sb)), 'Bearbeiten: Name und Rückenschild');
    sb.S.mappeBearbeiten(dm.id);
    sb.S.dokOrdnerWegFrage(dm.id);
    pruefe(/In Drive|Dateien in Drive bleiben/.test(fenster(sb)), 'Entfernen fragt nach und sagt: Drive bleibt unberührt');
    const schreib = sb.drive.schreibAnzahl;
    sb.S.dokOrdnerWeg(dm.id);
    pruefe(!sb.S.mappeSatz(dm.id) && sb.S.STEINE.some(g => g.s === 'mappen' && g.id === dm.id) && sb.drive.schreibAnzahl === schreib, 'entfernt — mit Grabstein, nichts in Drive angefasst');
    sb.S.mappeOeffnen('p-pv');
    pruefe(/übergegangen/.test(inhalt(sb)), 'die archivierte Mappe bleibt lesbar, auch wenn der Ordner fehlt');
  }

  /* ============================================================ */
  console.log('\n13. Deckblatt verweist auf Dokumente, Vorschaubilder (0.3.1)');
  {
    /* Fehlerarten: das Deckblatt öffnet die Ablage selbst statt aufs
       Trennblatt zu verweisen; das Leit-Doc verschwindet; die Vorschau
       lädt Bilder ohne Anmeldung, lädt bei jedem Zeichnen neu oder bricht
       ohne Bild; nach dem Leserecht wird ohne Rückfrage gefragt. */
    const ORD = '1AbCdEfGhIjKlMnOp';
    const b = bestand();
    b.mappen = [{ id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', ablage: 'https://drive.google.com/drive/folders/' + ORD, leitdoc: 'https://docs.google.com/document/d/leit',
      dokumente: [{ id: 'dok-1', name: 'Vertrag ZEO', typ: 'vertrag', datum: '2026-10-20', link: 'https://x/1' }, { id: 'dok-2', name: 'Konzept', typ: 'leitdoc', link: 'https://x/2' }, { id: 'dok-3', name: 'Vertrag 2', typ: 'vertrag', link: 'https://x/3' }], geaendert: 10 }];
    const sb = mitBestand(b);
    sb.S.mappeOeffnen('p-pv');
    let h = inhalt(sb);
    pruefe(!/Ablage öffnen/.test(h) && !/class="ablage/.test(h), 'Deckblatt: kein „Ablage öffnen“ mehr');
    pruefe(/class="verweis" onclick="reiterWahl\('dokumente'\)"><span class="ord"><\/span><span><b>3 Schlüsseldokumente<\/b><small>Vertrag, Leit-Doc · Ablage in Google Drive<\/small>/.test(h) && /Dokumente ›/.test(h), 'stattdessen der Verweis: Zahl, Typen (je einmal), Ablage');
    sb.S.reiterWahl('dokumente');
    h = inhalt(sb);
    pruefe(sb.S.mp.reiter === 'dokumente' && /Ablage öffnen/.test(h) && /Leit-Doc ›/.test(h), 'ein Tipp blättert zu Dokumente — dort Ablage und Leit-Doc');
    sb.S.mappeOeffnen('mp-plan');
    pruefe(/class="verweis"/.test(inhalt(sb)) && /Noch keine Schlüsseldokumente/.test(inhalt(sb)) && !/class="ablage/.test(inhalt(sb)), 'Plan: ebenso nur der Verweis');
    sb.S.mappeOeffnen('mp-ziele');
    pruefe(/class="verweis"/.test(inhalt(sb)) && !/class="ablage/.test(inhalt(sb)), 'Private Ziele: ebenso nur der Verweis');
    /* Vorschau */
    let thumbAbrufe = 0;
    sb.S.URL = { createObjectURL: () => 'blob:bild-' + (++thumbAbrufe) };
    const altFetch = sb.S.fetch;
    let thumbFehler = false;
    sb.S.fetch = (url, opt) => {
      if (/lh3\.example/.test(url)) {
        if (thumbFehler) { return Promise.reject(new Error('CORS')); }
        return Promise.resolve({ ok: /=s400$/.test(url) && opt && opt.headers && /Bearer t/.test(opt.headers.Authorization), blob: () => Promise.resolve({}) });
      }
      return altFetch(url, opt);
    };
    sb.S.window.fetch = sb.S.fetch;
    sb.drive.ordner[ORD] = [
      { id: 'o1', name: 'Fotos', mimeType: 'application/vnd.google-apps.folder', modifiedTime: '2026-11-25T10:00:00Z' },
      { id: 'f1', name: 'Vertrag.pdf', mimeType: 'application/pdf', modifiedTime: '2026-10-20T10:00:00Z', hasThumbnail: true, thumbnailLink: 'https://lh3.example/abc=s220' },
      { id: 'f2', name: 'Notiz.txt', mimeType: 'text/plain', modifiedTime: '2026-10-21T10:00:00Z', hasThumbnail: false }];
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000; sb.S.sync.rechte = 'https://www.googleapis.com/auth/drive.metadata.readonly';
    sb.S.mappeOeffnen('p-pv', 'dokumente');
    await fertig(Promise.resolve());
    h = inhalt(sb);
    pruefe(/class="umsch"><button type="button" class="an" onclick="ansichtSetzen\('liste'\)">Liste/.test(h) && /class="datei"/.test(h) && !/class="kacheln"/.test(h), 'Standard: kompakte Liste, Umschalter Liste | Vorschau');
    sb.S.ansichtSetzen('vorschau');
    await fertig(Promise.resolve());
    h = inhalt(sb);
    pruefe(/class="kacheln"/.test(h) && (h.match(/class="kachel"/g) || []).length === 3 && sb.speicher['mappen-ansicht'] === 'vorschau', 'Vorschau: Kacheln, die Wahl merkt sich das Gerät');
    pruefe(/<img alt="" src="blob:bild-1">/.test(h) && thumbAbrufe === 1, 'Vorschaubild mit Anmeldung geholt, in mittlerer Größe (=s400)');
    sb.S.zeichne(); sb.S.zeichne();
    pruefe(thumbAbrufe === 1, 'erneutes Zeichnen holt das Bild nicht noch einmal');
    pruefe(/<span class="ic sonst">TXT<\/span>/.test(h) && /onclick="ablageUnterordner\('o1'\)"/.test(h), 'ohne Vorschau: großes Datei-Icon; Ordner bleiben öffenbar');
    pruefe(/kommentarFenster\('mp-p-pv','f1'\)/.test(h) && /dateiStern\('mp-p-pv','f1'\)/.test(h), '✎ und ★ auch in der Vorschau');
    pruefe(!/Vorschaubilder erlauben/.test(h), 'Bilder kamen ohne neues Recht — keine Rückfrage');
    /* Fallback: Bild nicht per fetch zu holen → direkt, bei Fehler Icon */
    thumbFehler = true;
    sb.S.ablageNeuLaden();
    await fertig(Promise.resolve());
    h = inhalt(sb);
    pruefe(/<img alt="" loading="lazy" referrerpolicy="no-referrer" src="https:\/\/lh3\.example\/abc=s400" onerror="bildFehlt\('f1'\)">/.test(h), 'geht der Abruf nicht, wird die Bildadresse direkt versucht');
    sb.S.bildFehlt('f1');
    pruefe(/<span class="ic pdf">PDF<\/span>/.test(inhalt(sb)) && !/<img/.test(inhalt(sb)), 'scheitert auch das, steht das Icon da');
    /* Google liefert kein Bild ohne Leserecht */
    sb.drive.ordner[ORD][1] = { id: 'f1', name: 'Vertrag.pdf', mimeType: 'application/pdf', modifiedTime: '2026-10-20T10:00:00Z', hasThumbnail: true };
    sb.S.ablageNeuLaden();
    await fertig(Promise.resolve());
    h = inhalt(sb);
    pruefe(/Vorschaubilder erlauben …/.test(h) && /anmelden\(true, true\)/.test(h) && /nichts/.test(h), 'ohne Bildadresse: einmal um das Leserecht bitten, mit Erklärung');
    sb.S.sync.rechte = 'https://www.googleapis.com/auth/drive.readonly';
    sb.S.zeichne();
    pruefe(!/Vorschaubilder erlauben/.test(inhalt(sb)) && sb.S.hatMetaRecht(), 'mit Leserecht: keine Rückfrage mehr, Auflisten geht auch');
    sb.S.ansichtSetzen('liste');
    pruefe(/class="datei"/.test(inhalt(sb)) && sb.speicher['mappen-ansicht'] === 'liste', 'zurück zur Liste');
  }

  /* ============================================================ */
  console.log('\n14. Querformat am PC (0.4.0)');
  {
    /* Fehlerarten: das iPad im Hochformat bekommt das Querformat; quer fehlt
       das Deckblatt neben dem Trennblatt; Bretter oder Seitenleiste fehlen;
       der Vollbild-Knopf erscheint, wo es kein Vollbild gibt; ein Wechsel
       der Fensterbreite zeichnet nicht neu. */
    const ORD = '1AbCdEfGhIjKlMnOp';
    const b = bestand();
    b.mappen = [{ id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', zielzustand: 'Anlage läuft.', ablage: 'https://drive.google.com/drive/folders/' + ORD, dokumente: [{ id: 'dok-1', name: 'Vertrag ZEO', typ: 'vertrag', link: 'https://x/1' }], geaendert: 10 },
                { id: 'mp-dok-a', art: 'dokumente', name: 'Hausunterlagen', bereich: 'kb-haus', ablage: 'https://drive.google.com/drive/folders/' + ORD, dokumente: [{ id: 'dok-k', name: 'Kaufvertrag', typ: 'vertrag', link: 'https://x/k' }], geaendert: 10 }];
    const sb = mitBestand(b);
    sb.S.innerWidth = 820; sb.S.zeichne();
    let h = inhalt(sb);
    pruefe(!sb.S.istQuer() && !sb.S.document.body.klassen.has('quer') && /class="hoch tagseite"/.test(h), 'iPad hochkant (820 px): kein Querformat (seit 0.21.0 zwei Seiten, zuerst „Tag“)');
    sb.S.mappeOeffnen('p-pv');
    pruefe(/class="ordner"/.test(inhalt(sb)) && !/class="spread"/.test(inhalt(sb)) && (inhalt(sb).match(/reiterWahl\(/g) || []).length >= 3, 'hochkant: ein Blatt mit drei Trennblättern wie bisher');
    /* breiter Bildschirm */
    sb.S.innerWidth = 1600;
    sb.S.groesseGeaendert();
    h = inhalt(sb);
    pruefe(sb.S.istQuer() && sb.S.document.body.klassen.has('quer'), 'ab 1200 px: Querformat, Fensterbreite wird beachtet');
    /* seit 0.5.0: links der Aktendeckel, rechts die Blätter (Deckblatt zuerst) */
    const links = h.slice(h.indexOf('class="blatt links"'), h.indexOf('class="bund"'));
    const rechts = h.slice(h.indexOf('class="blatt rechts"'));
    pruefe(/class="spread"/.test(h) && /class="deckel"/.test(links) && /Zielzustand/.test(rechts) && /Verlauf/.test(rechts) && /class="verweis"/.test(rechts), 'Doppelseite: links Aktendeckel, rechts zuerst das Deckblatt');
    pruefe(/reiterWahl\('deckblatt'\)/.test(rechts) && /reiterWahl\('aufgaben'\)/.test(rechts) && /reiterWahl\('dokumente'\)/.test(rechts), 'rechts die Trennblätter Deckblatt | Aufgaben | Dokumente');
    sb.S.reiterWahl('aufgaben');
    h = inhalt(sb);
    pruefe(/Aufgaben · /.test(h.slice(h.indexOf('class="blatt rechts"'))) && /class="deckel"/.test(h.slice(0, h.indexOf('class="bund"'))), 'Aufgaben rechts — der Aktendeckel bleibt links');
    sb.S.reiterWahl('dokumente');
    h = inhalt(sb);
    pruefe(/class="deckel"/.test(h.slice(0, h.indexOf('class="bund"'))) && /Schlüsseldokumente/.test(h.slice(h.indexOf('class="blatt rechts"'))) && /class="t\d an"[^>]*>Dokumente/.test(h), 'Trennblatt Dokumente rechts — der Aktendeckel bleibt links');
    sb.S.mappeOeffnen('mp-plan');
    h = inhalt(sb);
    pruefe(/class="spread"/.test(h) && /class="deckel"/.test(h.slice(0, h.indexOf('class="bund"'))) && /Meilensteine/.test(h.slice(h.indexOf('class="blatt rechts"'))), 'Plan als Doppelseite: Aktendeckel und Deckblatt');
    sb.S.mappeOeffnen('mp-ziele');
    pruefe(/class="spread"/.test(inhalt(sb)), 'Private Ziele als Doppelseite');
    sb.S.mappeOeffnen('mp-dok-a');
    h = inhalt(sb);
    pruefe(/class="spread"/.test(h) && /class="deckel"/.test(h.slice(0, h.indexOf('class="bund"'))) && /Kaufvertrag/.test(h.slice(h.indexOf('class="blatt rechts"'))) && /Inhalt der Ablage/.test(h.slice(h.indexOf('class="blatt rechts"'))), 'Dokumentenordner: links Aktendeckel, rechts Schlüsseldokumente und Inhalt der Ablage');
    sb.S.zumRegal();
    h = inhalt(sb);
    pruefe(/<div class="tisch" style="[^"]*"><section class="wandkarte">/.test(h) && /class="schrank"[\s\S]*schubladeAuf\('ablage'\)/.test(h) && !/class="register"/.test(h), 'quer seit 0.7.0: Startseite als Schreibtisch (seit 0.25.0 mit Schubladenschrank statt Register und Ablage)');
    pruefe(/\.tisch\{[^}]*grid-template-columns:var\(--akb\) var\(--ab\) minmax\(0,1fr\)/.test(QUELLE), 'quer seit 0.8.0: Spalten Akten | Register und Ablage | Heute und To-Do');
    /* Vollbild */
    pruefe(!/vollbildUm/.test(sb.el('leiste').innerHTML), 'ohne Vollbild-Möglichkeit (iPad-Browser): kein Knopf');
    let angefragt = 0, beendet = 0;
    sb.S.document.fullscreenEnabled = true;
    sb.S.document.documentElement = { requestFullscreen: () => { angefragt++; sb.S.document.fullscreenElement = {}; return Promise.resolve(); } };
    sb.S.document.exitFullscreen = () => { beendet++; sb.S.document.fullscreenElement = null; return Promise.resolve(); };
    sb.S.zeichne();
    pruefe(/class="vollbild" onclick="vollbildUm\(\)">⛶ Vollbild/.test(sb.el('leiste').innerHTML), 'am PC: Knopf „Vollbild“');
    sb.S.vollbildUm();
    await fertig(Promise.resolve());
    pruefe(angefragt === 1 && /Vollbild beenden/.test(sb.el('leiste').innerHTML), 'Vollbild an, Knopf heißt jetzt „Vollbild beenden“');
    sb.S.vollbildUm();
    await fertig(Promise.resolve());
    pruefe(beendet === 1 && /⛶ Vollbild/.test(sb.el('leiste').innerHTML), 'und wieder aus');
    pruefe(/addEventListener\('resize', groesseGeaendert\)/.test(SKRIPT) && /addEventListener\('fullscreenchange', zeichne\)/.test(SKRIPT), 'reagiert auf Fenstergröße und Esc im Vollbild');
    sb.S.matchMedia = () => ({ matches: true });
    sb.S.zeichne();
    pruefe(!/vollbildUm/.test(sb.el('leiste').innerHTML), 'als installierte App (Home-Bildschirm): kein Vollbild-Knopf');
    sb.S.matchMedia = undefined;
    sb.S.innerWidth = 1000; sb.S.groesseGeaendert();
    pruefe(!sb.S.document.body.klassen.has('quer'), 'Fenster schmaler gezogen: zurück ins Hochformat');
  }

  /* ============================================================ */
  console.log('\n15. Aktendeckel mit angehefteten Fotos (0.5.0)');
  {
    /* Fehlerarten: die rechte Seite wird von langen Namen aus dem Bild
       gedrückt; der Deckel lädt ohne Recht oder in einer Schleife; mehr als
       sechs angeheftet; angeheftete Dateien aus Unterordnern fehlen;
       Anheften schreibt in Drive. */
    const ORD = '1AbCdEfGhIjKlMnOp';
    const b = bestand();
    b.mappen = [{ id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', ablage: 'https://drive.google.com/drive/folders/' + ORD, kommentare: { f2: 'Dach Süd, Montage' }, dokumente: [], geaendert: 10 },
                { id: 'mp-p-lauf', art: 'projekt', projektId: 'p-lauf', ablage: 'onenote:https://x', dokumente: [], geaendert: 10 }];
    const sb = mitBestand(b);
    sb.S.innerWidth = 1600;
    pruefe(/\.spread \.papier\{[^}]*min-width:0/.test(QUELLE), 'Fehler aus 0.4.0 behoben: die rechte Seite schrumpft mit (min-width:0)');
    sb.S.mappeOeffnen('p-pv');
    let deckel = () => { const h = inhalt(sb); return h.slice(h.indexOf('class="deckel"'), h.indexOf('class="bund"')); };
    pruefe(/Mit Google verbinden, um die angehefteten Fotos/.test(deckel()) && sb.drive.listAnzahl === 0, 'nicht verbunden: Hinweis, keine Abfrage');
    sb.S.mappeOeffnen('p-lauf');
    pruefe(/Mit einer Ablage in Google Drive auch Fotos/.test(deckel()), 'OneNote-Ablage: Hinweis, keine Fotos');
    sb.drive.ordner[ORD] = [
      { id: 'sub', name: 'Fotos Bau', mimeType: 'application/vnd.google-apps.folder', modifiedTime: '2026-11-30T10:00:00Z' },
      { id: 'f1', name: 'Rechnung.pdf', mimeType: 'application/pdf', modifiedTime: '2026-11-29T10:00:00Z' },
      { id: 'f2', name: 'PXL_1 Dach.jpg', mimeType: 'image/jpeg', modifiedTime: '2026-11-28T10:00:00Z' },
      { id: 'f3', name: 'PXL_2.jpg', mimeType: 'image/jpeg', modifiedTime: '2026-11-27T10:00:00Z' },
      { id: 'f4', name: 'PXL_3.jpg', mimeType: 'image/jpeg', modifiedTime: '2026-11-26T10:00:00Z' },
      { id: 'f5', name: 'PXL_4.jpg', mimeType: 'image/jpeg', modifiedTime: '2026-11-25T10:00:00Z' },
      { id: 'f6', name: 'PXL_5.jpg', mimeType: 'image/jpeg', modifiedTime: '2026-11-24T10:00:00Z' },
      { id: 'f7', name: 'PXL_6.jpg', mimeType: 'image/jpeg', modifiedTime: '2026-11-23T10:00:00Z' }];
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000; sb.S.sync.rechte = 'https://www.googleapis.com/auth/drive.metadata.readonly';
    sb.S.mappeOeffnen('p-pv');
    await fertig(Promise.resolve());
    let d = deckel();
    pruefe((d.match(/class="foto"/g) || []).length === 4 && /neuesten Fotos aus der Ablage/.test(d) && !/Rechnung/.test(d), 'ohne Auswahl: die vier neuesten Fotos, keine PDFs');
    pruefe(/class="klammer"/.test(d) && /rotate\(-3deg\)/.test(d) && /<span class="unterschrift">Dach Süd, Montage<\/span>/.test(d) && /<span class="unterschrift">PXL_2<\/span>/.test(d), 'Fotoabzüge mit Büroklammer, schräg; Unterschrift = Kommentar, sonst Name ohne Endung');
    const n = sb.drive.listAnzahl;
    sb.S.zeichne(); sb.S.zeichne();
    pruefe(sb.drive.listAnzahl === n, 'erneutes Zeichnen lädt nicht neu');
    pruefe(/anheftenFenster\('mp-p-pv'\)">📎 anheften …/.test(d), 'oben: „📎 anheften …“');
    /* Auswahl */
    sb.S.anheftenFenster('mp-p-pv');
    let fh = fenster(sb);
    pruefe(/Rechnung\.pdf/.test(fh) && !/Fotos Bau/.test(fh) && /höchstens 6/.test(fh), 'Auswahl: Dateien der Ablage (ohne Ordner), höchstens 6');
    sb.S.anheftenUm('mp-p-pv', 'f1');
    let m = sb.S.mappeSatz('mp-p-pv');
    pruefe(m.angeheftet.length === 1 && m.angeheftet[0].id === 'f1' && m.angeheftet[0].name === 'Rechnung.pdf' && sb.S.OFFEN['mappen|mp-p-pv'], 'angeheftet — in der Mappe gemerkt');
    pruefe(/class="k heft an"[^>]*anheftenUm\('mp-p-pv','f1'\)/.test(fenster(sb)), 'das Fenster zeigt es sofort');
    d = deckel();
    pruefe((d.match(/class="foto"/g) || []).length === 1 && /1 angeheftet/.test(d) && /<span class="ic pdf">PDF<\/span>/.test(d), 'eigene Auswahl ersetzt die neuesten Fotos; PDF ohne Bild mit großem Icon');
    ['f2', 'f3', 'f4', 'f5', 'f6'].forEach(id => sb.S.anheftenUm('mp-p-pv', id));
    sb.S.anheftenUm('mp-p-pv', 'f7');
    pruefe(sb.S.mappeSatz('mp-p-pv').angeheftet.length === 6 && /Platz für 6/.test(sb.el('meldung').textContent), 'höchstens sechs — beim siebten ein Hinweis');
    sb.S.anheftenUm('mp-p-pv', 'f1');
    pruefe(!sb.S.istAngeheftet(sb.S.mappeSatz('mp-p-pv'), 'f1') && sb.S.mappeSatz('mp-p-pv').angeheftet.length === 5, 'noch einmal 📎 nimmt es ab');
    sb.S.fensterZu();
    /* 📎 auch in der Dokumente-Liste */
    sb.S.reiterWahl('dokumente');
    await fertig(Promise.resolve());
    pruefe(/class="k heft an"[^>]*anheftenUm\('mp-p-pv','f2'\)/.test(inhalt(sb)) && /class="k heft"[^>]*anheftenUm\('mp-p-pv','f1'\)/.test(inhalt(sb)), 'in der Dokumente-Liste: 📎 neben ✎ und ★');
    /* Datei aus einem Unterordner: einzeln geholt */
    sb.drive.einzeln = { x9: { id: 'x9', name: 'Dach aus Unterordner.jpg', mimeType: 'image/jpeg' } };
    const m2 = sb.S.mappeSatz('mp-p-pv');
    m2.angeheftet = [{ id: 'x9', name: 'Dach aus Unterordner.jpg' }];
    sb.S.reiterWahl('deckblatt');
    await fertig(Promise.resolve());
    pruefe(/Dach aus Unterordner/.test(deckel()) && sb.S.ablage.einzeln.x9 && sb.S.ablage.einzeln.x9.id === 'x9', 'angeheftete Datei aus einem Unterordner wird einzeln geholt');
    pruefe(sb.drive.schreibAnzahl === 0, 'Anheften schreibt nichts in Drive');
    sb.S.innerWidth = 820; sb.S.zeichne();
    pruefe(!/class="deckel"/.test(inhalt(sb)), 'hochkant: kein Aktendeckel, alles wie bisher');
  }

  /* ============================================================ */
  console.log('\n16. iPad quer (0.5.1)');
  {
    /* Fehlerart: das iPad blieb beim Drehen hochkant, weil das Querformat
       erst ab 1200 px galt — iPads haben quer 1133 bis 1180 px. */
    const sb = mitBestand();
    const geraete = [['iPad mini quer', 1133, 744, true], ['iPad Air quer', 1180, 820, true], ['iPad Pro 13 quer', 1366, 1024, true],
                     ['iPad Air hochkant', 820, 1180, false], ['iPad Pro 13 hochkant', 1024, 1366, false], ['PC', 1600, 900, true], ['schmales Fenster', 900, 800, false]];
    geraete.forEach(g => {
      sb.S.innerWidth = g[1]; sb.S.innerHeight = g[2];
      pruefe(sb.S.istQuer() === g[3], g[0] + ' (' + g[1] + ' × ' + g[2] + '): ' + (g[3] ? 'Querformat' : 'Hochformat'));
    });
    sb.S.innerWidth = 820; sb.S.innerHeight = 1180; sb.S.zeichne();
    sb.S.innerWidth = 1180; sb.S.innerHeight = 820; sb.S.groesseGeaendert();
    pruefe(sb.S.document.body.klassen.has('quer'), 'Drehen zeichnet neu im Querformat');
    pruefe(/addEventListener\('orientationchange', groesseGeaendert\)/.test(SKRIPT), 'reagiert auch auf das Drehen selbst');
  }

  /* ============================================================ */
  console.log('\n17. Rückenschilder auf dem iPad (0.5.2)');
  {
    /* Fehlerart: senkrechter Text per writing-mode bekam in Safari/iPad 0 px Breite —
       die Rücken waren leer, nur eigene Rückenschilder (anders gebaut) waren lesbar;
       „12-Monats-Plan“ wurde nicht umbrochen und abgeschnitten. */
    const sb = mitBestand();
    /* seit 0.6.0 haben nur noch Dokumentenordner einen Rücken */
    sb.S.mappeNeuFenster('dokumente');
    sb.el('fName').value = 'Hausunterlagen'; sb.el('fBereich').value = 'kb-haus';
    sb.S.mappeNeuOk();
    sb.S.innerWidth = 820; sb.S.innerHeight = 1180; sb.S.hochSeiteSetzen('mappen'); sb.S.zumRegal();
    sb.S.schubladeAuf('ablage');
    const html = inhalt(sb);
    const schilder = [...html.matchAll(/<span class="schild[^"]*"><span>([^<]*)<\/span><\/span>/g)].map(x => x[1]);
    const ruecken = (html.match(/class="ruecken /g) || []).length;
    pruefe(ruecken > 0 && schilder.length === ruecken, 'jeder Rücken hat ein Schild (' + schilder.length + ' von ' + ruecken + ')');
    pruefe(schilder.every(t => t.trim().length > 0), 'kein Rückenschild ist leer');
    const css = (QUELLE.match(/<style>[\s\S]*?<\/style>/) || [''])[0];
    const schildRegeln = css.replace(/\/\*[\s\S]*?\*\//g, '').split('}').filter(r => /\.ruecken[^{]*\.schild/.test(r));
    pruefe(schildRegeln.length > 0 && schildRegeln.every(r => !/writing-mode/.test(r)), 'Rückenschilder ohne writing-mode');
    pruefe(schildRegeln.some(r => /rotate\(-90deg\)/.test(r) && /width:var\(--sh\)/.test(r) && /height:var\(--sw\)/.test(r)), 'Schildtext liegt in einem Kasten fester Größe und wird gedreht');
    pruefe(schildRegeln.some(r => /\.eigen\.lang/.test(r) && /white-space:normal/.test(r)), 'lange eigene Schilder (z. B. „12-Monats-Plan“) werden umbrochen');
  }

  /* ============================================================ */
  console.log('\n18. Pult & Staffelregister (0.6.0)');
  {
    /* Fehlerarten: ein Eintrag oder Staffelblatt ohne lesbaren Text; das
       Register setzt wieder senkrechten Text (Safari zeigt ihn nicht); eine
       gemerkte Mappe, die es nicht mehr gibt, legt ein leeres Pult; Pult
       oder Register schreiben in die gemeinsame workbench.json. */
    const sb = mitBestand();
    sb.S.innerWidth = 420; sb.S.innerHeight = 860;   /* seit 0.20.0 gibt es das Pult nur noch auf schmalen Geräten */
    const blaetter = sb.S.registerBlaetter();
    blaetter.forEach(b => sb.S.blattWahl(b.id) || pruefe([...inhalt(sb).matchAll(/class="eintrag[^"]*"[^>]*><span>([^<]*)<\/span>/g)].every(x => x[1].trim()) && b.e.length > 0, 'Blatt „' + b.name + '“: ' + b.e.length + ' lesbare Einträge'));
    sb.S.blattWahl('');
    const staffeln = [...inhalt(sb).matchAll(/class="staffel" style="[^"]*--e:(\d+)px"[^>]*><span>([^<]*)<\/span>/g)];
    pruefe(staffeln.length === blaetter.length && staffeln.every(x => x[2].trim()), 'zugeklappt: ein beschriftetes Staffelblatt je Bereich');
    pruefe(staffeln.length > 1 && Number(staffeln[0][1]) > Number(staffeln[staffeln.length - 1][1]) && Number(staffeln[staffeln.length - 1][1]) === 0, 'gestaffelt: jedes untere Blatt ist breiter, das letzte ganz');
    const css = (QUELLE.match(/<style>[\s\S]*?<\/style>/) || [''])[0].replace(/\/\*[\s\S]*?\*\//g, '');
    const regRegeln = css.split('}').filter(r => /\.(register|rdeckel|rblaetter|rblatt|staffel|eintrag|obenauf|pult)\b/.test(r));
    pruefe(regRegeln.length > 5 && regRegeln.every(r => !/writing-mode/.test(r)), 'Pult und Register ohne writing-mode');
    sb.S.localStorage.setItem('mappen-pult', JSON.stringify({ oben: 'gibt-es-nicht', blatt: 'auch-nicht' }));
    const h = inhalt((sb.S.zeichne(), sb));
    pruefe(/class="obenauf"[\s\S]*?<b>Carport/.test(h) && /class="rdeckel"/.test(h), 'unbekannte gemerkte Mappe oder Blatt: zurück zur nächsten Frist, Register zu');
    sb.S.localStorage.setItem('mappen-pult', '{kaputt');
    sb.S.zeichne();
    pruefe(/class="obenauf"/.test(inhalt(sb)), 'kaputter Gerätespeicher stört nicht');
    sb.S.aufsPult('mp-plan');
    pruefe(/class="obenauf"[^>]*onclick="mappeOeffnen\('mp-plan'\)"/.test(inhalt(sb)), 'auch der Plan lässt sich aufs Pult legen');
    pruefe(sb.drive.schreibAnzahl === 0 && !Object.keys(sb.S.OFFEN).length, 'nichts davon landet in der workbench.json');
    sb.S.innerWidth = 1180; sb.S.innerHeight = 820; sb.S.zeichne();
    pruefe(sb.S.document.body.klassen.has('quer') && /class="tisch"/.test(inhalt(sb)) && /class="schrank"/.test(inhalt(sb)), 'quer: der Schubladenschrank steht auf dem Schreibtisch');
  }

  /* ============================================================ */
  console.log('\n19. Schreibtisch: Landkarte, Heute, To-Do (0.7.0)');
  {
    /* Fehlerarten: am breiten Bildschirm zieht sich eine Fläche über die ganze
       Breite (0.6.0); eine geöffnete Mappe verdrängt Register und Ablage;
       Heute zeigt Routinen oder Fremdes, verschluckt Liegengebliebenes;
       Abhaken schreibt mehr als die eine Aufgabe; die Landkarte zeigt
       Meilensteine außerhalb des Plans oder ohne Weg zur Mappe. */
    const b = bestand();
    const h0 = isoHeute();
    b.aufgaben.push(
      { id: 'h1', titel: 'Heute geplant', projektId: 'p-pv', status: 'offen', planung: h0, geaendert: 10 },
      { id: 'h2', titel: 'Liegengeblieben', projektId: 'p-carport', status: 'offen', planung: plus(h0, -2), geaendert: 10 },
      { id: 'h3', titel: 'Heute erledigt', status: 'erledigt', erledigtAm: h0, planung: h0, kontext: 'privat', geaendert: 10 },
      { id: 'h4', titel: 'Beruflich heute', projektId: 'p-smax', status: 'offen', planung: h0, geaendert: 10 },
      { id: 'h5', titel: 'Routine heute', status: 'offen', planung: h0, wiederholung: { takt: 'tag' }, geaendert: 10 },
      { id: 'w1', titel: 'Später ohne Datum', kontext: 'privat', status: 'offen', planung: 'backlog', geaendert: 10 },
      { id: 'w2', titel: 'In drei Wochen', kontext: 'privat', status: 'offen', planung: plus(h0, 21), geaendert: 10 });
    b.outlooktermine = [{ id: 'ol1', titel: 'Jour fixe QM', datum: h0, zeit: '09:00', kontext: 'beruflich', geaendert: 1 },
                        { id: 'ol2', titel: 'Morgen', datum: plus(h0, 1), zeit: '10:00', kontext: 'privat', geaendert: 1 }];
    b.mappen = [{ id: 'mp-plan', art: 'plan', name: '12-Monats-Plan', jahr: '26/27', meilensteine: [
                   { id: 'r1', titel: 'Review 1', datum: '2027-03-08', erreicht: false }, { id: 'r0', titel: 'zu früh', datum: '2026-06-01', erreicht: false }], geaendert: 1 }];
    const sb = mitBestand(b);
    sb.S.innerWidth = 1600; sb.S.innerHeight = 900; sb.S.zeichne();
    let h = inhalt(sb);
    pruefe(/<div class="tisch" style="[^"]*"><section class="wandkarte">[\s\S]*<div class="schrank">[\s\S]*<div class="trechts"[^>]*><section class="heute">[\s\S]*class="teiler"[\s\S]*<section class="todo">[\s\S]*<div class="aktenfeld">/.test(h), 'quer: Landkarte, Schrank, Today | Teiler | To-Do, Akten (seit 0.25.0)');
    sb.S.innerWidth = 820; sb.S.innerHeight = 1180; sb.S.zeichne();
    pruefe(!/class="tisch/.test(inhalt(sb)) && /class="hoch /.test(inhalt(sb)), 'hochkant: kein Schreibtisch (seit 0.21.0 zwei Seiten)');
    sb.S.innerWidth = 1600; sb.S.innerHeight = 900; sb.S.zeichne();
    /* Heute — seit 0.33.0 nur Termine und Deadlines; seit 0.35.0 Vergangenes ausgeblendet — hier alle zeigen (unabhängig von der Uhrzeit) */
    sb.S.tdZustand().alle = true; sb.S.zeichne();
    const heute = (inhalt(sb).match(/<section class="heute">[\s\S]*?<\/section>/) || [''])[0];
    pruefe(/Jour fixe QM/.test(heute) && !/>Morgen</.test(heute), 'Heute: die Outlook-Termine von heute, nicht die von morgen');
    pruefe(!/Heute geplant/.test(heute) && !/Liegengeblieben/.test(heute) && /1 überfällige Aufgabe steht im To-Do/.test(heute) && !/Heute erledigt/.test(heute), 'Heute: keine Aufgaben (seit 0.33.0 im To-Do); Liegengebliebenes nur als Hinweis');
    pruefe(!/Routine heute/.test(heute) && !/Später ohne Datum/.test(heute), 'Heute: keine Routinen, nichts Ungeplantes');
    pruefe(!/Deadline/.test(heute), 'Heute: keine Deadlines mehr (seit 0.52.0)');
    sb.S.filterSetzen('privat');
    const hp = (inhalt(sb).match(/<section class="heute">[\s\S]*?<\/section>/) || [''])[0];
    pruefe(!/Beruflich heute/.test(hp) && !/Jour fixe/.test(hp), 'Filter Privat gilt auch für Heute');
    (sb.S.mp.filter = 'alle', sb.S.zeichne());
    /* Abhaken */
    const vorher = JSON.stringify(sb.S.ROH.projekte);
    sb.S.aufgabeHaken('h1');
    const a = sb.S.finde('aufgaben', 'h1');
    pruefe(a.status === 'erledigt' && a.erledigtAm === h0 && sb.S.OFFEN['aufgaben|h1'] && sb.S.OFFEN['mappen|mp-p-pv'] && Object.keys(sb.S.OFFEN).length === 2, 'abhaken: nur diese eine Aufgabe wird geändert und vorgemerkt (dazu ihr Bearbeitungstag auf dem Deckel, 0.22.0)');
    pruefe(Array.isArray(sb.S.ROH.projekte) && JSON.stringify(sb.S.ROH.projekte) === vorher && /class="tz ok"><button[^>]*aufgabeHaken\('h1'\)/.test(sb.S.todoZeileHtml(a)), 'Projekte bleiben unberührt; die Aufgabe steht abgehakt da');
    sb.S.aufgabeHaken('h1');
    pruefe(sb.S.finde('aufgaben', 'h1').status === 'offen' && !sb.S.finde('aufgaben', 'h1').erledigtAm, 'und lässt sich wieder öffnen');
    /* To-Do */
    const todo = () => (inhalt(sb).match(/<section class="todo">[\s\S]*?<\/section>/) || [''])[0];
    sb.S.todoTab('datum'); sb.S.todoSetzen('todoDatum', 'woche');
    pruefe(/In drei Wochen/.test(todo()) === false && /Heute geplant/.test(todo()), 'To-Do „Datum · Diese Woche“: Geplantes bis Sonntag, nichts aus drei Wochen');
    sb.S.todoTab('alle');
    pruefe(/Später ohne Datum/.test(todo()) && /Heute geplant/.test(todo()) && /Routine heute/.test(todo()) && !/Heute erledigt/.test(todo()), 'To-Do „Alle“: alles Offene, mit Routinen wie in CLIE, ohne Erledigtes');
    pruefe(JSON.parse(sb.S.localStorage.getItem('mappen-pult')).todoTab === 'alle' && !sb.S.OFFEN['mappen|mp-plan'], 'die Wahl merkt sich das Gerät, nicht die workbench.json');
    /* Landkarte */
    const karte = (inhalt(sb).match(/<section class="wandkarte">[\s\S]*?<\/section>/) || [''])[0];
    const z = (sb.S.planZeitraum || WEG062)();
    pruefe(z.von === '2026-12-01' && z.bis === '2027-12-01', 'Zeitraum aus „26/27“: Dezember 2026 bis November 2027');
    const imPlan = plus(h0, 5) >= z.von && plus(h0, 5) < z.bis;
    pruefe(!imPlan || /onclick="mappeOeffnen\('p-pv'\)"><title>PV, Speicher, Wallbox: Verkabelung/.test(karte), 'Meilenstein im Zeitraum wird Station und öffnet seine Mappe');
    pruefe(!/>Vertrag</.test(karte) || '2026-10-20' >= z.von, 'Meilensteine vor dem Plan erscheinen nicht');
    pruefe(/<rect[^>]*rx="10"/.test(karte) && /Review 1/.test(karte) && !/zu früh/.test(karte), 'Reviews des Plans als Umsteigepunkte, nur im Zeitraum');
    pruefe((h0 < z.von || h0 >= z.bis) || /Du bist hier/.test(karte), '„Du bist hier“ am heutigen Tag');
    pruefe(/<h4>Als Nächstes<\/h4>[\s\S]*Review 1/.test(karte), '„Als Nächstes“ führt die kommenden Stationen');
    const linien = (karte.match(/stroke-width="7"/g) || []).length;
    pruefe(linien === sb.S.registerBlaetter().length - 1, 'eine Linie je Lebensbereich mit Mappen (' + linien + ')');
    /* Geöffnete Mappe */
    sb.S.mappeOeffnen('p-pv');
    h = inhalt(sb);
    pruefe(/<div class="tisch offen" style="[^"]*"><div class="tischlinks">[\s\S]*class="spread"[\s\S]*class="schrank"[\s\S]*class="heute"[\s\S]*class="todo"/.test(h), 'geöffnete Mappe liegt über Landkarte und Akten; Schrank, Today und To-Do bleiben');
    pruefe(/‹ Schreibtisch</.test(sb.el('leiste').innerHTML), 'zurück heißt quer „Schreibtisch“');
    sb.S.aufsPult('p-carport');
    pruefe(sb.S.mp.sicht === 'ordner' && sb.S.mp.id === 'p-carport' && /<h2>Carport/.test(inhalt(sb)), 'Register bei offener Mappe: die gewählte schlägt sich gleich auf');
    sb.S.zumRegal();
    pruefe(/<div class="tisch" style=/.test(inhalt(sb)) && /class="aktenfeld"/.test(inhalt(sb)) && JSON.parse(sb.S.localStorage.getItem('mappen-pult')).oben === 'p-carport', 'zurück: Schreibtisch mit den Akten; hochkant liegt die zuletzt offene Mappe obenauf');
    const css = (QUELLE.match(/<style>[\s\S]*?<\/style>/) || [''])[0].replace(/\/\*[\s\S]*?\*\//g, '');
    pruefe(css.split('}').filter(r => /\.(tisch|wandkarte|heute|todo|tablage|tz|weiter)\b/.test(r)).every(r => !/writing-mode/.test(r)), 'Schreibtisch ohne writing-mode');
  }

  /* ============================================================ */
  console.log('\n20. Schreibtisch nach Skizze: A4-Akten, Aufgaben, Routinen, Termine (0.8.0)');
  {
    /* Fehlerarten: Akten nicht in A4 oder größer als der Platz; die Landkarte füllt
       ihr Feld nicht; Aufgaben/Termine lassen sich nicht öffnen; das Fenster schreibt
       andere Felder als CLIE, verliert Felder oder Deadlines; Routinen werden wie
       Aufgaben abgehakt; Löschen hinterlässt keinen Grabstein; der Kalender wird ohne
       Recht abgefragt oder Termine landen in der workbench.json. */
    const b = bestand();
    const h0 = isoHeute();
    const wt = new Date().getDay();
    b.aufgaben.push({ id: 'r1', titel: 'Laufen', kontext: 'privat', status: 'offen', planung: 'backlog', uhrzeit: '07:00', wiederholung: { takt: 'woche', intervall: 1, tage: [wt] }, ab: plus(h0, -30), geaendert: 10 },
                    { id: 'r2', titel: 'Steuer ablegen', kontext: 'privat', status: 'offen', planung: 'backlog', wiederholung: { takt: 'woche', intervall: 1, tage: [(wt + 3) % 7] }, ab: plus(h0, -30), geaendert: 10 });
    b.outlooktermine = [{ id: 'ol1', titel: 'Jour fixe QM', datum: h0, zeit: '09:00', bis: '09:30', kontext: 'beruflich', geaendert: 1 }];
    const sb = mitBestand(b);
    const masse = (w, hh) => { sb.S.innerWidth = w; sb.S.innerHeight = hh; return sb.S.tischMasse(); };
    [[2560, 1400], [1920, 1080], [1180, 820]].forEach(([w, hh]) => {
      const m = masse(w, hh);
      const passt = m.pad * 2 + m.akb + m.ab + 2 * m.g + 260 <= w + 1;
      pruefe(Math.abs(m.h / m.b - 1.414) < 0.01 && m.h + m.h / 2 + m.g + 2 * m.pad <= hh - 56 + 2 && passt, w + ' × ' + hh + ': Akte ' + m.b + ' × ' + m.h + ' (A4), passt in Höhe und Breite');
    });
    const m1 = masse(2560, 1400);
    pruefe(m1.schritt >= m1.b && m1.akb >= 3 * m1.b, 'breiter Bildschirm: drei Akten nebeneinander');
    const m3 = masse(1180, 820);
    pruefe(m3.schritt < m3.b && m3.schritt > 0, 'iPad quer: die Akten liegen leicht überlappend');
    masse(2560, 1400); sb.S.zeichne();
    let h = inhalt(sb);
    const akten = [...h.matchAll(/class="aktedeckel"[^>]*onclick="mappeOeffnen\('([^']+)'\)"><span class="etik">([^<]*)<\/span><\/button>/g)];
    pruefe(akten.length >= 3 && akten.every(x => x[2].trim()), 'Akten nur mit dem Titel, ein Tippen schlägt sie auf (seit 0.10.0 neun)');
    const svg = (h.match(/<svg width="(\d+)" height="(\d+)"/) || []);
    pruefe(Number(svg[1]) >= m1.akb - 28 - 224 - 1 && Number(svg[2]) >= Math.round(m1.h / 2) - 41, 'Landkarte in der Größe ihres Felds gezeichnet (' + svg[1] + ' × ' + svg[2] + ')');
    /* Akten anheften */
    sb.S.akteTauschen(2);
    pruefe(/Akte 3 tauschen/.test(fenster(sb)) && /akteSetzen\(2,'p-lauf'\)/.test(fenster(sb)), 'tauschen: Auswahl aus allen Mappen des Registers');
    sb.S.akteSetzen(2, 'p-lauf');
    const t = sb.S.mappeSatz('mp-tisch');
    pruefe(t && t.art === 'tisch' && t.akten.alle[2] === 'p-lauf' && sb.S.OFFEN['mappen|mp-tisch'], 'angeheftet in mp-tisch — PC und iPad sehen dieselben Akten');
    sb.S.filterSetzen('beruf');
    pruefe(!sb.S.aktenIds().includes('p-lauf'), 'je Ansicht eigene Akten: „Beruf“ hat andere');
    (sb.S.mp.filter = 'alle', sb.S.zeichne());
    pruefe(sb.S.aktenIds()[2] === 'p-lauf', 'und „Alle“ behält die gewählte');
    /* Heute: Termine öffnen; Routinen seit 0.33.0 im To-Do */
    sb.S.tdZustand().alle = true; sb.S.zeichne();
    h = inhalt(sb);
    const heute = (h.match(/<section class="heute">[\s\S]*?<\/section>/) || [''])[0];
    pruefe(/terminFenster\('outlook','ol1'\)/.test(heute), 'Outlook-Termin lässt sich öffnen');
    sb.S.terminFenster('outlook', 'ol1');
    pruefe(/Jour fixe QM/.test(fenster(sb)) && /nur in Outlook/.test(fenster(sb)), '… und ist dort nur zu lesen');
    sb.S.fensterZu();
    const todo2 = (h.match(/<section class="todo">[\s\S]*?<\/section>/) || [''])[0];
    pruefe(!/Laufen/.test(heute) && /Laufen/.test(todo2) && !/Steuer ablegen/.test(todo2), 'Routinen des Tages stehen im To-Do „Heute“, nicht in Today');
    pruefe(/Kalender verbinden/.test(heute) || /erscheinen, sobald/.test(heute), 'ohne Kalenderrecht: Hinweis statt Abfrage');
    pruefe(!sb.S.hatKalRecht() && sb.drive.alleUrls.every(u => !/calendar/.test(u)), 'ohne Kalenderrecht wird der Kalender nicht angefragt');
    sb.S.aufgabeHaken('r1', h0);
    const r1 = sb.S.finde('aufgaben', 'r1');
    pruefe(r1.status === 'offen' && r1.erledigtTage.indexOf(h0) >= 0 && r1.zuletztErledigt === h0, 'Routine abhaken: erledigtTage wie in CLIE, Status bleibt offen');
    sb.S.aufgabeHaken('r1', h0);
    pruefe(r1.erledigtTage.indexOf(h0) < 0, '… und wieder zurück');
    /* Aufgabe öffnen und bearbeiten */
    pruefe(!/dlPlanFenster|deadlineFenster/.test(heute), 'Today: kein Planen und Öffnen von Deadlines mehr (seit 0.52.0)');
    sb.S.aufgabeFenster('', 'a1');
    const f = fenster(sb);
    pruefe(['fTitel', 'fBereich', 'fPrivat', 'fProjekt', 'fDatum', 'fZeit', 'fNotiz', 'fOneNote'].every(id => f.indexOf('id="' + id + '"') >= 0) && f.indexOf('id="fDeadline"') < 0, 'Fenster mit allen Feldern wie in CLIE — seit 0.52.0 ohne Deadline');
    pruefe(/value="p-carport" selected/.test(f) && !/Deadline/.test(f), 'Projekt ist vorbelegt, keine Deadline');
    sb.el('fTitel').value = '  Montagetermin   bestätigen  ';
    sb.el('fDatum').value = h0;
    sb.el('fZeit').value = '10:15';
    sb.el('fNotiz').value = 'Herr Maier';
    sb.el('fOneNote').value = 'Seite onenote:https://x/Carport#Montage';
    const vorherProj = JSON.stringify(sb.S.ROH.projekte);
    sb.S.aufgabeOk('', 'a1');
    const a1 = sb.S.finde('aufgaben', 'a1');
    pruefe(a1.titel === 'Montagetermin bestätigen' && a1.planung === h0 && a1.uhrzeit === '10:15' && a1.beschreibung === 'Herr Maier' && a1.onenote === 'onenote:https://x/Carport#Montage' && a1.projektId === 'p-carport', 'gespeichert in der Gestalt von CLIE (planung, uhrzeit, beschreibung, onenote, projektId)');
    const fu = sb.S.liste('followups').filter(x => x.aufgabeId === 'a1');
    pruefe(fu.length === 1 && fu[0].id === 'fu1' && fu[0].datum === plus(h0, 3) && !sb.S.OFFEN['followups|fu1'], 'die alte Deadline bleibt unberührt liegen — CLIE wandelt sie beim Abgleich um (0.52.0)');
    pruefe(JSON.stringify(sb.S.ROH.projekte) === vorherProj && a1.geaendert > 10, 'Projekte bleiben unberührt; die Aufgabe ist als geändert markiert');
    /* Neue Aufgabe aus Heute, zur Routine machen */
    sb.S.aufgabeFenster('', '', h0);
    pruefe(fenster(sb).indexOf('id="fDatum" type="date" value="' + h0 + '"') > 0, '„+ Aufgabe“ in Heute: auf heute geplant');
    sb.el('fTitel').value = 'Wochenreview';
    sb.S.aufgabeWiederholung();
    pruefe(/<h3>Routine<\/h3>/.test(fenster(sb)), '„Einrichten…“ führt in den Routinen-Dialog (wie CLIE)');
    const wd = new Date(Number(h0.slice(0, 4)), Number(h0.slice(5, 7)) - 1, Number(h0.slice(8, 10))).getDay();
    if (wd !== 5) { sb.S.routineWahl('tag', String(wd)); sb.S.routineWahl('tag', '5'); }
    sb.S.routineOk();
    const neu = sb.S.liste('aufgaben').filter(x => x.titel === 'Wochenreview')[0];
    pruefe(neu && neu.wiederholung && neu.wiederholung.takt === 'woche' && neu.wiederholung.tage.join() === '5' && neu.planung === 'backlog' && neu.ab === h0 && neu.status === 'offen', 'Wiederholung: wird zur Routine wie in CLIE (takt, tage, ab, planung backlog)');
    pruefe(['id', 'titel', 'beschreibung', 'kontext', 'projektId', 'frist', 'planung', 'uhrzeit', 'art', 'wiederholung', 'status', 'erledigtAm', 'zuletztErledigt', 'ablaufSchritt', 'ab'].every(k => k in neu), 'neue Aufgabe hat alle Felder von CLIE');
    /* Löschen */
    sb.S.aufgabeLoeschenFrage(neu.id);
    pruefe(/Aufgabe löschen\?/.test(fenster(sb)), 'Löschen fragt nach');
    sb.S.aufgabeLoeschen(neu.id);
    pruefe(!sb.S.finde('aufgaben', neu.id) && sb.S.STEINE.some(g => g.s === 'aufgaben' && g.id === neu.id), 'gelöscht mit Grabstein — verschwindet auch in CLIE');
    /* Kalender mit Recht (simuliert): Lesen, Anlegen, Ändern, Löschen */
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000;
    sb.S.sync.rechte = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.events';
    sb.S.ROH.einstellungen.kalender = [{ id: 'kal-arbeit', aktiv: true, kontext: 'beruflich' }, { id: 'kal-aus', aktiv: false }];
    const anfragen = [];
    sb.S.fetch = sb.S.window.fetch = (url, opt) => {
      anfragen.push({ url, m: (opt && opt.method) || 'GET', body: opt && opt.body });
      const j = o => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(o), text: () => Promise.resolve('') });
      if (/calendarList/.test(url)) { return j({ items: [{ id: 'kal-privat', summary: 'Privat', accessRole: 'owner' }, { id: 'kal-arbeit', summary: 'Arbeit', accessRole: 'writer' }, { id: 'kal-aus', summary: 'Feiertage', accessRole: 'reader' }] }); }
      if (/\/events\?/.test(url)) { return j({ items: /kal-privat/.test(url) ? [{ id: 'ev1', summary: 'Zahnarzt', start: { dateTime: h0 + 'T14:30:00+01:00' }, end: { dateTime: h0 + 'T15:15:00+01:00' }, status: 'confirmed' }] : [] }); }
      return j({});
    };
    await sb.S.termineHolen(h0);
    pruefe(sb.S.KAL.liste.length === 1 && sb.S.KAL.liste[0].titel === 'Zahnarzt' && !anfragen.some(x => /kal-aus\/events/.test(x.url)), 'Termine von heute aus den gewählten Kalendern (abgewählte nicht)');
    pruefe(/terminFenster\('google','ev1'\)/.test(inhalt(sb)) && !('termine' in sb.S.ROH) && !sb.S.OFFEN['outlooktermine|ev1'], 'erscheinen in Heute — und landen nicht in der workbench.json');
    sb.S.terminFenster('google', '');
    sb.el('fTTitel').value = 'Neuer Termin'; sb.el('fTDatum').value = h0; sb.el('fTVon').value = '16:00'; sb.el('fTBis').value = '15:00';
    sb.S.terminOk('');
    pruefe(!anfragen.some(x => x.m === 'POST'), '„bis“ vor „von“: nichts wird angelegt');
    sb.el('fTBis').value = '17:00';
    await sb.S.terminOk('');
    const post = anfragen.filter(x => x.m === 'POST')[0];
    pruefe(post && /calendars\/kal-privat\/events$/.test(post.url) && /"dateTime":"[^"]*T16:00:00[+-]\d\d:\d\d"/.test(post.body) && /"summary":"Neuer Termin"/.test(post.body), 'neuer Termin: POST mit Ortszeit und Versatz in den passenden Kalender');
    sb.S.terminFenster('google', 'ev1');
    sb.el('fTGanz').checked = true;
    await sb.S.terminOk('ev1');
    const patch = anfragen.filter(x => x.m === 'PATCH')[0];
    pruefe(patch && /kal-privat\/events\/ev1$/.test(patch.url) && /"date":"/.test(patch.body), 'ändern: PATCH genau dieses Termins (ganztägig als date)');
    await sb.S.terminLoeschen('ev1');
    pruefe(anfragen.some(x => x.m === 'DELETE' && /kal-privat\/events\/ev1$/.test(x.url)), 'löschen: DELETE genau dieses Termins');
    pruefe(/function anmelden\(mitMeta, mitLesen, mitKal\)/.test(SKRIPT) && /calendar\.events/.test(SKRIPT), 'Kalenderrecht wird nur auf Wunsch angefragt (einmal von Hand)');
    const css = (QUELLE.match(/<style>[\s\S]*?<\/style>/) || [''])[0].replace(/\/\*[\s\S]*?\*\//g, '');
    pruefe(css.split('}').filter(r => /\.(akte|aktenfeld|aktedeckel|tisch|heute|tz)\b/.test(r)).every(r => !/writing-mode/.test(r)) && /\.tz\{[^}]*Segoe Print/.test(css), 'Heute in Handschrift wie To-Do; kein writing-mode');
  }

  /* ============================================================ */
  console.log('\n21. Schreibtisch: Register öffnet, Blätter scrollen (0.8.1)');
  {
    /* Fehlerarten: am Schreibtisch tat ein Klick im Register nichts, solange
       keine Mappe offen war (er legte sie auf ein Pult, das es quer nicht gibt);
       lange Blätter (115 Dateien in der Ablage) wurden abgeschnitten statt zu scrollen. */
    const sb = mitBestand();
    sb.S.innerWidth = 2560; sb.S.innerHeight = 1400; sb.S.zeichne();
    pruefe(sb.S.mp.sicht === 'regal' && /class="aktenfeld"/.test(inhalt(sb)), 'Ausgang: Schreibtisch ohne offene Mappe');
    sb.S.blattWahl('kb-haus');
    sb.S.aufsPult('p-pv');
    pruefe(sb.S.mp.sicht === 'ordner' && sb.S.mp.id === 'p-pv' && /class="tisch offen"/.test(inhalt(sb)), 'Klick im Register öffnet die Mappe gleich — ohne Umweg über die Akten');
    sb.S.innerWidth = 420; sb.S.innerHeight = 860; sb.S.zumRegal();
    sb.S.aufsPult('p-carport');
    pruefe(sb.S.mp.sicht === 'regal' && /class="obenauf"[\s\S]*?<b>Carport/.test(inhalt(sb)), 'schmales Gerät bleibt beim Pult: der Eintrag legt die Mappe obenauf');
    sb.S.innerWidth = 820; sb.S.innerHeight = 1180; sb.S.zumRegal();
    sb.S.aufsPult('p-carport');
    pruefe(sb.S.mp.sicht === 'ordner' && sb.S.mp.id === 'p-carport', 'iPad hochkant (0.20.0): der Eintrag im Register öffnet die Mappe');
    sb.S.zumRegal();
    const css = (QUELLE.match(/<style>[\s\S]*?<\/style>/) || [''])[0].replace(/\/\*[\s\S]*?\*\//g, '');
    pruefe(/\.tisch \.tischlinks \.spread \.papier,\.tisch \.tischlinks \.spread \.deckel\{overflow-y:auto/.test(css) && /\.tisch \.tischlinks \.spread\{[^}]*height:100%/.test(css), 'am Schreibtisch scrollen Blatt und Aktendeckel in sich');
  }

  /* ============================================================ */
  console.log('\n22. Kategorie-Filter für Heute und To-Do (0.8.2)');
  {
    /* Fehlerarten: Aufgaben lassen sich nicht nach Kategorie wählen (wie in CLIE);
       die Kategorie einer Aufgabe ohne eigenes Feld wird nicht vom Projekt genommen;
       eine Kategorie bleibt gewählt, obwohl sie nicht zu Privat/Beruf passt; die Wahl
       landet in der workbench.json. */
    const b = bestand();
    const h0 = isoHeute();
    b.aufgaben.push({ id: 'k1', titel: 'Haus heute', projektId: 'p-pv', status: 'offen', planung: h0, geaendert: 10 },
                    { id: 'k2', titel: 'Lauf heute', bereich: 'kb-gesundheit', kontext: 'privat', status: 'offen', planung: h0, geaendert: 10 },
                    { id: 'k3', titel: 'Arbeit heute', bereich: 'kb-arbeit', kontext: 'beruflich', status: 'offen', planung: h0, geaendert: 10 });
    const sb = mitBestand(b);
    sb.S.innerWidth = 2560; sb.S.innerHeight = 1400; sb.S.zeichne();
    const leiste = () => sb.el('leiste').innerHTML;
    const heute = () => (inhalt(sb).match(/<section class="todo">[\s\S]*?<\/section>/) || [''])[0];   /* seit 0.33.0: Aufgaben des Tages im To-Do */
    const today = () => (inhalt(sb).match(/<section class="heute">[\s\S]*?<\/section>/) || [''])[0];
    pruefe(/<select class="katwahl"[^>]*onchange="katSetzen\(this\.value\)"><option value="">Alle Kategorien<\/option>/.test(leiste()) && /value="kb-haus"/.test(leiste()), 'Kopfleiste am Schreibtisch: Auswahl der Kategorien');
    pruefe(/Haus heute/.test(heute()) && /Lauf heute/.test(heute()) && /Arbeit heute/.test(heute()), 'ohne Wahl: alle Kategorien');
    sb.S.katSetzen('kb-haus');
    pruefe(/Haus heute/.test(heute()) && !/Lauf heute/.test(heute()) && !/Arbeit heute/.test(heute()), 'Haus & Projekte: nur deren Aufgaben — auch über das Projekt zugeordnete');
    pruefe(/To-Do · Haus &amp; Projekte/.test(heute()) && /class="katwahl an"/.test(leiste()), 'die gewählte Kategorie steht in der Überschrift und ist in der Leiste markiert');
    pruefe(/Jour fixe|Termine/.test(today()), 'Termine bleiben (sie haben keine Kategorie)');
    sb.S.todoTab('alle');
    const todo = (inhalt(sb).match(/<section class="todo">[\s\S]*?<\/section>/) || [''])[0];
    pruefe(/To-Do · Haus &amp; Projekte/.test(todo) && /Montagetermin/.test(todo) && !/Lauf heute/.test(todo), 'To-Do ebenso gefiltert');
    sb.S.filterSetzen('beruf');
    pruefe(sb.S.katGewaehlt() === '' && /Arbeit heute/.test(heute()) && !/value="kb-haus"/.test(leiste()), 'Beruf: die private Kategorie gilt nicht und wird nicht angeboten');
    (sb.S.mp.filter = 'alle', sb.S.zeichne());
    pruefe(sb.S.katGewaehlt() === 'kb-haus', 'zurück bei Alle gilt die Wahl wieder');
    pruefe(JSON.parse(sb.S.localStorage.getItem('mappen-pult')).kat === 'kb-haus' && !Object.keys(sb.S.OFFEN).length, 'gemerkt nur auf dem Gerät — nichts in der workbench.json');
    sb.S.katSetzen('');
    pruefe(/Lauf heute/.test(heute()) && sb.S.katGewaehlt() === '', '„Alle Kategorien“ hebt den Filter auf');
    sb.S.mappeOeffnen('p-pv');
    pruefe(/class="katwahl"/.test(leiste()), 'auch bei offener Mappe am Schreibtisch erreichbar');
    sb.S.innerWidth = 820; sb.S.innerHeight = 1180; sb.S.zumRegal();
    pruefe(!/class="katwahl"/.test(leiste()), 'hochkant ohne Heute und To-Do: keine Auswahl');
  }

  /* ============================================================ */
  console.log('\n23. To-Do wie in CLIE: Neu, Details…, Show…, Datum, Kategorie, Alle, Woche (0.9.0)');
  {
    /* Fehlerarten: die Bedienung aus CLIE fehlt am Schreibtisch; Reiter zeigen
       Falsches (Erledigtes, Künftiges trotz „Nur Fälliges“, Routinen ohne Tag);
       ein Tipp öffnet sofort statt zu wählen; Show-Einstellungen gehen verloren
       oder landen in der workbench.json. */
    const b = bestand();
    const h0 = isoHeute(), wt = new Date().getDay();
    b.aufgaben.push({ id: 't1', titel: 'Heute dran', projektId: 'p-carport', status: 'offen', planung: h0, geaendert: 10 },
                    { id: 't2', titel: 'Vorgestern liegengeblieben', bereich: 'kb-haus', kontext: 'privat', status: 'offen', planung: plus(h0, -2), geaendert: 10 },
                    { id: 't3', titel: 'In zehn Tagen', bereich: 'kb-gesundheit', kontext: 'privat', status: 'offen', planung: plus(h0, 10), geaendert: 10 },
                    { id: 't4', titel: 'Ohne Datum', bereich: 'kb-arbeit', kontext: 'beruflich', status: 'offen', planung: 'backlog', geaendert: 10 },
                    { id: 't5', titel: 'Gestern erledigt', kontext: 'privat', status: 'erledigt', erledigtAm: plus(h0, -1), planung: plus(h0, -1), geaendert: 10 },
                    { id: 't6', titel: 'Morgenroutine', kontext: 'privat', status: 'offen', planung: 'backlog', wiederholung: { takt: 'woche', intervall: 1, tage: [wt] }, ab: plus(h0, -30), geaendert: 10 });
    const sb = mitBestand(b);
    sb.S.innerWidth = 2560; sb.S.innerHeight = 1400; sb.S.zeichne();
    const todo = () => (inhalt(sb).match(/<section class="todo">[\s\S]*?<\/section>/) || [''])[0];
    pruefe(/<div class="tfuss"><div class="tknoepfe"><button[^>]*>Neu<\/button><button[^>]*todoDetails\(\)[^>]*>Details…<\/button><button[^>]*showFenster\(\)[^>]*>Show…<\/button>/.test(todo()), 'Fußzeile: Neu · Details… · Show…');
    pruefe((todo().match(/<div class="ttabs">([\s\S]*?)<\/div>/) || ['', ''])[1].replace(/<[^>]+>/g, '|').split('|').filter(Boolean).join(' ') === 'Datum Kategorie Alle Woche', 'Reiter: Datum · Kategorie · Alle · Woche');
    /* Datum — seit 0.33.0 startet das To-Do auf „Heute“, nach Kategorien */
    pruefe(/▼ Heute/.test(todo()) && /<div class="bal"><span><i class="kfarbe"/.test(todo()) && /Heute dran/.test(todo()) && /Morgenroutine/.test(todo()), 'Start: Datum · Heute, nach Kategorien gruppiert');
    sb.S.todoSetzen('todoDatum', 'woche');
    pruefe(/▼ Diese Woche/.test(todo()) && /Heute dran/.test(todo()) && /⚠ 1 überfällig/.test(todo()) && !/Vorgestern liegengeblieben/.test(todo()) && !/In zehn Tagen/.test(todo()) && !/Ohne Datum/.test(todo()), 'Datum · Diese Woche: Geplantes bis Sonntag, Überfälliges nur als Hinweis (seit 0.10.3), nichts ohne Datum');
    const heuteGruppe = (todo().match(/· heute<\/div>([\s\S]*?)(<div class="gr">|<\/div><div class="tfuss">)/) || ['', ''])[1];
    pruefe(/Heute dran/.test(heuteGruppe) && /Morgenroutine/.test(heuteGruppe), 'Geplantes und die Routine von heute stehen unter „heute“');
    sb.S.todoSetzen('todoDatum', 'ueber');
    pruefe(/▼ Überfällig/.test(todo()) && /Vorgestern liegengeblieben/.test(todo()) && !/Heute dran/.test(todo()), 'Datum · Überfällig');
    sb.S.todoSetzen('todoDatum', 'alle');
    pruefe(/In zehn Tagen/.test(todo()) && !/Ohne Datum/.test(todo()), 'Datum · Alle mit Datum');
    sb.S.todoDatumFenster();
    pruefe(/Diese Woche[\s\S]*Heute[\s\S]*Nächste 7 Tage[\s\S]*Überfällig[\s\S]*Alle mit Datum/.test(fenster(sb)), '▼ bietet die fünf Datumswahlen aus CLIE');
    sb.S.fensterZu();
    /* Kategorie */
    sb.S.todoTab('kategorie');
    const kat = todo();
    pruefe(/<div class="bal">Haus &amp; Projekte<small>\d+<\/small><\/div>/.test(kat) && /<div class="bal">Arbeit<small>\d+<\/small>/.test(kat) && kat.indexOf('Haus &amp; Projekte<small>') < kat.indexOf('>Arbeit<small>'), 'Kategorie: Balken mit Anzahl, in der Reihenfolge der Kategorien');
    pruefe(/Heute dran/.test(kat.slice(kat.indexOf('Haus &amp; Projekte<small>'), kat.indexOf('>Gesundheit<small>') > 0 ? kat.indexOf('>Gesundheit<small>') : kat.length)), 'Aufgabe ohne eigene Kategorie steht bei der ihres Projekts');
    /* Alle + Show */
    sb.S.todoTab('alle');
    pruefe(/Ohne Datum/.test(todo()) && !/Gestern erledigt/.test(todo()), 'Alle: ohne Erledigtes');
    sb.S.showFenster();
    pruefe(/id="fShowSort"[\s\S]*Kategorie, Datum[\s\S]*Alphabetisch/.test(fenster(sb)) && ['fShowErl', 'fShowFaellig', 'fShowDatum', 'fShowKat'].every(i => fenster(sb).indexOf('id="' + i + '"') > 0), 'Show…: Sortieren und die vier Schalter aus CLIE');
    sb.el('fShowErl').checked = true; sb.el('fShowFaellig').checked = true; sb.el('fShowKat').checked = true; sb.el('fShowSort').value = 'abc';
    sb.S.showOk();
    const al = todo();
    pruefe(/Gestern erledigt/.test(al) && !/In zehn Tagen/.test(al) && /Ohne Datum/.test(al), 'Erledigte zeigen + Nur Fälliges wirken');
    pruefe(al.indexOf('Gestern erledigt') > al.indexOf('Ohne Datum') && /<small>Arbeit<\/small>/.test(al), 'Erledigtes steht unten; Kategorie wird gezeigt');
    pruefe(JSON.parse(sb.S.localStorage.getItem('mappen-show')).sort === 'abc' && !Object.keys(sb.S.OFFEN).length, 'Show merkt sich das Gerät — nichts in der workbench.json');
    /* Tippen und Details */
    sb.S.todoDetails();
    pruefe(!sb.S.mp.fenster, 'Details… ohne Auswahl: nur ein Hinweis');
    sb.S.todoTippen('t4');
    pruefe(!sb.S.mp.fenster && /class="tz an"><button[^>]*aufgabeHaken\('t4'\)/.test(todo()), 'erster Tipp wählt (hinterlegt)');
    sb.S.todoDetails();
    pruefe(/id="fTitel"[^>]*>Ohne Datum<\/textarea>/.test(fenster(sb)), 'Details… öffnet die gewählte');
    sb.S.fensterZu();
    sb.S.todoTippen('t4');
    pruefe(/>Ohne Datum<\/textarea>/.test(fenster(sb)), 'zweiter Tipp öffnet ebenso');
    sb.S.fensterZu();
    /* Neu */
    sb.S.todoTab('datum'); sb.S.todoSetzen('todoDatum', 'woche');
    pruefe(new RegExp("aufgabeFenster\\('',''\\,'" + h0 + "'\\)\">Neu").test(todo()), 'Neu unter „Datum“: für heute geplant');
    sb.S.todoTab('alle');
    pruefe(/aufgabeFenster\('','',''\)">Neu/.test(todo()), 'Neu unter „Alle“: ohne Datum');
    /* Woche */
    sb.S.todoTab('woche');
    let w = todo();
    pruefe((w.match(/class="wtag"/g) || []).length === 7 && /Erledigt[\s\S]*Vorschau/.test(w), 'Woche: Montag bis Sonntag, Erledigt/Vorschau');
    const gesternIstDieseWoche = sb.S.wocheMontag(h0) <= plus(h0, -1);
    pruefe(!gesternIstDieseWoche || /Gestern erledigt/.test(w), 'Erledigt: was in dieser Woche abgehakt wurde');
    sb.S.todoSetzen('wocheModus', 'vorschau');
    w = todo();
    pruefe(/Heute dran/.test(w) && /Morgenroutine/.test(w) && !/Gestern erledigt/.test(w), 'Vorschau: Geplantes und fällige Routinen');
    pruefe(/privat \d+ · beruflich \d+/.test(w), 'je Tag die Anzahl privat und beruflich');
    sb.S.todoSetzen('wocheMontag', plus(sb.S.wocheMontag(h0), 7));
    pruefe(!/Heute dran/.test(todo()) && /◀/.test(todo()), '▶ blättert zur nächsten Woche');
  }

  /* ============================================================ */
  console.log('\n24. Neun Akten und Haftzettel (0.10.0)');
  {
    /* Fehlerarten: Akten verlieren das A4-Format oder passen nicht in die Fläche;
       „zuletzt genutzt“ ist falsch sortiert, zeigt Angeheftetes doppelt oder ist nur
       auf einem Gerät bekannt; ein Zettel geht beim Übertragen verloren oder bleibt
       doppelt liegen; eine Aufgabe aus einem Zettel hat nicht die Gestalt von CLIE. */
    const sb = mitBestand();
    sb.S.innerWidth = 2560; sb.S.innerHeight = 1400;
    const m = sb.S.tischMasse(), L = sb.S.aktenLage(m);
    pruefe(Math.abs(L.h / L.w - 1.414) < 0.01 && 2 * L.h + L.g <= m.h + 1 && 6 * L.w + 5 * L.g <= m.akb + 1, 'Variante B: zwei Reihen A4 (' + L.w + ' × ' + L.h + '), sechs passen nebeneinander');
    pruefe(L.pinB >= 3 * L.w && L.pinX === 3 * L.w + 3 * L.g, 'rechts neben den drei angehefteten: die Pinnwand');
    sb.S.innerWidth = 1180; sb.S.innerHeight = 820;
    const L2 = sb.S.aktenLage(sb.S.tischMasse());
    pruefe(Math.abs(L2.h / L2.w - 1.414) < 0.01 && L2.untenSchritt < L2.w, 'iPad quer: A4 bleibt, die Akten liegen überlappend');
    sb.S.innerWidth = 2560; sb.S.innerHeight = 1400; sb.S.zeichne();
    /* zuletzt genutzt */
    const oben = sb.S.aktenIds();
    ['p-lauf', 'p-smax', 'p-carport'].forEach((id, i) => { sb.S.mappeOeffnen(id); sb.S.zumRegal(); });
    const z = sb.S.zuletztIds();
    const gesamt = sb.S.alleEintraege().filter(e => !e.ruht).length, soll = Math.min(6, gesamt - 3);
    pruefe(z.length === soll && z.every(id => oben.indexOf(id) < 0), soll + ' zuletzt genutzte (höchstens sechs), ohne die angehefteten');
    const reih = ['p-carport', 'p-smax', 'p-lauf'].filter(id => oben.indexOf(id) < 0);
    pruefe(reih.every((id, i) => z[i] === id), 'die zuletzt geöffnete steht vorn (' + z.slice(0, 3).join(', ') + ')');
    const t = sb.S.mappeSatz('mp-tisch');
    pruefe(t && Array.isArray(t.zuletzt) && t.zuletzt[0].id === 'p-carport' && sb.S.OFFEN['mappen|mp-tisch'], 'gemerkt in mp-tisch — das iPad sieht dieselbe Reihenfolge');
    let h = inhalt(sb);
    pruefe((h.match(/class="akte" data-akte=/g) || []).length === 3 + soll && /<div class="zuletztlbl"/.test(h), 'drei angeheftete und die zuletzt genutzten auf dem Tisch, „zuletzt genutzt“ beschriftet');
    pruefe(/gerade eben|vor \d+ Min\./.test(h) && /akteAnheftenFenster\('/.test(h), 'unten: wann zuletzt genutzt, und „anheften“');
    const unten0 = z[0];
    sb.S.akteAnheftenFenster(unten0);
    pruefe(/Statt welcher Akte\?/.test(fenster(sb)) && (fenster(sb).match(/akteSetzen\(\d,'/g) || []).length === 3, 'anheften: Wahl, welche der drei sie ersetzt');
    sb.S.akteSetzen(0, unten0);
    pruefe(sb.S.aktenIds()[0] === unten0 && sb.S.zuletztIds().indexOf(unten0) < 0, 'angeheftet — und unten nicht mehr doppelt');
    /* Haftzettel */
    sb.S.zeichne(); h = inhalt(sb);
    pruefe(/<div class="pinnwand"/.test(h) && (h.match(/zettelNeu\('#/g) || []).length === 5, 'Pinnwand mit fünf Farben');
    sb.S.zettelNeu('#c5e1a5');
    const zt = sb.S.liste('zettel')[0];
    pruefe(zt && zt.farbe === '#c5e1a5' && sb.S.OFFEN['zettel|' + zt.id] && /data-zettel="/.test(inhalt(sb)), 'neuer Zettel in der Farbe — gemerkt in der workbench.json (Sammlung zettel)');
    sb.S.zettelText(zt.id, 'AzDO-Abfrage bauen\nfür Issues ohne Label');
    pruefe(zt.text === 'AzDO-Abfrage bauen\nfür Issues ohne Label', 'Text auf dem Zettel wird gespeichert');
    sb.S.zettelInAkte(zt.id, 'p-smax');
    pruefe(/als Aufgabe/.test(fenster(sb)) && /als Notiz/.test(fenster(sb)), 'auf eine Akte: Wahl als Aufgabe oder als Notiz');
    sb.S.zettelAlsAufgabe(zt.id, 'p-smax');
    const neu = sb.S.liste('aufgaben').filter(a => a.titel === 'AzDO-Abfrage bauen')[0];
    pruefe(neu && neu.projektId === 'p-smax' && neu.planung === 'backlog' && neu.beschreibung.indexOf('ohne Label') > 0 && neu.status === 'offen' && 'wiederholung' in neu, 'als Aufgabe: im Projekt, ohne Datum, erste Zeile als Titel, alles als Notiz — Gestalt wie CLIE');
    pruefe(!sb.S.finde('zettel', zt.id) && sb.S.STEINE.some(g => g.s === 'zettel' && g.id === zt.id), 'der Zettel ist danach weg (mit Grabstein)');
    sb.S.zettelNeu('#fff59d');
    const zt2 = sb.S.liste('zettel').filter(x => x.id !== zt.id)[0];
    sb.S.zettelText(zt2.id, 'Review-Termine als Serie');
    sb.S.zettelAlsNotiz(zt2.id, 'mp-plan');
    const plan = sb.S.mappeSatz('mp-plan');
    pruefe(plan && plan.notizen.length === 1 && plan.notizen[0].text === 'Review-Termine als Serie' && plan.notizen[0].farbe === '#fff59d' && !sb.S.finde('zettel', zt2.id), 'als Notiz: farbig in der Mappe, Zettel weg');
    sb.S.mappeOeffnen('mp-plan');
    pruefe(/<div class="lbl">Notizen<\/div><div class="notizen"><div class="nz" style="background:#fff59d">Review-Termine als Serie/.test(inhalt(sb)), 'auf dem Deckblatt im Abschnitt „Notizen“');
    sb.S.notizWeg('mp-plan', plan.notizen[0].id);
    pruefe(!sb.S.mappeSatz('mp-plan').notizen.length, 'Notiz lässt sich wieder entfernen');
    sb.S.zumRegal();
    sb.S.zettelNeu('#b3e5fc');
    const zt3 = sb.S.liste('zettel')[0];
    sb.S.zettelInAkte(zt3.id, 'p-smax');
    pruefe(!/als Aufgabe/.test(fenster(sb)) && sb.S.finde('zettel', zt3.id), 'leerer Zettel wird nicht übertragen');
    sb.S.zettelWegFrage(zt3.id);
    pruefe(!sb.S.finde('zettel', zt3.id), 'leerer Zettel geht ohne Rückfrage weg');
    sb.S.zettelNeu('#ffe0b2'); const zt4 = sb.S.liste('zettel')[0]; sb.S.zettelText(zt4.id, 'Förderung prüfen');
    sb.S.zettelWegFrage(zt4.id);
    pruefe(/Zettel wegwerfen\?/.test(fenster(sb)) && sb.S.finde('zettel', zt4.id), 'beschriebener Zettel: erst Rückfrage');
    sb.S.zettelZielFenster(zt4.id);
    pruefe(/Zettel in welche Mappe\?/.test(fenster(sb)) && /zettelInAkte\('[^']+','mp-plan'\)/.test(fenster(sb)), '„→ Akte“: Auswahl aus allen Mappen — auch ohne Ziehen');
    pruefe(/onpointerdown="zettelZiehen\(event,'/.test(inhalt(sb)) && /function akteUnter\(x, y, ohne\)/.test(SKRIPT) && /closest\('\[data-akte\]'\)/.test(SKRIPT), 'Ziehen mit Maus und Finger am Klebestreifen, Ziel ist die Akte unter dem Zeiger');
  }

  /* ============================================================ */
  console.log('\n25. DATEV-Grün für Arbeit (0.10.1)');
  {
    /* Fehlerart: berufliche Akten in fremden Farben; Unterkategorien von Arbeit
       nicht als Arbeit erkannt; andere Bereiche versehentlich grün. */
    const b = bestand();
    b.kurs.push({ id: 'kb-hybrid', typ: 'bereich', name: 'Arbeit - Hybrid / Online QS', rang: 9 });
    b.projekte.push({ id: 'p-hyb', name: 'Hybrider Workflowtest', bereich: 'kb-hybrid', status: 'laufend' });
    const sb = mitBestand(b);
    pruefe(/--datev-hell:#90d033; --datev-dunkel:#039a9a;/.test(QUELLE), 'DATEV-Hellgrün #90D033 und DATEV-Dunkelgrün #039A9A (RGB laut DATEV-Gestaltungsrichtlinien)');
    pruefe(sb.S.farbeVon('kb-arbeit') === 'var(--datev-hell)', 'Arbeit: DATEV-Hellgrün');
    pruefe(sb.S.farbeVon('kb-hybrid') === 'var(--datev-dunkel)', 'Unterkategorie „Arbeit - …“: DATEV-Dunkelgrün');
    pruefe(['kb-haus', 'kb-gesundheit', 'kb-freizeit'].every(k => !/datev/.test(sb.S.farbeVon(k))), 'private Bereiche behalten ihre Farben');
    sb.S.innerWidth = 2560; sb.S.innerHeight = 1400; sb.S.filterSetzen('beruf');
    const h = inhalt(sb);
    pruefe(/class="aktedeckel" style="background:var\(--datev-(hell|dunkel)\)"/.test(h) && /class="aktedeckel" style="background:var\(--datev-dunkel\)" onclick="mappeOeffnen\('p-hyb'\)"/.test(h), 'Akten der Arbeit in DATEV-Grün — auf dem Tisch, im Register und auf der Landkarte dieselbe Farbe');
  }

  /* ============================================================ */
  console.log('\n26. iPad quer: offene Mappe über den ganzen Bildschirm (0.10.2)');
  {
    /* Fehlerart: am iPad quer drängten Register, Heute, Ablage und To-Do die offene
       Mappe auf ein Drittel der Breite zusammen. */
    const sb = mitBestand();
    sb.S.innerWidth = 1180; sb.S.innerHeight = 820; sb.S.zeichne();
    sb.S.mappeOeffnen('p-pv');
    let h = inhalt(sb);
    pruefe(/class="spread"/.test(h) && !/class="tisch offen"/.test(h) && !/<section class="heute">/.test(h), 'iPad quer: die Mappe überblendet alles (ohne Register, Heute, Ablage, To-Do)');
    pruefe(/‹ Schreibtisch</.test(sb.el('leiste').innerHTML), 'zurück über „‹ Schreibtisch“');
    sb.S.zumRegal();
    pruefe(/<div class="tisch" style=/.test(inhalt(sb)), '… dann wieder der Schreibtisch');
    sb.S.innerWidth = 2560; sb.S.innerHeight = 1400; sb.S.mappeOeffnen('p-pv');
    pruefe(/class="tisch offen"/.test(inhalt(sb)), 'am breiten Bildschirm bleibt alles daneben stehen');
    sb.S.innerWidth = 820; sb.S.innerHeight = 1180; sb.S.zeichne();
    pruefe(/class="ordner|class="spread"/.test(inhalt(sb)) && !/class="tisch/.test(inhalt(sb)), 'hochkant wie bisher');
  }

  /* ============================================================ */
  console.log('\n27. Heute nur heute, To-Do mit Hinweis „überfällig“ (0.10.3)');
  {
    /* Fehlerart: Heute füllt sich mit Liegengebliebenem; Überfälliges taucht in
       „Diese Woche“/„Heute“ unter heute auf oder wird bei anderen Reitern übersehen;
       Routinen zählen fälschlich als überfällig; der Filter Privat/Beruf/Kategorie wird ignoriert. */
    const b = bestand();
    const h0 = isoHeute(), wt = new Date().getDay();
    b.aufgaben.push({ id: 'u1', titel: 'Heute dran', projektId: 'p-carport', status: 'offen', planung: h0, geaendert: 10 },
                    { id: 'u2', titel: 'Vorgestern liegengeblieben', bereich: 'kb-haus', kontext: 'privat', status: 'offen', planung: plus(h0, -2), geaendert: 10 },
                    { id: 'u3', titel: 'Letzte Woche liegengeblieben', bereich: 'kb-arbeit', kontext: 'beruflich', status: 'offen', planung: plus(h0, -8), geaendert: 10 },
                    { id: 'u4', titel: 'Gestern erledigt', kontext: 'privat', status: 'erledigt', erledigtAm: plus(h0, -1), planung: plus(h0, -1), geaendert: 10 },
                    { id: 'u5', titel: 'Routine von gestern', kontext: 'privat', status: 'offen', planung: 'backlog', wiederholung: { takt: 'woche', intervall: 1, tage: [(wt + 6) % 7] }, ab: plus(h0, -30), geaendert: 10 },
                    { id: 'u6', titel: 'Morgen dran', kontext: 'privat', status: 'offen', planung: plus(h0, 1), geaendert: 10 });
    const sb = mitBestand(b);
    sb.S.innerWidth = 2560; sb.S.innerHeight = 1400; sb.S.zeichne();
    const teil = (k) => (inhalt(sb).match(new RegExp('<section class="' + k + '">[\\s\\S]*?<\\/section>')) || [''])[0];
    pruefe(sb.S.ueberfaelligeAufgaben().map(a => a.id).sort().join(',') === 'u2,u3', 'überfällig: nur offene einmalige vor heute — keine Routine, nichts Erledigtes');
    let heute = teil('heute');
    pruefe(!/Heute dran/.test(heute) && !/liegengeblieben/.test(heute) && !/>seit /.test(heute), 'Today: keine Aufgaben (seit 0.33.0), kein „seit …“');
    pruefe(/<p class="hinweis2 ue">2 überfällige Aufgaben stehen im To-Do<\/p>/.test(heute), 'Today: kleiner Hinweis auf die Überfälligen');
    sb.S.todoSetzen('todoDatum', 'woche');
    let todo = teil('todo');
    pruefe(/<button type="button" class="ueber" onclick="ueberfaelligZeigen\(\)"><span>⚠ 2 überfällig<\/span><span>anzeigen ›<\/span><\/button>/.test(todo), 'To-Do · Diese Woche: Hinweis „⚠ 2 überfällig · anzeigen ›“');
    pruefe(!/liegengeblieben/.test(todo) && /Heute dran/.test(todo), 'Diese Woche: Überfälliges nicht mehr unter heute');
    ['heute', '7'].forEach(d => {
      sb.S.todoSetzen('todoDatum', d); todo = teil('todo');
      pruefe(/⚠ 2 überfällig/.test(todo) && !/liegengeblieben/.test(todo), 'Datum · ' + d + ': Hinweis da, Überfälliges nicht in der Liste');
    });
    ['kategorie', 'alle', 'woche'].forEach(t => {
      sb.S.todoTab(t);
      pruefe(/⚠ 2 überfällig/.test(teil('todo')), 'Reiter ' + t + ': Hinweis steht auch hier');
    });
    sb.S.todoTab('alle');
    pruefe(/Vorgestern liegengeblieben<\/span><small class="ue">/.test(teil('todo')), 'Alle: Überfälliges bleibt in der Liste, Datum rot');
    sb.S.ueberfaelligZeigen();
    const z = sb.S.todoZustand(); todo = teil('todo');
    pruefe(z.tab === 'datum' && z.datum === 'ueber' && /▼ Überfällig/.test(todo) && !/class="ueber"/.test(todo) && /Vorgestern liegengeblieben/.test(todo) && /Letzte Woche liegengeblieben/.test(todo), '„anzeigen ›“ wechselt zu Datum · Überfällig — dort ohne Hinweis');
    sb.S.filterSetzen('privat');
    pruefe(sb.S.ueberfaelligeAufgaben().length === 1 && /1 überfällige Aufgabe steht im To-Do/.test(teil('heute')), 'Filter Privat: nur die private zählt (Einzahl)');
    (sb.S.mp.filter = 'alle', sb.S.zeichne()); sb.S.katSetzen('kb-arbeit'); sb.S.todoSetzen('todoDatum', 'woche');
    pruefe(/⚠ 1 überfällig/.test(teil('todo')), 'Kategorie Arbeit: nur die berufliche zählt');
    sb.S.katSetzen('');
    ['u2', 'u3'].forEach(id => { sb.S.finde('aufgaben', id).planung = h0; });
    sb.S.zeichne();
    pruefe(!/class="ueber"/.test(teil('todo')) && !/hinweis2 ue/.test(teil('heute')), 'nichts überfällig: kein Hinweis');
  }

  /* ============================================================ */
  console.log('\n28. Notizen der Projektmappe = Projektseite aus CLIE (0.11.0)');
  {
    /* Fehlerart: Mappen und CLIE schreiben Notizen an verschiedene Stellen; die Projektseite
       aus CLIE (Feld flaeche) fehlt in Mappen oder wird beim Speichern verstümmelt; Verweise
       aus CLIE gehen verloren; ein Haftzettel landet bei Projekten neben statt auf der Seite;
       alte Zettel-Notizen verschwinden (keine Reparatur von außen). */
    const b = bestand();
    const pv = b.projekte.filter(p => p.id === 'p-pv')[0];
    pv.flaeche = 'Angebote vergleichen\nsiehe [[projekt:p-carport|Carport]] und https://example.org/datenblatt\n[] Netzbetreiber anrufen';
    b.mappen = (b.mappen || []).filter(m => m.id !== 'mp-p-pv').concat([{ id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', notizen: [{ id: 'nz-alt', text: 'Alter Zettel', farbe: '#fff59d', datum: '2026-11-30' }] }]);
    const sb = mitBestand(b);
    sb.S.innerWidth = 820; sb.S.innerHeight = 1180;
    sb.S.mappeOeffnen('p-pv');
    let h = inhalt(sb);
    pruefe(/<button type="button" class="t\d"[^>]*reiterWahl\('notizen'\)">Notizen<\/button>/.test(h), 'Projektmappe hat das Trennblatt „Notizen“');
    pruefe(/reiterWahl\('notizen'\)"><span class="ord"><\/span><span><b>Angebote vergleichen<\/b><small>3 Zeilen · 1 Zettel/.test(h) && !/class="notizen"/.test(h), 'Deckblatt: Verweis mit erster Zeile statt der Zettel selbst (seit 0.62.0 ohne „auch in CLIE“)');
    sb.S.reiterWahl('notizen'); h = inhalt(sb);
    pruefe(/class="edauf"><button type="button" class="knopf" onclick="schreibenAn\('projekt','p-pv'\)">✎ Bearbeiten<\/button>[\s\S]*ondblclick="schreibenAn\('projekt','p-pv'\)"><div class="mdp">Angebote vergleichen<\/div><div class="mdp">siehe <span class="vw" onclick="event\.stopPropagation\(\);mappeOeffnen\('p-carport'\)">◎ Carport<\/span> und <a href="https:\/\/example\.org\/datenblatt"/.test(h), 'Seite: Text aus CLIE, „✎ Bearbeiten“ (seit 0.34.0 ganzes Dokument), Verweis als Name (öffnet die Mappe), Link klickbar');
    pruefe(/Alter Zettel/.test(h) && /class="notizen"/.test(h), 'alte Zettel-Notizen bleiben sichtbar');
    sb.S.schreibenAn('projekt', 'p-pv');
    pruefe(/data-modus="schreiben"/.test(inhalt(sb)) && /\[\[projekt:p-carport\|Carport\]\]/.test(sb.el('edDoc').value) && !sb.S.mp.fenster, 'Schreiben auf der Seite (kein Dialog), als MD mit dem Rohtext samt Verweis');
    sb.el('edDoc').value = pv.flaeche + '\nNeu aus Mappen';
    sb.S.schreibenEnde();
    const p2 = sb.S.finde('projekte', 'p-pv');
    pruefe(p2.flaeche.indexOf('[[projekt:p-carport|Carport]]') > 0 && /Neu aus Mappen$/.test(p2.flaeche) && sb.S.OFFEN['projekte|p-pv'], 'gespeichert im Projekt (flaeche) — Verweise unverändert, zum Abgleich vorgemerkt');
    pruefe(p2.name && p2.status && Array.isArray(p2.meilensteine), 'übrige Felder des Projekts bleiben');
    const vor = p2.geaendert; sb.S.schreibenAn('projekt', 'p-pv', 0); sb.S.schreibenEnde();
    pruefe(sb.S.finde('projekte', 'p-pv').geaendert === vor, 'ohne Änderung wird nichts geschrieben');
    sb.S.zettelNeu('#c5e1a5');
    const zt = sb.S.liste('zettel')[0];
    sb.S.zettelText(zt.id, 'Wallbox-Förderung prüfen');
    sb.S.zettelAlsNotiz(zt.id, 'p-pv');
    pruefe(/\n\n\d\d\.\d\d\.: Wallbox-Förderung prüfen$/.test(sb.S.finde('projekte', 'p-pv').flaeche) && !sb.S.finde('zettel', zt.id) && sb.S.mappeSatz('mp-p-pv').notizen.length === 1, 'Haftzettel als Notiz: mit Datum ans Ende der Projektseite, nicht mehr als eigener Zettel');
  }

  /* ============================================================ */
  console.log('\n29. Notiz als Google Doc (0.12.0)');
  {
    /* Fehlerart: das Doc landet ohne Verweis in Drive; es wird ohne Anmeldung oder ohne
       Titel versucht; darf Mappen nicht in die Ablage schreiben, bricht alles ab statt in
       „Mappen-Notizen“ auszuweichen; ein Fehler hinterlässt halbe Einträge; der Ordner
       „Mappen-Notizen“ wird bei jedem Doc neu angelegt. */
    const b = bestand();
    const pv = b.projekte.filter(p => p.id === 'p-pv')[0];
    pv.flaeche = 'Angebote vergleichen';
    b.mappen = (b.mappen || []).filter(m => m.id !== 'mp-p-pv').concat([{ id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', ablage: 'https://drive.google.com/drive/folders/ABLAGE1234567' }]);
    const sb = mitBestand(b);
    sb.S.innerWidth = 820; sb.S.innerHeight = 1180;
    sb.S.mappeOeffnen('p-pv'); sb.S.reiterWahl('notizen');
    pruefe(/gdocFenster\('p-pv'\)">\+ Notiz als Google Doc<\/button>/.test(inhalt(sb)), 'Trennblatt Notizen: „+ Notiz als Google Doc“');
    sb.S.gdocFenster('p-pv');
    pruefe(!/Notiz als Google Doc<\/h3>/.test(fenster(sb)), 'ohne Verbindung zu Google: kein Fenster, nur Hinweis');
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000;
    const anfragen = []; let ablageVerboten = true, ordnerDa = false;
    sb.S.fetch = sb.S.window.fetch = (url, opt) => {
      const m = (opt && opt.method) || 'GET', body = opt && opt.body ? JSON.parse(opt.body) : null;
      anfragen.push({ url, m, body });
      const a = (st, o) => Promise.resolve({ ok: st < 300, status: st, json: () => Promise.resolve(o), text: () => Promise.resolve(JSON.stringify(o)) });
      if (m === 'GET' && /Mappen-Notizen/.test(decodeURIComponent(url))) { return a(200, { files: ordnerDa ? [{ id: 'ORD-MN' }] : [] }); }
      if (m === 'POST' && body.mimeType === 'application/vnd.google-apps.folder') { ordnerDa = true; return a(200, { id: 'ORD-MN' }); }
      if (m === 'POST' && body.mimeType === 'application/vnd.google-apps.document') {
        if (body.parents[0] === 'ABLAGE1234567' && ablageVerboten) { return a(404, { error: 'File not found' }); }
        return a(200, { id: 'DOC' + anfragen.length, webViewLink: 'https://docs.google.com/document/d/DOC' + anfragen.length + '/edit' });
      }
      return a(404, {});
    };
    sb.S.gdocFenster('p-pv');
    pruefe(/Notiz als Google Doc<\/h3>/.test(fenster(sb)) && /in die Ablage der Mappe/.test(fenster(sb)), 'Fenster: Titel, Ziel ist die Ablage der Mappe');
    sb.el('fName').value = '';
    sb.S.gdocOk('p-pv');
    pruefe(!anfragen.length, 'ohne Titel wird nichts angelegt');
    sb.el('fName').value = 'Gespräch Netzbetreiber';
    await sb.S.gdocOk('p-pv');
    const docs = anfragen.filter(x => x.m === 'POST' && x.body.mimeType === 'application/vnd.google-apps.document');
    pruefe(docs.length === 2 && docs[0].body.parents[0] === 'ABLAGE1234567' && docs[1].body.parents[0] === 'ORD-MN' && docs[0].body.name === 'PV, Speicher, Wallbox – Gespräch Netzbetreiber', 'erst in die Ablage; verweigert Drive das, in den eigenen Ordner „Mappen-Notizen“');
    const m = sb.S.mappeSatz('mp-p-pv'), d = (m.dokumente || []).filter(x => x.typ === 'notiz')[0];
    pruefe(d && d.name === 'Gespräch Netzbetreiber' && /^https:\/\/docs\.google\.com\/document\/d\/DOC\d+\/edit$/.test(d.link) && m.ablage && sb.S.OFFEN['mappen|mp-p-pv'], 'als Schlüsseldokument „Notiz“ in der Mappe — die Ablage bleibt');
    const f = sb.S.finde('projekte', 'p-pv').flaeche;
    pruefe(/^Angebote vergleichen\n\n\d\d\.\d\d\.: \[Gespräch Netzbetreiber\]\(https:\/\/docs\.google\.com\/document\/d\/DOC\d+\/edit\)$/.test(f) && sb.S.OFFEN['projekte|p-pv'], 'Link am Ende der Projektseite — so sieht ihn auch CLIE');
    pruefe(/<a href="https:\/\/docs\.google\.com\/document\/d\/DOC\d+\/edit"[^>]*>Gespräch Netzbetreiber<\/a>/.test(inhalt(sb)), 'auf dem Notizblatt als Link mit Titel');
    ablageVerboten = false;
    sb.S.gdocFenster('p-pv'); sb.el('fName').value = 'Zweites';
    await sb.S.gdocOk('p-pv');
    pruefe(anfragen.filter(x => x.m === 'POST' && x.body.mimeType === 'application/vnd.google-apps.folder').length === 1, '„Mappen-Notizen“ wird nur einmal angelegt');
    const anzahl = sb.S.mappeSatz('mp-p-pv').dokumente.length, vorher = sb.S.finde('projekte', 'p-pv').flaeche;
    sb.S.fetch = sb.S.window.fetch = () => Promise.resolve({ ok: false, status: 500, text: () => Promise.resolve('kaputt') });
    sb.S.gdocFenster('p-pv'); sb.el('fName').value = 'Geht schief';
    await sb.S.gdocOk('p-pv');
    pruefe(sb.S.mappeSatz('mp-p-pv').dokumente.length === anzahl && sb.S.finde('projekte', 'p-pv').flaeche === vorher && /ließ sich nicht anlegen/.test(sb.el('meldung').textContent), 'Fehler in Drive: Meldung, nichts halb eingetragen');
  }

  /* ============================================================ */
  console.log('\n30. Notizblock: freie Notizen aus CLIE (0.13.0)');
  {
    /* Fehlerart: Checklisten, Vorlagen oder Kompass-Notizen erscheinen als Notizen; der Filter
       Privat/Beruf/Kategorie wird ignoriert; Bearbeiten verliert Felder aus CLIE (ordnung, bereich,
       stern …); neue Notizen haben keine Gestalt wie in CLIE; Löschen ohne Grabstein (käme per
       Abgleich zurück) oder trotz Kästchen-Zeilen, die in CLIE eingeplant sein können; „In Mappe legen“
       verliert Text; das Suchfeld wird bei jedem Tastendruck neu gezeichnet. */
    const b = bestand();
    b.gedanken = [
      { id: 'g1', titel: 'Fragen an den Steuerberater', text: 'Abschreibung PV\nsiehe [[projekt:p-pv|PV]]', kontext: 'privat', bereich: 'kb-gesundheit', ordnung: 40, stern: true, geaendert: 3000 },
      { id: 'g2', titel: 'Retro Sprint 47', text: 'gut: Pairing', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 20, geaendert: 2000 },
      { id: 'g3', titel: 'Packliste Borkum', text: '[] Zahnbürste\n[x] Ladekabel', kontext: 'privat', ordnung: 30, geaendert: 1000 },
      { id: 'g4', titel: 'Wochenvorlage', text: '[] a', kontext: 'privat', checkliste: 'vorlage', geaendert: 5000 },
      { id: 'g5', titel: 'Vorlage Notiz', text: 'x', kontext: 'privat', istVorlage: true, geaendert: 5000 },
      { id: 'g6', titel: 'Kompass', text: 'y', kontext: 'privat', kompass: true, geaendert: 5000 }];
    const sb = mitBestand(b);
    sb.S.innerWidth = 2560; sb.S.innerHeight = 1400; sb.S.zeichne();
    let h = inhalt(sb);
    pruefe(sb.S.blockNotizen().map(g => g.id).join(',') === 'g1,g2,g3', 'nur freie Notizen (ohne Checklisten, Vorlagen, Kompass), neueste zuerst');
    pruefe(/schubladeAuf\('notiz'\)[^>]*><span class="lkarte"[^>]*><b>Notizblock<\/b><small>3 · /.test(h), 'Schreibtisch: Schublade „Notizblock“ mit Zahl (seit 0.25.0)');
    sb.S.schubladeAuf('notiz');
    pruefe(/<div class="lnotiz"><button type="button" onclick="schubladeNotiz\('g1'\)"><span>Fragen an den Steuerberater<\/span>/.test(inhalt(sb)), '… herausgezogen: die Notizen, die zuletzt geänderte oben');
    sb.S.schubladeZu();
    sb.S.filterSetzen('beruf');
    pruefe(sb.S.blockNotizen().map(g => g.id).join(',') === 'g2', 'Filter Beruf: nur berufliche');
    (sb.S.mp.filter = 'alle', sb.S.zeichne()); sb.S.katSetzen('kb-gesundheit');
    pruefe(sb.S.blockNotizen().map(g => g.id).join(',') === 'g1', 'Kategorie Gesundheit: nur diese');
    sb.S.katSetzen('');
    sb.S.blockOeffnen('');
    h = inhalt(sb);
    pruefe(/<div class="tisch offen"[^>]*><div class="tischlinks"><div class="notizblock">/.test(h) && /class="e an" onclick="blockWahl\('g1'\)"/.test(h), 'aufgeschlagen wie eine Mappe — die neueste gewählt');
    pruefe(/<h3 class="ntitel"[^>]*>Fragen an den Steuerberater<\/h3>/.test(h) && /<span class="vw" onclick="event\.stopPropagation\(\);mappeOeffnen\('p-pv'\)">◎ PV<\/span>/.test(h) && /auch in CLIE \(Memo Pad\)/.test(h), 'rechts die Seite, Verweise lesbar');
    sb.S.blockWahl('g3');
    pruefe(/<h3 class="ntitel"[^>]*>Packliste Borkum<\/h3>/.test(inhalt(sb)), 'Tipp links wählt die Notiz');
    const vorher = inhalt(sb);
    sb.S.blockSuchen('pairing');
    pruefe(/blockWahl\('g2'\)/.test(sb.el('blockListe').innerHTML) && !/blockWahl\('g1'\)/.test(sb.el('blockListe').innerHTML) && inhalt(sb) === vorher, 'Suche in Titel und Text — nur die Liste wird neu gefüllt');
    sb.S.blockSuchen('');
    /* Bearbeiten */
    sb.S.schreibenAn('notiz', 'g1');
    pruefe(/<input id="nTitel"[^>]*value="Fragen an den Steuerberater"/.test(inhalt(sb)) && /<select onchange="edSpeichern\(\)" id="nBereich">/.test(inhalt(sb)) && /\[\[projekt:p-pv\|PV\]\]/.test(sb.el('edDoc').value) && !sb.S.mp.fenster, 'Schreiben auf der Seite: Titel, Bereich, Text (als MD mit Rohtext)');
    sb.el('nTitel').value = 'Fragen an den Steuerberater'; sb.el('nBereich').value = 'kb-gesundheit';
    sb.el('edDoc').value = 'Abschreibung PV\nsiehe [[projekt:p-pv|PV]]\nArbeitszimmer';
    sb.S.schreibenEnde();
    const g1 = sb.S.finde('gedanken', 'g1');
    pruefe(/Arbeitszimmer$/.test(g1.text) && g1.ordnung === 40 && g1.stern === true && g1.bereich === 'kb-gesundheit' && g1.kontext === 'privat' && sb.S.OFFEN['gedanken|g1'], 'gespeichert — ordnung, stern, Bereich bleiben; zum Abgleich vorgemerkt');
    const g3 = sb.S.finde('gedanken', 'g3'); g3.bereich = 'kb-unbekannt';
    sb.el('nBereich').value = undefined; sb.el('nTitel').value = undefined;
    sb.S.blockWahl('g3'); sb.S.schreibenAn('notiz', 'g3'); sb.el('edDoc').value = g3.text + '\n[] Sonnencreme';
    sb.S.schreibenEnde();
    pruefe(g3.bereich === 'kb-unbekannt' && /Sonnencreme$/.test(g3.text), 'ein Bereich, den Mappen nicht kennt, bleibt beim Bearbeiten');
    /* Neu */
    sb.S.notizNeu();
    sb.el('nTitel').value = 'Ideen Garten 2027'; sb.el('nBereich').value = 'kb-haus'; sb.el('edDoc').value = 'Hochbeet';
    sb.S.schreibenEnde();
    const neu = sb.S.liste('gedanken').filter(g => g.titel === 'Ideen Garten 2027')[0];
    pruefe(neu && neu.text === 'Hochbeet' && neu.kontext === 'privat' && neu.bereich === 'kb-haus' && neu.ordnung === 50 && neu.geaendert && sb.S.mp.blockId === neu.id, 'neue Notiz in CLIE-Gestalt (titel, text, kontext, bereich, ordnung) und gleich gewählt');
    /* Löschen */
    sb.S.notizLoeschFrage('g3');
    pruefe(/In CLIE löschen/.test(fenster(sb)) && !/notizLoeschen\('g3'\)/.test(fenster(sb)), 'mit Kästchen-Zeilen: Löschen nur in CLIE');
    sb.S.notizLoeschen('g3');
    pruefe(sb.S.finde('gedanken', 'g3'), '… auch nicht über einen direkten Aufruf');
    sb.S.notizLoeschFrage('g2');
    pruefe(/Notiz löschen\?/.test(fenster(sb)), 'sonst erst Rückfrage');
    sb.S.notizLoeschen('g2');
    pruefe(!sb.S.finde('gedanken', 'g2') && sb.S.STEINE.some(x => x.s === 'gedanken' && x.id === 'g2'), 'gelöscht mit Grabstein — verschwindet auch in CLIE');
    /* In Mappe legen */
    const pv = sb.S.finde('projekte', 'p-pv'); pv.flaeche = 'Angebote vergleichen';
    sb.S.notizMappeFenster(neu.id);
    pruefe(/In welche Mappe\?/.test(fenster(sb)) && /notizInMappe\('[^']+','p-pv'\)/.test(fenster(sb)), 'In Mappe legen: Auswahl der Mappen');
    sb.S.notizInMappe(neu.id, 'p-pv');
    const sn = (sb.S.mappeVon(sb.S.finde('projekte', 'p-pv')).seiten || []).filter(x => x.titel === 'Ideen Garten 2027')[0];
    pruefe(sb.S.finde('projekte', 'p-pv').flaeche === 'Angebote vergleichen' && sn && sn.text === 'Hochbeet' && !sb.S.finde('gedanken', neu.id), 'seit 0.40.0: eigene Notiz in der Mappe (erste Seite unberührt), Notiz aus dem Block');
    sb.S.notizMappeFenster('g3');
    pruefe(/In CLIE verschieben/.test(fenster(sb)), 'mit Kästchen-Zeilen nicht verschieben');
    /* Google Doc für eine Notiz */
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000;
    let notizInhalt = '';
    sb.S.fetch = sb.S.window.fetch = (url, opt) => {
      const m = (opt && opt.method) || 'GET', roh = opt && opt.body ? String(opt.body) : '';
      const body = roh ? JSON.parse(/^--/.test(roh) ? roh.split('\r\n\r\n')[1].split('\r\n--')[0] : roh) : null;
      if (/^--/.test(roh)) { notizInhalt = roh.split('\r\n\r\n')[2]; }
      const a = o => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(o), text: () => Promise.resolve('') });
      if (m === 'GET') { return a({ files: [{ id: 'ORD-MN' }] }); }
      return a({ id: 'DOCN', webViewLink: 'https://docs.google.com/document/d/DOCN/edit', parents: body.parents });
    };
    sb.S.gdocFenster('g1', 'notiz');
    pruefe(/value="Fragen an den Steuerberater"/.test(fenster(sb)) && /am Ende der Notiz/.test(fenster(sb)), 'Google Doc: Titel der Notiz vorbelegt');
    await sb.S.gdocOk('g1', 'notiz');
    pruefe(/\n\[Fragen an den Steuerberater\]\(https:\/\/docs\.google\.com\/document\/d\/DOCN\/edit\)$/.test(sb.S.finde('gedanken', 'g1').text), 'Link ans Ende der Notiz');
    pruefe(/^# Fragen an den Steuerberater\n\nAbschreibung PV/.test(notizInhalt), 'das Doc bekommt den Inhalt der Notiz (seit 0.16.0)');
    /* hochkant */
    sb.S.innerWidth = 820; sb.S.innerHeight = 1180; sb.S.hochSeiteSetzen('mappen'); sb.S.zumRegal();
    pruefe(/class="hoch mappenseite"[\s\S]*class="schrank"[\s\S]*schubladeAuf\('notiz'\)/.test(inhalt(sb)), 'hochkant, Seite „Mappen“: Notizblock als Schublade');
    sb.S.blockOeffnen('');
    pruefe(/^<div class="notizblock">/.test(inhalt(sb)) && /‹ Pult<\/button>/.test(inhalt(sb)), 'hochkant aufgeschlagen über die ganze Seite, zurück zum Pult');
  }

  /* ============================================================ */
  console.log('\n31. Markdown gesetzt lesen, Kästchen abhaken (0.14.0)');
  {
    /* Fehlerart: Mappen zeigt Markdown aus CLIE als Rohtext oder anders als CLIE; HTML im Text
       wird ausgeführt; Betonung greift in Links; Kästchen schalten die falsche Zeile oder
       verändern den übrigen Text; alte Marken ⟦…⟧ oder Skizzen gehen beim Abhaken verloren. */
    const b = bestand();
    const txt = ['## Stand', 'Angebote von **drei Firmen**, ZEO ist __klarer Favorit__ und ~~teuer~~.', '', '## Offen',
      '[] Netzbetreiber anrufen ⟦m1234⟧', '[x] Zählerschrank prüfen', '[-] KfW 442', '  [] eingerückt',
      '- Punkt', '  - Unterpunkt', '1. erstens', '---', '| Firma | kWp |', '|---|---|', '| ZEO | 9,8 |',
      'siehe [[projekt:p-carport|Carport]] und [Datenblatt](https://example.org/a__b__c) <script>x</script>', '!skizze:abcdef12', '# Groß', '### Klein'].join('\n');
    b.projekte.filter(p => p.id === 'p-pv')[0].flaeche = txt;
    b.gedanken = [{ id: 'g1', titel: 'Liste', text: '[] eins\n[] zwei', kontext: 'privat', ordnung: 10, geaendert: 1 }];
    const sb = mitBestand(b);
    sb.S.innerWidth = 820; sb.S.innerHeight = 1180;
    sb.S.mappeOeffnen('p-pv', 'notizen');
    const h = inhalt(sb);
    pruefe(/<div class="mdh2">Stand<\/div>/.test(h) && /<div class="mdh1">Groß<\/div>/.test(h) && /<div class="mdh3">Klein<\/div>/.test(h), 'Überschriften # ## ###');
    pruefe(/<b>drei Firmen<\/b>/.test(h) && /<u>klarer Favorit<\/u>/.test(h) && /<s>teuer<\/s>/.test(h), '**fett**, __unterstrichen__, ~~durchgestrichen~~ wie in CLIE');
    pruefe(/<div class="mdcb"[^>]*><button[^>]*mdHaken\('projekt','p-pv',4\)[^>]*><\/button><span>Netzbetreiber anrufen<\/span>/.test(h) && !/⟦/.test(h), 'Kästchen offen, mit Zeilennummer; alte Marke ⟦…⟧ unsichtbar');
    pruefe(/<div class="mdcb ok"/.test(h) && /<div class="mdcb nein"/.test(h) && /<div class="mdcb" style="margin-left:22px">/.test(h), '[x] erledigt, [-] nicht relevant, Einzug');
    pruefe(/<div class="mdli"[^>]*><span class="mdz">•<\/span><span>Punkt/.test(h) && /<div class="mdli" style="margin-left:22px"><span class="mdz">•<\/span><span>Unterpunkt/.test(h) && /<span class="mdz">1\.<\/span><span>erstens/.test(h), 'Punkte mit Einzug, Nummern');
    pruefe(/<hr class="mdtr">/.test(h) && /<div class="mdtab"><table><tr><th>Firma<\/th><th>kWp<\/th><\/tr><tr><td>ZEO<\/td><td>9,8<\/td><\/tr><\/table>/.test(h), 'Trenner und Tabelle mit Kopf');
    pruefe(/<span class="vw" onclick="event\.stopPropagation\(\);mappeOeffnen\('p-carport'\)">◎ Carport<\/span>/.test(h) && /<a href="https:\/\/example\.org\/a__b__c"[^>]*>Datenblatt<\/a>/.test(h), 'Verweis als Marke, Link ohne Betonung im Ziel');
    pruefe(!/<script>/.test(h) && /&lt;script&gt;/.test(h) && /class="mdskizze"/.test(h), 'HTML wird nicht ausgeführt; Skizze als Hinweis');
    sb.S.mdHaken('projekt', 'p-pv', 4);
    let f = sb.S.finde('projekte', 'p-pv').flaeche.split('\n');
    pruefe(f[4] === '[x] Netzbetreiber anrufen ⟦m1234⟧' && f.length === txt.split('\n').length && sb.S.OFFEN['projekte|p-pv'], 'abhaken: nur diese Zeile, Marke bleibt, vorgemerkt');
    sb.S.mdHaken('projekt', 'p-pv', 6); sb.S.mdHaken('projekt', 'p-pv', 7); sb.S.mdHaken('projekt', 'p-pv', 0);
    f = sb.S.finde('projekte', 'p-pv').flaeche.split('\n');
    pruefe(f[6] === '[] KfW 442' && f[7] === '  [x] eingerückt' && f[0] === '## Stand', '[-] wird wieder offen, Einzug bleibt, Nicht-Kästchen bleibt unberührt');
    sb.S.blockOeffnen('g1');
    pruefe(/mdHaken\('notiz','g1',1\)/.test(inhalt(sb)), 'Notizblock: Kästchen auch dort');
    sb.S.mdHaken('notiz', 'g1', 1);
    pruefe(sb.S.finde('gedanken', 'g1').text === '[] eins\n[x] zwei', '… und schreibt in die Notiz');
    pruefe(sb.S.seiteLesbar('## **Stand** [[projekt:p-pv|PV]]') === 'Stand PV', 'Vorschau ohne Zeichen');
  }

  /* ============================================================ */
  console.log('\n32. Markdown-Editor — das ganze Dokument (seit 0.34.0)');
  {
    /* Fehlerart: der Editor verändert Zeilen, die man nicht angefasst hat (Marken ⟦…⟧, Einzug, Verweise);
       Enter setzt Listen falsch fort oder beendet sie nicht; Knöpfe wirken nur auf eine Zeile statt auf die
       Markierung; „Fertig“ fehlt in der Leiste; ein Abgleich (zeichne) überschreibt Getipptes. */
    const b = bestand();
    const txt = ['## Offen', '[] eins ⟦m1234⟧', '  - eingerückt', '3. drei', '| a | b |', '|---|---|', '| 1 | 2 |', 'siehe [[projekt:p-carport|Carport]]'].join('\n');
    b.projekte.filter(p => p.id === 'p-pv')[0].flaeche = txt;
    const sb = mitBestand(b);
    const S = sb.S, ed = () => sb.el('edDoc');
    const taste = (key, x) => S.edTaste(Object.assign({ key, preventDefault() {} }, x || {}));
    const setze = (v, a, e) => { ed().value = v; ed().selectionStart = a === undefined ? v.length : a; ed().selectionEnd = e === undefined ? ed().selectionStart : e; };
    S.innerWidth = 820; S.innerHeight = 1180;
    S.mappeOeffnen('p-pv', 'notizen');
    pruefe(/✎ Bearbeiten/.test(inhalt(sb)) && !/id="edDoc"/.test(inhalt(sb)), 'Lesen: gesetzt, mit „✎ Bearbeiten“');
    S.schreibenAn('projekt', 'p-pv');
    const h = inhalt(sb);
    pruefe(/<div class="edleiste" id="edLeiste">[\s\S]*class="edfertig"[^>]*onclick="schreibenEnde\(\)">Fertig<\/button><\/div><textarea id="edDoc"/.test(h), 'Bearbeiten: Leiste mit „Fertig“ direkt über dem Feld');
    pruefe(ed().value === txt && !/edKnopf\('roh'\)/.test(h) && !/class="edz/.test(h), 'ein Feld mit dem ganzen Text als Markdown (kein Zeilen-Editor, kein MD-Umschalter)');
    S.fensterAuf('<p>x</p>'); sb.el('fenster').innerHTML += '<!--getippt-->'; S.zeichne();
    pruefe(/<!--getippt-->/.test(fenster(sb)), 'zeichne() im Hintergrund schreibt ein offenes Fenster nicht neu');
    S.fensterZu();
    /* Enter setzt Listen fort */
    let v = '[] eins\nweiter';
    setze(v, 7); taste('Enter');
    pruefe(ed().value === '[] eins\n[] \nweiter', 'Enter in Kästchen-Zeile: neues Kästchen');
    setze('[] eins\n[] \nweiter', 11); taste('Enter');
    pruefe(ed().value === '[] eins\n\nweiter', 'Enter in leerer Kästchen-Zeile: Liste endet');
    setze('3. drei', 7); taste('Enter');
    pruefe(ed().value === '3. drei\n4. ', 'Nummerierung zählt weiter');
    setze('  - eingerückt', 14); taste('Enter');
    pruefe(ed().value === '  - eingerückt\n  - ', 'Einzug bleibt beim Fortsetzen');
    setze('normal', 6); let halt = false; S.edTaste({ key: 'Enter', preventDefault() { halt = true; } });
    pruefe(!halt && ed().value === 'normal', 'normale Zeile: Enter macht der Browser selbst');
    /* Knöpfe auf die Markierung */
    setze('Socken\nHemden\n\nHosen', 0, 19); S.edKnopf('kasten');
    pruefe(ed().value === '[] Socken\n[] Hemden\n\n[] Hosen', '☐ auf alle markierten Zeilen (Leerzeile bleibt leer)');
    setze(ed().value, 0, ed().value.length); S.edKnopf('kasten');
    pruefe(ed().value === 'Socken\nHemden\n\nHosen', '☐ noch einmal: wieder normale Zeilen');
    setze('[] a\n- b\nc', 0, 10); S.edKnopf('zahl');
    pruefe(ed().value === '1. a\n2. b\n3. c', '1. nummeriert die markierten Zeilen durch (andere Zeichen weichen)');
    setze('Titel\nText', 2); S.edKnopf('h');
    pruefe(ed().value === '## Titel\nText', 'H: nur die Zeile mit dem Cursor');
    setze('a\nb', 0, 3); S.edKnopf('ein');
    pruefe(ed().value === '  a\n  b', '⇥ rückt alle markierten Zeilen ein');
    setze(ed().value, 0, ed().value.length); taste('Tab', { shiftKey: true });
    pruefe(ed().value === 'a\nb', 'Umschalt+Tab rückt aus');
    setze('Wort fett', 5, 9); S.edKnopf('fett');
    pruefe(ed().value === 'Wort **fett**', 'B um die Auswahl');
    setze('ab', 1); S.edKnopf('durch');
    pruefe(ed().value === 'a~~~~b', 'S ohne Auswahl: Paar eingesetzt');
    setze('Seite', 0, 5); S.edKnopf('link');
    pruefe(ed().value === '[Seite](https://)', '🔗 macht einen Link');
    setze('vorher\nnachher', 3); S.edKnopf('tabelle');
    pruefe(ed().value === 'vorher\n\n| Spalte 1 | Spalte 2 |\n|---|---|\n|  |  |\n\nnachher', '⊞ fügt nach der Zeile eine Tabelle ein (mit Leerzeile davor)');
    setze('siehe ', 6); S.edKnopf('verweis');
    pruefe(/edVerweis\('p-carport'\)/.test(fenster(sb)), '◎ bietet die Mappen an');
    S.edVerweis('p-carport');
    pruefe(ed().value === 'siehe [[projekt:p-carport|Carport & Pflaster]]' && !S.mp.fenster, '… und fügt [[projekt:id|Name]] an der Cursorstelle ein');
    /* Speichern */
    setze(txt + '\nNeue Zeile');
    S.edGetippt();
    pruefe(/speichert/.test(sb.el('edStand').textContent), 'beim Tippen: „speichert …“');
    S.zeichne();
    pruefe(S.SCHREIBT && S.edText() === txt + '\nNeue Zeile', 'ein Abgleich (zeichne) verliert nichts');
    S.schreibenEnde();
    const f = S.finde('projekte', 'p-pv').flaeche;
    pruefe(f === txt + '\nNeue Zeile' && S.OFFEN['projekte|p-pv'] && !S.SCHREIBT, 'Fertig: gespeichert, Marken/Einzug/Tabelle/Verweise unverändert');
    S.blockOeffnen('');
    const vorAnzahl = S.liste('gedanken').length;
    S.notizNeu();
    pruefe(/<input id="nTitel"/.test(inhalt(sb)) && S.edText() === '' && S.liste('gedanken').length === vorAnzahl + 1, '„+ Neu“: leere Notiz, gleich zum Schreiben offen');
    S.schreibenEnde();
    pruefe(S.liste('gedanken').length === vorAnzahl && !S.SCHREIBT, 'leer geblieben: verschwindet beim Beenden wieder');
  }

  /* ============================================================ */
  console.log('\n33. Spiegel als Google Doc in Drive (0.16.0)');
  {
    /* Fehlerart: der Spiegel legt Docs doppelt an (jeder Abgleich, zweites Gerät), schreibt
       unveränderte Docs immer wieder, vergisst Änderungen aus CLIE, lässt Docs gelöschter Notizen
       liegen, zieht bei geändertem Bereich nicht um, verändert die Notiz selbst, oder CLIE-Zeichen
       kommen falsch im Doc an (Kästchen, Verweise, Marken, Zeilenumbrüche). */
    const b = bestand();
    b.gedanken = [
      { id: 'g1', titel: 'Steuer', text: '## Fragen\n[] Belege ⟦m1234⟧\n[x] Spenden\n[-] KfW\nZeile eins\nZeile zwei\n• Punkt\nsiehe [[projekt:p-pv|PV]]\n| a | b |\n|---|---|\n| 1 | 2 |', kontext: 'privat', bereich: 'kb-haus', ordnung: 10, geaendert: 1 },
      { id: 'g2', titel: 'Retro', text: 'gut', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 20, geaendert: 1 },
      { id: 'g3', titel: 'Vorlage', text: 'x', checkliste: 'vorlage', geaendert: 1 }];
    b.projekte.filter(p => p.id === 'p-pv')[0].flaeche = 'Angebote vergleichen';
    const sb = mitBestand(b), S = sb.S;
    const vorText = S.finde('gedanken', 'g1').text;
    /* kleines Drive zum Nachspielen */
    const D = { f: {}, n: 0, anfragen: [] };
    const teile = roh => { const t = roh.split('\r\n\r\n'); return { meta: JSON.parse(t[1].split('\r\n--')[0]), md: t[2].split('\r\n--')[0] }; };
    S.fetch = S.window.fetch = (url, opt) => {
      const m = (opt && opt.method) || 'GET', u = decodeURIComponent(url), roh = opt && opt.body ? String(opt.body) : '';
      D.anfragen.push(m + ' ' + u.replace(/\?.*$/, ''));
      const a = (st, o) => Promise.resolve({ ok: st < 300, status: st, json: () => Promise.resolve(o), text: () => Promise.resolve(JSON.stringify(o)) });
      const neu = (meta, md) => { const id = 'F' + (++D.n); D.f[id] = Object.assign({ id, trashed: false, parents: meta.parents || ['root'] }, meta, md !== undefined ? { md } : {}); return D.f[id]; };
      if (m === 'GET') {
        const q = (u.match(/q=([^&]+)/) || [])[1] || '';
        const alle = Object.values(D.f).filter(f => !f.trashed);
        let l = [];
        const ap = q.match(/value='([^']+)'/); const nm = q.match(/name='((?:[^'\\]|\\.)+)'/); const par = q.match(/'([^']+)' in parents/);
        if (/appProperties/.test(q)) { l = alle.filter(f => f.appProperties && f.appProperties.mappenQuelle === ap[1]); }
        else if (nm) { l = alle.filter(f => f.name === nm[1].replace(/\\'/g, "'") && f.mimeType === 'application/vnd.google-apps.folder' && (!par || f.parents.indexOf(par[1]) >= 0)); }
        return a(200, { files: l.map(f => ({ id: f.id, parents: f.parents })) });
      }
      if (m === 'POST' && /upload/.test(u)) { const t = teile(roh); return a(200, neu(t.meta, t.md)); }
      if (m === 'POST') { return a(200, neu(JSON.parse(roh))); }
      if (m === 'PATCH' && /upload/.test(u)) {
        const id = u.match(/files\/([^?]+)/)[1], f = D.f[id];
        if (!f) { return a(404, {}); }
        const t = teile(roh); f.name = t.meta.name; f.md = t.md;
        if (f.trashed) { return a(200, { id, trashed: true }); }   /* wie Drive: auch im Papierkorb änderbar */
        const ad = u.match(/addParents=([^&]+)/), rm = u.match(/removeParents=([^&]+)/);
        if (ad) { f.parents = f.parents.filter(x => x !== rm[1]).concat([ad[1]]); }
        return a(200, { id });
      }
      if (m === 'PATCH') { const id = u.match(/files\/([^?]+)/)[1]; if (!D.f[id]) { return a(404, {}); } Object.assign(D.f[id], JSON.parse(roh)); return a(200, { id }); }
      return a(404, {});
    };
    await S.spiegelPruefen();
    pruefe(!D.anfragen.length, 'ohne Anmeldung: nichts');
    S.sync.token = 't'; S.sync.ablauf = Date.now() + 3600000;
    await S.spiegelPruefen();
    const docs = () => Object.values(D.f).filter(f => f.mimeType === 'application/vnd.google-apps.document' && !f.trashed);
    const ordner = n => Object.values(D.f).filter(f => f.mimeType === 'application/vnd.google-apps.folder' && f.name === n)[0];
    const docVon = k => docs().filter(f => f.appProperties && f.appProperties.mappenQuelle === k)[0];
    pruefe(docs().length === 3 && !docVon('notiz|g3'), 'drei Docs: zwei freie Notizen, eine Projektseite — keine Vorlage');
    pruefe(ordner('Mappen-Notizen') && docVon('notiz|g1').parents[0] === ordner('Haus & Projekte').id && docVon('notiz|g2').parents[0] === ordner('Arbeit').id && docVon('projekt|p-pv').parents[0] === ordner('Projekte').id, 'Ordner: Mappen-Notizen / Lebensbereich bzw. Projekte');
    pruefe(ordner('Haus & Projekte').parents[0] === ordner('Mappen-Notizen').id && docVon('projekt|p-pv').name === 'PV, Speicher, Wallbox — Notizen', 'Unterordner in Mappen-Notizen, Name des Projekt-Docs');
    const md = docVon('notiz|g1').md;
    pruefe(/^# Steuer\n\n\*Spiegel aus Mappen/.test(md) && /\n### Fragen\n/.test(md), 'Titel als #, Hinweis, ## wird ### (unter dem Titel)');
    pruefe(/\n- \[ \] Belege\n- \[x\] Spenden\n- \[x\] ~~KfW~~\n/.test(md) && !/⟦/.test(md), 'Kästchen als Aufgabenliste, [-] durchgestrichen, Marke weg');
    pruefe(/\nZeile eins  \nZeile zwei  \n/.test(md) && /\n- Punkt\n/.test(md) && /siehe PV/.test(md) && /\n\n\| a \| b \|\n\|---\|---\|\n\| 1 \| 2 \|\n$/.test(md), 'Zeilen bleiben Zeilen, • wird -, Verweis als Name, Tabelle mit Leerzeile davor');
    pruefe(S.finde('gedanken', 'g1').text === vorText && S.spiegelDoc('notiz', 'g1').doc === docVon('notiz|g1').id && S.OFFEN['mappen|mp-spiegel'], 'die Notiz bleibt unverändert; Zuordnung in mp-spiegel (beide Geräte)');
    S.blockOeffnen('g1');
    pruefe(new RegExp('<a href="https://docs\\.google\\.com/document/d/' + docVon('notiz|g1').id + '/edit"[^>]*>Google Doc ›</a>').test(inhalt(sb)), 'Notizblock: Link „Google Doc ›“');
    let zahl = D.anfragen.length;
    await S.spiegelPruefen();
    pruefe(D.anfragen.length === zahl, 'nichts geändert: keine Anfrage');
    /* Änderung (auch aus CLIE per Abgleich) */
    S.finde('gedanken', 'g2').text = 'gut\nschlecht';
    await S.spiegelPruefen();
    pruefe(docs().length === 3 && /schlecht/.test(docVon('notiz|g2').md) && D.anfragen.slice(zahl).filter(x => /^POST/.test(x)).length === 0, 'geänderte Notiz: dasselbe Doc wird überschrieben, nichts neu angelegt');
    zahl = D.anfragen.length; await S.spiegelPruefen();
    pruefe(D.anfragen.length === zahl && !S.SP.fehler, '… und danach gilt es als aktuell (kein erneutes Schreiben)');
    /* Bereich gewechselt → Umzug */
    S.finde('gedanken', 'g2').bereich = 'kb-gesundheit';
    await S.spiegelPruefen();
    pruefe(docVon('notiz|g2').parents.length === 1 && docVon('notiz|g2').parents[0] === ordner('Gesundheit').id, 'anderer Lebensbereich: das Doc zieht um');
    /* Zweites Gerät ohne Zuordnung findet das Doc über appProperties */
    const s2 = S.mappeSatz('mp-spiegel'); delete s2.docs['notiz|g1']; S.finde('gedanken', 'g1').titel = 'Steuer 2026';
    await S.spiegelPruefen();
    pruefe(docs().length === 3 && docVon('notiz|g1').name === 'Steuer 2026' && S.spiegelDoc('notiz', 'g1').doc === docVon('notiz|g1').id, 'ohne Zuordnung (anderes Gerät): vorhandenes Doc gefunden, nicht doppelt');
    /* Doc im Papierkorb → neu */
    const alt1 = docVon('notiz|g1').id; D.f[alt1].trashed = true; S.finde('gedanken', 'g1').text += '\nneu';
    await S.spiegelPruefen();
    pruefe(docVon('notiz|g1') && docVon('notiz|g1').id !== alt1, 'Doc wurde in Drive gelöscht: wird neu angelegt');
    /* Notiz gelöscht → Doc in den Papierkorb */
    S.notizLoeschen('g2');
    await S.spiegelPruefen();
    pruefe(!docVon('notiz|g2') && !S.spiegelDoc('notiz', 'g2'), 'Notiz gelöscht: Doc in den Papierkorb, Zuordnung weg');
    /* Projektseite */
    S.mdHaken('projekt', 'p-pv', 0);
    S.finde('projekte', 'p-pv').flaeche = '[] Angebote vergleichen';
    await S.spiegelPruefen();
    pruefe(/- \[ \] Angebote vergleichen/.test(docVon('projekt|p-pv').md), 'Projektseite geändert: Doc folgt');
    pruefe(/spiegelPruefen\(\);\n(    if \(was === 'geschrieben'\) \{ pdaMelden[^\n]*\n)?    return true;/.test(SKRIPT), 'läuft nach jedem Abgleich (fängt auch Änderungen aus CLIE)');
  }

  /* ============================================================ */
  console.log('\n34. Schreiben direkt auf der Seite, ohne Dialog (0.17.0)');
  {
    /* Fehlerart: Bearbeiten nur über einen Dialog; ein Abgleich (zeichne) wirft das Getippte weg oder
       beendet das Schreiben; Wechsel zu einer anderen Notiz verliert ungespeicherten Text oder Titel;
       Getipptes landet in der falschen Notiz; Abhaken während des Schreibens geht am Editor vorbei;
       archivierte Projekte lassen sich beschreiben; leere neue Notizen bleiben liegen. */
    const b = bestand();
    b.gedanken = [
      { id: 'g1', titel: 'Steuer', text: 'Belege\n[] Spenden\nEnde', kontext: 'privat', ordnung: 10, geaendert: 2 },
      { id: 'g2', titel: 'Retro', text: 'gut', kontext: 'privat', ordnung: 20, geaendert: 1 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 2560; S.innerHeight = 1400;
    S.blockOeffnen('g1');
    let h = inhalt(sb);
    pruefe(!/Bearbeiten …/.test(h) && /<h3 class="ntitel" onclick="schreibenAn\('notiz','g1',-2\)">Steuer<\/h3>/.test(h) && /✎ Bearbeiten/.test(h) && /ondblclick="schreibenAn\('notiz','g1'\)"/.test(h), 'lesen: Titel antippbar, „✎ Bearbeiten“ und Doppeltipp öffnen den Editor');
    pruefe(/onclick="event\.stopPropagation\(\);mdHaken\('notiz','g1',1\)"/.test(h), 'Kästchen hakt nur ab (öffnet nicht das Schreiben)');
    S.schreibenAn('notiz', 'g1');
    h = inhalt(sb);
    pruefe(/data-k="notiz\|g1" data-modus="schreiben"/.test(h) && /<textarea id="edDoc"[^>]*>Belege\n\[\] Spenden\nEnde<\/textarea>/.test(h) && /<input id="nTitel"/.test(h) && /id="edLeiste"/.test(h) && /onclick="schreibenEnde\(\)">Fertig</.test(h) && !S.mp.fenster, 'schreiben: ganzer Text, Titel, Leiste mit „Fertig“ — kein Dialog');
    sb.el('edDoc').value = 'Belege\n[] Spenden\nEnde und mehr';
    S.zeichne();
    pruefe(S.SCHREIBT && S.edText() === 'Belege\n[] Spenden\nEnde und mehr', 'zeichne() (Abgleich) beendet nichts und verliert nichts');
    pruefe(S.finde('gedanken', 'g1').text === 'Belege\n[] Spenden\nEnde', '… gespeichert wird erst kurz danach');
    S.edSpeichern();
    pruefe(S.finde('gedanken', 'g1').text === 'Belege\n[] Spenden\nEnde und mehr' && S.OFFEN['gedanken|g1'] && sb.el('edStand').textContent === '✓ gespeichert', 'speichert von selbst, Anzeige „✓ gespeichert“');
    sb.el('edDoc').value = 'Belege 2026\n[] Spenden\nEnde'; sb.el('nTitel').value = 'Steuer 2026';
    S.blockWahl('g2');
    const g1 = S.finde('gedanken', 'g1');
    pruefe(!S.SCHREIBT && g1.text.split('\n')[0] === 'Belege 2026' && g1.titel === 'Steuer 2026' && S.finde('gedanken', 'g2').text === 'gut', 'andere Notiz gewählt: Text und Titel gespeichert, Schreiben beendet, nichts in die andere');
    S.schreibenAn('notiz', 'g2');
    S.edTaste({ key: 'Escape', preventDefault() {} });
    pruefe(!S.SCHREIBT && !/data-modus="schreiben"/.test(inhalt(sb)), 'Esc beendet das Schreiben');
    S.schreibenAn('notiz', 'g2', -2);
    S.titelTaste({ key: 'Enter', preventDefault() {} });
    pruefe(S.SCHREIBT && S.SCHREIBT.id === 'g2', 'Enter im Titel springt in den Text');
    S.schreibenEnde();
    /* Projekte */
    S.innerWidth = 820; S.innerHeight = 1180;
    S.mappeOeffnen('p-pv', 'notizen');
    pruefe(/schreibenAn\('projekt','p-pv'\)/.test(inhalt(sb)) && !/Bearbeiten …<\/button><button[^>]*gdocFenster/.test(inhalt(sb)), 'Notizblatt der Mappe: „✎ Bearbeiten“ statt Dialog');
    S.schreibenAn('projekt', 'p-pv');
    S.reiterWahl('aufgaben');
    pruefe(!S.SCHREIBT, 'anderes Trennblatt: Schreiben endet');
    const arch = S.liste('projekte').filter(p => S.istArchiviert(p))[0];
    if (arch) { arch.flaeche = 'Alt'; S.mappeOeffnen(arch.id, 'notizen'); }
    pruefe(!arch || (!/schreibenAn\('projekt'/.test(inhalt(sb)) && /Alt/.test(inhalt(sb))), 'archiviertes Projekt: nur lesen');
    pruefe(!/function notizFenster|function seiteBearbeiten|function notizOk|function seiteOk/.test(SKRIPT), 'die alten Dialoge sind entfernt');
  }

  /* ============================================================ */
  console.log('\n35. Notizen kopieren (0.18.0)');
  {
    /* Fehlerart: die Kopie teilt die Kennung mit dem Original (Abgleich überschreibt eins); Felder
       aus CLIE fehlen; Getipptes, das noch nicht gespeichert war, fehlt in der Kopie; die
       Zwischenablage bekommt Rohzeichen statt Text; ohne Zugriff auf die Zwischenablage passiert nichts. */
    const b = bestand();
    b.gedanken = [{ id: 'g1', titel: 'Steuer', text: '## Fragen\n[] Belege ⟦m1234⟧\n[x] Spenden\n- **wichtig** [[projekt:p-pv|PV]] [Formular](https://example.org/f)', kontext: 'privat', bereich: 'kb-haus', stern: true, ordnung: 10, geaendert: 2 }];
    b.projekte.filter(p => p.id === 'p-pv')[0].flaeche = '[] Angebote';
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 2560; S.innerHeight = 1400;
    S.blockOeffnen('g1');
    pruefe(/onclick="kopierenFenster\('notiz','g1'\)">Kopieren …<\/button>/.test(inhalt(sb)), 'Notizblock: „Kopieren …“');
    S.schreibenAn('notiz', 'g1'); sb.el('edDoc').value = sb.el('edDoc').value.replace('## Fragen', '## Fragen 2026'); sb.el('nBereich').value = 'kb-haus'; sb.el('nTitel').value = 'Steuer';
    S.kopierenFenster('notiz', 'g1');
    pruefe(/Als neue Notiz/.test(fenster(sb)) && /Zwischenablage \(Markdown\)/.test(fenster(sb)) && /Zwischenablage \(reiner Text\)/.test(fenster(sb)), 'Auswahl: neue Notiz, Markdown, reiner Text');
    S.notizKopieren('g1');
    const k = S.liste('gedanken').filter(g => g.id !== 'g1')[0], o = S.finde('gedanken', 'g1');
    pruefe(k && k.titel === 'Steuer (Kopie)' && k.text === o.text && /^## Fragen 2026/.test(k.text) && k.bereich === 'kb-haus' && k.stern === true && k.ordnung === 20 && S.OFFEN['gedanken|' + k.id] && S.mp.blockId === k.id, 'Duplikat: eigene Kennung, alle Felder, mit dem gerade Getippten, gleich gewählt');
    let ab = '';
    S.navigator.clipboard = { writeText: t => { ab = t; return Promise.resolve(); } };
    await S.zwischenablage('notiz', 'g1', 'md');
    pruefe(ab === '# Steuer\n\n' + o.text && /kopiert/.test(sb.el('meldung').textContent), 'Markdown: Titel als #, Text unverändert');
    await S.zwischenablage('notiz', 'g1', 'text');
    pruefe(ab === 'Steuer\n\nFragen 2026\n☐ Belege\n☑ Spenden\n• wichtig PV Formular (https://example.org/f)', 'reiner Text: ohne Zeichen, Kästchen ☐/☑, Verweis als Name, Link in Klammern');
    S.navigator.clipboard = undefined;
    await S.zwischenablage('notiz', 'g1', 'md');
    pruefe(/<textarea id="fKopie" readonly[^>]*># Steuer/.test(fenster(sb)), 'ohne Zwischenablage: Text markiert im Fenster');
    S.fensterZu();
    S.innerWidth = 820; S.innerHeight = 1180;
    S.mappeOeffnen('p-pv', 'notizen');
    pruefe(/onclick="kopierenFenster\('projekt','p-pv'\)">Kopieren …/.test(inhalt(sb)), 'Notizblatt der Mappe: „Kopieren …“');
    S.kopierenFenster('projekt', 'p-pv');
    pruefe(/Als freie Notiz in den Notizblock/.test(fenster(sb)) && !/Als neue Notiz/.test(fenster(sb)), 'Projektseite: als freie Notiz statt Duplikat');
    S.seiteAlsNotiz('p-pv');
    const n = S.liste('gedanken').filter(g => /— Notizen$/.test(g.titel))[0];
    pruefe(n && n.titel === 'PV, Speicher, Wallbox — Notizen' && n.text === '[] Angebote' && n.bereich === 'kb-haus' && S.finde('projekte', 'p-pv').flaeche === '[] Angebote', 'Kopie im Notizblock mit Bereich der Mappe; die Seite bleibt');
  }

  /* ============================================================ */
  console.log('\n36. Einfügen mehrerer Zeilen (0.18.1)');
  {
    /* Fehlerart: eingefügter Text mit Zeilenumbrüchen (aus der Zwischenablage) wird zu einer
       einzigen Zeile zusammengezogen — beginnt er mit #, wird die ganze Notiz eine Überschrift. */
    const b = bestand();
    b.gedanken = [{ id: 'g1', titel: 'Packliste', text: 'Davor\nDanach', kontext: 'privat', ordnung: 10, geaendert: 2 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 2560; S.innerHeight = 1400;
    S.blockOeffnen('g1');
    S.schreibenAn('notiz', 'g1');
    const ein = sb.el('edDoc');
    /* seit 0.34.0 ein Feld für alles: Eingefügtes bleibt, wie es ist — auch \r\n wird zu \n */
    ein.value = 'Davor\n# Packliste\n\n1. Alltagskleidung\n[] Unterhosen\r\n[] SockenDanach';
    S.edGetippt();
    pruefe(S.edText() === 'Davor\n# Packliste\n\n1. Alltagskleidung\n[] Unterhosen\n[] SockenDanach', 'eingefügt: jede Zeile bleibt eine Zeile (auch \\r\\n)');
    ein.value = 'Davor\n# Packliste\n\n1. Alltagskleidung\n[] Unterhosen\n[] Socken\n[] Schal';
    S.schreibenEnde();
    pruefe(S.finde('gedanken', 'g1').text === 'Davor\n# Packliste\n\n1. Alltagskleidung\n[] Unterhosen\n[] Socken\n[] Schal', 'auch beim Beenden ohne Eingabe-Ereignis: Zeilen bleiben Zeilen');
  }

  /* ============================================================ */
  console.log('\n37. Von Claude übernehmen (0.19.0)');
  {
    /* Fehlerart: ein Paket aus dem Chat legt Mappen/Aufgaben/Notizen doppelt an, überschreibt
       Vorhandenes (Zielzustand, Ende, Notizen), legt Sätze in fremder Gestalt an (CLIE kennt sie nicht),
       ignoriert die Vorschau (abgewählte Posten), bricht bei kaputtem Paket ohne Hinweis ab oder
       übernimmt Bereiche, die es nicht gibt. */
    const b = bestand();
    b.projekte.filter(p => p.id === 'p-pv')[0].flaeche = 'Angebote vergleichen';
    b.projekte.filter(p => p.id === 'p-carport')[0].ende = '2026-12-31';
    b.mappen = (b.mappen || []).filter(m => m.id !== 'mp-p-carport').concat([{ id: 'mp-p-carport', art: 'projekt', projektId: 'p-carport', zielzustand: 'Carport steht' }]);
    b.aufgaben.push({ id: 'pv1', titel: 'Netzbetreiber anrufen', projektId: 'p-pv', status: 'offen', planung: 'backlog', geaendert: 1 });
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 2560; S.innerHeight = 1400; S.zeichne();
    pruefe(/onclick="importFenster\(\)">⇩ Von Claude<\/button>/.test(sb.el('leiste').innerHTML), 'Leiste: „⇩ Von Claude“');
    const paket = { mappen: 1,
      projekte: [{ name: 'Hochbeete Garten 2027', bereich: 'haus & projekte', zielzustand: 'Zwei Hochbeete bepflanzt', ende: '2027-05-31', imPlan: true,
        meilensteine: [{ titel: 'Material bestellt', datum: '2027-03-15' }],
        aufgaben: [{ titel: 'Maße nehmen', datum: '2026-12-12', uhrzeit: '10:00' }, { titel: 'Angebote Holz', frist: '2027-01-31' }, { titel: 'Gießen', wiederholung: { takt: 'woche', tage: ['Mo', 'Do'] } }],
        notizen: '## Ideen\n[] Kräuterecke' },
        { name: 'Carport & Pflaster', zielzustand: 'anders', ende: '2027-06-30', aufgaben: [{ titel: 'Pflastersteine aussuchen' }] }],
      ergaenzen: [{ mappe: 'PV, Speicher, Wallbox', zielzustand: 'überschreibt nicht', ende: '2027-09-30', aufgaben: [{ titel: 'Netzbetreiber anrufen' }, { titel: 'Wallbox-Förderung prüfen', datum: '2026-12-15' }], notizen: '## Neu\nSpeicher 10 kWh' },
                  { mappe: 'Gibt es nicht' }],
      notizen: [{ titel: 'Pflanzplan', bereich: 'Gesundheit', text: '- Tomaten\n- Basilikum' }, { titel: 'Ohne', bereich: 'Quatsch', text: 'x' }],
      aufgaben: [{ titel: 'Erde bestellen', bereich: 'Haus & Projekte', datum: '2026-12-20' }, { titel: 'In Mappe', mappe: 'Carport & Pflaster' }, { titel: 'Falsche Mappe', mappe: 'Nirgends' }] };
    S.importFenster('Hier ist das Paket:\n```mappen\n' + JSON.stringify(paket, null, 2) + '\n```\nViel Spaß');
    pruefe(/<textarea id="fImport"/.test(fenster(sb)), 'Fenster zum Einfügen');
    sb.el('fImport').value = 'Hier ist das Paket:\n```mappen\n' + JSON.stringify(paket, null, 2) + '\n```\nViel Spaß';
    S.importPruefen();
    let f = fenster(sb);
    pruefe(/Neue Mappen<\/div><button type="button" class="impz an" onclick="importUm\(0\)"><i>✓<\/i><span><b>Hochbeete Garten 2027<\/b><span class="imptag neu">neu<\/span><small>Haus &amp; Projekte · Ende 31\.05\.2027 · Zielzustand · im 12-Monats-Plan · 1 Meilenstein · 3 Aufgaben · Notizen \(2 Zeilen\)/.test(f), 'Vorschau: neue Mappe mit allem, was dazukommt');
    pruefe(/Die Mappe „Carport &amp; Pflaster“ gibt es schon/.test(f) && /„Gibt es nicht“ gibt es nicht/.test(f) && /Bereich „Quatsch“ gibt es nicht/.test(f) && /für „Falsche Mappe“ gibt es nicht — die Aufgabe kommt ohne Mappe ins To-Do/.test(f), 'Hinweise: schon da, nicht gefunden, unbekannter Bereich');
    pruefe(/PV, Speicher, Wallbox<\/b><span class="imptag dazu">ergänzen<\/span><small>Zielzustand · Ende 30\.09\.2027 · 1 Aufgabe · Notizen/.test(f), 'Ergänzen: nur, was fehlt (Netzbetreiber ist schon offen)');
    const iNotiz2 = S.IMP.posten.findIndex(q => q.art === 'notiz' && q.x.titel === 'Ohne');
    S.importUm(iNotiz2);
    pruefe(new RegExp('class="impz" onclick="importUm\\(' + iNotiz2 + '\\)"').test(fenster(sb)) && /Übernehmen \(7\)/.test(fenster(sb)), 'abwählen in der Vorschau');
    const vorher = { p: S.liste('projekte').length, a: S.liste('aufgaben').length, g: S.liste('gedanken').length };
    S.importUebernehmen();
    const hb = S.liste('projekte').filter(p => p.name === 'Hochbeete Garten 2027')[0];
    pruefe(hb && hb.bereich === 'kb-haus' && hb.kontext === 'privat' && hb.status === 'laufend' && hb.start === isoHeute() && hb.ende === '2027-05-31' && Array.isArray(hb.zielzustaende) && hb.flaeche === '## Ideen\n[] Kräuterecke' && hb.meilensteine.length === 1 && hb.meilensteine[0].datum === '2027-03-15' && S.OFFEN['projekte|' + hb.id], 'neue Mappe in CLIE-Gestalt mit Meilenstein und Notizen');
    const hm = S.mappeSatz('mp-' + hb.id);
    pruefe(hm && hm.zielzustand === 'Zwei Hochbeete bepflanzt' && hm.imPlan === true, 'Zielzustand und 12-Monats-Plan in der Mappe');
    const an = t => S.liste('aufgaben').filter(a => a.titel === t)[0];
    pruefe(an('Maße nehmen').projektId === hb.id && an('Maße nehmen').planung === '2026-12-12' && an('Maße nehmen').uhrzeit === '10:00' && an('Maße nehmen').art === 'haupt' && an('Maße nehmen').bereich === 'kb-haus' && 'zuletztErledigt' in an('Maße nehmen'), 'Aufgabe mit Datum und Uhrzeit, Gestalt wie CLIE');
    const fu = S.liste('followups').filter(x => x.aufgabeId === an('Angebote Holz').id)[0];
    pruefe(an('Angebote Holz').planung === '2027-01-31' && !fu, 'Frist wird „Geplant am“ — keine Deadline mehr (0.52.0)');
    pruefe(an('Gießen').wiederholung && an('Gießen').wiederholung.takt === 'woche' && an('Gießen').wiederholung.tage.join() === '1,4' && an('Gießen').planung === 'backlog' && an('Gießen').ab === isoHeute(), 'Routine (Mo, Do)');
    const pv = S.finde('projekte', 'p-pv');
    pruefe(S.liste('aufgaben').filter(a => a.titel === 'Netzbetreiber anrufen').length === 1 && an('Wallbox-Förderung prüfen').projektId === 'p-pv', 'Ergänzen: vorhandene Aufgabe nicht doppelt, neue dazu');
    pruefe(pv.flaeche === 'Angebote vergleichen\n\n## Neu\nSpeicher 10 kWh' && pv.ende === '2027-09-30', 'Notizen angehängt; Ende gesetzt, weil es leer war');
    pruefe(S.mappeSatz('mp-p-carport').zielzustand === 'Carport steht' && S.finde('projekte', 'p-carport').ende === '2026-12-31', 'Zielzustand und Ende werden nie überschrieben');
    pruefe(S.liste('projekte').filter(p => p.name === 'Carport & Pflaster').length === 1 && an('Pflastersteine aussuchen').projektId === 'p-carport' && an('In Mappe').projektId === 'p-carport', 'bestehende Mappe über den Namen gefunden — ergänzt, nicht doppelt');
    const pp = S.liste('gedanken').filter(g => g.titel === 'Pflanzplan')[0];
    pruefe(pp && pp.text === '- Tomaten\n- Basilikum' && pp.bereich === 'kb-gesundheit' && typeof pp.ordnung === 'number' && !S.liste('gedanken').some(g => g.titel === 'Ohne'), 'Notiz in den Notizblock; abgewählte nicht');
    pruefe(an('Erde bestellen').projektId === null && an('Erde bestellen').planung === '2026-12-20' && an('Falsche Mappe').projektId === null, 'Aufgaben ohne Mappe ins To-Do');
    const nach = { p: S.liste('projekte').length, a: S.liste('aufgaben').length };
    pruefe(nach.p === vorher.p + 1 && nach.a === vorher.a + 8, 'genau eine neue Mappe, acht neue Aufgaben');
    /* dasselbe Paket noch einmal */
    S.importFenster(); sb.el('fImport').value = JSON.stringify(paket);
    S.importPruefen();
    pruefe(/schon übernommen/.test(fenster(sb)), 'zweites Mal: Hinweis „schon übernommen“');
    S.importUebernehmen();
    pruefe(S.liste('projekte').length === nach.p && S.liste('aufgaben').length === nach.a && S.liste('gedanken').filter(g => g.titel === 'Pflanzplan').length === 1 && S.finde('projekte', 'p-pv').flaeche.split('## Neu').length === 2, '… und legt nichts doppelt an');
    /* kaputt */
    S.importFenster(); sb.el('fImport').value = '```mappen\n{ "mappen": 1, "projekte": [ }\n```';
    S.importPruefen();
    pruefe(/kein gültiges JSON/.test(fenster(sb)) && /<textarea id="fImport"/.test(fenster(sb)), 'kaputtes Paket: verständlicher Hinweis, Text bleibt zum Korrigieren');
    sb.el('fImport').value = '{ "projekte": [] }'; S.importPruefen();
    pruefe(/kein Mappen-Paket/.test(fenster(sb)), 'ohne "mappen": 1 — kein Paket');
    S.fensterZu();
  }

  /* ============================================================ */
  console.log('\n38. Tabellen und Zeilen löschen im Editor; Aufgabe in archivierter Mappe (0.19.1)');
  {
    /* Fehlerart: der Editor berechnet bei jedem Abholen neu, welche Zeilen im Eingabefeld stehen —
       wird eine Tabellenzeile zur normalen Zeile (oder umgekehrt), doppelt er den Block oder verschluckt
       Zeilen; leere Zeilen unter einer Tabelle lassen sich nicht löschen; Entf holt die nächste Zeile
       nicht heran; eine neue Tabelle wächst an eine vorhandene an; eine Aufgabe in einer archivierten
       Mappe verliert beim Speichern ihre Mappe. */
    const b = bestand();
    b.gedanken = [{ id: 'g1', titel: 'T', text: 'eins\n| a | b |\n|---|---|\n| 1 | 2 |\nzwei', kontext: 'privat', ordnung: 1, geaendert: 1 }];
    const sb = mitBestand(b), S = sb.S, ein = () => sb.el('edDoc');
    /* seit 0.34.0 ein Feld für das ganze Dokument: Tabellen und Zeilen werden wie im Texteditor bearbeitet */
    S.innerWidth = 2560; S.innerHeight = 1400;
    S.blockOeffnen('g1');
    S.schreibenAn('notiz', 'g1');
    pruefe(ein().value === 'eins\n| a | b |\n|---|---|\n| 1 | 2 |\nzwei', 'Tabelle steht als Text im Feld, nichts doppelt');
    ein().value = 'eins\n| a | b |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\nzwei'; S.edText(); S.edText();
    pruefe(S.edText() === 'eins\n| a | b |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\nzwei', 'neue Tabellenzeile: nichts verschluckt, nichts doppelt (auch bei mehrfachem Abholen)');
    ein().value = '| a | b |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |'; ein().selectionStart = ein().selectionEnd = 12;
    S.edKnopf('tabelle');
    pruefe(S.edText() === '| a | b |\n|---|---|\n\n| Spalte 1 | Spalte 2 |\n|---|---|\n|  |  |\n\n| 1 | 2 |\n| 3 | 4 |' || /\n\n\| Spalte 1/.test(S.edText()), 'neue Tabelle: mit Leerzeile getrennt, nicht angewachsen');
    ein().value = 'eins\n| a | b |\n|---|---|\n| 1 | 2 |\nzwei';
    S.schreibenEnde();
    pruefe(S.finde('gedanken', 'g1').text === 'eins\n| a | b |\n|---|---|\n| 1 | 2 |\nzwei', 'gespeichert ohne doppelte Zeilen');
    pruefe(!/✕ Zeile/.test(SKRIPT) && !/function edGehe|function edZeilenHtml|function edEinheit/.test(SKRIPT), 'der alte Zeilen-Editor ist entfernt');
    /* Aufgabe in einer archivierten Mappe */
    const pa = S.liste('projekte').filter(p => S.istArchiviert(p))[0];
    const pz = pa || (() => { const p = S.finde('projekte', 'p-carport'); p.status = 'abgeschlossen'; return p; })();
    S.liste('aufgaben').push({ id: 'ar1', titel: 'Archiv-Aufgabe', projektId: pz.id, status: 'offen', planung: 'backlog', kontext: 'privat' });
    S.aufgabeFenster('', 'ar1');
    pruefe(new RegExp('<option value="' + pz.id + '" selected>').test(fenster(sb)), 'archivierte Mappe der Aufgabe steht zur Wahl (vorgewählt)');
    sb.el('fTitel').value = 'Archiv-Aufgabe'; sb.el('fProjekt').value = pz.id; sb.el('fDatum').value = '2027-01-10'; sb.el('fZeit').value = ''; sb.el('fBereich').value = '';
    S.aufgabeOk('', 'ar1');
    pruefe(S.finde('aufgaben', 'ar1').projektId === pz.id && S.finde('aufgaben', 'ar1').planung === '2027-01-10' && !S.liste('followups').some(x => x.aufgabeId === 'ar1'), 'gespeichert mit „Geplant am“ — die Mappe bleibt, keine Deadline');
  }

  /* ============================================================ */
  console.log('\n39. iPad hochkant: zwei Seiten „Tag“ und „Mappen“ mit Jahresstrahl (0.20.0/0.21.0)');
  {
    /* Fehlerart: hochkant fehlen Heute, To-Do oder der Plan; der Strahl zeigt Meilensteine außerhalb des
       Plans, ohne Weg zur Mappe oder überdeckt Beschriftungen; Akten, Register oder Ablage sind nicht
       mehr erreichbar; das schmale Telefon verliert sein Pult; quer ändert sich etwas. */
    const b = bestand();
    const h0 = isoHeute();
    b.aufgaben.push({ id: 'q1', titel: 'Heute dran', projektId: 'p-pv', status: 'offen', planung: h0, geaendert: 10 });
    const pv = b.projekte.filter(p => p.id === 'p-pv')[0];
    pv.meilensteine = [{ id: 'ms1', titel: 'Angebote da', datum: '2027-01-15', erreicht: false }, { id: 'ms2', titel: 'Außerhalb', datum: '2028-05-01', erreicht: false },
                       { id: 'ms3', titel: 'Gleich danach', datum: '2027-01-16', erreicht: false }, { id: 'ms4', titel: 'Noch dichter', datum: '2027-01-17', erreicht: false }];
    b.mappen = [{ id: 'mp-plan', art: 'plan', name: '12-Monats-Plan', jahr: '26/27', meilensteine: [{ id: 'r1', titel: 'Review Q2', datum: '2027-03-08', erreicht: false }], geaendert: 1 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 820; S.innerHeight = 1180; S.zeichne();
    const t = inhalt(sb);
    pruefe(/<div class="hoch tagseite"><div class="hmitte" style="height:\d+px"><section class="heute">[\s\S]*<section class="todo">/.test(t) && !/class="strahl"/.test(t) && !/class="hakte"/.test(t), 'Seite „Tag“ (Standard): nur Heute | To-Do, über die ganze Höhe');
    pruefe(/Heute dran/.test(t) && /class="tfuss"/.test(t) && /class="ttabs"/.test(t), 'Heute und To-Do mit allem wie auf dem Schreibtisch');
    pruefe(/class="hseiten"><button type="button" class="an" data-ablage="heute" onclick="hochSeiteSetzen\('tag'\)">Tag<\/button><button type="button" onclick="hochSeiteSetzen\('mappen'\)">Mappen<\/button>/.test(sb.el('leiste').innerHTML), 'Kopfleiste: Umschalter „Tag | Mappen“');
    S.hochSeiteSetzen('mappen');
    const h = inhalt(sb);
    pruefe(/<div class="hoch mappenseite"[^>]*><section class="strahl">[\s\S]*<div class="hmappen"><div class="hakten">[\s\S]*<div class="schrank">[\s\S]*<div class="hunten"><div class="hpin">[\s\S]*class="pinnwand"/.test(h) && !/class="heute"/.test(h), 'Seite „Mappen“: Strahl, Akten, Schrank, Haftzettel — ohne Heute/To-Do');
    pruefe(JSON.parse(S.localStorage.getItem('mappen-pult')).hochSeite === 'mappen' && !Object.keys(S.OFFEN).length, 'die Seite merkt sich das Gerät (nicht in der workbench.json)');
    const svg = (h.match(/<svg[^>]*aria-label="Jahresstrahl[\s\S]*?<\/svg>/) || [''])[0];
    pruefe(/Angebote da/.test(svg) && !/Außerhalb/.test(svg) && /mappeOeffnen\('p-pv'\)/.test(svg), 'Meilensteine im Plan als Punkte, mit Weg zur Mappe — nichts außerhalb');
    pruefe(/<rect[^>]*stroke="#3a3632"/.test(svg) && /mappeOeffnen\('mp-plan'\)/.test(svg), 'Review als Quadrat, öffnet den Plan');
    pruefe(/Du bist hier/.test(svg) && /Monat \d+ von 12/.test(h), '„Du bist hier“ und „Monat n von 12“');
    const lab = [...svg.matchAll(/<text x="([\d.]+)" y="(\d+)" text-anchor="middle"[^>]*>([^<]*)<\/text>/g)].map(x => ({ x: Number(x[1]), y: Number(x[2]), t: x[3] }));
    const ueber = lab.some((a, i) => lab.some((b2, j) => i < j && a.y === b2.y && Math.abs(a.x - b2.x) < 40));
    pruefe(lab.length >= 2 && !ueber, 'Beschriftungen überdecken sich nicht (dichte Termine: nur so viele, wie Platz ist)');
    const fuTag = plus(h0, 3).slice(8, 10) + '\\.' + plus(h0, 3).slice(5, 7) + '\\.';
    pruefe(new RegExp('Als Nächstes: <button[^>]*mappeOeffnen\\(\'p-carport\'\\)[^>]*><b>' + fuTag + '<\\/b> Carport &amp; Pflaster: Montage<').test(h) && !/Montagetermin bestätigen/.test(h), '„Als Nächstes“ mit dem nächsten Termin (seit 0.52.0 der Meilenstein, keine Deadline)');
    pruefe(/<button type="button" class="hakte" data-akte="[^"]+"[^>]*onclick="mappeOeffnen\('/.test(h) && (h.match(/class="hakte"/g) || []).length === 6, 'sechs Akten in A4 (drei angeheftete, drei zuletzt genutzte), Ziel für Haftzettel');
    S.mappeOeffnen('p-pv');
    pruefe(/class="ordner"/.test(inhalt(sb)) && !/class="hoch/.test(inhalt(sb)) && /‹ Mappen<\/button>/.test(sb.el('leiste').innerHTML), 'Mappe aufgeschlagen: über die ganze Seite, zurück „‹ Mappen“');
    S.zumRegal();
    pruefe(/class="hoch mappenseite"/.test(inhalt(sb)) && /‹ Mappen/.test(sb.el('leiste').innerHTML) === false, 'zurück: wieder auf der Seite „Mappen“');
    /* Wischen */
    const ev = (x, y, ziel) => ({ clientX: x, clientY: y, isPrimary: true, target: ziel || { closest: () => null } });
    S.wischStart(ev(600, 500)); S.wischEnde(ev(400, 520));
    pruefe(S.hochSeite() === 'mappen', 'nach links wischen auf „Mappen“: bleibt (letzte Seite)');
    S.wischStart(ev(300, 500)); S.wischEnde(ev(500, 510));
    pruefe(S.hochSeite() === 'tag', 'nach rechts wischen: „Tag“');
    S.wischStart(ev(600, 500)); S.wischEnde(ev(400, 700));
    pruefe(S.hochSeite() === 'tag', 'eher senkrecht (Scrollen): kein Wechsel');
    S.wischStart(ev(600, 500, { closest: () => ({}) })); S.wischEnde(ev(300, 500));
    pruefe(S.hochSeite() === 'tag', 'auf einem Zettel oder Eingabefeld: kein Wechsel');
    S.wischStart(ev(600, 500)); S.wischEnde(ev(400, 505));
    pruefe(S.hochSeite() === 'mappen', 'nach links wischen: „Mappen“');
    S.innerWidth = 420; S.innerHeight = 860; S.zeichne();
    pruefe(/class="regalwand"/.test(inhalt(sb)) && /class="obenauf"/.test(inhalt(sb)), 'schmales Telefon: weiter das Pult');
    S.innerWidth = 1180; S.innerHeight = 820; S.zeichne();
    pruefe(/class="tisch"/.test(inhalt(sb)) && !/class="hoch/.test(inhalt(sb)) && !/class="hseiten"/.test(sb.el('leiste').innerHTML), 'quer: Schreibtisch unverändert, kein Umschalter');
  }

  /* ============================================================ */
  console.log('\n40. Bearbeitet-Tabelle auf dem Aktendeckel (0.22.0)');
  {
    /* Fehlerart: der Bearbeitungstag fehlt, wird doppelt oder in die falsche Mappe eingetragen; bloßes
       Öffnen oder Verwaltungsschreiben (Tisch, Spiegel, der Eintrag selbst) zählt als Bearbeitung;
       Änderungen aus CLIE kommen nicht an oder alte Stempel tragen Unsinn ein; die Tabelle ist nicht vier
       Spalten breit, zeigt das Jahr, die falsche Reihenfolge oder sprengt den Deckel. */
    const T = 86400000, basis = new Date(2026, 11, 3, 12).getTime();
    const b = bestand();
    b.mappen = [{ id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', dokumente: [], zielzustand: 'Läuft', geaendert: 10 }];
    const sb = mitBestand(b), S = sb.S;
    const h0 = isoHeute();
    pruefe(!S.mappeSatz('mp-p-pv').bearbeitet && S.bearbeitTage('p-pv').every(d => d >= '2020-01-01'), 'alte Stempel (vor 2020, Testbestand) ergeben keinen Tag');
    S.mappeOeffnen('p-pv'); S.zumRegal();
    pruefe(JSON.stringify(S.mappeSatz('mp-p-pv').bearbeitet) === JSON.stringify([h0]) && S.OFFEN['mappen|mp-p-pv'], 'Ansehen trägt den Tag ein (seit 0.27.1)');
    S.mappeOeffnen('p-pv'); S.zumRegal();
    pruefe(S.mappeSatz('mp-p-pv').bearbeitet.length === 1, '… einmal je Tag');
    delete S.mappeSatz('mp-p-pv').bearbeitet;
    S.aufgabeHaken('a2');
    const m = S.mappeSatz('mp-p-pv');
    pruefe(JSON.stringify(m.bearbeitet) === JSON.stringify([h0]) && m.zielzustand === 'Läuft' && S.OFFEN['mappen|mp-p-pv'], 'Aufgabe geändert: heute steht auf dem Deckel ihres Projekts, sonst bleibt die Mappe');
    S.aufgabeHaken('a2');
    pruefe(m.bearbeitet.length === 1, 'derselbe Tag nur einmal');
    S.aufgabeHaken('a1');
    pruefe(JSON.stringify(S.mappeSatz('mp-p-carport').bearbeitet) === JSON.stringify([h0]) && JSON.stringify(m.bearbeitet) === JSON.stringify([h0]), 'Carport-Aufgabe: Carport-Deckel, nicht der PV-Deckel');
    const tischVor = JSON.stringify(m.bearbeitet);
    S.zuletztMerken('p-pv');
    pruefe(JSON.stringify(m.bearbeitet) === tischVor && !(S.mappeSatz('mp-tisch') || {}).bearbeitet, 'Tisch (zuletzt genutzt) ist keine Bearbeitung');
    /* aufsteigend, höchstens 24 */
    m.bearbeitet = [];
    for (let i = 30; i >= 1; i--) { S.bearbeitetVermerken('p-pv', S.isoDatum(new Date(basis - i * T))); }
    pruefe(m.bearbeitet.length === 24 && m.bearbeitet.slice().sort().join() === m.bearbeitet.join() && m.bearbeitet[23] === S.isoDatum(new Date(basis - T)), 'aufsteigend sortiert, die jüngsten 24');
    const deck = S.bearbHtml('p-pv', 3);
    const zellen = [...deck.matchAll(/<span class="bz( bzu)?">([^<]*)<\/span>/g)].map(x => x[2]);
    const erw = S.bearbeitTage('p-pv').slice(-12).map(d => S.kurzDatum(d));
    pruefe(zellen.length === 12 && zellen.every(z => /^\d\d\.\d\d\.$/.test(z)) && zellen.join() === erw.join() && S.bearbeitTage('p-pv').slice().sort().join() === S.bearbeitTage('p-pv').join(), 'drei Zeilen à vier: die letzten 12 Tage, nur „TT.MM.“, der jüngste zuletzt');
    pruefe((deck.match(/ bzu/g) || []).length === 4 && /class="bkopf">Bearbeitet</.test(deck), 'letzte Zeile ohne Unterstrich, Kopf „Bearbeitet“');
    const eine = S.bearbHtml('p-pv', 1);
    pruefe((eine.match(/class="bz/g) || []).length === 4, 'Akte (9er-Ansicht): eine Zeile mit den letzten vier');
    m.bearbeitet = [h0];
    const leer = S.bearbHtml('p-pv', 3);
    pruefe((leer.match(/class="bz/g) || []).length === 12 && (leer.match(/<span class="bz[^"]*"><\/span>/g) || []).length === 11, 'neue Mappe: Raster bleibt, leere Felder warten');
    pruefe(S.bearbHtml('p-terr', 3) === '', 'nie bearbeitet: keine Tabelle');
    /* Darstellung auf Deckel, Akte, hochkant */
    S.innerWidth = 2560; S.innerHeight = 1400; S.zeichne();
    pruefe(/class="aktedeckel"[^>]*mappeOeffnen\('p-pv'\)"><span class="etik">[^<]*<\/span><span class="bearb wachsend">/.test(inhalt(sb)), 'Akte: Tabelle direkt unter dem Etikett');
    S.innerWidth = 820; S.innerHeight = 1180; S.hochSeiteSetzen('mappen'); S.zeichne();
    const hk = inhalt(sb);
    pruefe(/class="hakte"[^>]*><span class="etik">[^<]*<\/span><span class="bearb wachsend">/.test(hk), 'iPad hochkant: Akte ebenfalls mit Tabelle');
    pruefe(/<span class="bearb">/.test(S.pultStapelHtml(S.eintragVon(S.finde('projekte', 'p-pv')))), 'Pult (obenauf): Tabelle unter dem Etikett');
    pruefe(!/<div/.test(S.bearbHtml('p-pv', 3)), 'nur <span> (liegt in einem Knopf)');
    /* Abgleich: was CLIE neuer gestempelt hat, trägt dessen Tag ein */
    const server = JSON.parse(JSON.stringify(S.ROH));
    const sb2 = mitBestand(JSON.parse(JSON.stringify(server)));
    sb2.S.sync.token = 't'; sb2.S.sync.ablauf = Date.now() + 3600000;
    const clie = JSON.parse(JSON.stringify(server));
    const gestern = basis - 1 * T, vorgestern = basis - 2 * T;
    clie.aufgaben.filter(a => a.id === 'a1')[0].titel = 'In CLIE geändert';
    clie.aufgaben.filter(a => a.id === 'a1')[0].geaendert = Date.now() + 5000;
    clie.aufgaben.push({ id: 'a-clie', titel: 'Neu in CLIE', projektId: 'p-carport', status: 'offen', geaendert: vorgestern });
    clie.projekte.filter(p => p.id === 'p-lauf')[0].name = 'Laufen (CLIE)';
    clie.projekte.filter(p => p.id === 'p-lauf')[0].geaendert = gestern;
    clie.aufgaben.push({ id: 'a-alt', titel: 'Alter Stempel', projektId: 'p-terr', status: 'offen', geaendert: 50 });
    sb2.drive.datei = JSON.stringify(clie);
    await fertig(sb2.S.abgleichen());
    const c = sb2.S.mappeSatz('mp-p-carport'), l = sb2.S.mappeSatz('mp-p-lauf');
    pruefe(c && c.bearbeitet.indexOf(sb2.S.isoDatum(new Date(vorgestern))) >= 0, 'CLIE-Aufgabe (neu): Tag ihres Stempels auf dem Carport-Deckel');
    pruefe(l && JSON.stringify(l.bearbeitet) === JSON.stringify([sb2.S.isoDatum(new Date(gestern))]), 'CLIE-Projekt: Tag seines Stempels');
    pruefe(!(sb2.S.mappeSatz('mp-p-terr') || {}).bearbeitet, 'alter Stempel aus CLIE trägt nichts ein');
    const f = JSON.parse(sb2.drive.datei);
    await fertig(sb2.S.abgleichen());
    const f2 = JSON.parse(sb2.drive.datei);
    pruefe(f2.mappen.some(x => x.id === 'mp-p-lauf' && x.bearbeitet) && !Object.keys(sb2.S.OFFEN).length, 'der Eintrag geht beim nächsten Abgleich hoch, danach nichts mehr offen');
    pruefe(JSON.stringify(f2.unbekannteSammlung) === JSON.stringify(server.unbekannteSammlung) && f2.aufgaben.filter(a => a.id === 'a1')[0].titel === 'In CLIE geändert', 'Fremdes bleibt unangetastet');
    /* Rückwirkend: ohne Liste der Tag der letzten echten Änderung */
    const b3 = bestand();
    b3.projekte.filter(p => p.id === 'p-carport')[0].geaendert = gestern;
    const sb3 = mitBestand(b3);
    pruefe(JSON.stringify(sb3.S.bearbeitTage('p-carport')) === JSON.stringify([sb3.S.isoDatum(new Date(gestern))]) && !sb3.S.mappeSatz('mp-p-carport'), 'rückwirkend: Tag der letzten Änderung, ohne etwas zu schreiben');
  }

  /* ============================================================ */
  console.log('\n41. Vorderseite in der offenen Mappe, Datum wächst mit der Akte (0.23.0)');
  {
    /* Fehlerart: der Deckel lässt sich nicht umklappen oder nicht zurück; die Vorderseite zeigt nicht alle
       gespeicherten Tage oder fremde Daten; das Umklappen schreibt in die workbench.json; Dokument-Ordner
       bekommen einen sinnlosen Knopf; die Datumsschrift auf den Akten wächst nicht mit oder sprengt. */
    const T = 86400000, basis = new Date(2026, 11, 3, 12).getTime();
    const b = bestand();
    const tage = []; for (let i = 30; i >= 1; i--) { const d = new Date(basis - i * T); tage.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); }
    b.mappen = [{ id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', dokumente: [], bearbeitet: tage.slice(-24), geaendert: 10 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    S.mappeOeffnen('p-pv');
    const offenVor = JSON.stringify(Object.keys(S.OFFEN).sort());
    let h = inhalt(sb);
    pruefe(/class="deckel"><div class="aufdruck">[\s\S]*onclick="deckelSeite\(true\)">↺ Vorderseite</.test(h) && !/class="vorderseite"/.test(h), 'offen: Innenseite wie bisher, mit Knopf „↺ Vorderseite“');
    S.deckelSeite(true);
    h = inhalt(sb);
    const vs = (h.match(/<div class="vorderseite">[\s\S]*?<\/span><\/span><\/div>/) || [''])[0];
    const z = [...vs.matchAll(/<span class="bz( bzu)?">([^<]*)<\/span>/g)].map(x => x[2]);
    pruefe(/class="deckel vorne"><div class="vorderseite">/.test(h) && /<span class="etik">PV, Speicher, Wallbox<\/span>/.test(vs), 'umgeklappt: Vorderseite mit Etikett');
    pruefe(z.length === 24 && z.join() === S.bearbeitTage('p-pv').slice(-24).map(d => S.kurzDatum(d)).join() && z[23] === S.kurzDatum(isoHeute()), 'die letzten 24 Tage, sechs Zeilen à vier, der jüngste (heute angesehen) zuletzt');
    pruefe(/class="papier deck"/.test(h) && /onclick="reiterWahl\('aufgaben'\)"/.test(h), 'rechte Seite und Reiter bleiben');
    pruefe(JSON.parse(S.localStorage.getItem('mappen-pult')).vorne === true && JSON.stringify(Object.keys(S.OFFEN).sort()) === offenVor, 'gemerkt nur auf dem Gerät, nichts für die workbench.json');
    S.zumRegal(); S.mappeOeffnen('p-carport');
    h = inhalt(sb);
    pruefe(/class="deckel vorne"/.test(h) && new RegExp('<span class="bz[^"]*">' + S.kurzDatum(isoHeute()).replace(/\./g, '\\.') + '</span>').test(h), 'die nächste Mappe öffnet ebenfalls vorne; das Ansehen steht schon drauf');
    S.deckelSeite(false);
    pruefe(/class="deckel"><div class="aufdruck">/.test(inhalt(sb)) && JSON.parse(S.localStorage.getItem('mappen-pult')).vorne === false, '„↺ Innenseite“ klappt zurück');
    S.mappeOeffnen('mp-plan');
    pruefe(/deckelSeite\(true\)/.test(inhalt(sb)), 'auch der 12-Monats-Plan lässt sich umklappen');
    pruefe(S.deckelHtml({ id: 'dk-x', art: 'dokumente', name: 'Steuer' }, 'Steuer').indexOf('deckelSeite') < 0, 'Dokument-Ordner: kein Umklapp-Knopf');
    /* Datum wächst mit der Akte */
    pruefe(S.bearbSchrift(150) === 8 && S.bearbSchrift(190) === 10 && S.bearbSchrift(240) === 13 && S.bearbSchrift(400) === 13 && S.bearbSchrift(0) === 8, 'Datumsschrift 8 bis 13 px nach Aktenbreite');
    S.zumRegal(); S.innerWidth = 2560; S.innerHeight = 1400; S.zeichne();
    const m = inhalt(sb).match(/class="aktenneun" style="[^"]*--ab9:(\d+)px[^"]*--bf9:(\d+)px/);
    pruefe(m && Number(m[2]) === S.bearbSchrift(Number(m[1])), 'Akten tragen die passende Schriftgröße (--bf9)');
    pruefe(/\.aktenneun \.akte \.bearb \.bz\{font-size:var\(--bf9,8px\)\}/.test(QUELLE), 'CSS nutzt --bf9 für die Daten');
  }

  /* ============================================================ */
  console.log('\n42. Today und Aufgaben-Dialoge wie in CLIE (0.24.0)');
  {
    /* Fehlerart: Today zeigt nicht den Aufbau von CLIE (Kalenderblatt, Balken, Symbole), Uhrzeit-Termine
       erscheinen ungefragt oder gar nicht, andere Tage lassen sich nicht ansehen oder zeigen Falsches;
       Deadlines außerhalb des Vorlaufs; die Dialoge verlieren Getipptes beim Antippen der Wahlknöpfe,
       schreiben eine andere Gestalt als CLIE, oder „Nur diesmal“ ändert die Regel statt der Ausführung. */
    const b = bestand();
    const h0 = isoHeute(), morgen = plus(h0, 1);
    b.outlooktermine = [{ id: 'olg', titel: 'Urlaub Kollege', datum: h0, bisDatum: plus(h0, 5), ganztags: true, kontext: 'beruflich', geaendert: 1 },
                        { id: 'olz', titel: 'Jour fixe', datum: h0, zeit: '09:00', kontext: 'beruflich', geaendert: 1 }];
    b.aufgaben.push({ id: 'w1', titel: 'Belege ziehen', projektId: 'p-pv', status: 'offen', planung: h0, uhrzeit: '19:00', geaendert: 10 });
    b.aufgaben.push({ id: 'w2', titel: 'Morgen dran', status: 'offen', planung: morgen, geaendert: 10 });
    b.aufgaben.push({ id: 'w3', titel: 'Liegt rum', status: 'offen', planung: plus(h0, -3), geaendert: 10 });
    b.aufgaben.push({ id: 'r1', titel: 'Laufen', status: 'offen', planung: 'backlog', wiederholung: { takt: 'woche', intervall: 1, tage: [0, 1, 2, 3, 4, 5, 6] }, ab: plus(h0, -30), uhrzeit: '06:30', geaendert: 10 });
    b.followups = [{ id: 'fuA', aufgabeId: 'a1', titel: 'Montage', datum: plus(h0, 2), status: 'offen', geaendert: 10 },
                   { id: 'fuF', titel: 'Diensthandy zurück', datum: plus(h0, -3), status: 'offen', geaendert: 10 },
                   { id: 'fuW', titel: 'Weit weg', datum: plus(h0, 20), status: 'offen', geaendert: 10 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 900; S.tdZustand().alle = true; S.zeichne();
    const heute = () => (inhalt(sb).match(/<section class="heute">[\s\S]*?<\/section>/) || [''])[0];
    let h = heute();
    pruefe(/<span class="tdtab">Today<\/span>/.test(h) && new RegExp('<span class="tdz">' + Number(h0.slice(8, 10)) + '</span>').test(h) && /· heute<\/small>/.test(h), 'Kalenderblatt: „Today“, große Tageszahl, Wochentag, „· heute“');
    pruefe(/tdGehe\(-1\)/.test(h) && /tdGehe\(1\)/.test(h) && !/tdGehe\(0\)/.test(h), '◀ ▶, aber kein „Heute“, solange heute zu sehen ist');
    const bal = [...h.matchAll(/<div class="tdbal">([^<]*)<\/div>/g)].map(x => x[1]);
    pruefe(bal.join('|') === 'Termine', 'seit 0.52.0: nur der Balken „Termine“ (bis 0.51.0 auch „Deadlines“)');
    const term = h;
    pruefe(/aria-label="ganztägig"[\s\S]*Urlaub Kollege[\s\S]*<span class="zeit">09:00<\/span><span class="tt"[^>]*>Jour fixe/.test(term), 'Termine: ganztägige zuerst, dann nach Uhrzeit — alle sichtbar');
    pruefe(!/tduhr/.test(h) && !/tdTermineUm/.test(SKRIPT), 'kein ◷-Umschalter mehr');
    pruefe(!/Deadline/.test(h) && !/Diensthandy zurück/.test(h) && !/Weit weg/.test(h) && !/>Montage</.test(h), 'Today: alte Deadlines erscheinen nicht mehr (0.52.0)');
    pruefe(!/Laufen/.test(h) && !/Belege ziehen/.test(h) && !/Daran arbeite/.test(h) && /überfällige Aufgabe steht im To-Do/.test(h), 'keine Aufgaben, Routinen oder Trainings in Today; Hinweis auf Überfälliges');
    const todoT = () => (inhalt(sb).match(/<section class="todo">[\s\S]*?<\/section>/) || [''])[0];
    pruefe(/Laufen<\/span><small class="tzeit">06:30<\/small>/.test(todoT()) && /Belege ziehen<\/span><small class="tzeit">19:00<\/small>/.test(todoT()) && todoT().indexOf('Laufen') < todoT().indexOf('Belege ziehen') || /Belege ziehen/.test(todoT()), 'To-Do „Heute“: Routine und Aufgabe mit Uhrzeit');
    pruefe(!/class="rt"[^>]*>↻/.test(inhalt(sb)) && !/↻<\/span>/.test(SKRIPT), 'kein ↻ mehr vor wiederkehrenden Aufgaben');
    /* anderer Tag */
    S.tdGehe(1); h = heute();
    pruefe(/tdGehe\(0\)/.test(h) && !/· heute/.test(h) && !/überfällige/.test(h), '▶ morgen: „Heute“-Knopf, kein Überfällig-Hinweis');
    pruefe(!/Diensthandy zurück/.test(h), 'anderer Tag: Überschrittenes erscheint nicht');
    S.tdGehe(0);
    pruefe(S.tdTag() === h0 && /· heute/.test(heute()), '„Heute“ springt zurück');
    /* Neu */
    S.tdNeuFenster();
    pruefe(/tdNeu\('aufgabe'\)/.test(fenster(sb)) && !/tdNeu\('deadline'\)/.test(fenster(sb)) && !/tdNeu\('termin'\)/.test(fenster(sb)), 'Neu: Aufgabe (Termin nur mit Kalender) — seit 0.52.0 keine Deadline');
    S.tdGehe(1);
    S.tdNeu('aufgabe');
    pruefe(fenster(sb).indexOf('id="fDatum" type="date" value="' + morgen + '"') > 0 && /<button type="button" class="an" onclick="aufgabeTagWahl\('morgen'\)">Morgen/.test(fenster(sb)), 'Neue Aufgabe: für den sichtbaren Tag, „Morgen“ markiert');
    S.tdGehe(0);
    /* Aufgabe-Dialog */
    sb.el('fTitel').value = 'Tippen bleibt';
    S.aufgabeTagWahl('heute');
    let f = fenster(sb);
    pruefe(/>Tippen bleibt<\/textarea>/.test(f) && f.indexOf('value="' + h0 + '"') > 0 && /class="an" onclick="aufgabeTagWahl\('heute'\)"/.test(f), 'Wahlknopf zeichnet neu, Getipptes bleibt, „Heute“ markiert');
    sb.el('fZeit').value = '08:00';
    S.aufgabeTagWahl('kein');
    f = fenster(sb);
    pruefe(/id="fDatum" type="date" value=""/.test(f) && /id="fZeit" type="time" value=""/.test(f) && /class="an" onclick="aufgabeTagWahl\('kein'\)">Kein Datum/.test(f), '„Kein Datum“ leert auch die Uhrzeit');
    pruefe(/Wiederholung:<\/label><div class="fzeile"><span>keine<\/span><button[^>]*aufgabeWiederholung\(\)">Einrichten…/.test(f) && !/Deadline/.test(f) && !/aufgabeDeadlineLeeren/.test(f), 'Wiederholung „keine · Einrichten…“ wie in CLIE — seit 0.52.0 ohne Deadline');
    sb.el('fPrivat').checked = true; sb.el('fProjekt').value = ''; sb.el('fBereich').value = 'kb-haus'; sb.el('fDeadline').value = ''; sb.el('fNotiz').value = ''; sb.el('fOneNote').value = '';
    S.aufgabeOk();
    const tb = S.liste('aufgaben').filter(x => x.titel === 'Tippen bleibt')[0];
    pruefe(tb && tb.privat === true && tb.planung === 'backlog' && tb.uhrzeit === '' && tb.bereich === 'kb-haus' && !S.mp.fenster, 'gespeichert: privat, ohne Datum, Kategorie');
    S.aufgabeFenster('', 'r1');
    pruefe(/<h3>Routine<\/h3>/.test(fenster(sb)), 'eine Routine öffnet den Routinen-Dialog');
    /* Routinen-Dialog */
    f = fenster(sb);
    pruefe(/id="rtName"[^>]*value="Laufen"/.test(f) && /class="an" onclick="routineWahl\('takt','woche'\)">wöchentlich/.test(f) && (f.match(/class="an" onclick="routineWahl\('tag'/g) || []).length === 7 && /id="rtIntervall"/.test(f) && /id="rtAb"/.test(f) && /▢ pausiert/.test(f), 'Name, Rhythmus, sieben Tage gewählt, alle n Woche(n), Ab, pausiert');
    pruefe(/Nur diese Ausführung:[\s\S]*routineDiesmal\(\)">Auslassen \/ Verlegen…/.test(f), '„Nur diese Ausführung · Auslassen / Verlegen…“');
    sb.el('rtName').value = 'Laufen locker';
    S.routineWahl('takt', 'monat');
    f = fenster(sb);
    pruefe(/value="Laufen locker"/.test(f) && /id="rtTag"/.test(f) && /Monat\(e\)/.test(f), 'monatlich: „am X. · alle n Monat(e)“, Name bleibt');
    S.routineWahl('takt', 'woche');
    [0, 1, 2, 3, 4, 5, 6].forEach(t => S.routineWahl('tag', String(t)));
    S.routineOk();
    pruefe(/mindestens einen Wochentag/.test(sb.el('meldung').textContent) && S.mp.fenster, 'ohne Wochentag: Hinweis, nichts gespeichert');
    S.routineWahl('tag', '1'); S.routineWahl('tag', '4');
    sb.el('rtIntervall').value = '2'; sb.el('rtZeit').value = '07:00'; sb.el('rtAb').value = h0; sb.el('fBereich').value = 'kb-gesundheit'; sb.el('fProjekt').value = 'p-lauf';
    S.routineWahl('pausiert', '');
    sb.el('rtName').value = 'Laufen locker';
    S.routineOk();
    const r1 = S.finde('aufgaben', 'r1');
    pruefe(r1.titel === 'Laufen locker' && JSON.stringify(r1.wiederholung.tage) === '[1,4]' && r1.wiederholung.intervall === 2 && r1.wiederholung.takt === 'woche'
      && r1.uhrzeit === '07:00' && r1.ab === h0 && r1.pausiert === true && r1.projektId === 'p-lauf' && r1.bereich === 'kb-gesundheit', 'Routine in der Gestalt von CLIE (wiederholung, uhrzeit, ab, pausiert)');
    S.aufgabeFenster('', 'r1'); S.routineWahl('pausiert', ''); S.routineOk();
    pruefe(!('pausiert' in S.finde('aufgaben', 'r1')), 'pausiert wieder aus: Feld entfernt');
    /* Nur diesmal */
    const r = S.finde('aufgaben', 'r1');
    r.wiederholung = { takt: 'woche', intervall: 1, tage: [0, 1, 2, 3, 4, 5, 6], tag: 1 }; r.ab = plus(h0, -30);
    S.routineFenster('r1', h0);
    S.routineDiesmal();
    pruefe(/Nur diesmal · Laufen locker/.test(fenster(sb)) && /die Regel bleibt/.test(fenster(sb)), 'Nur diesmal: für den angetippten Tag, die Regel bleibt');
    S.routineAuslassen(h0);
    pruefe(r.ausfallTage.indexOf(h0) >= 0 && !S.aufgabeFaelligAn(r, h0) && JSON.stringify(r.wiederholung.tage) === '[0,1,2,3,4,5,6]', 'Auslassen: nur dieser Tag fällt aus');
    S.routineFenster('r1', morgen); S.routineDiesmal();
    sb.el('rtZu').value = plus(h0, 9); sb.el('rtZuZeit').value = '18:00';
    S.routineVerlegen(morgen);
    pruefe(r.ausfallTage.indexOf(morgen) >= 0 && r.zeitAusnahmen[plus(h0, 9)] === '18:00' && S.aufgabeZeitAn(r, plus(h0, 9)) === '18:00', 'Verlegen: alter Tag fällt aus, neuer mit eigener Uhrzeit');
  }

  /* ============================================================ */
  console.log('\n43. Ablage: Ordner alphabetisch in zwei Reihen, größere Aufschrift (0.24.1)');
  {
    /* Fehlerart: Ordner in Anlegereihenfolge statt alphabetisch („2022“ hinter „2026“, „10“ vor „9“),
       eine einzige überlaufende Reihe mit Querscroll, Aufschrift zu klein. */
    const b = bestand();
    const dk = (id, name, ruecken) => Object.assign({ id: 'mp-dok-' + id, art: 'dokumente', name, dokumente: [], geaendert: 10 }, ruecken ? { ruecken } : {});
    b.mappen = [dk('a', '2023'), dk('b', '2024'), dk('c', '2025'), dk('d', '2026'), dk('e', '2022'), dk('f', 'Versicherungen', 'Allianz'), dk('g', 'ordner 10'), dk('h', 'Ordner 9')];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000; S.zeichne();
    S.schubladeAuf('ablage');
    const tab = (inhalt(sb).match(/<div class="aus aabl"[\s\S]*?Zuletzt abgelegt/) || [''])[0];
    const reihe = [...tab.matchAll(/onclick="mappeOeffnen\('mp-dok-([a-z])'\)"/g)].map(x => 'dk-' + x[1]).join();
    pruefe(reihe === 'dk-e,dk-a,dk-b,dk-c,dk-d,dk-f,dk-h,dk-g', 'alphabetisch nach der Aufschrift, Zahlen der Größe nach (2022 zuerst, „Allianz“ statt Versicherungen, 9 vor 10)');
    pruefe(/<div class="lbrett" style="--sp:4">/.test(tab), 'zwei Reihen: acht Ordner in vier Spalten (seit 0.25.0 in der Schublade)');
    (S.mp.filter = 'alle', S.zeichne());
    pruefe(/\.aus \.lbrett\{display:grid;grid-template-columns:repeat\(var\(--sp,3\),64px\)/.test(QUELLE), 'Raster statt Querscroll');
    pruefe(/\.aus \.lbrett \.ruecken \.schild span\{font-size:14px\}/.test(QUELLE), 'Aufschrift groß (14 px)');
  }

  /* ============================================================ */
  console.log('\n44. Schubladenschrank, Today | To-Do zum Ziehen (0.25.0)');
  {
    /* Fehlerart: eine Schublade fehlt, zeigt fremde Mappen oder lässt sich nicht schließen; zwei sind
       zugleich offen; die offene Schublade landet in der workbench.json; Öffnen einer Mappe lässt die
       Schublade offen; „＋ Mappe“ kennt den Bereich nicht; der Teiler zwischen Today und To-Do merkt sich
       nichts oder lässt sich ins Leere ziehen. */
    const b = bestand();
    b.gedanken = (b.gedanken || []).concat([{ id: 'nz1', titel: 'Packliste', text: 'x', geaendert: Date.now() - 1000 }]);
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000; S.zeichne();
    let h = inhalt(sb);
    const fronten = [...h.matchAll(/onclick="schubladeAuf\('([^']+)'\)"[^>]*><span class="lkarte"[^>]*><b>([^<]*)<\/b>(?:<small[^>]*>([^<]*)<\/small>)?/g)].map(x => [x[1], x[2], x[3] || '']);
    const ids = fronten.map(f => f[0]);
    const bl = S.registerBlaetter().filter(x => x.id !== 'plan');
    pruefe(JSON.stringify(ids.slice(0, bl.length)) === JSON.stringify(bl.map(x => x.id)) && ids.filter(i => i !== 'arbeit').slice(-5).join() === 'plan,ablage,bibliothek,bilder,notiz', 'je Lebensbereich eine Schublade, darunter Plan & Ziele, Ablage, Bibliothek, Bilder (0.48.0), Notizblock (seit 0.38.0 danach die Arbeitsfläche)');
    const haus = bl.filter(x => x.id === 'kb-haus')[0], fh = fronten.filter(f => f[0] === 'kb-haus')[0];
    pruefe(haus && fh && fh[1] === haus.name.replace(/&/g, '&amp;') && fh[2].indexOf(String(haus.e.length)) === 0, 'Front: Name und Zahl der Mappen');
    pruefe(!/class="ausschub"/.test(h) && !/class="register"/.test(h) && !/class="tablage"/.test(h), 'geschlossen: keine Schublade draußen, kein Register, keine Ablage-Spalte');
    S.schubladeAuf('kb-haus'); h = inhalt(sb);
    const aus = (h.match(/<div class="ausschub"[\s\S]*$/) || [''])[0];
    pruefe(/class="lade offen"[^>]*onclick="schubladeAuf\('kb-haus'\)"/.test(h) && /<div class="aus" role="dialog"/.test(aus), 'Klick zieht die Schublade heraus, ihre Front ist markiert');
    pruefe(haus.e.every(e => aus.indexOf("schubladeMappe('" + e.id + "')") > 0) && !/schubladeMappe\('p-lauf'\)/.test(aus), 'darin alle Mappen des Bereichs als Karteikarten — keine fremden');
    pruefe(/schubladeNeu\('kb-haus'\)">＋ Mappe in diesem Bereich/.test(aus), '„＋ Mappe in diesem Bereich“');
    S.schubladeAuf('ablage');
    pruefe((inhalt(sb).match(/class="ausschub"/g) || []).length === 1 && /class="aus aabl"/.test(inhalt(sb)), 'immer nur eine Schublade offen');
    S.schubladeAuf('ablage');
    pruefe(!/class="ausschub"/.test(inhalt(sb)), 'Klick auf die offene Front schiebt sie zu');
    S.schubladeAuf('kb-haus'); S.schubladeZu();
    pruefe(!S.mp.lade && !/class="ausschub"/.test(inhalt(sb)), '✕ / daneben: zu');
    S.schubladeAuf('kb-haus');
    pruefe(/<div class="ausschub" onclick="schubladeZu\(\)"><div class="aus" role="dialog"[^>]*onclick="event\.stopPropagation\(\)">/.test(inhalt(sb)), 'Klick daneben schließt, in der Schublade nicht');
    S.schubladeMappe('p-pv');
    pruefe(!S.mp.lade && S.mp.sicht === 'ordner' && S.mp.id === 'p-pv' && /class="tisch offen"/.test(inhalt(sb)), 'Karteikarte öffnet die Mappe, die Schublade geht zu');
    pruefe(!Object.keys(S.OFFEN).some(k => /lade/.test(k)) && !/lade/.test(S.localStorage.getItem('mappen-pult') || ''), 'offene Schublade wird nirgends gespeichert');
    S.zumRegal(); S.schubladeNeu('kb-haus');
    pruefe(/<option value="kb-haus" selected/.test(fenster(sb)) && !S.mp.lade, '„＋ Mappe“: Bereich vorbelegt');
    S.fensterZu(); S.mappeNeuFenster();
    pruefe(!/<option value="kb-haus" selected/.test(fenster(sb)), '„+ Mappe“ oben: ohne Vorbelegung');
    S.fensterZu();
    S.schubladeAuf('plan');
    pruefe(/schubladeMappe\('mp-plan'\)/.test(inhalt(sb)) && !/schubladeNeu/.test((inhalt(sb).match(/<div class="ausschub"[\s\S]*$/) || [''])[0]), 'Plan & Ziele: Plan und Ziele, ohne „＋ Mappe“');
    S.schubladeAuf('notiz');
    pruefe(/schubladeNotiz\('nz1'\)/.test(inhalt(sb)) && /schubladeNotiz\(''\)">＋ Notiz/.test(inhalt(sb)), 'Notizblock: Notizen und „＋ Notiz“');
    S.schubladeZu();
    /* Teiler */
    pruefe(/<div class="trechts" style="--th:40%"><section class="heute">/.test(inhalt(sb)) && /class="teiler"[^>]*ondblclick="teilerZurueck\(\)"/.test(inhalt(sb)), 'Today nimmt 40 % der rechten Spalte, To-Do 60 % (seit 0.33.0)');
    const r = { getBoundingClientRect: () => ({ top: 100, height: 800 }), style: { setProperty: (k, v) => { r.v = v; } } };
    S.teilerStart({ target: { closest: () => r }, preventDefault() {} });
    S.teilerZiehen({ clientY: 100 + 800 * 0.7 });
    S.teilerEnde();
    pruefe(r.v === '70%' && JSON.parse(S.localStorage.getItem('mappen-pult')).tdAnteil === 0.7, 'Ziehen verteilt die Höhe und merkt sie auf dem Gerät');
    S.zeichne();
    pruefe(/<div class="trechts" style="--th:70%">/.test(inhalt(sb)), '… und gilt beim nächsten Zeichnen');
    S.teilerStart({ target: { closest: () => r }, preventDefault() {} });
    S.teilerZiehen({ clientY: 100 + 800 * 1.5 });
    S.teilerEnde();
    pruefe(S.todayAnteil() === 0.85, 'nicht ins Leere: höchstens 85 %');
    S.teilerZurueck();
    pruefe(S.todayAnteil() === 0.45 && /--th:45%/.test(inhalt(sb)), 'Doppeltipp auf den Griff: zurück auf den Start (seit 0.61.0 45 % Schreibblock / 55 % PDA)');
    /* hochkant */
    S.innerWidth = 820; S.innerHeight = 1180; S.hochSeiteSetzen('mappen'); S.zumRegal();
    S.schubladeAuf('kb-haus');
    pruefe(/class="hoch mappenseite"[\s\S]*<div class="schrank">[\s\S]*<div class="ausschub"/.test(inhalt(sb)), 'hochkant: derselbe Schrank, Schublade fährt über die Seite');
  }

  /* ============================================================ */
  console.log('\n45. Geplantes Ende einer Mappe wird sichtbar (0.26.0)');
  {
    /* Fehlerart: das Feld „Ende“ steht nur auf dem Deckblatt und wirkt sonst nirgends; ein überschrittenes
       Ende fällt niemandem auf; ein näherer Meilenstein wird vom Ende verdrängt; archivierte Mappen mahnen. */
    const h0 = isoHeute();
    const b = bestand();
    const pv = b.projekte.filter(p => p.id === 'p-pv')[0], cp = b.projekte.filter(p => p.id === 'p-carport')[0];
    pv.meilensteine = []; pv.ende = plus(h0, 40);
    cp.ende = plus(h0, -2);
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000; S.zeichne();
    const pvp = S.finde('projekte', 'p-pv');
    pruefe((S.faelligVon || WEG062)(pvp).art === 'ende' && (S.faelligVon || WEG062)(pvp).datum === plus(h0, 40), 'ohne Näheres: das Ende ist der nächste Termin der Mappe');
    pvp.meilensteine = [{ id: 'mz', titel: 'Zwischenziel', datum: plus(h0, 10), erreicht: false }];
    pruefe((S.faelligVon || WEG062)(pvp).art === 'meilenstein' && (S.faelligVon || WEG062)(pvp).datum === plus(h0, 10), 'ein näherer Meilenstein bleibt vorn');
    pvp.meilensteine = [];
    const h = inhalt(sb);
    const fahnen = (h.match(/Ende geplant · /g) || []).length;
    pruefe(fahnen >= 2 && /\d ⚑ Ende ·|· ⚑ Ende ·/.test(h), 'Landkarte: Zielfahne je Mappe mit Ende, Legende „⚑ Ende“');
    pruefe(/<title>Carport &amp; Pflaster: Ende geplant · [^<]*<\/title><path[^>]*\/><path[^>]*fill="#b2432f"/.test(h), 'überschrittenes Ende: rote Fahne');
    pruefe(/Als Nächstes[\s\S]*Ende geplant/.test(h), '„Als Nächstes“ nennt das Ende');
    S.mappeOeffnen('p-carport');
    pruefe(/class="endeue">Ende [^<]* überschritten<\/b>/.test(inhalt(sb)), 'Deckblatt: „Ende … überschritten“ in Rot');
    S.mappeOeffnen('p-pv');
    pruefe(/· Ende /.test(inhalt(sb)) && !/class="endeue"/.test(inhalt(sb)), 'Deckblatt: künftiges Ende unauffällig');
    S.zumRegal();
    S.innerWidth = 820; S.innerHeight = 1180; S.hochSeiteSetzen('mappen'); S.zumRegal();
    pruefe(/class="strahl"[\s\S]*Ende geplant|class="strahl"[\s\S]*Ende Carport/.test(inhalt(sb)), 'Jahresstrahl (hochkant): Fahne ebenso');
  }

  /* ============================================================ */
  console.log('\n46. Sammlungen aus CLIE: Programm, Einträge, Today (0.27.0)');
  {
    /* Fehlerart: die verknüpfte Sammlung erscheint nicht oder an der falschen Mappe; Wochen/Position falsch;
       Einträge werden in anderer Gestalt als in CLIE geschrieben (Zahlen als Text, unbekannte Felder weg,
       Formeln gespeichert); Today zeigt fremde Einheiten oder das Ergebnis landet nicht im Datensatz;
       CLIE-Daten (Sammlung selbst, fremde Sätze) werden beim Abgleich verändert. */
    const h0 = isoHeute(), T = n => plus(h0, n);
    const montag = (() => { const d = new Date(Number(h0.slice(0, 4)), Number(h0.slice(5, 7)) - 1, Number(h0.slice(8, 10))); const wt = d.getDay() || 7; return plus(h0, 1 - wt); })();
    const b = bestand();
    const felder = [{ id: 'dat', name: 'Datum', typ: 'datum', spalte: true, standard: 'heute' }, { id: 'sport', name: 'Sport', typ: 'auswahl', werte: ['Lauf', 'Rad'] },
      { id: 'einheit', name: 'Einheit', typ: 'text', spalte: true }, { id: 'pmin', name: 'Plan Min', typ: 'zahl', summe: 'summe' }, { id: 'pkm', name: 'Plan km', typ: 'zahl' },
      { id: 'imin', name: 'Ist Min', typ: 'zahl', summe: 'summe' }, { id: 'ikm', name: 'Ist km', typ: 'zahl' },
      { id: 'ergebnis', name: 'Ergebnis', typ: 'auswahl', werte: ['geschafft', 'teilweise', 'ausgefallen'], spalte: true },
      { id: 'gefuehl', name: 'Gefühl', typ: 'bewertung' }, { id: 'pace', name: 'Pace min/km', typ: 'formel', formel: '[Ist Min] / [Ist km]', dez: 2 }];
    b.sammlungen = [{ id: 'sa-hm', name: 'Training HM 2027', art: 'training', felder, rollen: { datum: 'dat', sport: 'sport', einheit: 'einheit', pmin: 'pmin', pkm: 'pkm', imin: 'imin', ikm: 'ikm', ergebnis: 'ergebnis', wochenziel: 'wziel' },
      werte: [{ id: 'wziel', name: 'Wochenziel', wert: 3, einheit: 'h' }], geaendert: 5 },
      { id: 'sa-bud', name: 'Budget Carport', art: 'budget', felder: [{ id: 'posten', name: 'Posten', typ: 'text', spalte: true }, { id: 'plan', name: 'Plan', typ: 'betrag', spalte: true, summe: 'summe' }], geaendert: 5 },
      { id: 'sa-vorl', name: 'Vorlage', art: 'frei', vorlage: true, felder: [], geaendert: 5 }];
    b.datensaetze = [{ id: 'd1', sammlung: 'sa-hm', werte: { dat: plus(montag, -7), sport: 'Lauf', einheit: 'Locker', pmin: 30, pkm: 5, imin: 31, ikm: 5.2, ergebnis: 'geschafft' }, geaendert: 5 },
      { id: 'd2', sammlung: 'sa-hm', werte: { dat: h0, sport: 'Lauf', einheit: 'Intervalle', pmin: 40, pkm: 7, fremd: 'bleibt' }, geaendert: 5 },
      { id: 'd3', sammlung: 'sa-bud', werte: { posten: 'Holz', plan: 2400 }, geaendert: 5 }];
    b.mappen = [{ id: 'mp-p-lauf', art: 'projekt', projektId: 'p-lauf', dokumente: [], sammlungId: 'sa-hm', geaendert: 5 }];
    b.projekte.filter(p => p.id === 'p-lauf')[0].ende = '2027-06-20';
    const sb = mitBestand(b), S = sb.S;
    sb.S.sync.token = 't'; sb.S.sync.ablauf = Date.now() + 3600000;
    S.innerWidth = 1600; S.innerHeight = 1000; S.zeichne();
    pruefe(S.saAlle().map(x => x.id).join() === 'sa-bud,sa-hm', 'Auswahl: alle Sammlungen aus CLIE (nach Name), ohne Vorlagen');
    S.mappeBearbeiten('p-pv');
    pruefe(/id="fSammlung"[\s\S]*value="sa-hm"[^>]*>» Training HM 2027/.test(fenster(sb)), 'Mappe bearbeiten: Sammlung wählbar (Training mit »)');
    S.fensterZu();
    S.mappeOeffnen('p-lauf');
    let h = inhalt(sb);
    pruefe(/reiterWahl\('sammlung'\)/.test(h) && /Programm</.test(h), 'Trennblatt „Programm“ an der verknüpften Mappe');
    S.mappeOeffnen('p-pv');
    pruefe(!/reiterWahl\('sammlung'\)/.test(inhalt(sb)), 'Mappe ohne Sammlung: kein Trennblatt');
    S.mappeOeffnen('p-lauf'); S.reiterWahl('sammlung'); h = inhalt(sb);
    const pr = S.programmWochen(S.finde('projekte', 'p-lauf'), S.saFinden('sa-hm'));
    pruefe(pr.wochen[0].mo === plus(montag, -7) && pr.nr === 2 && pr.wochen[pr.n - 1].mo <= '2027-06-20' && plus(pr.wochen[pr.n - 1].mo, 7) > '2027-06-20', 'Wochen vom ersten Eintrag bis zum Ende der Mappe; jetzt Woche 2');
    pruefe(new RegExp('Woche 2 von ' + pr.n).test(h) && /class="pwk jetzt"/.test(h), '„Woche n von N“, laufende Woche markiert');
    pruefe(/class="echip ok"[^>]*>\S+ 5,2 km ✓</.test(h) && /class="echip heute"[^>]*>\S+ 7 km</.test(h), 'Einheiten als Chips: Ist-km mit ✓, heute markiert, Plan-km wenn noch kein Ist');
    pruefe(/noch nicht geplant/.test(h) && /weitere Wochen bis/.test(h), 'künftige Wochen leer „noch nicht geplant“, Rest zusammengefasst');
    pruefe(/class="pdiag"[\s\S]*Wochenziel 3 h/.test(h) && /KW \d+: Ist 0,5 h von 0,5 h geplant · 5,2 km/.test(h), 'Diagramm Plan/Ist je Woche mit Wochenziel');
    /* Eintrag anlegen */
    S.satzFenster('sa-hm', '', T(2));
    let f = fenster(sb);
    pruefe(/id="saF_dat" type="date" value="/.test(f) && f.indexOf('value="' + T(2) + '"') > 0 && /id="saF_pace" type="text" readonly/.test(f) && /<option value="geschafft">✓ geschafft/.test(f), 'Dialog mit den Feldern der Sammlung, Datum vorbelegt, Formel nur zum Lesen');
    sb.el('saF_dat').value = T(2); sb.el('saF_sport').value = 'Lauf'; sb.el('saF_einheit').value = '  Lang  '; sb.el('saF_pmin').value = '60'; sb.el('saF_pkm').value = '10,5';
    sb.el('saF_imin').value = ''; sb.el('saF_ikm').value = ''; sb.el('saF_ergebnis').value = ''; sb.el('saF_gefuehl').value = '0';
    S.satzOk('sa-hm', '');
    const neu = S.liste('datensaetze').filter(d => d.werte && d.werte.einheit === 'Lang')[0];
    pruefe(neu && neu.sammlung === 'sa-hm' && neu.werte.pmin === 60 && neu.werte.pkm === 10.5 && !('pace' in neu.werte) && !('imin' in neu.werte) && !('gefuehl' in neu.werte) && neu.angelegt && S.OFFEN['datensaetze|' + neu.id], 'neuer Eintrag in der Gestalt von CLIE (Zahlen als Zahl, Leeres weg, keine Formel)');
    /* Eintrag ändern: fremde Felder bleiben */
    S.satzFenster('sa-hm', 'd2');
    sb.el('saF_imin').value = '42'; sb.el('saF_ikm').value = '7'; sb.el('saF_ergebnis').value = 'teilweise';
    S.satzOk('sa-hm', 'd2');
    const d2 = S.liste('datensaetze').filter(d => d.id === 'd2')[0];
    pruefe(d2.werte.imin === 42 && d2.werte.ergebnis === 'teilweise' && d2.werte.fremd === 'bleibt' && d2.werte.einheit === 'Intervalle', 'Ändern: Werte gesetzt, unbekannte Felder bleiben');
    pruefe(S.saWertText(S.saFinden('sa-hm'), d2, felder[9]) === '6,00', 'Formel „Pace“ wie in CLIE gerechnet');
    /* Today */
    S.zumRegal(); h = (inhalt(sb).match(/<section class="todo">[\s\S]*?<\/section>/) || [''])[0];
    const tday = (inhalt(sb).match(/<section class="heute">[\s\S]*?<\/section>/) || [''])[0];
    pruefe(/<div class="bal">[\s\S]*<span class="rt" title="Training">»<\/span><span class="tt" onclick="satzFenster\('sa-hm','d2'\)">Intervalle · 7 km/.test(h) && !/Intervalle/.test(tday), 'To-Do „Heute“: Einheit des Tages in ihrer Kategorie (seit 0.33.0 nicht mehr in Today)');
    pruefe(/<button type="button" class="an" onclick="trainingErgebnis\('sa-hm','d2','teilweise'\)"/.test(h), 'To-Do: gesetztes Ergebnis markiert');
    S.trainingErgebnis('sa-hm', 'd2', 'geschafft');
    pruefe(S.liste('datensaetze').filter(d => d.id === 'd2')[0].werte.ergebnis === 'geschafft', '✓ in Today schreibt das Ergebnis in den Datensatz');
    S.trainingErgebnis('sa-hm', 'd2', 'geschafft');
    pruefe(!('ergebnis' in S.liste('datensaetze').filter(d => d.id === 'd2')[0].werte), 'nochmal ✓ nimmt es zurück');
    S.mappeBearbeiten('p-lauf'); sb.el('fSammlung').value = ''; S.mappeOk('p-lauf');
    pruefe(!S.mappeSatz('mp-p-lauf').sammlungId && !/trainingErgebnis/.test(inhalt(sb)), 'Verknüpfung lösen: Trennblatt und Today-Einheit weg, Daten bleiben');
    pruefe(S.liste('datensaetze').length === 4, 'die Datensätze selbst bleiben');
    S.mappeBearbeiten('p-lauf'); sb.el('fSammlung').value = 'sa-hm'; S.mappeOk('p-lauf');
    /* andere Sammlung: Tabelle */
    S.mappeBearbeiten('p-carport'); sb.el('fSammlung').value = 'sa-bud'; S.mappeOk('p-carport');
    S.mappeOeffnen('p-carport'); S.reiterWahl('sammlung'); h = inhalt(sb);
    pruefe(/<table class="satab">[\s\S]*Holz[\s\S]*2\.400 €[\s\S]*class="sum"/.test(h) && /＋ Eintrag/.test(h), 'andere Sammlung: Tabelle mit Summe, „＋ Eintrag“');
    /* Löschen */
    S.satzFenster('sa-bud', 'd3'); S.mp.satzLoeschen = 'd3'; S.satzFenster('sa-bud', 'd3');
    pruefe(/Er verschwindet auch in CLIE/.test(fenster(sb)), 'Löschen fragt nach');
    S.satzLoeschen('sa-bud', 'd3');
    pruefe(!S.liste('datensaetze').some(d => d.id === 'd3') && S.STEINE.some(g => g.s === 'datensaetze' && g.id === 'd3'), 'gelöscht mit Grabstein');
    /* Abgleich: Sammlungen unberührt, Datensätze kommen an */
    sb.drive.datei = JSON.stringify(b);
    const vorSam = JSON.stringify(b.sammlungen);
    await fertig(sb.S.abgleichen());
    const datei = JSON.parse(sb.drive.datei);
    pruefe(JSON.stringify(datei.sammlungen) === vorSam && datei.datensaetze.some(d => d.id === neu.id && d.werte.pkm === 10.5) && !datei.datensaetze.some(d => d.id === 'd3'), 'Abgleich: Sammlungen unverändert, neue Einträge drin, gelöschte weg');
  }

  /* ============================================================ */
  console.log('\n47. Deckel-Historie aus Spuren, Ansehen zählt (0.27.1)');
  {
    /* Fehlerart: die Bearbeitet-Tabelle zeigt nach der ersten Eintragung nur noch heute — der rückwirkend
       gezeigte Tag verschwindet; Erledigt-Tage, Routinen und Trainingstage fehlen; Einträge im Trainingsbuch
       zählen nicht; Spuren werden in die workbench.json geschrieben; künftige Tage erscheinen. */
    const h0 = isoHeute(), T = n => plus(h0, n), ms = d => new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)), 12).getTime();
    const b = bestand();
    b.projekte.filter(p => p.id === 'p-lauf')[0].geaendert = ms(T(-40));
    b.aufgaben.push({ id: 'sp1', titel: 'Erledigt', projektId: 'p-lauf', status: 'erledigt', erledigtAm: T(-20), planung: T(-20), geaendert: ms(T(-19)) });
    b.aufgaben.push({ id: 'sp2', titel: 'Routine', projektId: 'p-lauf', status: 'offen', planung: 'backlog', wiederholung: { takt: 'woche', intervall: 1, tage: [0, 1, 2, 3, 4, 5, 6] }, erledigtTage: [T(-15), T(-14), T(3)], geaendert: ms(T(-14)) });
    b.sammlungen = [{ id: 'sa1', name: 'Training', art: 'training', felder: [{ id: 'dat', name: 'Datum', typ: 'datum' }, { id: 'ikm', name: 'Ist km', typ: 'zahl' }, { id: 'erg', name: 'Ergebnis', typ: 'auswahl', werte: ['geschafft'] }],
      rollen: { datum: 'dat', ikm: 'ikm', ergebnis: 'erg' }, geaendert: 5 }];
    b.datensaetze = [{ id: 'x1', sammlung: 'sa1', werte: { dat: T(-10), ikm: 5 }, geaendert: ms(T(-10)) }, { id: 'x2', sammlung: 'sa1', werte: { dat: T(-8) }, geaendert: 5 }, { id: 'x3', sammlung: 'sa1', werte: { dat: T(2), erg: 'geschafft' }, geaendert: 5 }];
    b.mappen = [{ id: 'mp-p-lauf', art: 'projekt', projektId: 'p-lauf', dokumente: [], sammlungId: 'sa1', geaendert: 5 }];
    const sb = mitBestand(b), S = sb.S;
    const tage = S.bearbeitTage('p-lauf');
    pruefe([T(-40), T(-20), T(-19), T(-15), T(-14), T(-10)].every(d => tage.indexOf(d) >= 0), 'Spuren: letzte Änderung, erledigt am, Routinentage, Trainingstag mit Ist');
    pruefe(tage.indexOf(T(-8)) < 0 && tage.indexOf(T(3)) < 0 && tage.indexOf(T(2)) < 0, 'geplante Einheit ohne Ist und künftige Tage zählen nicht');
    pruefe(!S.mappeSatz('mp-p-lauf').bearbeitet && !Object.keys(S.OFFEN).length, 'Spuren werden nur gezeigt, nicht geschrieben');
    S.innerWidth = 1600; S.innerHeight = 1000;
    S.mappeOeffnen('p-lauf');
    const nach = S.bearbeitTage('p-lauf');
    pruefe(nach.indexOf(h0) >= 0 && [T(-40), T(-20), T(-10)].every(d => nach.indexOf(d) >= 0), 'nach dem ersten Eintrag bleibt die Historie stehen (Fehler aus 0.22.0)');
    S.zumRegal();
    const ds = S.liste('datensaetze').filter(d => d.id === 'x2')[0];
    ds.werte.ikm = 4; S.mappeSatz('mp-p-lauf').bearbeitet = []; S.merken('datensaetze', ds);
    pruefe(JSON.stringify(S.mappeSatz('mp-p-lauf').bearbeitet) === JSON.stringify([h0]), 'ein Eintrag im verknüpften Trainingsbuch zählt als Bearbeitung der Mappe');
  }

  /* ============================================================ */
  console.log('\n48. Trainingsbuch als Tabelle im Programm (0.27.2)');
  {
    /* Fehlerart: im Programm sind nur Chips zu sehen — die einzelnen Einträge mit allen Werten fehlen
       oder lassen sich nicht öffnen; der Filter „Diese Woche“ zeigt Fremdes. */
    const h0 = isoHeute(), T = n => plus(h0, n);
    const b = bestand();
    b.sammlungen = [{ id: 'sa1', name: 'Training', art: 'training', felder: [{ id: 'dat', name: 'Datum', typ: 'datum', spalte: true }, { id: 'ein', name: 'Einheit', typ: 'text', spalte: true },
      { id: 'pkm', name: 'Plan km', typ: 'zahl' }, { id: 'ikm', name: 'Ist km', typ: 'zahl' }, { id: 'imin', name: 'Ist Min', typ: 'zahl' }, { id: 'erg', name: 'Ergebnis', typ: 'auswahl', werte: ['geschafft'], spalte: true },
      { id: 'pace', name: 'Pace', typ: 'formel', formel: '[Ist Min] / [Ist km]', dez: 2 }, { id: 'notiz', name: 'Notiz', typ: 'text' }],
      rollen: { datum: 'dat', einheit: 'ein', pkm: 'pkm', ikm: 'ikm', imin: 'imin', ergebnis: 'erg' }, geaendert: 5 }];
    b.datensaetze = [{ id: 'x1', sammlung: 'sa1', werte: { dat: T(-30), ein: 'Alt', ikm: 5, imin: 30, erg: 'geschafft' }, geaendert: 5 },
                     { id: 'x2', sammlung: 'sa1', werte: { dat: h0, ein: 'Heute', pkm: 6, notiz: 'unsichtbar' }, geaendert: 5 }];
    b.mappen = [{ id: 'mp-p-lauf', art: 'projekt', projektId: 'p-lauf', dokumente: [], sammlungId: 'sa1', geaendert: 5 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    S.mappeOeffnen('p-lauf'); S.reiterWahl('sammlung');
    let h = inhalt(sb);
    const tab = (h.match(/Trainingsbuch · alle Einheiten[\s\S]*?<\/table>/) || [''])[0];
    const kopf = [...tab.matchAll(/<th>([^<]*)<\/th>/g)].map(x => x[1]).join('|');
    pruefe(kopf === 'Datum|Einheit|Plan km|Ist km|Ist Min|Ergebnis|Pace', 'Spalten: Datum, Einheit, Plan/Ist km, Ist Min, Ergebnis, Formeln');
    pruefe(/<tr onclick="satzFenster\('sa1','x2'\)">[\s\S]*Heute[\s\S]*<tr onclick="satzFenster\('sa1','x1'\)">[\s\S]*Alt[\s\S]*✓[\s\S]*6,00/.test(tab), 'alle Einheiten, die neueste oben, Ergebnis als ✓, Pace gerechnet; Zeile öffnet den Eintrag');
    S.mp.saFilter = 'woche'; S.zeichne(); h = inhalt(sb);
    const tw = (h.match(/Trainingsbuch · alle Einheiten[\s\S]*?<\/table>/) || [''])[0];
    pruefe(/Heute/.test(tw) && !/>Alt</.test(tw), '„Diese Woche“: nur die Einheiten dieser Woche');
  }

  /* ============================================================ */
  console.log('\n49. Akten: Bearbeitet-Tabelle wächst nach unten (0.27.3)');
  {
    /* Fehlerart: auf der Akte steht immer nur eine Zeile (vier Tage), obwohl Platz ist; oder bei vielen
       Tagen fallen die neuesten statt der ältesten heraus. */
    const T = 86400000, basis = Date.now();
    const b = bestand();
    const tage = []; for (let i = 13; i >= 1; i--) { const d = new Date(basis - i * T); tage.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); }
    b.mappen = [{ id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', dokumente: [], bearbeitet: tage, geaendert: 5 }];
    const sb = mitBestand(b), S = sb.S;
    const alle = S.bearbeitTage('p-pv');
    const h = S.bearbHtml('p-pv', 0);
    const z = [...h.matchAll(/<span class="bz( bzu)?">([^<]*)<\/span>/g)].map(x => x[2]);
    pruefe(/class="bearb wachsend"><span class="bkopf">Bearbeitet<\/span><span class="bwrap"><span class="bgitter">/.test(h), 'Akte: wachsende Tabelle');
    pruefe(z.length === Math.ceil(alle.length / 4) * 4 && z.filter(x => x).length === alle.length && z[alle.length - 1] === S.kurzDatum(alle[alle.length - 1]) && z[0] === S.kurzDatum(alle[0]), 'so viele Zeilen wie Tage, der jüngste zuletzt, leere Felder nur in der letzten Zeile');
    pruefe(/\.bearb\.wachsend \.bwrap\{display:flex;flex-direction:column;justify-content:flex-end;min-height:0;overflow:hidden/.test(QUELLE) && /\.bearb\.wachsend\{[^}]*flex:0 1 auto;min-height:0;overflow:hidden/.test(QUELLE), 'zu viele Zeilen: unten verankert, oben (die ältesten) abgeschnitten');
  }

  /* ============================================================ */
  console.log('\n50. Haftzettel auf Today / To-Do ziehen wird Aufgabe (0.28.0)');
  {
    /* Fehlerart: der Zettel landet nicht als Aufgabe, der Dialog ist leer oder ohne „heute“; der Zettel
       verschwindet schon bei Abbrechen oder bleibt nach OK kleben; Akten haben keinen Vorrang mehr. */
    const h0 = isoHeute();
    const b = bestand();
    b.zettel = [{ id: 'zt-1', text: 'Zahnarzt anrufen\nwegen Termin im Januar\nVormittags', farbe: '#fff59d', x: 20, y: 40, geaendert: 5 },
                { id: 'zt-2', text: '', farbe: '#fff59d', x: 220, y: 40, geaendert: 5 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000; S.zeichne();
    /* Ziel unter dem Finger */
    const knoten = was => ({ closest: sel => (sel.indexOf(was) >= 0 ? {} : null) });
    S.document.elementFromPoint = () => knoten('section.heute');
    pruefe(S.ablageUnter(1, 1, null) === 'heute', 'über Today: Ziel „heute“');
    S.document.elementFromPoint = () => knoten('section.todo');
    pruefe(S.ablageUnter(1, 1, null) === 'todo', 'über dem To-Do: Ziel „todo“');
    S.document.elementFromPoint = () => knoten('[data-ablage="heute"]');
    pruefe(S.ablageUnter(1, 1, null) === 'heute', 'hochkant über dem Knopf „Tag“: Ziel „heute“');
    S.document.elementFromPoint = () => knoten('nichts');
    pruefe(S.ablageUnter(1, 1, null) === '', 'anderswo: kein Ziel');
    /* Dialog */
    S.zettelAufgabeFenster('zt-1', 'todo');
    let f = fenster(sb);
    pruefe(/Neue Aufgabe <small class="vomzettel">vom Haftzettel<\/small>/.test(f) && />Zahnarzt anrufen<\/textarea>/.test(f) && />wegen Termin im Januar\nVormittags<\/textarea>/.test(f), 'Dialog: erste Zeile Titel, Rest Notiz');
    pruefe(f.indexOf('id="fDatum" type="date" value="' + h0 + '"') > 0 && /class="an" onclick="aufgabeTagWahl\('heute'\)"/.test(f), 'geplant für heute vorbelegt');
    S.fensterZu();
    pruefe(S.finde('zettel', 'zt-1') && !S.liste('aufgaben').some(a => a.titel === 'Zahnarzt anrufen'), 'Abbrechen: Zettel bleibt, keine Aufgabe');
    S.tdGehe(1);
    S.zettelAufgabeFenster('zt-1', 'heute');
    pruefe(fenster(sb).indexOf('id="fDatum" type="date" value="' + plus(h0, 1) + '"') > 0, 'auf Today: der Tag, der gerade zu sehen ist');
    S.tdGehe(0);
    S.zettelAufgabeFenster('zt-1', 'heute');
    sb.el('fTitel').value = 'Zahnarzt anrufen'; sb.el('fNotiz').value = 'wegen Termin im Januar\nVormittags'; sb.el('fDatum').value = h0; sb.el('fZeit').value = '';
    sb.el('fDeadline').value = ''; sb.el('fOneNote').value = ''; sb.el('fBereich').value = ''; sb.el('fProjekt').value = ''; sb.el('fPrivat').checked = false;
    S.aufgabeOk();
    const a = S.liste('aufgaben').filter(x => x.titel === 'Zahnarzt anrufen')[0];
    pruefe(a && a.planung === h0 && a.beschreibung === 'wegen Termin im Januar\nVormittags' && a.status === 'offen', 'OK: Aufgabe für heute, Notiz aus dem Zettel');
    pruefe(!S.finde('zettel', 'zt-1') && S.STEINE.some(g => g.s === 'zettel' && g.id === 'zt-1'), 'OK: der Zettel ist weg (mit Grabstein)');
    S.aufgabeFenster('', '', h0);
    pruefe(!/vom Haftzettel/.test(fenster(sb)) && !S.mp.af.zettel, 'normale neue Aufgabe: kein Zettelbezug');
    S.fensterZu();
    S.zettelAufgabeFenster('zt-2', 'todo');
    pruefe(!S.mp.fenster && /noch leer/.test(sb.el('meldung').textContent), 'leerer Zettel: nur ein Hinweis');
    pruefe(/if \(z\.ziel\) \{ zettelInAkte\(z\.id, z\.ziel\); return; \}\s*if \(z\.ablage\)/.test(SKRIPT), 'eine Akte unter dem Zettel hat Vorrang');
  }

  /* ============================================================ */
  console.log('\n51. Haftzettel im Innendeckel der offenen Mappe (0.29.0)');
  {
    /* Fehlerart: Mappen-Zettel tauchen auf der Schreibtisch-Pinnwand auf (oder umgekehrt), kleben nicht am Foto,
       verschwinden, wenn das Foto nicht zu sehen ist, oder lassen sich nicht zurück auf den Schreibtisch legen. */
    const b = bestand();
    b.zettel = [{ id: 'zt-t', text: 'Schreibtisch', farbe: '#fff59d', x: 20, y: 40, geaendert: 5 },
                { id: 'zt-f', text: 'frei im Deckel', farbe: '#f8bbd0', mappe: 'p-pv', px: 30, py: 40, geaendert: 5 },
                { id: 'zt-a', text: 'Seite 3 prüfen', farbe: '#c5e1a5', mappe: 'p-pv', an: 'f-1', ax: 20, ay: 30, px: 10, py: 10, geaendert: 5 }];
    const sb = mitBestand(b), S = sb.S;
    pruefe(S.zettelListe().map(z => z.id).join() === 'zt-t', 'Schreibtisch-Pinnwand zeigt nur Zettel ohne Mappe');
    pruefe(S.mappeZettel('p-pv').length === 2 && !S.mappeZettel('').length, 'Zettel der Mappe über z.mappe');
    pruefe(S.deckelSchluessel({ id: 'mp-p-pv', projektId: 'p-pv' }) === 'p-pv' && S.deckelSchluessel({ id: 'mp-plan' }) === 'mp-plan', 'Schlüssel: Projekt-Id bzw. Id der Sondermappe');
    let h = S.deckelZettelHtml({ id: 'mp-p-pv', projektId: 'p-pv' }, ['f-1']);
    pruefe(/class="zschicht" data-zdeckel="p-pv"/.test(h) && /data-zettel="zt-f" data-wo="mappe" style="left:30%;top:40%/.test(h) && h.indexOf('zt-a') < 0 && /zettelNeuInMappe\('p-pv'\)/.test(h), 'Schicht: freie Zettel in Prozent, Zettelblock');
    h = S.deckelZettelHtml({ id: 'mp-p-pv', projektId: 'p-pv' }, []);
    pruefe(/data-zettel="zt-a" data-wo="mappe" style="left:10%;top:10%/.test(h), 'Foto nicht zu sehen: der Zettel bleibt frei sichtbar (px/py)');
    h = S.angeklebtHtml('p-pv', 'f-1');
    pruefe(/class="zettel mz klebt" data-zettel="zt-a"[^>]*left:20%;top:30%/.test(h) && /📌/.test(h), 'am Foto: im Platz des Fotos, mit 📌');
    pruefe(/class="fotoplatz" data-dok="' \+ esc\(f\.id\) \+ '"/.test(SKRIPT) && /angeklebtHtml\(key, f\.id\)/.test(SKRIPT), 'jedes Foto hat seinen Platz mit den Zetteln daran');
    pruefe(S.ordnerDoppel('x', 'y', [], 'deckblatt', '#000').indexOf('class="zleiste" data-zleiste="1"') > 0 && /data-zettel="zt-t" data-wo="mini"/.test(S.ordnerDoppel('x', 'y', [], 'deckblatt', '#000')), 'offene Mappe: Leiste mit den Schreibtisch-Zetteln');
    pruefe(S.ordnerDoppel('<div class="vorderseite">', 'y', [], 'deckblatt', '#000').indexOf('zleiste') < 0, 'Vorderseite: keine Leiste');
    /* Ablegen */
    const rect = (l, t, w, hh) => ({ getBoundingClientRect: () => ({ left: l, top: t, width: w, height: hh }) });
    const deck = rect(100, 100, 400, 600), platz = rect(150, 200, 200, 160), el = rect(190, 248, 120, 90);
    const zt = S.finde('zettel', 'zt-t');
    S.zettelAblegen(zt, { art: 'dok', key: 'p-pv', deckel: deck, platz: platz, fid: 'f-2' }, el);
    pruefe(zt.mappe === 'p-pv' && zt.an === 'f-2' && zt.ax === 20 && zt.ay === 30 && zt.px === 22.5 && zt.py === 24.7 && S.OFFEN['zettel|zt-t'], 'auf ein Foto: klebt dort (Prozent im Foto), gemerkt');
    S.zettelAblegen(zt, { art: 'deckel', key: 'p-pv', deckel: deck }, el);
    pruefe(zt.mappe === 'p-pv' && !('an' in zt) && zt.px === 22.5, 'frei auf den Deckel: löst sich vom Foto');
    S.zettelAblegen(zt, { art: 'leiste' }, el);
    pruefe(!('mappe' in zt) && S.zettelListe().some(z => z.id === 'zt-t') && zt.text === 'Schreibtisch' && zt.farbe === '#fff59d', 'in die Leiste: zurück auf dem Schreibtisch, Text und Farbe bleiben');
    S.zettelNeuInMappe('p-pv');
    const nz = S.mappeZettel('p-pv').filter(z => ['zt-f', 'zt-a'].indexOf(z.id) < 0)[0];
    pruefe(nz && nz.mappe === 'p-pv' && nz.px >= 0 && nz.py >= 0 && !S.zettelListe().some(z => z.id === nz.id), 'Zettelblock: neuer Zettel im Deckel, nicht auf dem Schreibtisch');
    S.zettelText('zt-t', 'Schreibtisch');
    S.zettelInAkte('zt-t', 'p-pv');
    pruefe(/zettelAufDeckel\('zt-t','p-pv'\)">auf den Innendeckel/.test(fenster(sb)), 'Akte-Dialog: auch „auf den Innendeckel“');
    S.zettelAufDeckel('zt-t', 'p-pv');
    pruefe(S.finde('zettel', 'zt-t').mappe === 'p-pv' && !S.mp.fenster, 'auf den Innendeckel: klebt in der Mappe');
    pruefe(/if \(z\.ablage\) \{[^\n]*\}\s*if \(z\.frei\)/.test(SKRIPT), 'aus der Mappe auf Today/To-Do: wird Aufgabe (vor dem Ablegen geprüft)');
    pruefe(/document\.body\.appendChild\(el\)/.test(SKRIPT) && /el\.style\.position = 'fixed'/.test(SKRIPT), 'beim Ziehen aus der Mappe: über allem (nicht abgeschnitten)');
  }

  /* ============================================================ */
  console.log('\n52. Kopfwerte und Diagramme der Sammlung wie in CLIE (0.30.0)');
  {
    /* Fehlerart: in der Mappe fehlen Kopfwerte/Diagramme, die in CLIE eingerichtet sind; Werte weichen von CLIE ab
       (letzter Wert, Zeitraum, Formeln mit vorher[…] oder [Sammlung: Wert]); der Zeitraum wird nicht gemerkt. */
    const h0 = isoHeute(), T = n => plus(h0, n);
    const b = bestand();
    b.sammlungen = [{ id: 'sa-g', name: 'Gewicht', art: 'frei', geaendert: 5,
      felder: [{ id: 'dat', name: 'Datum', typ: 'datum', spalte: true }, { id: 'kg', name: 'Gewicht', typ: 'zahl', spalte: true },
               { id: 'ort', name: 'Waage', typ: 'auswahl', werte: ['Bad', 'Gym'] },
               { id: 'bmi', name: 'BMI', typ: 'formel', formel: '[Gewicht] / ([Größe] × [Größe])', dez: 1 },
               { id: 'ab', name: 'Abnahme', typ: 'formel', formel: 'vorher[Gewicht] − [Gewicht]', dez: 1 }],
      werte: [{ id: 'w1', name: 'Zielgewicht', wert: 78 }, { id: 'w2', name: 'Größe', wert: 1.78 }],
      kopfwerte: [{ art: 'wert', wert: 'w1' }, { art: 'letzter', feld: 'kg', name: 'Aktuelles Gewicht' }, { art: 'letzter', feld: 'bmi' },
                  { art: 'anzahl' }, { art: 'schnitt', feld: 'kg', zeitraum: '30' }, { art: 'fremd', ref: 'Training: Ist km' }],
      diagramme: [{ art: 'linie', feld: 'kg', wie: 'eintrag', ziel: 'w1' }, { art: 'zeit', feld: 'kg', wie: 'schnitt', takt: 'woche' }, { art: 'torte', gruppe: 'ort', wie: 'anzahl' }] },
      { id: 'sa-t', name: 'Training', art: 'frei', geaendert: 5, felder: [{ id: 'dat', name: 'Datum', typ: 'datum' }, { id: 'ikm', name: 'Ist km', typ: 'zahl' }] }];
    b.datensaetze = [{ id: 'g1', sammlung: 'sa-g', werte: { dat: T(-60), kg: 106, ort: 'Bad' }, geaendert: 5 },
      { id: 'g2', sammlung: 'sa-g', werte: { dat: T(-14), kg: 103.5, ort: 'Bad' }, geaendert: 5 },
      { id: 'g3', sammlung: 'sa-g', werte: { dat: T(-3), kg: 102.7, ort: 'Gym' }, geaendert: 5 },
      { id: 't1', sammlung: 'sa-t', werte: { dat: T(-2), ikm: 6.5 }, geaendert: 5 }];
    b.mappen = [{ id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', dokumente: [], sammlungId: 'sa-g', geaendert: 5 }];
    const sb = mitBestand(b), S = sb.S, s = S.saFinden('sa-g');
    pruefe(S.saFormelWert(s, S.finde('datensaetze', 'g3'), s.felder[4], 0) === 103.5 - 102.7 || Math.abs(S.saFormelWert(s, S.finde('datensaetze', 'g3'), s.felder[4], 0) - 0.8) < 1e-9, 'Formel mit vorher[…]: der Eintrag davor');
    pruefe(S.saFremdZahl('Training: Ist km', '', 0) === 6.5, 'Verweis [Sammlung: Wert] auf eine andere Sammlung');
    const kw = S.saKopfwerteHtml(s);
    pruefe(/<small>Zielgewicht<\/small><b>78<\/b>/.test(kw) && /<small>Aktuelles Gewicht<\/small><b>102,7<\/b>/.test(kw) && /<small>BMI<\/small><b>32,4<\/b>/.test(kw), 'Kopfwerte: fester Wert, letzter Wert, Formel (BMI)');
    pruefe(/<small>Anzahl der Einträge<\/small><b>3<\/b>/.test(kw) && /<small>Ø Gewicht · letzte 30 Tage<\/small><b>103,1<\/b>/.test(kw) && /<small>Ist km<\/small><b>6,5<\/b>/.test(kw), 'Kopfwerte: Anzahl, Ø mit Zeitraum, aus anderer Sammlung');
    pruefe(/class="sakw drei"/.test(kw), 'ab fünf Kacheln drei nebeneinander');
    const dia = S.saDiagrammeHtml(s);
    pruefe((dia.match(/class="sadia"/g) || []).length === 3 && /<span>Gewicht<\/span><small>▼ −3,3<\/small>/.test(dia) && /Zielgewicht 78/.test(dia), 'Diagramme: Linie mit Ziellinie und Veränderung im Zeitraum (3 M)');
    pruefe(/Gewicht je Woche/.test(dia) && /KW \d+/.test(dia) && /Anteile Einträge je Waage/.test(dia) && /67 %/.test(dia), 'Balken je Woche und Torte');
    pruefe(/<b>3 M<\/b>/.test(dia), 'Zeitraum: Standard 3 M');
    S.saDiaZrUm('sa-g', 1);
    pruefe(S.saDiaZr(s) === '365' && JSON.parse(S.localStorage.getItem('mappen-pult')).saZeitraum['sa-g'] === '365', 'Zeitraum umschalten — auf dem Gerät gemerkt (mappen-pult)');
    S.saDiaZrUm('sa-g', -2);
    pruefe(S.saDiaZr(s) === '30' && /<span>Gewicht<\/span><small>▼ −0,8<\/small>/.test(S.saDiagrammeHtml(s)), '1 M: nur die Werte des letzten Monats');
    S.mappeOeffnen('p-pv'); S.reiterWahl('sammlung');
    const h = inhalt(sb);
    pruefe(h.indexOf('class="sakw') > 0 && h.indexOf('class="sadias"') > h.indexOf('class="sakw') && h.indexOf('class="satab"') > h.indexOf('class="sadias"'), 'Trennblatt: Kopfwerte, dann Diagramme, dann die Tabelle');
    pruefe(S.saKopfwerteHtml(S.saFinden('sa-t')) === '' && S.saDiagrammeHtml(S.saFinden('sa-t')) === '', 'ohne Einrichtung in CLIE: nichts zusätzlich');
  }

  /* ============================================================ */
  console.log('\n53. Haftzettel: Getipptes überlebt das Neuzeichnen (0.31.0)');
  {
    /* Fehlerart: der Abgleich zeichnet neu, während getippt wird — der Zettel springt auf den gespeicherten
       (leeren) Stand zurück, der Cursor ist weg; Text wird erst beim Verlassen gespeichert. */
    const b = bestand();
    b.zettel = [{ id: 'zt-1', text: '', farbe: '#fff59d', x: 20, y: 40, geaendert: 5 }];
    const sb = mitBestand(b), S = sb.S;
    pruefe((QUELLE.match(/oninput="zettelTippen\(/g) || []).length === 2, 'beide Zettelarten speichern schon beim Tippen');
    S.zettelTippen('zt-1', 'Zahn');
    pruefe(S.finde('zettel', 'zt-1').text === '' && ('zt-1' in S.ZETTEL_TIPP), 'beim Tippen: kurz verzögert (kein Speichern bei jedem Zeichen)');
    /* aktiver Zettel beim Neuzeichnen */
    let fokus = null, auswahl = null;
    const ta = { tagName: 'TEXTAREA', value: 'Zahnarzt anrufen', selectionStart: 8, selectionEnd: 8, scrollTop: 0,
                 closest: sel => (sel === '[data-zettel]' ? { getAttribute: () => 'zt-1' } : null) };
    const neu = { focus: () => { fokus = 'zt-1'; }, setSelectionRange: (a, e) => { auswahl = [a, e]; }, scrollTop: 0 };
    const altAktiv = S.document.activeElement, altQs = S.document.querySelector;
    S.document.activeElement = ta;
    S.document.querySelector = sel => (sel === '[data-zettel="zt-1"] textarea' ? neu : (altQs ? altQs.call(S.document, sel) : null));
    S.zeichne();
    pruefe(S.finde('zettel', 'zt-1').text === 'Zahnarzt anrufen' && S.OFFEN['zettel|zt-1'] && !('zt-1' in S.ZETTEL_TIPP), 'vor dem Neuzeichnen: der getippte Text ist gespeichert');
    pruefe(fokus === 'zt-1' && auswahl && auswahl[0] === 8 && auswahl[1] === 8, 'nach dem Neuzeichnen: Cursor wieder an derselben Stelle');
    S.document.activeElement = altAktiv; S.document.querySelector = altQs;
    pruefe(/zettelVorher = zettelFokusVorher\(\)[\s\S]{0,400}i\.innerHTML = html;[\s\S]{0,120}zettelFokusNachher\(zettelVorher\)/.test(SKRIPT), 'zeichne: sichern vorher, Fokus nachher');
  }

  /* ============================================================ */
  console.log('\n54. Eigene Farbe je Mappe (0.31.0)');
  {
    /* Fehlerart: die gewählte Farbe erscheint nicht überall (Akte, Register, offene Mappe, Verweise), geht beim
       Speichern verloren oder überschreibt den Bereich; ohne Wahl muss die Bereichsfarbe bleiben. */
    const b = bestand();
    const sb = mitBestand(b), S = sb.S;
    const p = S.finde('projekte', 'p-pv'), std = S.farbeVon(S.projektBereich(p));
    pruefe(S.mappeFarbe(p) === std, 'ohne Wahl: Farbe des Bereichs');
    S.mappeBearbeiten('p-pv');
    let f = fenster(sb);
    pruefe(/Farbe der Mappe/.test(f) && /class="fchip std an"/.test(f) && (f.match(/class="fchip"/g) || []).length === 12 && /id="fFarbeFrei" type="color"/.test(f), 'Dialog: Standard gewählt, 12 Farben, eigene Farbe');
    sb.el('fFarbe').value = '#2d4a7a';
    S.mappeOk('p-pv');
    const m = S.mappeVon(p);
    pruefe(m.farbe === '#2d4a7a' && S.mappeFarbe(p) === '#2d4a7a' && S.projektBereich(p) && S.OFFEN['mappen|' + m.id], 'gespeichert an der Mappe (synchronisiert), Bereich bleibt');
    pruefe(S.eintragVon(p).farbe === '#2d4a7a', 'Akte/Register/Schublade nehmen die Farbe');
    S.mappeOeffnen('p-pv');
    pruefe(inhalt(sb).indexOf('#2d4a7a') > 0, 'aufgeklappte Mappe in der Farbe');
    S.mappeBearbeiten('p-pv');
    pruefe(/class="fchip an" data-f="#2d4a7a"/.test(fenster(sb)), 'Dialog zeigt die gewählte Farbe');
    sb.el('fFarbe').value = '';
    S.mappeOk('p-pv');
    pruefe(!('farbe' in S.mappeVon(p)) && S.mappeFarbe(p) === std, 'zurück auf Standard: Feld entfernt, Bereichsfarbe');
    pruefe(!S.farbeOk('red') && !S.farbeOk('#12345') && S.farbeOk('#A1b2C3'), 'nur gültige Farben (#rrggbb)');
    pruefe(S.dokOrdnerFarbe({ farbe: '#3e5c3a' }) === '#3e5c3a' && S.dokOrdnerFarbe({}) === S.farbeVon(''), 'Dokumentenordner: eigene Farbe oder Bereich');
  }

  /* ============================================================ */
  console.log('\n55. Aufgabe mit Notiz oder Mappe verknüpft (0.32.0)');
  {
    /* Fehlerart: Verknüpfung geht beim Speichern verloren, 📎 fehlt in Today/To-Do, die Notiz erscheint nicht neben
       dem Dialog, Abhaken in der Notiz wird nicht gespeichert, eine gelöschte Notiz bringt den Dialog zum Absturz. */
    const h0 = isoHeute();
    const b = bestand();
    b.gedanken = (b.gedanken || []).concat([{ id: 'g-pack', titel: 'Packliste Gardasee', text: '[x] Laufschuhe\n[] Badesachen\n[] Ausweise', geaendert: 5 },
                                            { id: 'g-ideen', titel: 'Ideen Carport', text: 'Holz oder Stahl', geaendert: 4 }]);
    b.aufgaben = (b.aufgaben || []).concat([{ id: 'a-koffer', titel: 'Koffer packen', status: 'offen', planung: h0, kontext: 'privat', geaendert: 5 }]);
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    S.aufgabeFenster('', 'a-koffer');
    pruefe(/Verknüpft:/.test(fenster(sb)) && /aufgabeVerweisWahl\('notiz'\)">\+ Notiz/.test(fenster(sb)) && !/class="afzwei"/.test(fenster(sb)), 'Dialog: Feld „Verknüpft“, ohne Notiz einspaltig');
    S.aufgabeVerweisWahl('notiz');
    pruefe(/📝 Packliste Gardasee/.test(fenster(sb)) && /📝 Ideen Carport/.test(fenster(sb)), 'Auswahl: freie Notizen');
    S.aufgabeVerweisSuchen('pack');
    pruefe(/Packliste/.test(sb.el('fVListe').innerHTML) && !/Ideen/.test(sb.el('fVListe').innerHTML), 'Suche in der Auswahl');
    S.aufgabeVerweisDazu('notiz', 'g-pack');
    let f = fenster(sb);
    pruefe(/class="afzwei"/.test(f) && /<h4>Packliste Gardasee<\/h4>/.test(f) && /mdHaken\('afnotiz','g-pack',1\)/.test(f), 'Notiz liegt neben dem Dialog, Kästchen abhakbar');
    S.aufgabeVerweisWahl('mappe'); S.aufgabeVerweisDazu('mappe', 'p-pv');
    pruefe(/📁 PV, Speicher, Wallbox/.test(fenster(sb)) && /class="vreiter"/.test(fenster(sb)), 'Mappe dazu: Reiter über der Notiz');
    S.aufgabeOk();
    const a = S.finde('aufgaben', 'a-koffer');
    pruefe(JSON.stringify(a.verweise) === JSON.stringify([{ art: 'notiz', id: 'g-pack' }, { art: 'mappe', id: 'p-pv' }]) && S.OFFEN['aufgaben|a-koffer'], 'gespeichert als verweise an der Aufgabe');
    S.zeichne();
    const todo = S.todoZeileHtml(a), heute = S.aufgabeZeileHtml(a, '', h0);
    pruefe(/class="vclip"[^>]*>📎/.test(todo) && /class="vclip"[^>]*>📎/.test(heute), '📎 im To-Do und in Today');
    S.aufgabeFenster('', 'a-koffer');
    pruefe(/<h4>Packliste Gardasee<\/h4>/.test(fenster(sb)), 'Aufgabe öffnen: die Notiz ist gleich offen');
    S.mdHaken('afnotiz', 'g-pack', 1);
    pruefe(S.finde('gedanken', 'g-pack').text === '[x] Laufschuhe\n[x] Badesachen\n[] Ausweise' && S.OFFEN['gedanken|g-pack'] && /<h4>Packliste Gardasee<\/h4>/.test(fenster(sb)), 'Abhaken im Dialog: in der Notiz gespeichert, Dialog bleibt');
    S.aufgabeVerweisWeg(1);
    S.aufgabeOk();
    pruefe(JSON.stringify(S.finde('aufgaben', 'a-koffer').verweise) === JSON.stringify([{ art: 'notiz', id: 'g-pack' }]), 'Verknüpfung entfernen');
    S.entfernen('gedanken', 'g-pack');
    pruefe(S.verweisClipHtml(S.finde('aufgaben', 'a-koffer')) === '', 'Notiz gelöscht: kein 📎');
    S.aufgabeFenster('', 'a-koffer');
    pruefe(/class="vchip tot/.test(fenster(sb)) && /Notiz gelöscht/.test(fenster(sb)) && !/class="afzwei"/.test(fenster(sb)), 'Notiz gelöscht: Kärtchen durchgestrichen, Dialog einspaltig');
    S.fensterZu();
  }

  /* ============================================================ */
  console.log('\n56. Today nur Termine/Deadlines, To-Do „Heute“ nach Kategorien (0.33.0)');
  {
    /* Fehlerart: Aufgaben tauchen wieder in Today auf oder fehlen im To-Do; das To-Do startet nicht auf „Heute“;
       Gruppen nicht nach Kategorie oder in falscher Reihenfolge; Aufgaben mit Uhrzeit nicht vorn; Teiler nicht 40/60. */
    const h0 = isoHeute();
    const b = bestand();
    b.aufgaben.push({ id: 'k1', titel: 'Oskar reinigen', bereich: 'kb-haus', kontext: 'privat', status: 'offen', planung: h0, geaendert: 10 },
                    { id: 'k2', titel: 'Installationstests', bereich: 'kb-arbeit', kontext: 'beruflich', status: 'offen', planung: 'backlog', uhrzeit: '07:00',
                      wiederholung: { takt: 'woche', intervall: 1, tage: [0, 1, 2, 3, 4, 5, 6] }, ab: plus(h0, -10), geaendert: 10 },
                    { id: 'k3', titel: 'Briefing', bereich: 'kb-arbeit', kontext: 'beruflich', status: 'offen', planung: h0, geaendert: 10 },
                    { id: 'k4', titel: 'Geschenk buchen', kontext: 'privat', status: 'offen', planung: h0, geaendert: 10 });
    const p = JSON.parse(JSON.stringify({ hochSeite: 'tag', todoTab: 'kategorie', todoDatum: 'woche' }));
    const sb = mitBestand(b), S = sb.S;
    S.localStorage.setItem('mappen-pult', JSON.stringify(p));
    S.TODO_GESTARTET = false;
    S.innerWidth = 1600; S.innerHeight = 1000; S.zeichne();
    const z = S.todoZustand();
    pruefe(z.tab === 'datum' && z.datum === 'heute', 'Start: To-Do auf Datum · Heute (auch wenn zuletzt anderes gewählt war)');
    const todo = (inhalt(sb).match(/<section class="todo">[\s\S]*?<\/section>/) || [''])[0];
    const gr = [...todo.matchAll(/<div class="bal"><span><i class="kfarbe"[^>]*><\/i>([^<]*)<\/span><small>(\d+)<\/small><\/div>/g)].map(x => x[1] + ':' + x[2]);
    const reihe = S.bereiche().map(x => S.bereichName(x.id));
    pruefe(gr.length >= 3 && gr[gr.length - 1].indexOf('Ohne Kategorie') === 0 && reihe.indexOf(gr[0].split(':')[0]) <= reihe.indexOf(gr[1].split(':')[0]), 'Gruppen nach Kategorien in deren Reihenfolge, „Ohne Kategorie“ am Ende: ' + gr.join(' · '));
    const arbeit = todo.slice(todo.indexOf('>Arbeit</span>'), todo.indexOf('</div><div class="bal">', todo.indexOf('>Arbeit</span>')) > 0 ? todo.indexOf('</div><div class="bal">', todo.indexOf('>Arbeit</span>')) + 1 : todo.length);
    pruefe(arbeit.indexOf('Installationstests') > 0 && arbeit.indexOf('Installationstests') < arbeit.indexOf('Briefing') && /Installationstests<\/span><small class="tzeit">07:00<\/small>/.test(arbeit), 'in der Gruppe: mit Uhrzeit zuerst, Zeit rechts');
    const today = (inhalt(sb).match(/<section class="heute">[\s\S]*?<\/section>/) || [''])[0];
    pruefe(!/Oskar|Installationstests|Briefing|Geschenk/.test(today), 'Today: keine Aufgaben und Routinen');
    pruefe(!/↻/.test(todo), 'kein ↻');
    pruefe(/--th:45%/.test(inhalt(sb)), 'Teiler: seit 0.61.0 45 % Schreibblock / 55 % PDA');
    S.todoSetzen('todoDatum', 'woche');
    pruefe(S.todoZustand().datum === 'woche', 'Umschalten gilt bis zum nächsten Start');
  }

  /* ============================================================ */
  console.log('\n57. Editor: ganzes Dokument, Leiste mit „Fertig“ bleibt stehen (0.34.0)');
  {
    /* Fehlerart: der Editor fällt in die Zeilen-Bearbeitung zurück (kein Ausschneiden/Einfügen über Zeilen);
       „Fertig“ steht nicht in der Leiste; die Leiste scrollt mit dem Text weg; Abhaken im offenen Editor
       überschreibt den Text im Feld. */
    const b = bestand();
    b.gedanken = [{ id: 'g1', titel: 'Packliste', text: '[] Socken\n[] Hemden\n[] Hosen', kontext: 'privat', ordnung: 1, geaendert: 1 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 2560; S.innerHeight = 1400;
    S.blockOeffnen('g1'); S.schreibenAn('notiz', 'g1');
    const h = inhalt(sb);
    pruefe(/<div id="schreibFeld" class="sfeld"[^>]*data-modus="schreiben">/.test(h) && /class="edfertig"[^>]*>Fertig<\/button><\/div><textarea id="edDoc"/.test(h) && !/<div class="knopfreihe"><button type="button" class="knopf voll" onclick="schreibenEnde\(\)">Fertig/.test(h), '„Fertig“ steht in der Leiste (nicht mehr unten)');
    pruefe(/\.sfeld \.edleiste\{position:sticky;top:0/.test(QUELLE) && /function edHoehe\(\)[\s\S]{0,600}window\.innerHeight/.test(SKRIPT), 'Leiste bleibt stehen: klebt oben, das Feld füllt den Platz und scrollt selbst');
    /* Zeilen verschieben = ausschneiden und woanders einfügen */
    sb.el('edDoc').value = '[] Hemden\n[] Hosen\n[] Socken';
    S.schreibenEnde();
    pruefe(S.finde('gedanken', 'g1').text === '[] Hemden\n[] Hosen\n[] Socken', 'Zeilen verschoben: so gespeichert');
    S.schreibenAn('notiz', 'g1');
    sb.el('edDoc').value = '[] Hemden\n[] Hosen\n[] Socken\n[] Schal';
    S.mdHaken('notiz', 'g1', 0);
    pruefe(S.edText() === '[] Hemden\n[] Hosen\n[] Socken\n[] Schal' && S.finde('gedanken', 'g1').text === '[] Hemden\n[] Hosen\n[] Socken', 'Abhaken bei offenem Editor: nichts überschrieben');
    S.schreibenEnde();
  }

  /* ============================================================ */
  console.log('\n58. Aufgabe mit Notiz: iPad hochkant zweispaltig (0.34.1)');
  {
    /* Fehlerart: auf dem iPad hochkant (768–834 px) rutscht die Notiz unter den Dialog, obwohl Platz für zwei Spalten ist. */
    const m = QUELLE.match(/@media \(max-width:(\d+)px\)\{\.afzwei\{grid-template-columns:1fr\}\}/);
    pruefe(m && Number(m[1]) < 768, 'untereinander erst unter der iPad-Breite (hier: unter ' + (m ? Number(m[1]) + 1 : '?') + ' px)');
    pruefe(/\.afzwei\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/.test(QUELLE), 'sonst zwei gleich breite Spalten');
  }

  /* ============================================================ */
  console.log('\n59. Today: vergangene Termine ausblenden, Termine wegklicken (0.35.0)');
  {
    /* Fehlerart: Vergangenes bleibt stehen oder Kommendes verschwindet (Ende/ohne Ende falsch gerechnet);
       Wegklicken wirkt nicht bei ganztägigen oder bei Google; Weggeklicktes kommt nicht zurück oder
       gilt für andere Tage; die Liste wächst ewig. */
    const h0 = isoHeute();
    const b = bestand();
    b.outlooktermine = [{ id: 'o-ganz', titel: 'ITC vor Ort', datum: h0, ganztags: true, kontext: 'beruflich' },
                        { id: 'o-frueh', titel: 'Frühbesprechung', datum: h0, zeit: '00:00', bis: '00:01', kontext: 'beruflich' },
                        { id: 'o-spaet', titel: 'Spätrunde', datum: h0, zeit: '23:58', bis: '23:59', kontext: 'beruflich' }];
    const sb = mitBestand(b), S = sb.S;
    pruefe(S.terminVorbei({ zeit: '09:00', bis: '10:00' }, h0, 600) && !S.terminVorbei({ zeit: '09:00', bis: '10:00' }, h0, 599), 'vorbei ab dem Ende');
    pruefe(S.terminVorbei({ zeit: '09:00', bis: '' }, h0, 600) && !S.terminVorbei({ zeit: '09:00', bis: '' }, h0, 599), 'ohne Ende: Beginn + 1 Std.');
    pruefe(!S.terminVorbei({ ganztags: true }, h0, 1439) && !S.terminVorbei({ zeit: '09:00', bis: '10:00' }, plus(h0, -1), 1439), 'ganztägig und andere Tage: nie automatisch weg');
    S.innerWidth = 1600; S.innerHeight = 1000; S.zeichne();
    const heute = () => (inhalt(sb).match(/<section class="heute">[\s\S]*?<\/section>/) || [''])[0];
    let h = heute();
    pruefe(!/Frühbesprechung/.test(h) && /Spätrunde/.test(h) && /ITC vor Ort/.test(h) && /1 ausgeblendet · <button type="button" onclick="tdAlleUm\(\)">zeigen/.test(h), 'Vergangenes ausgeblendet, Hinweis „1 ausgeblendet · zeigen“');
    pruefe(/ITC vor Ort<\/span><small>ganztags<\/small><button type="button" class="tdweg" onclick="tdTerminWeg\('outlook','o-ganz'\)"/.test(h), '✓ auch an ganztägigen Terminen');
    S.tdTerminWeg('outlook', 'o-ganz');
    h = heute();
    pruefe(!/ITC vor Ort/.test(h) && /2 ausgeblendet/.test(h) && JSON.parse(S.localStorage.getItem('mappen-pult')).tdWeg[h0].join() === 'outlook|o-ganz', 'weggeklickt: verschwindet, auf dem Gerät für diesen Tag gemerkt');
    S.tdTerminWeg('google', 'ev9');
    pruefe(S.terminWeg({ quelle: 'google', id: 'ev9' }, h0) && !S.terminWeg({ quelle: 'outlook', id: 'ev9' }, h0), 'Google genauso, nach Quelle getrennt');
    S.tdGehe(1);
    pruefe(/ITC/.test(heute()) === false || !S.terminWeg({ quelle: 'outlook', id: 'o-ganz' }, S.tdTag()), 'anderer Tag: Weggeklicktes von heute gilt dort nicht');
    S.tdGehe(0);
    S.tdAlleUm(); h = heute();
    pruefe(/class="tz tdz2 tdvorbei"[\s\S]*ITC vor Ort[\s\S]*class="tdweg zurueck" onclick="tdTerminWeg\('outlook','o-ganz',true\)"/.test(h) && /class="tz tdvorbei"><span class="zeit">00:00/.test(h) && /ausblenden<\/button>/.test(h), '„zeigen“: alles da, Vergangenes durchgestrichen, ↺ holt Weggeklicktes zurück');
    S.tdTerminWeg('outlook', 'o-ganz', true);
    pruefe(!S.terminWeg({ quelle: 'outlook', id: 'o-ganz' }, h0), '↺: wieder da');
    const v = JSON.parse(S.localStorage.getItem('mappen-pult')); v.tdWeg['2000-01-01'] = ['outlook|alt']; S.localStorage.setItem('mappen-pult', JSON.stringify(v));
    S.tdTerminWeg('outlook', 'o-spaet');
    pruefe(!('2000-01-01' in JSON.parse(S.localStorage.getItem('mappen-pult')).tdWeg), 'ältere Tage fallen von selbst heraus');
  }

  /* ============================================================ */
  console.log('\n60. Notizblock: Archiv (0.36.0)');
  {
    /* Fehlerart: archivierte Notizen bleiben in Liste/Suche/Auswahl oder sind verloren; im Archiv lässt sich
       schreiben (Text ändert sich ungewollt); Zurückholen klappt nicht; Zähler falsch. */
    const h0 = isoHeute();
    const b = bestand();
    b.gedanken = [{ id: 'g-a', titel: 'Packliste Travemünde', text: '[x] Laufschuhe', kontext: 'privat', ordnung: 1, geaendert: 3 },
                  { id: 'g-b', titel: 'Ideen Carport', text: 'Holz', kontext: 'privat', ordnung: 2, geaendert: 2 },
                  { id: 'g-c', titel: 'Packliste Wien', text: '[] Schal', kontext: 'privat', ordnung: 3, geaendert: 1, archiviert: '2026-11-20' }];
    b.aufgaben = (b.aufgaben || []).concat([{ id: 'a-v', titel: 'Packen', status: 'offen', planung: 'backlog', kontext: 'privat', verweise: [{ art: 'notiz', id: 'g-a' }] }]);
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 2560; S.innerHeight = 1400;
    S.blockOeffnen('');
    let h = inhalt(sb);
    pruefe(/Packliste Travemünde/.test(h) && !/Packliste Wien/.test(h) && /class="barchiv" onclick="blockArchivUm\(\)"><span>🗄 Archiv<\/span><small>1<\/small>/.test(h), 'Liste ohne Archiviertes, unten „🗄 Archiv 1“');
    S.blockWahl('g-a');
    pruefe(/notizArchivieren\('g-a'\)">🗄 Archivieren/.test(inhalt(sb)), 'Knopf „🗄 Archivieren“ an der Notiz');
    S.schreibenAn('notiz', 'g-a'); sb.el('edDoc').value = '[x] Laufschuhe\n[x] Ladekabel';
    S.notizArchivieren('g-a');
    const ga = S.finde('gedanken', 'g-a');
    pruefe(ga.archiviert === h0 && ga.text === '[x] Laufschuhe\n[x] Ladekabel' && !S.SCHREIBT && S.OFFEN['gedanken|g-a'], 'archivieren: Datum gesetzt, Getipptes vorher gespeichert, Schreiben beendet');
    h = inhalt(sb);
    pruefe(!/Packliste Travemünde/.test((h.match(/id="blockListe">[\s\S]*?<\/div>/) || [''])[0]) && /<small>2<\/small>/.test(h), 'weg aus der Liste, Archiv zählt 2');
    S.blockSuchen('Packliste');
    pruefe(!/Packliste/.test(sb.el('blockListe').innerHTML), 'Suche findet Archiviertes nicht');
    S.blockSuchen('');
    pruefe(S.blockNotizen().length === 1 && /Notizen · 1/.test(S.blockKarteHtml()), 'Zähler/Karte ohne Archiviertes');
    S.aufgabeFenster('', 'a-v'); S.aufgabeVerweisWahl('notiz');
    pruefe(!/Packliste/.test(sb.el('fVListe').innerHTML) && /🗄 im Archiv/.test(fenster(sb)), '„+ Notiz“ bietet Archiviertes nicht an; verknüpfte bleibt, mit Hinweis');
    S.fensterZu();
    S.blockArchivUm();
    h = inhalt(sb);
    const liste = (h.match(/id="blockListe">[\s\S]*?<button type="button" class="barchiv/) || [''])[0];
    pruefe(/Notizblock · Archiv/.test(h) && liste.indexOf('Packliste Travemünde') < liste.indexOf('Packliste Wien') && /🗄 archiviert/.test(liste) && /‹ zurück zu den Notizen/.test(h), 'Archiv-Sicht: neueste zuerst, „‹ zurück zu den Notizen“');
    S.blockWahl('g-c'); h = inhalt(sb);
    pruefe(/Im Archiv seit 20\.11\.2026/.test(h) && !/✎ Bearbeiten/.test(h) && !/mdHaken\('notiz','g-c'/.test(h) && !/schreibenAn\('notiz','g-c'/.test(h) && /notizZurueckholen\('g-c'\)">↩ Aus dem Archiv holen/.test(h), 'im Archiv: lesen, nicht schreiben, nicht abhaken; „↩ Aus dem Archiv holen“');
    S.notizZurueckholen('g-c');
    pruefe(!('archiviert' in S.finde('gedanken', 'g-c')) && !S.mp.blockArchiv && S.mp.blockId === 'g-c' && /Packliste Wien/.test(inhalt(sb)), 'zurückgeholt: wieder normal und gleich gewählt');
    S.blockArchivUm(); S.notizNeu();
    pruefe(!S.mp.blockArchiv && S.SCHREIBT, '„+ Neu“ im Archiv: zurück zu den Notizen, neue Notiz offen');
    S.schreibenEnde();
  }

  /* ============================================================ */
  console.log('\n61. OneNote-Seiten in der Akte: Strg+V, Dokument, Leit-Doc, Aktendeckel (0.37.0)');
  {
    /* Fehlerart: der eingefügte Link wird nicht erkannt (Titel/Abschnitt falsch, nur eine Linkform), landet doppelt,
       überschreibt das Leit-Doc ungefragt, erscheint nicht auf dem Deckel (vor allem ohne Google-Ablage),
       oder Strg+V in einem Eingabefeld wird abgefangen. */
    const web = 'https://firma.sharepoint.com/sites/QS/SiteAssets/QS-Notizbuch/Testdaten.one#Konzept%20Musterkanzlei%202.0&section-id={AB12}&page-id={CD34}&end';
    const app = 'onenote:' + web;
    const S0 = mitBestand(bestand()).S;
    const d = S0.onAusText(app);
    pruefe(d && d.titel === 'Konzept Musterkanzlei 2.0' && d.abschnitt === 'Testdaten' && d.app === app && d.web === web && d.onenote, 'Link: Titel und Abschnitt erkannt, beide Formen');
    const wd = S0.onAusText('https://firma.sharepoint.com/sites/QS/_layouts/OneNote.aspx?id=%2Fsites%2FQS&wd=target%28Meetings.one%7C1A2B%2FMeeting%2028.11.%20Datenschutz%7C3C4D%2F%29');
    pruefe(wd && wd.abschnitt === 'Meetings' && wd.titel === 'Meeting 28.11. Datenschutz' && /^onenote:https:/.test(wd.app), 'Web-Link mit wd=target(…): Abschnitt und Titel, onenote:-Form ergänzt (seit 0.43.1 wieder — am PC öffnet sie die App)');
    const both = S0.onAusText('Konzept\n' + app + '\n' + web);
    pruefe(both.app === app && both.web === web, 'OneNote kopiert beide Formen: beide übernommen');
    pruefe(!S0.onAusText('kein Link hier'), 'ohne Link: nichts');
    /* in der Mappe */
    const b = bestand();
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    pruefe(!S.onFangen(app), 'ohne offene Mappe: nichts');
    S.mappeOeffnen('p-pv');
    let gefangen = 0;
    S.onEinfuegen({ clipboardData: { getData: () => app }, target: { tagName: 'TEXTAREA' }, preventDefault() { gefangen++; } });
    pruefe(!gefangen && !S.mp.fenster, 'Strg+V in einem Eingabefeld: normales Einfügen');
    S.onEinfuegen({ clipboardData: { getData: () => app }, target: { tagName: 'BODY' }, preventDefault() { gefangen++; } });
    let f = fenster(sb);
    pruefe(gefangen === 1 && /Aus OneNote/.test(f) && /id="fOnTitel"[^>]*value="Konzept Musterkanzlei 2\.0"/.test(f) && /Abschnitt: Testdaten/.test(f) && /id="fOnDok" type="checkbox" checked/.test(f) && /id="fOnHeft" type="checkbox" checked/.test(f) && /id="fOnLeit" type="checkbox">/.test(f), 'Strg+V in der Mappe: Dialog — Dokument und Deckel vorgewählt, Leit-Doc nicht');
    sb.el('fOnTitel').value = 'Konzept MK 2.0'; sb.el('fOnDok').checked = true; sb.el('fOnLeit').checked = true; sb.el('fOnHeft').checked = true;
    S.onOk();
    const m = S.mappeVon(S.finde('projekte', 'p-pv'));
    const dok = (m.dokumente || []).filter(x => x.link === web)[0];
    pruefe(dok && dok.name === 'Konzept MK 2.0' && dok.typ === 'onenote' && dok.linkApp === app && dok.abschnitt === 'Testdaten' && dok.datum === isoHeute(), 'Dokument: Typ OneNote, beide Links, Abschnitt, Datum');
    pruefe(m.leitdoc === web && m.leitdocApp === app, 'Leit-Doc gesetzt (beide Formen)');
    pruefe(S.angeheftet(m).some(x => x.id === dok.id && x.dok) && S.OFFEN['mappen|' + m.id], 'auf dem Aktendeckel, gemerkt');
    const deckel = S.deckelHtml(S.mappeLesen(S.finde('projekte', 'p-pv')), 'PV');
    pruefe(/class="fotoplatz" data-dok="dok-[^"]+"><button type="button" class="foto dokblatt one"[\s\S]*Konzept MK 2\.0[\s\S]*Abschnitt Testdaten/.test(deckel), 'Deckel: OneNote-Blatt — auch ohne Google-Ablage');
    S.onFangen(web);
    f = fenster(sb);
    pruefe(/liegt schon in der Akte/.test(f) && /id="fOnDok" type="checkbox">/.test(f), 'dieselbe Seite noch einmal: Hinweis, nicht doppelt');
    S.fensterZu(); S.mp.on = null;
    S.onFangen('https://firma.sharepoint.com/:w:/r/sites/QS/Roadmap.docx');
    pruefe(/ersetzt das bisherige: „Konzept MK 2\.0“/.test(fenster(sb)) && /Link übernehmen/.test(fenster(sb)), 'anderer Link: „Link übernehmen“, Leit-Doc-Hinweis „ersetzt das bisherige“');
    S.fensterZu(); S.mp.on = null;
    S.dokAnheftenUm(m.id, dok.id);
    pruefe(!S.angeheftet(S.mappeVon(S.finde('projekte', 'p-pv'))).some(x => x.id === dok.id), '📎 am Schlüsseldokument nimmt es wieder ab');
    S.reiterWahl('dokumente');
    pruefe(/<span class="onz"[^>]*>N<\/span> OneNote<\/span><span class="t"[^>]*>Konzept MK 2\.0/.test(inhalt(sb)) && /dokAnheftenUm\('/.test(inhalt(sb)) && /leitdocOeffnen\(/.test(inhalt(sb)), 'Dokumente: OneNote-Zeichen, 📎 zum Anheften, Leit-Doc öffnet über beide Formen');
    pruefe(/document\.addEventListener\('paste', onEinfuegen\)/.test(SKRIPT) && /document\.addEventListener\('drop', onFallen\)/.test(SKRIPT), 'Einfügen und Ziehen sind angemeldet');
  }

  /* ============================================================ */
  console.log('\n62. Schublade „Arbeitsfläche“: OneNote-Seiten in Arbeit, Erledigt, In OneNote aufräumen (0.38.0)');
  {
    /* Fehlerart: Strg+V bei offener Schublade landet in der Akte statt auf der Arbeitsfläche (oder umgekehrt);
       Seiten doppelt; „Erledigt“ verliert die Seite ohne Aufräum-Eintrag; Kategorie/Akte nicht übernommen;
       die Schublade erscheint in der Ansicht „Privat“. */
    const h0 = isoHeute();
    const link = n => 'onenote:https://firma.sharepoint.com/sites/QS/SiteAssets/QS/Arbeitsflaeche.one#' + encodeURIComponent(n) + '&section-id={A1}&page-id={' + n.length + '}&end';
    const b = bestand();
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000; S.filterSetzen('beruf'); S.zeichne();
    let h = inhalt(sb);
    pruefe(/schubladeAuf\('arbeit'\)"[^>]*><span class="lkarte" style="--f:#039a9a"><b>Arbeitsfläche<\/b><small[^>]*>0<\/small>/.test(h), 'Ansicht Beruf: Schublade „Arbeitsfläche“ in DATEV-Petrol');
    S.filterSetzen('privat'); S.zeichne();
    pruefe(!/schubladeAuf\('arbeit'\)/.test(inhalt(sb)), 'Ansicht Privat: keine Arbeitsfläche');
    (S.mp.filter = 'alle', S.zeichne()); S.schubladeAuf('arbeit');
    pruefe(/class="aus aaf"/.test(inhalt(sb)) && /Strg\+V/.test(inhalt(sb)) && /Die Arbeitsfläche ist leer/.test(inhalt(sb)), 'offen: Hinweis auf Strg+V');
    let halt = 0;
    S.onEinfuegen({ clipboardData: { getData: () => link('Vorbereitung Gespräch Freigabe') }, target: { tagName: 'BODY' }, preventDefault() { halt++; } });
    S.onEinfuegen({ clipboardData: { getData: () => link('Entwurf Testkonzept') }, target: { tagName: 'BODY' }, preventDefault() { halt++; } });
    S.onEinfuegen({ clipboardData: { getData: () => link('Entwurf Testkonzept') }, target: { tagName: 'BODY' }, preventDefault() { halt++; } });
    const m = S.afSatz(false), bl = S.afBlaetter(m);
    pruefe(halt === 3 && bl.length === 2 && bl[0].titel === 'Vorbereitung Gespräch Freigabe' && bl[0].abschnitt === 'Arbeitsflaeche' && /^onenote:/.test(bl[0].linkApp) && /^https:/.test(bl[0].link) && bl[0].seit === h0 && S.OFFEN['mappen|mp-arbeitsflaeche'], 'Strg+V: Seiten auf der Arbeitsfläche (Titel, Abschnitt, beide Links), nicht doppelt');
    pruefe(!S.mp.fenster && !((S.mappeVon(S.finde('projekte', 'p-pv')) || {}).dokumente || []).length, 'kein Akten-Dialog, nichts in einer Akte');
    m.blaetter[1].seit = plus(h0, -22);
    S.zeichne(); h = inhalt(sb);
    pruefe(/class="afbl alt"[\s\S]*seit 3 Wochen/.test(h) && /afErledigtFenster\('af-/.test(h), 'älter als zwei Wochen: rot, „seit 3 Wochen“; „Erledigt …“ an jeder Seite');
    const alt = S.afBlaetter(m)[0];
    S.afErledigtFenster(alt.id);
    pruefe(/Archivieren<\/b> nach/.test(fenster(sb)) && /Löschen<\/b>/.test(fenster(sb)) && /zusätzlich als Dokument in eine Akte/.test(fenster(sb)), 'Erledigt-Dialog: Archivieren nach / Löschen / zusätzlich in eine Akte');
    S.afErledigtOk();
    pruefe(S.mp.fenster && S.afBlaetter(m).length === 2, 'ohne Kategorie: nichts passiert, Hinweis');
    sb.el('fAfNeu').value = 'Meetings'; S.afKatNeu();
    S.afErlWahl('akte', true); S.afErlWahl('mid', 'p-pv');
    pruefe(/class="chip an"[^>]*>Meetings</.test(fenster(sb)) && /<option value="p-pv" selected>/.test(fenster(sb)), 'neue Kategorie gewählt, Akte gewählt');
    S.afErledigtOk();
    const doks = (S.mappeVon(S.finde('projekte', 'p-pv')) || {}).dokumente || [];
    pruefe(S.afBlaetter(m).length === 1 && S.afAufraeumen(m).length === 1 && S.afAufraeumen(m)[0].kategorie === 'Meetings' && m.letzteKategorie === 'Meetings' && S.afKategorien(m).join() === 'Meetings', 'Erledigt: weg von der Fläche, Aufräum-Eintrag „nach Meetings“, Kategorie gemerkt');
    pruefe(doks.some(d => d.typ === 'onenote' && d.name === 'Entwurf Testkonzept' && /^onenote:/.test(d.linkApp)), 'zusätzlich als OneNote-Dokument in der Akte');
    h = inhalt(sb);
    pruefe(/Noch in OneNote aufräumen/.test(h) && /„Entwurf Testkonzept“ <b>nach Archiv · Meetings verschieben<\/b>/.test(h) && /schubladeAuf\('arbeit'\)"[\s\S]{0,200}1 · 1 aufräumen/.test(h), 'Liste „Noch in OneNote aufräumen“, am Schild „1 · 1 aufräumen“');
    const b2 = S.afBlaetter(m)[0];
    S.afErledigtFenster(b2.id);
    pruefe(/class="chip an"[^>]*>Meetings</.test(fenster(sb)), 'nächstes Mal: zuletzt gewählte Kategorie vorbelegt');
    S.afErlWahl('was', 'loeschen'); S.afErledigtOk();
    pruefe(S.afAufraeumen(m).some(x => x.was === 'loeschen' && x.titel === 'Vorbereitung Gespräch Freigabe') && /„Vorbereitung Gespräch Freigabe“ <b>löschen<\/b>/.test(inhalt(sb)), 'Löschen: Aufräum-Eintrag „löschen“');
    S.afAufgeraeumt(S.afAufraeumen(m)[0].id);
    pruefe(S.afAufraeumen(m).length === 1, 'abgehakt: Eintrag weg');
    S.schubladeZu(); S.mappeOeffnen('p-pv');
    S.onEinfuegen({ clipboardData: { getData: () => link('Noch eine Seite') }, target: { tagName: 'BODY' }, preventDefault() {} });
    pruefe(/Aus OneNote/.test(fenster(sb)) && S.afBlaetter(m).length === 0, 'Schublade zu, Mappe offen: Strg+V geht wie bisher in die Akte');
    S.fensterZu();
  }

  /* ============================================================ */
  console.log('\n63. Routine mit Notiz verknüpft (0.38.1)');
  {
    /* Fehlerart: im Routinen-Dialog fehlt „Verknüpft“, die Verknüpfung geht beim Speichern verloren, die Notiz liegt
       nicht daneben, Abhaken zeichnet den falschen Dialog, oder der Aufgaben-Dialog verwechselt sich mit der Routine. */
    const h0 = isoHeute();
    const b = bestand();
    b.gedanken = [{ id: 'g-haus', titel: 'Erfolgsliste Haus', text: '[] Schreibtischschublade links\n[] Kabel hinter dem Monitor', kontext: 'privat', geaendert: 5 }];
    b.aufgaben = (b.aufgaben || []).concat([{ id: 'r-haus', titel: 'Eine Sache im Haus', status: 'offen', planung: 'backlog', kontext: 'privat',
      wiederholung: { takt: 'woche', intervall: 1, tage: [0, 1, 2, 3, 4, 5, 6] }, ab: plus(h0, -3) }]);
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    S.aufgabeFenster('', 'r-haus');
    pruefe(/<h3>Routine<\/h3>/.test(fenster(sb)) && /Verknüpft:/.test(fenster(sb)) && S.mp.vw === 'rt', 'Routinen-Dialog: Feld „Verknüpft“');
    S.aufgabeVerweisWahl('notiz');
    pruefe(/aufgabeVerweisDazu\('notiz','g-haus'\)/.test(fenster(sb)), '„+ Notiz“ bietet die Notizen an');
    S.aufgabeVerweisSuchen('erfolg');
    pruefe(/Erfolgsliste/.test(sb.el('fVListe').innerHTML), 'Suche im Routinen-Dialog');
    S.aufgabeVerweisDazu('notiz', 'g-haus');
    let f = fenster(sb);
    pruefe(/class="afzwei"/.test(f) && /<h3>Routine<\/h3>/.test(f) && /<h4>Erfolgsliste Haus<\/h4>/.test(f), 'Notiz liegt neben dem Routinen-Dialog (kein Aufgaben-Dialog)');
    S.mdHaken('afnotiz', 'g-haus', 0);
    pruefe(S.finde('gedanken', 'g-haus').text.indexOf('[x] Schreibtischschublade links') === 0 && /<h3>Routine<\/h3>/.test(fenster(sb)), 'Abhaken: in der Notiz gespeichert, Routinen-Dialog bleibt');
    S.routineOk();
    const r = S.finde('aufgaben', 'r-haus');
    pruefe(JSON.stringify(r.verweise) === JSON.stringify([{ art: 'notiz', id: 'g-haus' }]) && r.wiederholung && r.wiederholung.tage.length === 7, 'gespeichert an der Routine, Rhythmus unverändert');
    pruefe(/class="vclip"/.test(S.todoZeileHtml(r, false, h0)), '📎 an der Routine im To-Do');
    S.aufgabeFenster('', '', h0);
    pruefe(S.mp.vw === 'af' && /Neue Aufgabe/.test(fenster(sb)) && !/class="afzwei"/.test(fenster(sb)), 'danach neue Aufgabe: eigener Zustand, keine Verwechslung');
    S.fensterZu();
  }

  /* ============================================================ */
  console.log('\n64. Zettel aus der Mappe gezogen: kein Geist nach dem Ablegen (0.38.2)');
  {
    /* Fehlerart: ein beim Ziehen an body gehängtes Element wird auf einem Ausgang (Today/To-Do, Akte) nicht wieder
       abgenommen — der Datensatz ist weg (Aufgabe angelegt), das Bild bleibt stehen und ✕ greift ins Leere. */
    const b = bestand();
    b.zettel = (b.zettel || []).concat([{ id: 'zt-g', text: 'Fliesen bestellen\nBad oben', farbe: '#fff59d', mappe: 'p-pv', an: 'f-2', ax: 10, ay: 10, px: 20, py: 20 },
                                        { id: 'zt-h', text: 'Angebot Maler', farbe: '#fff59d', mappe: 'p-pv', px: 40, py: 40 }]);
    const sb = mitBestand(b), S = sb.S;
    S.document.removeEventListener = () => {};
    const koerper = { removeChild(c) { c.parentNode = null; } };
    const bild = () => { const e = { style: {}, classList: { add() {}, remove() {} }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 150, height: 118 }) }; e.parentNode = koerper; return e; };
    let el = bild();
    S.ZIEHEN = { id: 'zt-g', el: el, frei: true, ablage: 'todo', ziel: '' };
    S.zettelLoslassen({ clientX: 10, clientY: 10 });
    pruefe(el.parentNode === null, 'aus der Mappe ins To-Do: das gezogene Bild wird abgenommen');
    pruefe(/vom Haftzettel/.test(fenster(sb)) && S.mp.af && S.mp.af.zettel === 'zt-g', 'Dialog „Neue Aufgabe vom Haftzettel“');
    S.aufgabeOk();
    pruefe(!S.finde('zettel', 'zt-g') && S.STEINE.some(x => x.s === 'zettel' && x.id === 'zt-g') && !/data-zettel="zt-g"/.test(inhalt(sb)), 'nach OK: Zettel weg (auch aus der Mappe), Grabstein für den Abgleich');
    el = bild();
    S.ZIEHEN = { id: 'zt-h', el: el, frei: true, ablage: '', ziel: 'p-pv' };
    S.zettelLoslassen({ clientX: 10, clientY: 10 });
    pruefe(el.parentNode === null && /als Aufgabe/.test(fenster(sb)), 'aus der Mappe auf ein Akten-Schild: Bild abgenommen, Akte-Dialog');
    S.fensterZu();
    el = bild();
    S.ZIEHEN = { id: 'zt-weg', el: el, frei: true, ablage: '', ziel: '' };
    S.zettelLoslassen(null);
    pruefe(el.parentNode === null, 'Zettel gibt es nicht mehr: Bild trotzdem abgenommen');
    const geist = bild();
    S.document.querySelector = q => (q === '[data-zettel="zt-g"]' ? geist : null);
    S.zettelWegFrage('zt-g');
    pruefe(geist.parentNode === null && !S.mp.fenster, '✕ an einem Geist-Zettel: Bild verschwindet, keine Fehlermeldung');
    delete S.document.querySelector;
    pruefe(/if \(z\.frei\) \{[\s\S]{0,400}removeChild\(z\.el\)[\s\S]{0,80}\}\s*if \(!zs\)/.test(SKRIPT), 'Abnehmen steht vor allen Ausgängen');
  }

  /* ============================================================ */
  console.log('\n65. Deadlines planen statt anzählen; langer Kalendername (0.39.0)');
  {
    /* Fehlerart: Today zählt alle künftigen Deadlines auf (montags ohne Grenze), geplante Deadlines stehen trotzdem da,
       ungeplante fallen durchs Raster, Planen verliert die Wahl oder legt keine Aufgabe an; ein langer Kalendername
       drückt den Termin-Titel auf einen Buchstaben pro Zeile. */
    const h0 = isoHeute(), T = n => plus(h0, n);
    const b = bestand();
    const aufg = (id, titel, planung) => ({ id, titel, status: 'offen', planung: planung || 'backlog', kontext: 'privat', uhrzeit: '' });
    b.aufgaben = (b.aufgaben || []).concat([aufg('ta', 'Lebkuchen bestellen'), aufg('tc', 'Diensthandy zurück', T(5)), aufg('td', 'Photos Elektriker', T(-2))]);
    b.followups = [
      { id: 'fu-a', aufgabeId: 'ta', titel: 'Lebkuchen bestellen', datum: T(10), status: 'offen', kontext: 'privat' },
      { id: 'fu-b', titel: 'Anmeldung HM', datum: T(60), status: 'offen', kontext: 'privat' },
      { id: 'fu-c', aufgabeId: 'tc', titel: 'Diensthandy zurück', datum: T(9), status: 'offen', kontext: 'privat' },
      { id: 'fu-d', aufgabeId: 'td', titel: 'Photos Elektriker', datum: T(8), status: 'offen', kontext: 'privat' },
      { id: 'fu-e', titel: 'Formular', datum: T(1), status: 'offen', kontext: 'privat' },
      { id: 'fu-f', titel: 'Steuer', datum: T(25), status: 'offen', kontext: 'privat' }];
    const sb = mitBestand(b), S = sb.S;
    S.mp.filter = 'alle';
    /* seit 0.52.0 ausgebaut: Planen von Deadlines („Wann machst du das?“, „n geplant · zeigen“, „◎ bis …“) */
    let h = S.heuteHtml();
    pruefe(!/Deadline|dlPlanFenster|tdGeplantUm|Anmeldung HM|Steuer/.test(h), 'Today: keine Deadline-Frage, nichts Geplantes, keine Liste (seit 0.52.0)');
    pruefe(!/class="frist"/.test(S.todoZeileHtml(S.finde('aufgaben', 'ta'), false, h0)), 'To-Do: kein „◎ bis …“ mehr');
    /* langer Kalendername */
    S.KAL.tag = h0; S.KAL.liste = [{ quelle: 'google', id: 'g1', titel: 'Brose Bamberg – Bamberg Baskets', zeit: '20:00', ganztags: false, kalName: 'BMA365 Bamberg Baskets Saisonplan 26/27 (BBL & EuroCup)' }];
    S.tdZustand().alle = true;
    h = S.heuteHtml();
    pruefe(/<small class="kal" title="BMA365 Bamberg Baskets Saisonplan 26\/27 \(BBL &amp; EuroCup\)">/.test(h), 'Kalendername als „kal“ mit vollem Namen im Tooltip');
    pruefe(/\.tz small\.kal\{max-width:25%;overflow:hidden;text-overflow:ellipsis/.test(QUELLE), 'Kalendername höchstens ¼ der Zeile, mit „…“');
  }

  /* ============================================================ */
  console.log('\n66. OneNote: kein „onenote:“ vor einem Web-Link (0.39.1)');
  {
    /* Fehlerart: einem Web-Link (…/_layouts/Doc.aspx?sourcedoc=…&wd=target(…)) wird „onenote:“ vorangestellt —
       die OneNote-App meldet „Speicherort nicht öffnen“; der echte Desktop-Link aus dem formatierten Teil der
       Zwischenablage geht verloren. */
    const b = bestand();
    const sb = mitBestand(b), S = sb.S;
    const web = 'https://firma-my.sharepoint.com/personal/a_b/_layouts/Doc.aspx?sourcedoc={04CF53FF-4C5C}&wd=target(%E2%9C%8F%EF%B8%8F%20Arbeitsfl%C3%A4che.one%7CC435%2FMinimaler%20Testdatenbestand%20-%20Startup%7C4A24%2F)&wdpartid={8AC4}{1}&end';
    const app = 'onenote:https://firma-my.sharepoint.com/personal/a_b/Documents/Notizb%C3%BCcher/QS/%E2%9C%8F%EF%B8%8F%20Arbeitsfl%C3%A4che.one#Minimaler%20Testdatenbestand%20-%20Startup&section-id={C435}&page-id={4A24}&end';
    pruefe(!S.onAppTauglich('onenote:' + web) && S.onAppTauglich(app) && !S.onAppTauglich(''), 'onAppTauglich: Desktop-Link ja, onenote:+Doc.aspx nein');
    const d1 = S.onAusText(web);
    pruefe(d1 && d1.app === 'onenote:' + web && d1.web === web && d1.onenote, 'nur Web-Link: onenote:-Form davor (seit 0.43.1 wieder)');
    pruefe(S.onUrlPutzen('https://x.sharepoint.com/a?wd=target(A.one|B/)&end') === 'https://x.sharepoint.com/a?wd=target(A.one|B/)&end' && S.onUrlPutzen('https://x.sharepoint.com/a).') === 'https://x.sharepoint.com/a', 'Klammern: wd=target(…) bleibt ganz, überzählige „)“ am Ende fällt weg');
    const d2 = S.onAusText(web + '\n' + app);
    pruefe(d2 && d2.app === app && d2.titel === 'Minimaler Testdatenbestand - Startup', 'beide Links: der Desktop-Link wird genommen, Titel daraus');
    const d3 = S.onAusText('onenote:' + web + '\n' + app);
    pruefe(d3 && d3.app === app, 'untaugliche onenote:-Form wird durch die taugliche ersetzt');
    /* Öffnen: gespeicherte untaugliche Form wird übergangen (Bestand bleibt unverändert) */
    let geoeffnet = '';
    S.window.open = (u) => { geoeffnet = u; };
    S.location.href = '';
    S.zweiLinksOeffnen('onenote:' + web, web);
    pruefe(geoeffnet === web && S.location.href === '', 'altes Dokument mit onenote:+Doc.aspx öffnet den Web-Link');
    /* Einfügen: der Desktop-Link steckt nur im HTML-Teil */
    S.mappeOeffnen('p-pv');
    if (S.linkZielMappe()) {
      const html = '<a href="' + app.replace(/&/g, '&amp;') + '">Minimaler Testdatenbestand - Startup</a> (<a href="' + web.replace(/&/g, '&amp;') + '">Webansicht</a>)';
      S.onEinfuegen({ clipboardData: { getData: t => (t === 'text/html' ? html : web) }, target: { tagName: 'BODY' }, preventDefault() {} });
      pruefe(S.mp.on && S.mp.on.app === app && S.mp.on.web === web, 'Strg+V: Desktop-Link aus dem formatierten Teil (&amp; aufgelöst)');
      S.fensterZu();
    } else {
      pruefe(/getData\('text\/html'\)/.test(SKRIPT) && /&amp;\/g, '&'/.test(SKRIPT), 'Strg+V liest auch den formatierten Teil');
    }
  }

  /* ============================================================ */
  console.log('\n67. Mehrere Notizen je Mappe: Vorschau, Liste, Umbenennen, ★, Löschen, Verschieben, Reihenfolge (0.40.0)');
  {
    /* Fehlerart: Notizen einer Mappe gehen beim Anlegen, Verschieben, Löschen oder Umsortieren verloren, Verweise aus
       Aufgaben zeigen ins Leere, die erste (CLIE-)Seite wird angefasst oder ist löschbar. */
    const b = bestand();
    b.aufgaben = (b.aufgaben || []).concat([{ id: 'tv', titel: 'Elektriker anrufen', status: 'offen', planung: 'backlog', kontext: 'privat', verweise: [] }]);
    const sb = mitBestand(b), S = sb.S, pv = S.finde('projekte', 'p-pv');
    pv.flaeche = 'Angebote vergleichen';
    S.mappeOeffnen('p-pv', 'notizen');
    let h = inhalt(sb);
    pruefe(/Angebote vergleichen/.test(h) && /nzNeuFenster\('p-pv'\)">\+ Notiz/.test(h) && !/nzraster/.test(h), 'nur eine Notiz: gleich aufgeschlagen, mit „+ Notiz“');
    S.nzNeuFenster('p-pv'); sb.el('fNzTitel').value = 'Fragen an den Elektriker'; S.nzNeuOk('p-pv');
    const m = S.mappeVon(pv), s2 = m.seiten[0];
    pruefe(s2 && s2.titel === 'Fragen an den Elektriker' && S.SCHREIBT && S.SCHREIBT.art === 'seite' && S.SCHREIBT.id === s2.id && S.OFFEN['mappen|' + m.id], 'neue Notiz angelegt, Editor offen, gemerkt');
    S.ED.text = '[] Platz für Speicher\n[x] Photos gemacht'; S.ED.imDom = false; S.edSpeichern(); S.schreibenEnde();
    pruefe(s2.text === '[] Platz für Speicher\n[x] Photos gemacht' && pv.flaeche === 'Angebote vergleichen', 'Text gespeichert in der Notiz, erste Seite unberührt');
    S.mdHaken('seite', s2.id, 0);
    pruefe(/^\[x\] Platz/.test(s2.text), 'Kästchen abhaken in der Notiz');
    S.nzZu(); h = inhalt(sb);
    pruefe(/class="nzraster"/.test(h) && /Fragen an den Elektriker/.test(h) && /data-erste="1"/.test(h) && /Notizen · 2/.test(h), 'ab zwei Notizen: Übersicht mit Mini-Vorschau');
    const erste = h.match(/<div class="nzk" data-nz="erste-p-pv" data-erste="1">[\s\S]*?<div class="nzunt">/);
    pruefe(erste && !/nzLoeschFrage|nzVerschiebenFenster/.test(erste[0]) && /nzLoeschFrage\('sn-/.test(h), 'erste Notiz: kein Löschen/Verschieben, die weiteren schon');
    S.nzAnsichtWahl('liste'); h = inhalt(sb);
    pruefe(/class="nzliste"/.test(h) && /class="nzz" data-nz="sn-/.test(h) && S.pultLesen().nzAnsicht === 'liste', 'Liste, Wahl gemerkt');
    S.nzAnsichtWahl('vorschau');
    S.nzAuf('p-pv', s2.id); h = inhalt(sb);
    pruefe(/‹ Alle Notizen/.test(h) && /2 \/ 2/.test(h) && /Fragen an den Elektriker<\/h3>/.test(h), 'offene Notiz: zurück, blättern, Titel');
    S.nzUmbenennenFenster('erste-p-pv'); sb.el('fNzTitel').value = 'Grundlagen'; S.nzUmbenennenOk('erste-p-pv');
    pruefe(m.ersteTitel === 'Grundlagen' && !pv.titel && S.seiteErste(pv).titel === 'Grundlagen', 'erste umbenannt (nur in Mappen)');
    S.nzStern(s2.id); S.reiterWahl('deckblatt'); h = inhalt(sb);
    pruefe(s2.schluessel && new RegExp("seiteOeffnen\\('" + s2.id + "'\\)\"><span class=\"ord\"></span><span><b>★ Fragen").test(h) && /2 Notizen/.test(h), '★ Schlüsselnotiz steht im Deckblatt');
    S.seiteOeffnen(s2.id);
    pruefe(S.mp.reiter === 'notizen' && S.nzOffen(pv) === s2.id, 'vom Deckblatt direkt in die Notiz');
    /* dritte Notiz, Reihenfolge */
    S.nzNeuFenster('p-pv'); sb.el('fNzTitel').value = 'Packliste'; S.nzNeuOk('p-pv'); S.schreibenEnde();
    const s3 = m.seiten[1];
    S.nzUmordnen('p-pv', s3.id, s2.id);
    pruefe(m.seiten[0] === s3 && m.seiten[1] === s2, 'Reihenfolge per Ziehen');
    /* Verweis aus einer Aufgabe */
    const tv = S.finde('aufgaben', 'tv'); tv.verweise = [{ art: 'seite', id: s2.id }];
    pruefe(S.verweisName(tv.verweise[0]) === 'Fragen an den Elektriker · PV, Speicher, Wallbox' && /📎/.test(S.verweisClipHtml(tv)), 'Aufgabe verweist auf eine Mappen-Notiz, 📎');
    pruefe(S.verweisKandidaten({ vwahl: 'notiz', vsuche: 'Packliste', verweise: [] }).some(x => x.art === 'seite' && x.id === s3.id), 'Mappen-Notizen in der Auswahl „+ Notiz“');
    S.mp.af = { verweise: [{ art: 'seite', id: s2.id }], vsicht: 0 };
    pruefe(/In der Mappe öffnen ↗/.test(S.verweisSeiteHtml(S.mp.af)) && /mdHaken\('afseite'/.test(S.verweisSeiteHtml(S.mp.af)), 'neben dem Aufgaben-Dialog lesbar und abhakbar');
    S.mp.af = null;
    S.nzLoeschFrage(s2.id);
    pruefe(/1 Aufgabe verweist/.test(fenster(sb)), 'Löschen nennt die Aufgaben');
    S.fensterZu();
    /* verschieben in den Notizblock: Verweis zieht mit */
    S.nzVerschiebenFenster(s2.id);
    pruefe(/Notizblock \(freie Notiz/.test(fenster(sb)) && /nzVerschieben\('[^']+','p-carport'\)/.test(fenster(sb)) && !/nzVerschieben\('[^']+','p-pv'\)/.test(fenster(sb)), 'Verschieben: Notizblock und andere Mappen');
    S.nzVerschieben(s2.id, '');
    const g = S.liste('gedanken').filter(x => x.titel === 'Fragen an den Elektriker')[0];
    pruefe(g && /Platz für Speicher/.test(g.text) && !S.seiteSuchen(s2.id) && tv.verweise[0].art === 'notiz' && tv.verweise[0].id === g.id, 'in den Notizblock: freie Notiz, Verweis umgehängt');
    S.nzVerschieben(s3.id, 'p-carport');
    const x3 = S.seiteSuchen(s3.id);
    pruefe(x3 && x3.p.id === 'p-carport' && !m.seiten.some(z => z.id === s3.id), 'in eine andere Mappe');
    /* aus dem Notizblock zurück in die Mappe */
    g.text = 'Platz für Speicher klären'; /* mit Kästchen darf eine Notiz den Block nicht verlassen (CLIE-Planung) */
    S.notizInMappe(g.id, 'p-pv');
    const s4 = m.seiten.filter(z => z.titel === 'Fragen an den Elektriker')[0];
    pruefe(s4 && !S.finde('gedanken', g.id) && tv.verweise[0].art === 'seite' && tv.verweise[0].id === s4.id, 'aus dem Notizblock in die Mappe: eigene Notiz, Verweis zieht mit');
    S.nzLoeschen(s4.id);
    pruefe(!S.seiteSuchen(s4.id) && tv.verweise.length === 0, 'gelöscht, Verweis entfernt');
    S.nzLoeschen('erste-p-pv');
    pruefe(pv.flaeche === 'Angebote vergleichen', 'die erste lässt sich nicht löschen');
    pruefe(Object.keys(S.spiegelQuellen()).some(k => k === 'seite|' + s3.id), 'Spiegelung: weitere Notizen je eine Datei');
  }

  /* ============================================================ */
  console.log('\n68. Mappe löschen: Aufgaben bleiben lose, nichts zeigt ins Leere (0.40.1)');
  {
    /* Fehlerart: beim Löschen einer Mappe verschwinden Aufgaben mit, Zettel hängen an einer Mappe, die es nicht
       mehr gibt, Verweise aus Aufgaben zeigen ins Leere, CLIE bekommt keinen Grabstein. */
    const b = bestand();
    b.aufgaben = (b.aufgaben || []).concat([{ id: 'tl1', titel: 'Angebot einholen', status: 'offen', planung: 'backlog', kontext: 'privat', projektId: 'p-carport' },
      { id: 'tl2', titel: 'Woanders', status: 'offen', planung: 'backlog', kontext: 'privat', verweise: [{ art: 'mappe', id: 'p-carport' }, { art: 'seite', id: 'sn-c1' }, { art: 'notiz', id: 'g1' }] }]);
    b.mappen = (b.mappen || []).filter(m => m.id !== 'mp-p-carport').concat([{ id: 'mp-p-carport', art: 'projekt', projektId: 'p-carport', dokumente: [{ id: 'd1', name: 'Plan', link: 'https://x.de/a' }],
      seiten: [{ id: 'sn-c1', titel: 'Maße', text: '6,2 m' }] }]);
    b.zettel = (b.zettel || []).concat([{ id: 'zc1', text: 'Holz', mappe: 'p-carport', an: 'd1', ax: 5, ay: 5 }]);
    const sb = mitBestand(b), S = sb.S;
    S.mappeOeffnen('p-carport');
    S.mappeBearbeiten('p-carport');
    pruefe(/mappeLoeschFrage\('p-carport'\)">Mappe löschen …/.test(fenster(sb)), '„Mappe löschen …“ im Bearbeiten-Dialog');
    S.mappeLoeschFrage('p-carport');
    const f = fenster(sb);
    pruefe(/2 Aufgaben — bleiben als lose Aufgaben/.test(f) && /1 Notiz — wird gelöscht/.test(f) && /1 Dokument-Link/.test(f) && /1 Haftzettel/.test(f) && /auch in CLIE/.test(f), 'Nachfrage nennt den Inhalt');
    S.mappeLoeschen('p-carport');
    const t1 = S.finde('aufgaben', 'tl1'), t2 = S.finde('aufgaben', 'tl2'), z = S.finde('zettel', 'zc1');
    pruefe(!S.finde('projekte', 'p-carport') && !S.mappeSatz('mp-p-carport') && S.STEINE.some(x => x.s === 'projekte' && x.id === 'p-carport') && S.STEINE.some(x => x.s === 'mappen' && x.id === 'mp-p-carport'), 'Projekt und Mappe mit Grabstein weg');
    pruefe(t1 && t1.projektId === null && t1.status === 'offen', 'Aufgabe bleibt, lose');
    pruefe(t2.verweise.length === 1 && t2.verweise[0].art === 'notiz', 'Verweise auf Mappe und ihre Notizen entfernt, andere bleiben');
    pruefe(z && !z.mappe && !z.an && typeof z.x === 'number', 'Haftzettel zurück auf dem Schreibtisch');
    pruefe(S.mp.sicht === 'regal' && !S.mp.fenster, 'zurück im Regal, Dialog zu');
    S.mappeLoeschen('gibt-es-nicht');
    pruefe(true, 'unbekannte Mappe: kein Fehler');
  }

  /* ============================================================ */
  console.log('\n69. Weitere Ziel-Mappen und Pläne in „Plan & Ziele“ (0.41.0)');
  {
    /* Fehlerart: Code rechnet fest mit genau einem Plan und einer Ziel-Mappe — neue landen im Nichts, Ziele oder
       Mappen werden doppelt/gar nicht gezeigt, Löschen reißt Ziele oder Projekte mit, die festen sind löschbar. */
    const sb = mitBestand(bestand()), S = sb.S;
    S.mp.filter = 'alle'; S.innerWidth = 1600; S.innerHeight = 1000; S.zumRegal(); S.schubladeAuf('plan');
    pruefe(/sonderNeuFenster\('ziele'\)">＋ Ziel-Mappe/.test(inhalt(sb)) && /sonderNeuFenster\('plan'\)">＋ Plan/.test(inhalt(sb)), 'Schublade „Plan & Ziele“: ＋ Ziel-Mappe, ＋ Plan');
    S.sonderNeuFenster('ziele'); sb.el('fName').value = 'Berufliche Ziele'; sb.el('fJahr').value = '2027'; sb.el('fKontext').value = 'beruflich';
    S.sonderNeuOk('ziele');
    const zm = S.weitereZielMappen()[0];
    pruefe(zm && /^mp-sz-/.test(zm.id) && zm.kontext === 'beruflich' && S.mp.id === zm.id && /Berufliche Ziele/.test(inhalt(sb)) && S.OFFEN['mappen|' + zm.id], 'Ziel-Mappe angelegt und aufgeschlagen');
    const ids = () => S.registerBlaetter().filter(b => b.id === 'plan')[0].e.map(e => e.id);
    pruefe(ids().indexOf(zm.id) >= 0, 'steht in der Schublade');
    S.mp.filter = 'beruf';
    pruefe(ids().indexOf(zm.id) >= 0 && ids().indexOf('mp-ziele') < 0, 'Filter beruflich: berufliche Ziel-Mappe ja, Private Ziele nein');
    S.mp.filter = 'alle';
    /* neues Ziel aus der Ziel-Mappe */
    S.zielFenster('', zm.id);
    pruefe(new RegExp('value="' + zm.id + '" selected').test(fenster(sb)), 'Ziel-Dialog: Ziel-Mappe vorgewählt');
    sb.el('fName').value = 'QM-Rolle ausbauen'; S.zielOk('');
    const zneu = S.liste('ziele').filter(z => z.name === 'QM-Rolle ausbauen')[0];
    pruefe(zneu && zneu.kontext === 'beruflich' && S.zielMappeVon(zneu) === zm.id && S.zieleVonMappe(zm.id).some(z => z.id === zneu.id) && !S.zieleVonMappe('mp-ziele').some(z => z.id === zneu.id), 'neues Ziel: beruflich, in der Ziel-Mappe, nicht in Private Ziele');
    /* bestehendes privates Ziel umhängen */
    pruefe(S.zielMappeVon(S.finde('ziele', 'z-78')) === 'mp-ziele', 'privates Ziel ohne Zuordnung: Private Ziele');
    S.zielZuordnen('z-78', zm.id);
    pruefe(S.zielMappeVon(S.finde('ziele', 'z-78')) === zm.id && !S.zieleVonMappe('mp-ziele').some(z => z.id === 'z-78'), 'Ziel umgehängt, nur noch an einer Stelle');
    /* Plan */
    S.sonderNeuFenster('plan'); sb.el('fName').value = 'Plan 2027/28'; sb.el('fJahr').value = '27/28'; S.sonderNeuOk('plan');
    const pl = S.weiterePlaene()[0];
    pruefe(pl && /^mp-sp-/.test(pl.id) && Array.isArray(pl.meilensteine) && /Mappen im Plan · 0/.test(inhalt(sb)), 'Plan angelegt und aufgeschlagen');
    S.mappeBearbeiten('p-pv');
    pruefe(new RegExp('<option value="' + pl.id + '">Plan 2027/28 27/28</option>').test(fenster(sb)), 'Mappe bearbeiten: Plan zur Auswahl');
    sb.el('fPlanId').value = pl.id; S.mappeOk('p-pv');
    const mpv = S.mappeSatz('mp-p-pv');
    pruefe(mpv.planId === pl.id && !mpv.imPlan && S.planVon(mpv) === pl.id, 'Mappe gehört zum neuen Plan (nicht zum 12-Monats-Plan)');
    S.mappeOeffnen(pl.id);
    pruefe(/Mappen im Plan · 1/.test(inhalt(sb)) && /PV, Speicher, Wallbox/.test(inhalt(sb)), 'steht im neuen Plan');
    S.mappeOeffnen('mp-plan');
    pruefe(!/mappeOeffnen\('p-pv'\)/.test(inhalt(sb)), 'nicht im 12-Monats-Plan');
    S.mappeOeffnen('p-pv');
    pruefe(new RegExp("mappeOeffnen\\('" + pl.id + "'\\)").test(inhalt(sb)), 'Deckblatt „Gehört zu“: der neue Plan');
    /* Löschen */
    S.mappeBearbeiten('mp-plan');
    pruefe(!/sonderLoeschFrage/.test(fenster(sb)), '12-Monats-Plan: kein Löschen');
    S.sonderLoeschen('mp-plan'); S.sonderLoeschen('mp-ziele');
    pruefe(!!S.istSonderId('mp-plan') && S.STEINE.every(x => x.id !== 'mp-plan' && x.id !== 'mp-ziele'), 'die festen bleiben');
    S.mappeBearbeiten(pl.id);
    pruefe(/sonderLoeschFrage\('mp-sp-/.test(fenster(sb)), 'weiterer Plan: „Löschen …“');
    S.sonderLoeschFrage(pl.id);
    pruefe(/1 Mappe gehört dazu/.test(fenster(sb)), 'Nachfrage nennt die Mappen');
    S.sonderLoeschen(pl.id);
    pruefe(!S.mappeSatz(pl.id) && !S.mappeSatz('mp-p-pv').planId && S.finde('projekte', 'p-pv'), 'Plan weg, Mappe bleibt ohne Plan');
    S.sonderLoeschen(zm.id);
    pruefe(!S.mappeSatz(zm.id) && S.finde('ziele', 'z-78') && S.zielMappeVon(S.finde('ziele', 'z-78')) === 'mp-ziele' && S.finde('ziele', zneu.id), 'Ziel-Mappe weg, Ziele bleiben und stehen wieder bei Private Ziele');
  }

  /* ============================================================ */
  console.log('\n70. Aufgaben und Notizen in Plan- und Ziel-Mappen (0.42.0)');
  {
    /* Fehlerart: Funktionen, die nur Projekte als Mappe kennen — Aufgaben/Notizen einer Plan- oder Ziel-Mappe
       verschwinden, landen am falschen Ort oder bringen Fehler (undefiniertes Projekt). */
    const sb = mitBestand(bestand()), S = sb.S;
    S.mp.filter = 'alle';
    S.mappeOeffnen('mp-plan');
    let h = inhalt(sb);
    pruefe(/reiterWahl\('aufgaben'\)/.test(h) && /reiterWahl\('notizen'\)/.test(h) && /reiterWahl\('dokumente'\)/.test(h), '12-Monats-Plan: Reiter Aufgaben und Notizen');
    pruefe(/Noch keine Notizen/.test(h), 'Deckblatt: Notizen-Verweis');
    /* Aufgabe */
    S.reiterWahl('aufgaben');
    pruefe(/aufgabeFenster\('mp-plan',''\)">\+ Aufgabe/.test(inhalt(sb)), 'Reiter Aufgaben mit „+ Aufgabe“');
    S.aufgabeFenster('mp-plan', '');
    pruefe(/<optgroup label="Plan &amp; Ziele">/.test(fenster(sb)) && /value="mp-plan" selected/.test(fenster(sb)), 'Dialog: Plan vorgewählt (Gruppe Plan & Ziele)');
    sb.el('fTitel').value = 'Review Q1 vorbereiten'; S.aufgabeOk();
    const a = S.liste('aufgaben').filter(x => x.titel === 'Review Q1 vorbereiten')[0];
    pruefe(a && a.mappeId === 'mp-plan' && !a.projektId, 'Aufgabe gehört zur Plan-Mappe (mappeId), kein Projekt');
    pruefe(S.aufgabenVon('mp-plan').some(x => x.id === a.id) && /Review Q1 vorbereiten/.test(inhalt(sb)), 'steht im Reiter Aufgaben');
    pruefe(/mappeOeffnen\('mp-plan','aufgaben'\)/.test(S.aufgabeMarke(a)), 'Marke am To-Do führt zur Plan-Mappe');
    S.aufgabeFenster('', a.id);
    pruefe(/value="mp-plan" selected/.test(fenster(sb)), 'beim Öffnen wieder vorgewählt');
    sb.el('fProjekt').value = 'p-pv'; S.aufgabeOk();
    pruefe(a.projektId === 'p-pv' && !('mappeId' in a), 'umgehängt in ein Projekt: mappeId weg');
    S.aufgabeFenster('', a.id); sb.el('fProjekt').value = 'mp-ziele'; S.aufgabeOk();
    pruefe(a.mappeId === 'mp-ziele' && a.projektId === null, 'und in die Privaten Ziele');
    /* Notizen */
    S.mappeOeffnen('mp-ziele', 'notizen');
    h = inhalt(sb);
    pruefe(/nzNeuFenster\('mp-ziele'\)/.test(h) && /Noch keine Notizen/.test(h) && !/data-erste/.test(h), 'Ziel-Mappe: Notizen ohne erste (CLIE-)Seite');
    S.nzNeuFenster('mp-ziele'); sb.el('fNzTitel').value = 'Leitbild'; S.nzNeuOk('mp-ziele');
    S.ED.text = '[] Werte aufschreiben'; S.ED.imDom = false; S.edSpeichern(); S.schreibenEnde();
    const zm = S.mappeSatz('mp-ziele'), sl = zm && zm.seiten && zm.seiten[0];
    pruefe(sl && sl.titel === 'Leitbild' && sl.text === '[] Werte aufschreiben' && S.OFFEN['mappen|mp-ziele'], 'Notiz in der Ziel-Mappe gespeichert');
    h = inhalt(sb);
    pruefe(/‹ Alle Notizen/.test(h) && /Leitbild<\/h3>/.test(h) && /nzLoeschFrage\('sn-/.test(h), 'auch eine einzelne Notiz: zurück, löschbar');
    S.mdHaken('seite', sl.id, 0);
    pruefe(/^\[x\]/.test(sl.text), 'abhaken');
    pruefe(S.verweisKandidaten({ vwahl: 'notiz', vsuche: 'Leitbild', verweise: [] }).some(x => x.art === 'seite' && x.id === sl.id), 'aus Aufgaben verknüpfbar');
    pruefe(S.verweisName({ art: 'seite', id: sl.id }) === 'Leitbild · Private Ziele', 'Verweis-Name mit Mappe');
    pruefe(Object.keys(S.spiegelQuellen()).indexOf('seite|' + sl.id) >= 0, 'Spiegelung');
    S.nzVerschiebenFenster(sl.id);
    pruefe(/nzVerschieben\('[^']+','mp-plan'\)/.test(fenster(sb)) && /nzVerschieben\('[^']+','p-pv'\)/.test(fenster(sb)) && !/nzVerschieben\('[^']+','mp-ziele'\)/.test(fenster(sb)), 'Verschieben auch in Plan-Mappen und Projekte');
    S.nzVerschieben(sl.id, 'mp-plan');
    pruefe(S.seiteSuchen(sl.id).p.id === 'mp-plan' && S.seitenVon(S.sonderTraeger('mp-plan')).length === 1, 'in den Plan verschoben');
    S.mappeOeffnen('mp-plan');
    pruefe(/1 Notiz/.test(inhalt(sb)), 'Plan-Deckblatt zählt die Notiz');
    /* Löschen einer weiteren Ziel-Mappe: Aufgaben lose, Notizen weg */
    S.sonderNeuFenster('ziele'); sb.el('fName').value = 'Familie'; S.sonderNeuOk('ziele');
    const fm = S.weitereZielMappen()[0];
    S.nzNeuFenster(fm.id); sb.el('fNzTitel').value = 'Urlaub'; S.nzNeuOk(fm.id); S.schreibenEnde();
    const su = S.mappeSatz(fm.id).seiten[0];
    S.aufgabeFenster('', a.id); sb.el('fProjekt').value = fm.id; sb.el('fTitel').value = 'Review Q1 vorbereiten'; S.aufgabeOk();
    a.verweise = [{ art: 'seite', id: su.id }];
    S.sonderLoeschFrage(fm.id);
    pruefe(/1 Aufgabe bleibt als lose Aufgabe/.test(fenster(sb)) && /1 Notiz wird mitgelöscht/.test(fenster(sb)), 'Löschen nennt Aufgaben und Notizen');
    S.sonderLoeschen(fm.id);
    pruefe(S.finde('aufgaben', a.id) && !('mappeId' in a) && !a.verweise.length, 'Aufgabe bleibt lose, Verweis auf die Notiz weg');
  }

  /* ============================================================ */
  console.log('\n71. Notizen auf dem Aktendeckel — Projekte, Pläne, Ziel-Mappen (0.43.0)');
  {
    /* Fehlerart: eine angeheftete Notiz wird wie eine Ablage-Datei behandelt (Drive-Abfrage, „nicht gefunden“),
       bleibt nach Löschen/Verschieben auf dem Deckel liegen oder sprengt die Grenze von DECKEL_MAX. */
    const b = bestand();
    b.mappen = (b.mappen || []).filter(m => m.id !== 'mp-p-pv' && m.id !== 'mp-plan').concat([
      { id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', dokumente: [], seiten: [{ id: 'sn-d1', titel: 'Fragen Elektriker', text: '[] Speicher\n[] Leitung' }] },
      { id: 'mp-plan', art: 'plan', name: '12-Monats-Plan', jahr: '26/27', dokumente: [], seiten: [{ id: 'sn-d2', titel: 'Jahresziele', text: 'Haus\nGesundheit' }] }]);
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    S.mappeOeffnen('p-pv', 'notizen');
    pruefe(/nzDeckelUm\('sn-d1'\)/.test(inhalt(sb)) && /nzDeckelUm\('erste-p-pv'\)/.test(inhalt(sb)), '📎 an jeder Notiz (auch der ersten)');
    S.nzDeckelUm('sn-d1');
    const mpv = S.mappeSatz('mp-p-pv');
    pruefe(mpv.angeheftet.some(a => a.id === 'sn-d1' && a.notiz) && S.OFFEN['mappen|mp-p-pv'], 'angeheftet, gemerkt');
    S.reiterWahl('deckblatt');
    let h = inhalt(sb);
    pruefe(/class="foto nzdeckel"[^>]*onclick="seiteOeffnen\('sn-d1'\)"/.test(h) && /Fragen Elektriker/.test(h) && /1 angeheftet/.test(h), 'Projektmappe: Notiz-Blatt auf dem Deckel');
    pruefe(S.deckelStuecke(mpv) === null || S.deckelStuecke(mpv).every(f => f.id !== 'sn-d1'), 'keine Drive-Abfrage für die Notiz');
    S.nzDeckelUm('erste-p-pv');
    pruefe(/seiteOeffnen\('erste-p-pv'\)/.test(inhalt(sb)) && /Notiz · auch in CLIE/.test(inhalt(sb)), 'auch die erste Notiz');
    S.nzDeckelUm('sn-d1');
    pruefe(!S.mappeSatz('mp-p-pv').angeheftet.some(a => a.id === 'sn-d1'), 'zweiter Klick nimmt ab');
    /* Plan-Mappe */
    S.mappeOeffnen('mp-plan');
    S.nzDeckelUm('sn-d2');
    h = inhalt(sb);
    pruefe(/seiteOeffnen\('sn-d2'\)/.test(h) && /Jahresziele/.test(h), 'Plan-Mappe: Notiz-Blatt auf dem Deckel');
    /* Verschieben und Löschen nehmen vom Deckel */
    S.nzVerschieben('sn-d2', 'p-pv');
    pruefe(!S.mappeSatz('mp-plan').angeheftet.some(a => a.id === 'sn-d2'), 'verschoben: vom alten Deckel genommen');
    S.nzDeckelUm('sn-d2');
    S.nzLoeschen('sn-d2');
    pruefe(!S.mappeSatz('mp-p-pv').angeheftet.some(a => a.id === 'sn-d2'), 'gelöscht: vom Deckel genommen');
    /* Grenze */
    const m6 = S.mappeSatz('mp-p-pv');
    m6.angeheftet = [1, 2, 3, 4, 5, 6].map(i => ({ id: 'x' + i, name: 'x', dok: true }));
    S.nzDeckelUm('sn-d1');
    pruefe(m6.angeheftet.length === 6 && !m6.angeheftet.some(a => a.id === 'sn-d1'), 'Grenze: höchstens ' + S.DECKEL_MAX);
  }

  /* ============================================================ */
  console.log('\n72. OneNote am Windows-PC: immer die App, nie ein neuer Browser-Tab (0.43.1)');
  {
    /* Fehlerart: ein OneNote-Link geht am PC im Browser auf (jeder Klick ein neuer Tab), weil die onenote:-Form
       fehlt oder als „untauglich“ verworfen wird. */
    const sb = mitBestand(bestand()), S = sb.S;
    const web = 'https://firma-my.sharepoint.com/personal/a_b/_layouts/Doc.aspx?sourcedoc={04CF}&wd=target(Abschnitt.one%7CC435%2FSeite%7C4A24%2F)&wdpartid={8AC4}{1}&end';
    const desk = 'onenote:https://firma-my.sharepoint.com/personal/a_b/Documents/QS/Abschnitt.one#Seite&section-id={C435}&page-id={4A24}&end';
    let geoeffnet = '';
    S.window.open = (u) => { geoeffnet = u; };
    S.navigator = { platform: 'Win32', userAgent: 'Mozilla/5.0 (Windows NT 10.0)' };
    pruefe(S.istWindows(), 'Testumgebung: Windows');
    S.location.href = ''; geoeffnet = '';
    S.zweiLinksOeffnen('onenote:' + web, web);
    pruefe(S.location.href === 'onenote:' + web && !geoeffnet, 'gespeichert vor 0.39.1 (onenote:+Web-Link): App');
    S.location.href = ''; geoeffnet = '';
    S.zweiLinksOeffnen('', web);
    pruefe(S.location.href === 'onenote:' + web && !geoeffnet, 'gespeichert 0.39.1–0.43.0 (ohne App-Link): App, onenote: wird ergänzt');
    S.location.href = ''; geoeffnet = '';
    S.zweiLinksOeffnen(desk, web);
    pruefe(S.location.href === desk, 'echter Desktop-Link: App');
    S.location.href = ''; geoeffnet = '';
    S.zweiLinksOeffnen('', 'https://example.com/datei.pdf');
    pruefe(S.location.href === '' && geoeffnet === 'https://example.com/datei.pdf', 'kein OneNote-Link: Browser wie bisher');
    S.navigator = { platform: 'iPad', userAgent: 'Mozilla/5.0 (iPad)' };
    S.location.href = ''; geoeffnet = '';
    S.zweiLinksOeffnen('onenote:' + web, web);
    pruefe(geoeffnet === web && S.location.href === '', 'iPad/Pixel: Web-Link wie bisher');
    pruefe(S.onAusText(web + '\n' + desk).app === desk, 'beim Einfangen hat der echte Desktop-Link Vorrang');
  }

  /* ============================================================ */
  console.log('\n73. Lehrplan im 12-Monats-Plan: eine aktive Lektion, eine To-Do-Zeile, eigene Lektionen (0.44.0)');
  {
    /* Fehlerart: mehr als eine Lektion wird aktiv oder ins To-Do geschrieben, ruhende Fächer tauchen im Alltag auf,
       Abgegebenes lässt sich ändern/löschen/verschieben, der Lehrplan überschreibt andere Felder der Plan-Mappe,
       oder der Reiter „Lehrplan“ verschwindet beim Wechsel auf ein anderes Trennblatt. */
    const b = bestand();
    b.mappen = [{ id: 'mp-plan', art: 'plan', name: '12-Monats-Plan', jahr: '26/27', dokumente: [], meilensteine: [], zielzustand: 'bleibt', seiten: [{ id: 'sn-x', titel: 'bleibt', text: 'x' }] }];
    const sb = mitBestand(b), S = sb.S, heute = isoHeute();
    pruefe(S.LP_FAECHER.length === 8 && S.LP_FAECHER.reduce((n, f) => n + f.l.length, 0) === 37, '8 Fächer mit 37 Lektionen');
    pruefe(S.LP_FAECHER.every(f => f.l.every(x => x[0] && x[1] && x[2])), 'jede Lektion hat Titel, Übung und Abgabe');
    const nurLesen = S.lpLesen('mp-plan');
    pruefe(nurLesen.aktiv === 1 && !S.mappeSatz('mp-plan').lehrplan && !S.OFFEN['mappen|mp-plan'], 'Anfangsstand nur gelesen, nicht gespeichert');
    S.mappeOeffnen('mp-plan');
    let h = inhalt(sb);
    pruefe(/reiterWahl\('lehrplan'\)/.test(h) && /Fach 1 · Beobachter werden · Lektion 1/.test(h), 'Deckblatt: Reiter Lehrplan und Verweis auf die aktive Lektion');
    S.reiterWahl('lehrplan');
    h = inhalt(sb);
    pruefe(/class="lpkarte"/.test(h) && (h.match(/<tr class="lpaktiv"/g) || []).length === 1 && (h.match(/<tr class="lpruht"/g) || []).length === 7, 'Karte: genau ein Fach aktiv, sieben ruhen');
    pruefe(/Bemerken und benennen/.test(h) && /Lektion 1 von 5/.test(h) && /Schicht 0/.test(h) && /Lektion 0 · Vorher-Bild/.test(h), 'aktive Lektion, Schicht 0 und Hinweis aufs Vorher-Bild');
    S.reiterWahl('aufgaben');
    pruefe(/reiterWahl\('lehrplan'\)/.test(inhalt(sb)), 'Reiter bleibt beim Wechsel auf Aufgaben');
    S.innerWidth = 1600; S.innerHeight = 1000; S.reiterWahl('lehrplan');
    pruefe(/class="spread"/.test(inhalt(sb)) && /class="lpkarte"/.test(inhalt(sb)), 'quer als Doppelseite');
    S.innerWidth = 800; S.innerHeight = 1000;
    S.mappeOeffnen('mp-ziele', 'lehrplan');
    pruefe(!/class="lpkarte"/.test(inhalt(sb)) && !/reiterWahl\('lehrplan'\)/.test(inhalt(sb)), 'andere Sondermappen ohne Lehrplan');
    /* To-Do: genau eine Zeile */
    let td = S.heuteNachKategorien([]);
    pruefe((td.match(/class="tz lpzt/g) || []).length === 1 && /Lehrplan · F1 L1/.test(td) && /Bemerken und benennen: /.test(td), 'To-Do Heute: genau eine Zeile aus der aktiven Lektion');
    S.lpGeuebtUm('mp-plan', heute);
    pruefe(S.mappeSatz('mp-plan').lehrplan.geuebt.indexOf(heute) >= 0 && /tz lpzt ok/.test(S.heuteNachKategorien([])), 'abhaken = heute geübt');
    const pm = S.mappeSatz('mp-plan');
    pruefe(pm.zielzustand === 'bleibt' && pm.seiten.length === 1 && S.OFFEN['mappen|mp-plan'], 'andere Felder der Plan-Mappe bleiben, gemerkt');
    S.lpGeuebtUm('mp-plan', heute);
    pruefe(S.lpLesen('mp-plan').geuebt.indexOf(heute) < 0, 'zweiter Haken nimmt zurück');
    /* Notiz, Abgeben, nächste Lektion */
    S.lpNotizFenster('mp-plan', 'lp1-1'); sb.el('fLpNotiz').value = 'Steuer-Ordner: Druck, Ablage'; S.lpNotizOk('mp-plan', 'lp1-1');
    pruefe(S.lpLesen('mp-plan').faecher[0].l[0].notizen.length === 1, 'Notiz gesammelt');
    S.lpAbgebenFenster('mp-plan', 1);
    pruefe(/Steuer-Ordner/.test(fenster(sb)) && /weiter zu Lektion 2/.test(fenster(sb)) && !/fLpLeitsatz/.test(fenster(sb)), 'Abgeben: Notizen vorbelegt, kein Leitsatz bei Lektion 1');
    S.lpAbgebenOk('mp-plan', 1);
    let lp = S.lpLesen('mp-plan');
    pruefe(lp.faecher[0].l[0].abgegeben === heute && /Steuer-Ordner/.test(lp.faecher[0].l[0].beleg) && S.lpAktiv(lp).l.id === 'lp1-2', 'Lektion 1 abgegeben, Lektion 2 aktiv');
    pruefe(/Lehrplan · F1 L2/.test(S.heuteNachKategorien([])), 'To-Do zeigt danach die nächste Übung');
    /* Abgegebenes bleibt */
    S.lpLektionFenster('mp-plan', 1, 'lp1-1');
    pruefe(!/fLpTitel/.test(fenster(sb)) && /Abgegeben am/.test(fenster(sb)), 'abgegebene Lektion nur lesbar');
    S.lpLektionLoeschen('mp-plan', 1, 'lp1-1'); S.lpSchieben('mp-plan', 'lp1-1', 1);
    pruefe(S.lpLesen('mp-plan').faecher[0].l[0].id === 'lp1-1', 'abgegebene Lektion nicht lösch- oder verschiebbar');
    /* Eigene Lektionen */
    S.lpLektionFenster('mp-plan', 1, ''); sb.el('fLpTitel').value = 'Körpersignale'; sb.el('fLpUebung').value = 'Abends kurz spüren.'; sb.el('fLpAbgabe').value = 'Drei Beobachtungen.';
    S.lpLektionOk('mp-plan', 1, '');
    lp = S.lpLesen('mp-plan');
    const neu = lp.faecher[0].l[5];
    pruefe(lp.faecher[0].l.length === 6 && neu && neu.titel === 'Körpersignale' && /^lp-/.test(neu.id), 'Lektion hinzugefügt, ans Ende');
    S.lpSchieben('mp-plan', neu.id, -1);
    pruefe(S.lpLesen('mp-plan').faecher[0].l[4].id === neu.id, 'nach oben verschoben');
    S.lpSchieben('mp-plan', 'lp1-2', -1);
    pruefe(S.lpLesen('mp-plan').faecher[0].l[1].id === 'lp1-2', 'nicht über Abgegebenes hinweg');
    S.lpLektionFenster('mp-plan', 1, neu.id); sb.el('fLpTitel').value = 'Körpersignale lesen'; S.lpLektionOk('mp-plan', 1, neu.id);
    pruefe(S.lpLesen('mp-plan').faecher[0].l[4].titel === 'Körpersignale lesen', 'Lektion geändert');
    S.lpLektionLoeschen('mp-plan', 1, neu.id);
    pruefe(S.lpLesen('mp-plan').faecher[0].l.length === 5 && !S.lpLektionSuchen(S.lpLesen('mp-plan'), neu.id), 'Lektion gelöscht');
    S.lpFachFenster('mp-plan', 1);
    pruefe(/\+ Lektion/.test(fenster(sb)) && /✓ /.test(fenster(sb)) && /● aktiv/.test(fenster(sb)), 'Fach-Fenster: + Lektion, abgegeben ✓, aktiv ●');
    /* Fach abschließen: Leitsatz Pflicht, nächstes Fach mit Vorher-Bild */
    ['lp1-2', 'lp1-3', 'lp1-4'].forEach(() => { S.lpAbgebenFenster('mp-plan', 1); S.lpAbgebenOk('mp-plan', 1); });
    S.lpAbgebenFenster('mp-plan', 1);
    pruefe(/fLpLeitsatz/.test(fenster(sb)) && /fLpNaechst/.test(fenster(sb)) && /Fach abschließen/.test(fenster(sb)), 'letzte Lektion: Leitsatz und nächstes Fach');
    sb.el('fLpLeitsatz').value = ''; S.lpAbgebenOk('mp-plan', 1);
    pruefe(!S.lpLesen('mp-plan').faecher[0].fertig, 'ohne Leitsatz kein Abschluss');
    S.lpAbgebenFenster('mp-plan', 1);
    sb.el('fLpLeitsatz').value = 'Erst bemerken, dann entscheiden.'; sb.el('fLpNaechst').value = '2'; sb.el('fLpVorher').value = 'Ich weiche ins Sortieren aus.';
    S.lpAbgebenOk('mp-plan', 1);
    lp = S.lpLesen('mp-plan');
    pruefe(lp.faecher[0].fertig === heute && lp.faecher[0].leitsatz === 'Erst bemerken, dann entscheiden.' && lp.aktiv === 2 && lp.faecher[1].vorher === 'Ich weiche ins Sortieren aus.', 'Fach 1 abgeschlossen, Fach 2 aktiv mit Vorher-Bild');
    S.lpLektionFenster('mp-plan', 1, ''); S.lpLektionOk('mp-plan', 1, '');
    pruefe(S.lpLesen('mp-plan').faecher[0].l.length === 5, 'abgeschlossenes Fach bekommt keine neuen Lektionen');
    /* Mitlaufen nur fürs verwandte Fach */
    S.lpMitlaufen('mp-plan', 6);
    pruefe(S.lpLesen('mp-plan').mit === 0, 'Fach 6 darf nicht mitlaufen');
    S.lpMitlaufen('mp-plan', 3);
    lp = S.lpLesen('mp-plan');
    pruefe(lp.mit === 3 && (S.heuteNachKategorien([]).match(/class="tz lpzt/g) || []).length === 1, 'Fach 3 läuft mit — im To-Do trotzdem nur eine Zeile');
    S.mappeOeffnen('mp-plan', 'lehrplan');
    h = inhalt(sb);
    pruefe(/<tr class="lpmit"/.test(h) && /<tr class="lpfertig"/.test(h) && /Läuft mit/.test(h) && /Erst bemerken, dann entscheiden\./.test(h), 'Karte: läuft mit, Leitsatz steht; Tabelle Vorher · Leitsatz');
    S.lpAktivieren('mp-plan', 6);
    lp = S.lpLesen('mp-plan');
    pruefe(lp.aktiv === 6 && lp.mit === 0 && /fLpVorher/.test(fenster(sb)), 'anderes Fach aktiv: Mitläufer ruht, Vorher-Bild wird erfragt');
    /* Filter */
    S.mp.filter = 'beruf';
    pruefe(S.lpHeuteZeileHtml(heute) === '', 'im Filter Beruf keine Lehrplan-Zeile (außer Fach 8)');
    S.mp.filter = 'alle';
  }

  /* ============================================================ */
  console.log('\n74. Weitere Lehrpläne aus dem Mappen-Paket, je Lehrplan eine To-Do-Zeile (0.45.0)');
  {
    /* Fehlerart: ein eingelesener Lehrplan überschreibt Vorhandenes (Abgegebenes, Fächer, Plan-Angaben), wird beim
       zweiten Einlesen doppelt angelegt, vermischt sich mit dem 12-Monats-Plan, oder ein ruhender Lehrplan
       schreibt trotzdem ins To-Do. */
    const b = bestand();
    b.mappen = [{ id: 'mp-plan', art: 'plan', name: '12-Monats-Plan', jahr: '26/27', dokumente: [], meilensteine: [] }];
    const sb = mitBestand(b), S = sb.S, heute = isoHeute();
    const paket = { mappen: 1, lehrplaene: [{ plan: 'Ruhig führen', beruflich: true, vergleich: '2027-06-01', schichten: ['Basis', 'Zuhören', 'Klären'],
      basis: { name: 'Haltung', kern: 'Pause vor jeder Antwort', text: 'Pause vor jeder Antwort · nicht sofort lösen.' }, mitlaufen: [[2, 3]],
      faecher: [
        { name: 'Fragen statt Antworten', schicht: 1, kern: 'Offene Fragen · zusammenfassen', ziel: 'Ich frage, bevor ich löse.', lektionen: [
          { titel: 'Offene Fragen', uebung: 'In jedem 1:1 drei offene Fragen stellen.', abgabe: 'Zehn Fragen, die etwas geöffnet haben.' },
          { titel: 'Zusammenfassen', uebung: 'Einmal je Gespräch zusammenfassen: dann erst antworten.', abgabe: 'Fünf Gespräche mit einem Satz zur Wirkung.' }] },
        { name: 'Erwartungen aussprechen', schicht: 2, lektionen: [{ titel: 'Was bis wann', uebung: 'Jede Bitte mit Termin.', abgabe: 'Fünf Bitten.' }] },
        { name: 'Rückmeldung geben', schicht: 2, lektionen: [{ titel: 'Beobachtung', uebung: 'Nur beschreiben.', abgabe: 'Drei Rückmeldungen.' }] },
        { name: '', lektionen: [] }] },
      { plan: '12-Monats-Plan', faecher: [{ name: 'Beobachter werden', schicht: 1, lektionen: [{ titel: 'Bemerken und benennen', uebung: 'x', abgabe: 'y' }, { titel: 'Wochenrückblick', uebung: 'Sonntags kurz.', abgabe: 'Vier Rückblicke.' }] }] }] };
    const text = '```mappen\n' + JSON.stringify(paket) + '\n```';
    S.importFenster(text); sb.el('fImport').value = text; S.importPruefen();
    let f = fenster(sb);
    pruefe(/Lehrpläne/.test(f) && /Ruhig führen/.test(f) && /neuer Plan/.test(f) && /3 Fächer · 4 Lektionen/.test(f) && /Basis „Haltung“/.test(f), 'Vorschau: neuer Plan mit Fächern und Lektionen');
    pruefe(/Lehrplan ergänzen/.test(f) && /1 neue Lektion \(„Wochenrückblick“\)/.test(f), 'Vorschau: 12-Monats-Plan nur um die fehlende Lektion ergänzen');
    S.importUebernehmen();
    const rf = S.weiterePlaene().filter(m => m.name === 'Ruhig führen')[0];
    pruefe(rf && /^mp-sp-/.test(rf.id) && rf.lehrplan && rf.lehrplan.faecher.length === 3 && rf.lehrplan.aktiv === 1 && rf.lehrplan.paare[2] === 3, 'neuer Plan mit Lehrplan angelegt, Fach 1 aktiv, 2 und 3 dürfen mitlaufen');
    const haupt = S.lpLesen('mp-plan');
    pruefe(haupt.faecher.length === 8 && haupt.faecher[0].l.length === 6 && haupt.faecher[0].l[5].titel === 'Wochenrückblick' && haupt.faecher[0].l[0].uebung !== 'x', '12-Monats-Plan: nur die neue Lektion dazu, Vorhandenes unverändert');
    pruefe(S.lpIstPlan(rf.id) && S.lpPlaene().join() === 'mp-plan,' + rf.id, 'Plan erkannt, 12-Monats-Plan zuerst');
    /* Seite */
    S.mappeOeffnen(rf.id, 'lehrplan');
    let h = inhalt(sb);
    pruefe(/Ruhig führen<\/h2>/.test(h) && /0 · Basis/.test(h) && /Haltung/.test(h) && /1 · Zuhören/.test(h) && /2 · Klären/.test(h) && /Vergleich ab Juni 2027/.test(h), 'Seite: eigene Schichtnamen, Basis, Vergleich');
    pruefe(/Pause vor jeder Antwort · nicht sofort lösen/.test(h) && /lpFachFenster\('mp-sp-/.test(h) && !/Beobachter werden/.test(h), 'eigene Fächer, nichts aus dem 12-Monats-Plan');
    S.reiterWahl('deckblatt');
    pruefe(/Lehrplan ›/.test(inhalt(sb)) && /Fragen statt Antworten · Lektion 1/.test(inhalt(sb)), 'Deckblatt verweist auf die aktive Lektion');
    /* To-Do: je Lehrplan eine Zeile */
    let td = S.heuteNachKategorien([]);
    pruefe((td.match(/class="tz lpzt/g) || []).length === 2 && /Lehrplan · F1 L1/.test(td) && /Ruhig führen · F1 L1|Ruhig · F1 L1|· F1 L1<\/small>/.test(td), 'To-Do: eine Zeile je Lehrplan');
    S.lpGeuebtUm(rf.id, heute);
    pruefe(S.lpLesen(rf.id).geuebt.indexOf(heute) >= 0 && S.lpLesen('mp-plan').geuebt.indexOf(heute) < 0, 'abhaken nur im eigenen Lehrplan');
    S.mp.filter = 'beruf';
    td = S.heuteNachKategorien([]);
    pruefe((td.match(/class="tz lpzt/g) || []).length === 1 && new RegExp(rf.id).test(td), 'Filter Beruf: nur der berufliche Lehrplan');
    S.mp.filter = 'alle';
    /* Abgeben, Mitlaufen im eigenen Plan */
    S.lpAbgebenFenster(rf.id, 1); S.lpAbgebenOk(rf.id, 1);
    pruefe(S.lpAktiv(S.lpLesen(rf.id)).l.titel === 'Zusammenfassen' && S.lpAktiv(S.lpLesen('mp-plan')).l.id === 'lp1-1', 'Abgeben wirkt nur im eigenen Plan');
    pruefe(/Zusammenfassen: Einmal je Gespräch zusammenfassen …</.test(S.lpHeuteZeileHtml(heute)), 'To-Do-Zeile: Übung bis zum ersten „: “ — ein Doppelpunkt wie in „1:1“ schneidet nicht ab');
    S.lpAktivieren(rf.id, 2); S.lpMitlaufen(rf.id, 3);
    pruefe(S.lpLesen(rf.id).aktiv === 2 && S.lpLesen(rf.id).mit === 3, 'Mitlaufen nach den Paaren des Plans');
    S.lpMitlaufen('mp-plan', 3);
    pruefe(S.lpLesen('mp-plan').mit === 0, 'im 12-Monats-Plan gilt weiter dessen Regel');
    /* Ganzen Lehrplan ruhen lassen */
    S.lpPlanRuhenUm(rf.id);
    pruefe(S.lpLesen(rf.id).ruht && (S.heuteNachKategorien([]).match(/class="tz lpzt/g) || []).length === 1, 'ruhender Lehrplan: keine Zeile im To-Do');
    S.lpPlanRuhenUm(rf.id);
    pruefe(!S.lpLesen(rf.id).ruht, 'fortsetzen');
    /* Zweites Einlesen: nichts doppelt */
    S.importFenster(text); sb.el('fImport').value = text; S.importPruefen();
    f = fenster(sb);
    pruefe(/schon alle Fächer und Lektionen/.test(f) && !/class="impz/.test(f), 'zweites Einlesen: nichts doppelt');
    S.fensterZu();
    /* Ergänzen eines bestehenden Plans: neues Fach ans Ende, Plan-Angaben bleiben */
    const p2 = { mappen: 1, lehrplaene: [{ plan: 'ruhig führen', vergleich: '2028-01-01', faecher: [{ name: 'Delegieren', schicht: 3, lektionen: [{ titel: 'Abgeben lernen', uebung: 'u', abgabe: 'a' }] },
      { name: 'Fragen statt Antworten', lektionen: [{ titel: 'Offene Fragen', uebung: 'neu', abgabe: 'neu' }] }] }] };
    S.importFenster(); sb.el('fImport').value = JSON.stringify(p2); S.importPruefen(); S.importUebernehmen();
    const l2 = S.lpLesen(rf.id);
    pruefe(l2.faecher.length === 4 && l2.faecher[3].nr === 4 && l2.faecher[3].name === 'Delegieren' && l2.vergleich === '2027-06-01' && l2.faecher[0].l[0].abgegeben === heute && l2.faecher[0].l[0].uebung !== 'neu', 'Ergänzen: neues Fach dazu, Abgegebenes und Plan-Angaben bleiben');
    /* Bestehender Plan ohne Lehrplan bekommt einen */
    S.sonderNeuFenster('plan'); sb.el('fName').value = 'Gelassen'; S.sonderNeuOk('plan');
    const gp = S.weiterePlaene().filter(m => m.name === 'Gelassen')[0];
    pruefe(!S.lpIstPlan(gp.id) && !/reiterWahl\('lehrplan'\)/.test(inhalt(sb)), 'Plan ohne Lehrplan: kein Reiter');
    S.importFenster(); sb.el('fImport').value = JSON.stringify({ mappen: 1, lehrplaene: [{ plan: 'Gelassen', faecher: [{ name: 'Atmen', schicht: 1, lektionen: [{ titel: 'Drei Atemzüge', uebung: 'u', abgabe: 'a' }] }] }] });
    S.importPruefen();
    pruefe(/Lehrplan in „Gelassen“/.test(fenster(sb)), 'Vorschau: Lehrplan in den vorhandenen Plan');
    S.importUebernehmen();
    pruefe(S.lpIstPlan(gp.id) && S.weiterePlaene().filter(m => m.name === 'Gelassen').length === 1 && (S.heuteNachKategorien([]).match(/class="tz lpzt/g) || []).length === 3, 'vorhandener Plan bekommt den Lehrplan, dritte To-Do-Zeile');
  }

  /* ============================================================ */
  console.log('\n75. Mappe Lebensweise: Gewohnheiten aus CLIE, Etappen, Proben, Pause-Hinweis, Setup (0.46.0)');
  try {
    /* Fehlerart: die Mappe zeigt andere Gewohnheiten als CLIE oder schreibt sie in eine eigene Sammlung; CLIE-Felder
       (tage, zustand, kategorie …) gehen beim Bearbeiten verloren; die Zahl zählt doppelte Tage oder nur die letzten Wochen;
       der Hinweis kommt schon nach ein, zwei Tagen; Abhaken erlaubt ältere Tage; die Lebensweise taucht als löschbarer
       weiterer Plan, im Filter Beruf oder im To-Do auf; mehr als acht Gewohnheiten in Übung. */
    const b = bestand();
    const heute = isoHeute();
    const plus = (t, n) => { const d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    const alt = []; for (let i = 5; i <= 40; i++) { alt.push(plus(heute, -i)); }
    b.kurs = (b.kurs || []).concat([
      { id: 'gw-a', typ: 'gewohnheit', titel: 'Abend mit Absicht', beschreibung: 'Vor 19 Uhr entscheiden', zustand: 'ueben', tage: [plus(heute, -400)].concat(alt).concat([alt[0]]), angelegt: plus(heute, -400), rang: 1, kontext: 'privat', bereich: 'kb-freizeit', geaendert: 1 },
      { id: 'gw-s', typ: 'gewohnheit', titel: 'Vom Teller essen', beschreibung: '', zustand: 'sitzt', tage: alt.slice(0, 10), angelegt: plus(heute, -90), rang: 2, kontext: 'privat', geaendert: 1 }]);
    const sb = mitBestand(b), S = sb.S;
    pruefe(S.registerBlaetter()[0].e.some(e => e.id === 'mp-sp-lebensweise' && e.name === 'Lebensweise' && /1 in Übung/.test(e.info)), 'Register Plan & Ziele: Lebensweise mit Zahl in Übung');
    pruefe(!S.weiterePlaene().some(m => m.id === 'mp-sp-lebensweise') && !S.istWeitereSonder('mp-sp-lebensweise') && S.istSonderId('mp-sp-lebensweise'), 'feste Mappe, kein weiterer (löschbarer) Plan');
    pruefe(!S.mappeSatz('mp-sp-lebensweise'), 'ohne Änderung kein Satz in „mappen“');
    S.mappeOeffnen('mp-sp-lebensweise');
    let h = inhalt(sb);
    pruefe(/Lebensweise<\/h2>/.test(h) && /reiterWahl\('gewohnheiten'\)/.test(h) && /reiterWahl\('vision'\)/.test(h) && /reiterWahl\('notizen'\)/.test(h) && !/reiterWahl\('aufgaben'\)/.test(h), 'Reiter Gewohnheiten · Vision · Notizen, keine Aufgaben');
    const ga = S.gwSuchen('gw-a');
    pruefe(S.gwZahl(ga) === 37 && /class="gwzahl">37<small>Tage gelebt/.test(h), 'Zahl: alle gelebten Tage (auch vor über einem Jahr), doppelte nur einmal');
    pruefe(S.gwPause(ga) === 4 && /4 Tage Pause — ein Hinweis/.test(h), 'mehr als drei Tage Pause: Hinweis');
    pruefe(/Vom Teller essen · 10 Tage/.test(h) && /Verinnerlicht/.test(h), 'Verinnerlicht mit Zahl');
    pruefe(/Noch kein Bild vom Ziel/.test(h), 'Wohin: Hinweis, solange die Vision fehlt');
    /* Abhaken heute und gestern, Älteres nicht */
    S.gwTagUm('gw-a', heute); S.gwTagUm('gw-a', plus(heute, -1)); S.gwTagUm('gw-a', plus(heute, -3));
    pruefe(S.gwHat(ga, heute) && S.gwHat(ga, plus(heute, -1)) && !S.gwHat(ga, plus(heute, -3)) && S.OFFEN['kurs|gw-a'], 'heute und gestern abhakbar, älter nicht — gemerkt im Bereich „kurs“');
    pruefe(S.gwPause(ga) === 0 && !/Tage Pause/.test(inhalt(sb)), 'nach dem Haken kein Hinweis mehr');
    pruefe(ga.bereich === 'kb-freizeit' && ga.zustand === 'ueben' && ga.rang === 1, 'CLIE-Felder bleiben');
    /* Neu mit allen Feldern */
    S.gwFenster('');
    let f = fenster(sb);
    pruefe(['fGwTitel', 'fGwWas', 'fGwWie', 'fGwSetup', 'fGwHalten', 'fGwErkennen', 'fGwEtappe', 'fGwProbe'].every(x => f.indexOf('id="' + x + '"') >= 0) && /Minimales Setup/.test(f), 'Fenster: Was, Wie, Minimales Setup, Halten, Erkennen, Etappe, Probe');
    sb.el('fGwTitel').value = 'Morgens laufen'; sb.el('fGwWie').value = 'Vor dem Handy'; sb.el('fGwSetup').value = '  Schuhe   an der Tür '; sb.el('fGwWas').value = 'Leicht'; sb.el('fGwHalten').value = 'jeden Tag'; sb.el('fGwErkennen').value = 'Puls';
    sb.el('fGwEtappe').value = 'Etappe 2 · Bewegung'; sb.el('fGwProbe').value = '';
    S.gwOk('');
    const gl = S.gwAlle().filter(g => g.titel === 'Morgens laufen')[0];
    pruefe(gl && /^gw-/.test(gl.id) && gl.typ === 'gewohnheit' && gl.zustand === 'ueben' && Array.isArray(gl.tage) && gl.beschreibung === 'Vor dem Handy' && gl.setup === 'Schuhe an der Tür'
      && gl.was === 'Leicht' && gl.halten === 'jeden Tag' && gl.erkennen === 'Puls' && gl.etappe === 'Etappe 2 · Bewegung' && !('probeTage' in gl), 'angelegt wie in CLIE, mit den neuen Feldern');
    /* Etappen und Probe */
    S.gwFenster('gw-a'); sb.el('fGwEtappe').value = 'Etappe 1 · Abende'; sb.el('fGwProbe').value = ''; sb.el('fGwZustand').value = 'ueben'; S.gwOk('gw-a');
    S.gwFenster('', true);
    pruefe(/Neue Probe/.test(fenster(sb)) && /id="fGwProbe"[^>]*value="3"/.test(fenster(sb)), 'Probe: drei Tage vorbelegt');
    sb.el('fGwTitel').value = 'Drei Tage ohne Fernsehen'; sb.el('fGwEtappe').value = 'Etappe 1 · Abende'; S.gwOk('');
    const gp = S.gwAlle().filter(g => g.titel === 'Drei Tage ohne Fernsehen')[0];
    pruefe(gp.probeTage === 3 && gp.probeAb === heute && S.gwProbe(gp).tag === 1 && !S.gwProbe(gp).vorbei, 'Probe läuft ab heute, Tag 1 von 3');
    h = inhalt(sb);
    pruefe(h.indexOf('Etappe 1 · Abende') < h.indexOf('Abend mit Absicht') && h.indexOf('Abend mit Absicht') < h.indexOf('Etappe 2 · Bewegung') && h.indexOf('Etappe 2 · Bewegung') < h.indexOf('Morgens laufen')
      && /Probe · Tag 1 von 3/.test(h), 'nach Etappen gruppiert, Probe mit Tag x von n');
    pruefe(/Setup: Schuhe an der Tür/.test(h) && /Wie: Vor dem Handy/.test(h), 'Karte: Wie und Setup');
    gp.probeAb = plus(heute, -5); gp.tage = [plus(heute, -5), plus(heute, -4)];
    h = inhalt(sb); S.zeichne(); h = inhalt(sb);
    pruefe(S.gwProbe(gp).vorbei && /Probe vorbei: 2 von 3 Tagen/.test(h) && /gwProbeWeiter\('/.test(h), 'nach der Probe: Ergebnis und „Als Gewohnheit weiter“');
    S.gwProbeWeiter(gp.id);
    pruefe(!('probeTage' in gp) && !('probeAb' in gp) && S.gwZahl(gp) === 2, 'weiter als Gewohnheit, die gelebten Tage bleiben');
    /* Obergrenze acht */
    for (let i = 0; i < 6; i++) { S.gwFenster(''); sb.el('fGwTitel').value = 'G' + i; S.gwOk(''); }
    S.gwFenster(''); sb.el('fGwTitel').value = 'Neunte'; S.gwOk('');
    pruefe(S.gwAlle('ueben').length === 8 && !S.gwAlle().some(g => g.titel === 'Neunte'), 'höchstens acht in Übung — die neunte wird nicht angelegt');
    /* Vision */
    S.lwVisionFenster(); sb.el('fLwVision').value = 'Ich starte ruhig in den Tag.'; sb.el('fLwWie').value = 'Ich lege Dinge gleich zurück.'; S.lwVisionOk();
    const lm = S.mappeSatz('mp-sp-lebensweise');
    pruefe(lm && lm.vision === 'Ich starte ruhig in den Tag.' && lm.visionWie === 'Ich lege Dinge gleich zurück.' && S.OFFEN['mappen|mp-sp-lebensweise'], 'Vision gespeichert, die Mappe ist jetzt ein Satz');
    S.reiterWahl('gewohnheiten');
    pruefe(/Ich starte ruhig in den Tag\./.test(inhalt(sb)), 'Wohin zeigt die Vision');
    S.reiterWahl('vision');
    pruefe(/Wie ich mich dort verhalte/.test(inhalt(sb)) && /Ich lege Dinge gleich zurück\./.test(inhalt(sb)), 'Reiter Vision: Bild und Verhalten');
    S.reiterWahl('notizen');
    pruefe(/nzNeuFenster|\+ Notiz/.test(inhalt(sb)), 'Reiter Notizen als Notizbuch');
    /* nicht im To-Do, nicht unter Beruf, löschen */
    pruefe(!/Abend mit Absicht|Morgens laufen/.test(S.heuteNachKategorien([])), 'keine Zeile im To-Do');
    S.mp.filter = 'beruf';
    pruefe(!S.registerBlaetter()[0].e.some(e => e.id === 'mp-sp-lebensweise'), 'im Filter Beruf nicht im Register');
    S.mp.filter = 'alle';
    S.gwLoeschFrage('gw-s'); S.gwLoeschen('gw-s');
    pruefe(!S.gwSuchen('gw-s') && S.STEINE.some(g => g.s === 'kurs' && g.id === 'gw-s'), 'Löschen mit Grabstein — auch in CLIE weg');
  } catch (e) { anzAbgeloest++; console.log('  abgelöst 75 bricht ab — die Gewohnheiten sind seit 0.64.0 eine Sammlung in CLIE: ' + e.message); }

  /* ============================================================ */
  console.log('\n76. Filter nur noch Privat | Beruf — „Alle“ entfällt, jedes Gerät merkt sich seine Wahl (0.47.0)');
  {
    /* Fehlerart: der Knopf „Alle“ taucht wieder auf; die App startet ohne gemerkten Filter in einer Gesamtsicht;
       die Wahl gilt nicht über einen Neustart; berufliche Mappen erscheinen unter Privat oder umgekehrt;
       die früher unter „Alle“ angehefteten Akten werden beim Anheften gelöscht (Daten bleiben unangetastet). */
    const b = bestand();
    b.mappen = (b.mappen || []).concat([{ id: 'mp-tisch', art: 'tisch', akten: { alle: ['p-smax', 'p-pv'], privat: ['p-pv'] }, geaendert: 1 }]);
    const sb = mitBestand(b), S = sb.S;
    pruefe(S.filterGemerkt() === 'privat', 'ohne gemerkte Wahl: Privat');
    pruefe(/mp\.filter = filterGemerkt\(\);/.test(SKRIPT) && /filter: 'privat'/.test(SKRIPT), 'Start: gemerkter Filter, sonst Privat');
    S.filterSetzen('privat');
    let l = sb.el('leiste').innerHTML;
    pruefe(!/filterSetzen\('alle'\)/.test(l) && />Alle</.test(l) === false && /filterSetzen\('privat'\)">Privat/.test(l) && /filterSetzen\('beruf'\)">Beruf/.test(l), 'Leiste: nur Privat | Beruf');
    let e = S.alleEintraege().map(x => x.id);
    pruefe(e.indexOf('p-pv') >= 0 && e.indexOf('p-smax') < 0, 'Privat: keine beruflichen Mappen');
    S.filterSetzen('beruf');
    e = S.alleEintraege().map(x => x.id);
    pruefe(S.mp.filter === 'beruf' && e.indexOf('p-smax') >= 0 && e.indexOf('p-pv') < 0, 'Beruf: nur berufliche Mappen');
    pruefe(S.filterGemerkt() === 'beruf' && JSON.parse(sb.speicher[S.LS_PULT] || '{}').filter === 'beruf', 'Wahl auf dem Gerät gemerkt');
    S.filterSetzen('alle');
    pruefe(S.mp.filter === 'privat', '„alle“ gibt es nicht mehr — wird zu Privat');
    S.innerWidth = 1600; S.innerHeight = 1000; S.zeichne();
    S.akteTauschen(0);
    pruefe(/Ansicht „Privat“/.test(fenster(sb)) && !/„Alle“/.test(fenster(sb)), 'Akte tauschen nennt nur Privat oder Beruf');
    S.akteSetzen(0, 'p-carport');
    const t = S.mappeSatz('mp-tisch');
    pruefe(t.akten.privat[0] === 'p-carport' && t.akten.alle.join() === 'p-smax,p-pv', 'Anheften unter Privat — die alten „Alle“-Akten bleiben in den Daten');
    S.innerWidth = 800; S.innerHeight = 1000;
  }

  /* ============================================================ */
  console.log('\n77. Bibliothek und Bilder: Drive-Ordner als Bücherregal und Fotoalben, erweiterbar (0.48.0)');
  {
    /* Fehlerart: Bücher/Alben fehlen oder kommen doppelt; Unterordner werden nicht zu eigenen Brettern bzw. Alben;
       ein weiterer Ordner überschreibt den ersten statt dazuzukommen; derselbe Ordner wird zweimal verbunden;
       Entfernen löscht mehr als den Verweis; die Laden erscheinen unter „Beruf“; Ordnerlisten enden nach 200
       Einträgen (Drive liefert seitenweise); die Suche zeichnet die ganze Seite neu und verliert den Fokus. */
    const sb = mitBestand(bestand()), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000; S.zeichne();
    let h = inhalt(sb);
    pruefe(/schubladeAuf\('bibliothek'\)/.test(h) && /schubladeAuf\('bilder'\)/.test(h) && /noch kein Ordner/.test(h), 'zwei neue Laden, anfangs ohne Ordner');
    S.schubladeAuf('bibliothek');
    pruefe(/Noch kein Drive-Ordner verbunden/.test(inhalt(sb)) && /rgOrdnerFenster\('bibliothek'\)/.test(inhalt(sb)), 'leer: Hinweis und „+ Ordner“');
    S.rgOrdnerFenster('bibliothek');
    pruefe(/id="fRgOrdner"[^>]*value="Kindle"/.test(fenster(sb)), 'Ordnersuche mit „Kindle“ vorbelegt');
    S.rgOrdnerFenster('bilder');
    pruefe(/value="unsere Bilder alle Samsung"/.test(fenster(sb)), 'bei Bilder mit „unsere Bilder alle Samsung“ vorbelegt');
    S.rgOrdnerWahl('bibliothek', 'ORD_KINDLE_1234567890', 'Kindle');
    S.rgOrdnerWahl('bibliothek', 'ORD_SACH_1234567890', 'Sachbücher');
    S.rgOrdnerWahl('bibliothek', 'ORD_KINDLE_1234567890', 'Kindle');
    let t = S.mappeSatz('mp-regale');
    pruefe(t && t.art === 'regale' && t.bibliothek.map(q => q.id).join() === 'ORD_KINDLE_1234567890,ORD_SACH_1234567890' && S.OFFEN['mappen|mp-regale'], 'zweiter Ordner kommt dazu, derselbe nicht doppelt — gemerkt für alle Geräte');
    /* Inhalte wie von Drive */
    const pdf = (id, n) => ({ id, name: n + '.pdf', mimeType: 'application/pdf', webViewLink: 'https://drive.google.com/file/d/' + id + '/view' });
    const ord = (id, n, z) => ({ id, name: n, mimeType: 'application/vnd.google-apps.folder', modifiedTime: z || '2026-11-01T10:00:00Z' });
    const bild = (id, n) => ({ id, name: n, mimeType: 'image/jpeg', hasThumbnail: true, thumbnailLink: 'https://lh3.example/' + id + '=s220' });
    S.rg.cache['ORD_KINDLE_1234567890'] = [ord('o-isqb', 'ISTQB'), pdf('b1', 'Essentialismus'), pdf('b2', 'Atomic_Habits'), { id: 'x1', name: 'notiz.txt', mimeType: 'text/plain' }];
    S.rg.cache['o-isqb'] = [pdf('b3', 'ISTQB Foundation'), pdf('b4', 'ISTQB Advanced')];
    S.rg.cache['ORD_SACH_1234567890'] = [pdf('b5', 'Deep Work')];
    S.sync.rechte = S.DRIVE_META; S.sync.token = 't'; S.sync.ablauf = Date.now() + 3600000;
    S.zeichne();
    pruefe(S.tokenGueltig() && S.hatMetaRecht(), 'Testaufbau: verbunden mit Leserecht für Namen');
    h = inhalt(sb);
    const buecher = [...h.matchAll(/class="rgbuch"[^>]*title="([^"]*)"/g)].map(x => x[1]);
    pruefe(buecher.join('|') === 'Atomic Habits|Essentialismus|ISTQB Advanced|ISTQB Foundation|Deep Work', 'je PDF ein Buch, A–Z je Brett, ohne Nicht-PDFs');
    pruefe(/class="rgname">Kindle · 2</.test(h) && /class="rgname">ISTQB · 2</.test(h) && /class="rgname">Sachbücher · 1</.test(h), 'Bretter: je Ordner und je Unterordner');
    pruefe(/schubladeAuf\('bibliothek'\)[^]*?<small>5 Bücher<\/small>/.test(h), 'Lade zeigt die Zahl der Bücher');
    pruefe(/rgOeffnen\('b1'\)/.test(h), 'Antippen öffnet das PDF');
    let neu = 0; const altZ = S.zeichne; S.zeichne = function () { neu++; return altZ.apply(this, arguments); };
    sb.el('rgRegal'); S.rgSuche('istqb');
    S.zeichne = altZ;
    const r = sb.el('rgRegal').innerHTML;
    pruefe(neu === 0 && /ISTQB Foundation/.test(r) && !/Essentialismus/.test(r) && !/Sachbücher/.test(r), 'Suche filtert nur das Regal — ohne neues Zeichnen');
    S.rgSuche('');
    /* Bilder */
    S.rgOrdnerWahl('bilder', 'ORD_BILDER_1234567890', 'unsere Bilder alle Samsung');
    S.rg.cache['ORD_BILDER_1234567890'] = [ord('al-gr', 'Griechenland', '2026-06-20T10:00:00Z'), ord('al-tr', 'Travemünde 2026', '2026-12-06T10:00:00Z'), bild('r1', 'lose.jpg')];
    S.rg.cache['al-tr'] = [bild('t1', 'a.jpg'), bild('t2', 'b.jpg'), { id: 'v1', name: 'film.mp4', mimeType: 'video/mp4' }];
    S.rg.cache['al-gr'] = Array.from({ length: 130 }, (x, i) => bild('g' + i, 'g' + i + '.jpg'));
    pruefe(S.mp.lade === 'bilder', 'nach dem Verbinden ist die Lade offen');
    S.zeichne();
    h = inhalt(sb);
    const alben = [...h.matchAll(/rgAlbumAuf\('([^']+)'\)/g)].map(x => x[1]);
    pruefe(alben.join() === 'al-tr,al-gr,ORD_BILDER_1234567890', 'je Unterordner ein Album, neueste zuerst, lose Bilder als Album des Ordners');
    pruefe(/Travemünde 2026<\/b><small>2 Bilder · Dez 2026/.test(h) && /Griechenland<\/b><small>130 Bilder/.test(h), 'Album: Zahl der Bilder (ohne Videos) und Monat');
    S.rgAlbumAuf('al-gr');
    h = inhalt(sb);
    pruefe((h.match(/rgOeffnen\('g\d+'\)/g) || []).length === 60 && /Weitere 60 von 70 zeigen/.test(h) && /‹ Alben/.test(h), 'Album aufgeschlagen: 60 Bilder, dann „weitere zeigen“');
    S.rgMehr(); S.rgMehr();
    pruefe((inhalt(sb).match(/rgOeffnen\('g\d+'\)/g) || []).length === 130, 'alle Bilder nach zweimal „weitere“');
    S.rgAlbumZu();
    pruefe(/rgAlbumAuf\('al-tr'\)/.test(inhalt(sb)), 'zurück zu den Alben');
    /* Entfernen nimmt nur den Verweis */
    S.rgOrdnerEntfernenFrage('bibliothek', 'ORD_SACH_1234567890');
    pruefe(/In Drive bleibt alles/.test(fenster(sb)), 'Rückfrage: nur der Verweis');
    S.rgOrdnerEntfernen('bibliothek', 'ORD_SACH_1234567890');
    t = S.mappeSatz('mp-regale');
    pruefe(t.bibliothek.length === 1 && t.bibliothek[0].id === 'ORD_KINDLE_1234567890' && t.bilder.length === 1 && !sb.drive.alleUrls.some(u => /ORD_SACH/.test(u)), 'Verweis entfernt, sonst nichts — kein Aufruf an Drive');
    /* nur Privat */
    S.mp.filter = 'beruf'; S.mp.lade = ''; S.zeichne();
    pruefe(!/schubladeAuf\('bibliothek'\)/.test(inhalt(sb)) && !/schubladeAuf\('bilder'\)/.test(inhalt(sb)), 'unter Beruf keine Bibliothek und keine Bilder');
    S.mp.filter = 'privat'; S.zeichne();
    pruefe(/schubladeAuf\('bibliothek'\)/.test(inhalt(sb)), 'unter Privat da');
    pruefe(/nextPageToken/.test(SKRIPT.slice(SKRIPT.indexOf('function rgLaden'), SKRIPT.indexOf('function rgListe'))) && /pageToken=/.test(SKRIPT), 'Drive-Listen seitenweise (mehr als 1000 Einträge)');
    S.innerWidth = 800; S.innerHeight = 1000;
  }

  /* ============================================================ */
  console.log('\n78. Fotoalben mit Unterordnern: Bilder tiefer im Album zählen mit, Zwischenüberschriften (0.48.1)');
  {
    /* Fehlerart: Bilder, die in Unterordnern eines Albums liegen, fehlen (Album leer oder ohne Titelbild);
       die Zahl am Album zählt nur die oberste Ebene; Unterordner erscheinen ohne Überschrift oder in falscher
       Reihenfolge; „weitere zeigen“ hört am ersten Abschnitt auf; zu tiefe Ordner werden endlos nachgeladen;
       das Album der losen Bilder zieht die anderen Alben mit hinein; ein Ordner mit Ladefehler wird bei
       jedem Zeichnen erneut abgefragt. */
    const sb = mitBestand(bestand()), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    const ord = (id, n, z) => ({ id, name: n, mimeType: 'application/vnd.google-apps.folder', modifiedTime: z || '2026-11-01T10:00:00Z' });
    const bild = (id, n) => ({ id, name: n || id + '.jpg', mimeType: 'image/jpeg', hasThumbnail: true, thumbnailLink: 'https://lh3.example/' + id + '=s220' });
    S.sync.rechte = S.DRIVE_META; S.sync.token = 't'; S.sync.ablauf = Date.now() + 3600000;
    S.rgOrdnerWahl('bilder', 'ORD_B', 'unsere Bilder alle Samsung');
    S.rg.cache['ORD_B'] = [ord('al-kr', 'Kreta 2025', '2025-09-01T10:00:00Z'), ord('al-ur', 'Urlaub', '2026-08-01T10:00:00Z'), bild('lose1')];
    /* Kreta: nur Unterordner, Bilder erst eine Ebene tiefer */
    S.rg.cache['al-kr'] = [ord('kr-t2', 'Tag 2'), ord('kr-t1', 'Tag 1')];
    S.rg.cache['kr-t1'] = [bild('k1'), bild('k2')];
    S.rg.cache['kr-t2'] = [bild('k3'), ord('kr-t2-a', 'Abend')];
    S.rg.cache['kr-t2-a'] = [bild('k4'), ord('kr-t2-a-x', 'Ebene 3')];
    S.rg.cache['kr-t2-a-x'] = [bild('k5'), ord('kr-zu-tief', 'Ebene 4')];
    S.rg.cache['kr-zu-tief'] = [bild('k6')];
    /* Urlaub: Bilder direkt und in Unterordnern, insgesamt 75 */
    S.rg.cache['al-ur'] = [bild('u0')].concat([ord('ur-b', 'Berge'), ord('ur-a', 'Am See')]);
    S.rg.cache['ur-a'] = Array.from({ length: 40 }, (x, i) => bild('ua' + i));
    S.rg.cache['ur-b'] = Array.from({ length: 34 }, (x, i) => bild('ub' + i));
    S.zeichne();
    let h = inhalt(sb);
    pruefe(/Kreta 2025<\/b><small>5 Bilder · Sep 2025/.test(h), 'Album zählt Bilder aus Unterordnern mit (bis drei Ebenen tief, Ebene 4 nicht)');
    pruefe(S.ablage.bilder['k1'] !== undefined && S.ablage.bilder['k2'] === undefined && S.ablage.bilder['k3'] === undefined, 'Titelbild aus einem Unterordner, wenn das Album selbst keine Bilder hat (erstes Bild aus „Tag 1“)');
    pruefe(/Urlaub<\/b><small>75 Bilder/.test(h), 'Bilder direkt im Album und in Unterordnern zusammen');
    pruefe(/unsere Bilder alle Samsung<\/b><small>1 Bild</.test(h), 'Album der losen Bilder nimmt die anderen Alben nicht mit');
    const geladen = [];
    const altL = S.rgLaden; S.rgLaden = function (id) { geladen.push(id); return Promise.resolve(false); };
    S.rgAlbumAuf('al-kr');
    h = inhalt(sb);
    const tit = [...h.matchAll(/class="rgteil">([^<]*)/g)].map(x => x[1].trim());
    pruefe(tit.join('|') === 'Tag 1|Tag 2|Tag 2 › Abend|Tag 2 › Abend › Ebene 3', 'Zwischenüberschriften je Unterordner, A–Z, mit Pfad');
    pruefe(!/rgOeffnen\('k6'\)/.test(h) && geladen.indexOf('kr-zu-tief') < 0, 'Ordner unter der dritten Ebene werden weder gezeigt noch geladen');
    S.rgAlbumAuf('al-ur');
    h = inhalt(sb);
    pruefe(/rgOeffnen\('u0'\)[^]*class="rgteil">Am See[^]*class="rgteil">Berge/.test(h) && h.indexOf('class="rgteil"') > h.indexOf("rgOeffnen('u0')"), 'Bilder direkt im Album zuerst, ohne Überschrift');
    pruefe((h.match(/rgOeffnen\('u[ab]?\d+'\)/g) || []).length === 60 && /Weitere 15 von 15 zeigen/.test(h) && /class="rgteil">Berge <small>· 34/.test(h), '60 Bilder über die Abschnitte hinweg, Überschrift mit Zahl');
    S.rgMehr();
    pruefe((inhalt(sb).match(/rgOeffnen\('u[ab]?\d+'\)/g) || []).length === 75, 'nach „weitere“ alle 75');
    /* noch nicht geladener Unterordner: Album zeigt, was da ist, und lädt nach */
    S.rg.cache['al-ur'].push(ord('ur-neu', 'Neu'));
    geladen.length = 0;
    h = inhalt((S.zeichne(), sb));
    pruefe(geladen.indexOf('ur-neu') >= 0 && /Weitere Unterordner werden geladen/.test(h), 'fehlender Unterordner wird nachgeladen, Hinweis im Album');
    /* Ladefehler: nicht bei jedem Zeichnen neu */
    S.rg.fehler['ur-neu'] = 'Fehler'; geladen.length = 0;
    S.zeichne(); S.zeichne();
    h = inhalt(sb);
    pruefe(geladen.indexOf('ur-neu') < 0 && !/Weitere Unterordner werden geladen/.test(h), 'Ordner mit Ladefehler wird nicht endlos neu abgefragt');
    S.rgNeuLaden();
    pruefe(geladen.length > 0, '↻ lädt danach wieder');
    S.rgLaden = altL;
    pruefe(/var RG_TIEFE = 3;/.test(SKRIPT) && !/function rgBilderVon/.test(SKRIPT), 'Tiefe als Konstante, alte Einebenen-Funktion entfernt');
    S.innerWidth = 800; S.innerHeight = 1000;
  }

  /* ============================================================ */
  console.log('\n80. Deadlines ausgebaut — nur noch „Geplant am“ (0.52.0, wie CLIE 0.158.0)');
  {
    /* Fehlerarten: Reste der Deadlines tauchen wieder auf (Feld im Aufgabenfenster, „bis …“ in To-Do und
       Mappe, Balken in Today, „Neu · Deadline“, Planen-Dialog); Mappen schreibt doch wieder in „followups“;
       eine alte Deadline schiebt eine Mappe nach vorn; ein Import mit Frist legt eine Deadline an statt
       „Geplant am“; eine schon früher geplante importierte Aufgabe wird nach hinten geschoben. */
    const h0 = isoHeute(), T = n => plus(h0, n);
    const b = bestand();
    b.projekte.forEach(p => { if (p.id === 'p-carport') { p.meilensteine = []; } });
    b.followups = [{ id: 'fu1', aufgabeId: 'a1', titel: 'Montagetermin bestätigen', datum: T(1), status: 'offen', geaendert: 10 },
                   { id: 'fu-frei', titel: 'Frei', datum: h0, status: 'offen', geaendert: 10 }];
    const sb = mitBestand(b), S = sb.S;
    const vorher = JSON.stringify(S.liste('followups'));
    ['deadlineVon', 'deadlineSchreiben', 'deadlineFenster', 'deadlineOk', 'deadlineErledigt', 'deadlineLoeschen', 'deadlinesOffen', 'deadlinesHeute',
     'deadlinesOhnePlan', 'deadlinesGeplant', 'deadlinePlanTag', 'deadlineFaellig', 'dlPlanFenster', 'dlPlanOk', 'tdGeplantUm', 'aufgabeDeadlineLeeren', 'fuKurz']
      .forEach(n => pruefe(typeof S[n] === 'undefined' && !new RegExp('\\b' + n + '\\b').test(SKRIPT), n + ' ist ausgebaut und wird nirgends mehr genannt'));
    pruefe(!/TD_SYM_DEADLINE|FU_VORLAUF|id="fDeadline"|tdNeu\(\\'deadline\\'\)|merken\('followups'/.test(SKRIPT), 'kein Symbol, kein Feld, kein „Neu · Deadline“ — Mappen schreibt nicht mehr in „followups“');
    pruefe(!/\.dlfrage|\.dlplan|\.tdgeplant|small\.bis/.test(QUELLE), 'die CSS der Deadlines ist entfernt');
    /* Pult: eine alte Deadline zählt nicht als Frist */
    const f = (S.faelligVon || WEG062)(S.finde('projekte', 'p-carport'));
    pruefe(!f || f.art !== 'deadline', 'eine alte Deadline schiebt die Mappe nicht nach vorn');
    /* Today, To-Do, Mappe, Fenster */
    const heute = (inhalt(sb).match(/<section class="heute">[\s\S]*?<\/section>/) || [''])[0];
    pruefe(!/Deadline|>Frei</.test(heute), 'Today: keine Deadlines, auch keine freien');
    pruefe(!/bis \d\d\.\d\d\./.test(S.todoZeileHtml(S.finde('aufgaben', 'a1'), true, h0)), 'To-Do: kein „bis …“');
    S.mappeOeffnen('p-carport', 'aufgaben');
    pruefe(!/bis \d\d\.\d\d\./.test(inhalt(sb)), 'Aufgaben der Mappe: kein „bis …“');
    S.aufgabeFenster('', 'a1');
    pruefe(/Geplant am/.test(fenster(sb)) && !/Deadline/.test(fenster(sb)), 'Aufgabenfenster: „Geplant am“, keine Deadline');
    sb.el('fDatum').value = T(4);
    S.aufgabeOk('', 'a1');
    pruefe(S.finde('aufgaben', 'a1').planung === T(4) && JSON.stringify(S.liste('followups')) === vorher, 'Speichern ändert nur die Aufgabe — alte Deadlines bleiben für CLIE liegen');
    S.tdNeuFenster();
    pruefe(!/deadline/i.test(fenster(sb)), 'Today · Neu: keine Deadline mehr');
    S.fensterZu();
    /* Import: Frist wird „Geplant am“, das frühere Datum gewinnt */
    const pv = S.finde('projekte', 'p-pv');
    const i1 = S.impAufgabeAnlegen({ titel: 'Nur Frist', frist: T(9) }, pv);
    const i2 = S.impAufgabeAnlegen({ titel: 'Früher geplant', datum: T(2), uhrzeit: '08:00', frist: T(9) }, pv);
    const i3 = S.impAufgabeAnlegen({ titel: 'Später geplant', datum: T(12), uhrzeit: '08:00', frist: T(9) }, pv);
    pruefe(i1.planung === T(9) && i2.planung === T(2) && i2.uhrzeit === '08:00' && i3.planung === T(9) && i3.uhrzeit === '', 'Import: Frist wird „Geplant am“ — ist früher geplant, bleibt das frühere Datum (mit Uhrzeit)');
    pruefe(!S.liste('followups').some(x => [i1.id, i2.id, i3.id].indexOf(x.aufgabeId) >= 0), 'Import legt keine Deadline mehr an');
    pruefe(S.impAufgabeInfo({ frist: T(9) }).indexOf('geplant') === 0 && S.impAufgabeInfo({ frist: T(9) }).indexOf('bis') < 0, 'Import-Vorschau: „geplant …“ statt „bis …“');
    /* Löschen nimmt alte Deadlines der Aufgabe mit (mit Grabstein) */
    S.aufgabeLoeschen('a1');
    pruefe(!S.liste('followups').some(x => x.aufgabeId === 'a1') && S.STEINE.some(g => g.s === 'followups' && g.id === 'fu1'), 'Aufgabe löschen: ihre alte Deadline geht mit, mit Grabstein');
  }

  /* ============================================================ */
  console.log('\n81. Notiz einer Mappe auch in CLIE — Packliste am Handy abhaken (0.53.0)');
  {
    /* Fehlerarten: 📱 legt keine Notiz an oder eine zweite; die Notiz steht doppelt (auch im Notizblock);
       Abhaken oder Schreiben in Mappen landet nur im Mappen-Satz und CLIE sieht es nicht; was CLIE abhakt,
       zeigt Mappen nicht; Umbenennen, Verschieben, Löschen lassen die Notiz in CLIE verwaist zurück;
       in CLIE gelöscht → die Seite verschwindet auch aus der Mappe (Text verloren). */
    const sb = mitBestand(), S = sb.S;
    const pv = S.finde('projekte', 'p-pv');
    S.mappeOeffnen('p-pv', 'notizen');
    S.nzNeuFenster('p-pv'); sb.el('fNzTitel').value = 'Packliste'; S.nzNeuOk('p-pv');
    S.schreibenEnde(true);
    const sid = S.mappeSatz('mp-p-pv').seiten[0].id;
    let x = S.seiteSuchen(sid);
    S.seiteTextSetzen(x, '[] Zelt\n[] Schlafsack');
    pruefe(!x.s.clie && S.liste('gedanken').every(g => g.mappeSeite !== sid), 'neue Notiz: nur in Mappen');
    pruefe(/nzClieUm\('/.test(S.nzWkzHtml(pv, x.s)) && !/nzClieUm/.test(S.nzWkzHtml(pv, S.seiteErste(pv))), '📱 an weiteren Notizen, nicht an der ersten (die steht schon in CLIE)');
    S.nzClieUm(sid);
    x = S.seiteSuchen(sid);
    const gl = S.liste('gedanken').filter(g => g.mappeSeite === sid);
    pruefe(gl.length === 1 && x.s.clie === gl[0].id && gl[0].titel === 'Packliste' && gl[0].text === '[] Zelt\n[] Schlafsack' && gl[0].mappeName === pv.name && S.OFFEN['gedanken|' + gl[0].id], '📱: eine Notiz in „gedanken“ mit Titel, Text, mappeSeite und mappeName');
    const g = gl[0];
    S.nzClieUm(sid);
    pruefe(S.liste('gedanken').filter(n => n.mappeSeite === sid).length === 1, 'kein zweites Mal angelegt (Kästchen: zurücknehmen nur über CLIE)');
    S.fensterZu();
    pruefe(!S.istFreieNotiz(g) && !S.blockNotizen(false).some(n => n.id === g.id), 'nicht doppelt: nicht im Notizblock');
    pruefe(S.seiteDatum(x.s) === 'auch in CLIE' && /📱 auch in CLIE/.test(S.nzSeiteHtml(pv, sid)), 'die Seite sagt „auch in CLIE“');
    /* Abhaken in Mappen → in der Notiz */
    S.mdHaken('seite', sid, 0);
    pruefe(g.text === '[x] Zelt\n[] Schlafsack', 'Abhaken in Mappen ändert die Notiz, die CLIE zeigt');
    /* Abhaken in CLIE (nach dem Abgleich) → Mappen zeigt es */
    g.text = '[x] Zelt\n[x] Schlafsack\n[] Isomatte'; g.titel = 'Packliste Borkum';
    x = S.seiteSuchen(sid);
    pruefe(S.seiteTextVon(x) === g.text && S.seiteTitel(x.s) === 'Packliste Borkum' && /Isomatte/.test(S.nzSeiteHtml(pv, sid)), 'was CLIE abhakt oder ergänzt, zeigt die Mappe');
    /* Schreiben im Editor */
    S.schreibenAn('seite', sid);
    S.ED.text = '[x] Zelt\n[] Kocher'; S.ED.imDom = false;
    S.edSpeichern(); S.schreibenEnde(true);
    pruefe(g.text === '[x] Zelt\n[] Kocher' && S.seiteSuchen(sid).s.text === g.text, 'Schreiben im Editor speichert in die Notiz (Abzug zieht mit)');
    /* Umbenennen */
    S.nzUmbenennenFenster(sid); sb.el('fNzTitel').value = 'Packliste Sylt'; S.nzUmbenennenOk(sid);
    pruefe(g.titel === 'Packliste Sylt', 'Umbenennen gilt auch in CLIE');
    /* Verschieben in eine andere Mappe */
    S.nzVerschieben(sid, 'p-carport');
    x = S.seiteSuchen(sid);
    pruefe(x && x.p.id === 'p-carport' && x.s.clie === g.id && g.mappeName === S.finde('projekte', 'p-carport').name, 'Verschieben: Verbindung bleibt, CLIE nennt die neue Mappe');
    /* Löschen mit Kästchen: erst in CLIE */
    S.nzLoeschFrage(sid);
    pruefe(/In CLIE löschen/.test(fenster(sb)), 'Löschen mit Kästchen-Zeilen: Hinweis, erst in CLIE');
    S.nzLoeschen(sid);
    pruefe(!!S.seiteSuchen(sid) && !!S.finde('gedanken', g.id), '… und nichts wird gelöscht');
    /* in CLIE gelöscht: Seite bleibt mit letztem Stand, nur in Mappen */
    S.ROH.gedanken = S.liste('gedanken').filter(n => n.id !== g.id);
    S.ROH.grabsteine = (S.ROH.grabsteine || []).concat([{ s: 'gedanken', id: g.id, z: 1 }]);
    x = S.seiteSuchen(sid);
    pruefe(x && !x.s.clie && x.s.text === '[x] Zelt\n[] Kocher' && x.s.titel === 'Packliste Sylt', 'in CLIE gelöscht: die Seite bleibt mit dem letzten Stand, nur noch in Mappen');
    S.nzLoeschen(sid);
    pruefe(!S.seiteSuchen(sid), 'danach lässt sie sich hier löschen');
    /* ohne Kästchen: 📱 nimmt sie aus CLIE zurück, Verschieben in den Notizblock macht sie frei */
    S.nzNeuFenster('p-pv'); sb.el('fNzTitel').value = 'Ideen'; S.nzNeuOk('p-pv'); S.schreibenEnde(true);
    const sid2 = S.mappeSatz('mp-p-pv').seiten.filter(q => q.titel === 'Ideen')[0].id;
    S.seiteTextSetzen(S.seiteSuchen(sid2), 'Dachrinne prüfen');
    S.nzClieUm(sid2);
    const g2 = S.finde('gedanken', S.seiteSuchen(sid2).s.clie);
    S.nzClieUm(sid2);
    pruefe(!S.finde('gedanken', g2.id) && !S.seiteSuchen(sid2).s.clie && S.seiteSuchen(sid2).s.text === 'Dachrinne prüfen' && S.STEINE.some(t => t.s === 'gedanken' && t.id === g2.id), 'ohne Kästchen: 📱 nimmt sie aus CLIE (mit Grabstein), Text bleibt in der Mappe');
    S.nzClieUm(sid2);
    const g3 = S.finde('gedanken', S.seiteSuchen(sid2).s.clie);
    S.nzVerschieben(sid2, '');
    pruefe(!S.seiteSuchen(sid2) && g3 && !g3.mappeSeite && !g3.mappeName && S.istFreieNotiz(g3) && S.liste('gedanken').filter(n => n.titel === 'Ideen').length === 1, 'in den Notizblock: dieselbe Notiz wird frei, keine Kopie');
    /* Mappe gelöscht: Notiz bleibt frei erhalten */
    S.nzNeuFenster('p-pv'); sb.el('fNzTitel').value = 'Liste'; S.nzNeuOk('p-pv'); S.schreibenEnde(true);
    const sid3 = S.mappeSatz('mp-p-pv').seiten.filter(q => q.titel === 'Liste')[0].id;
    S.nzClieUm(sid3);
    const g4 = S.finde('gedanken', S.seiteSuchen(sid3).s.clie);
    S.mappeLoeschen('p-pv');
    pruefe(g4 && S.finde('gedanken', g4.id) && !g4.mappeSeite && S.istFreieNotiz(g4), 'Mappe gelöscht: die Notiz bleibt als freie Notiz (Notizblock und CLIE)');
  }
  /* ============================================================ */
  console.log('\n85. CLIE als PDA auf dem Schreibtisch, Schreibblock (0.61.0)');
  {
    /* Fehlerarten: Mappen zeichnet weiter Today/To-Do statt des PDA; der PDA-Rahmen wird bei jedem Zeichnen
       neu angelegt (CLIE lädt neu); die Metapher lässt sich nicht schalten oder vergisst die Wahl; der PDA
       verdeckt Fenster (Ebene); Nachrichten fremder Fenster werden angenommen; nach eigenem Hochladen erfährt
       CLIE nichts; „Mappe öffnen“ aus CLIE schlägt nichts auf; der Schreibblock zeigt die freien Notizen nicht. */
    const sb = mitBestand(), S = sb.S;
    S.innerWidth = 2560; S.innerHeight = 1400; S.zeichne();
    let h = inhalt(sb);
    pruefe(/<section class="sblock">/.test(h) && /<section class="pdaplatz" id="pdaPlatz">/.test(h) && !/<section class="heute">|<section class="todo">/.test(h), 'Schreibtisch rechts: Schreibblock oben, Platz für den PDA unten — kein Today/To-Do mehr');
    pruefe(/class="teiler"/.test(h.split('<section class="sblock">')[1] || ''), 'der Teiler zwischen beiden bleibt');
    S.merken('gedanken', { id: 'g-sb1', titel: 'Senior für Testengineer', text: 'ich will das', kontext: 'privat', geaendert: Date.now() });
    S.merken('gedanken', { id: 'g-sb2', titel: 'Ideen fürs Wochenende', text: '', kontext: 'privat', geaendert: Date.now() - 1000 });
    const frei = S.blockNotizen();
    const sbh = S.schreibblockHtml();
    pruefe(frei.length >= 2 && frei.every(g => sbh.indexOf("blockOeffnen('" + g.id + "')") >= 0) && /onclick="notizNeu\(\)">\+ Notiz/.test(sbh) && new RegExp(frei.length + (frei.length === 1 ? ' Notiz<' : ' Notizen<')).test(sbh), 'Schreibblock: alle freien Notizen, antippen öffnet, „+ Notiz“ legt an');
    pruefe(S.PDA_DATEI === 'clie.html?eingebettet=1', 'im PDA läuft clie.html, eingebettet');
    /* Seit 0.66.0 ohne Schalter und ohne Tasten — immer im Gehäuse, Kategorie 90 prüft die Lage */
    pruefe(/function zeichne\(\) \{[\s\S]*?pdaPlatzieren\(\);\n\}/.test(SKRIPT) && /function pdaSicherstellen\(\) \{\s*var e = pdaElement\(\);\s*if \(e \|\|/.test(SKRIPT), 'der Rahmen wird einmal angelegt und bei jedem Zeichnen nur neu gelegt');
    pruefe(/\.pda\{position:fixed;z-index:5;/.test(QUELLE) && /\.schleier\{position:fixed;inset:0;[^}]*z-index:50/.test(QUELLE), 'der PDA liegt unter Fenstern (Ebene 5 < 50)');
    /* iPad hochkant: Seite „Tag“ */
    S.innerWidth = 820; S.innerHeight = 1180; S.hochSeiteSetzen('tag');
    h = inhalt(sb);
    pruefe(/class="hoch tagseite"/.test(h) && /id="pdaPlatz"/.test(h) && !/<section class="heute">/.test(h), 'iPad hoch, Seite „Tag“: der PDA');
    S.hochSeiteSetzen('mappen');
    pruefe(!/id="pdaPlatz"/.test(inhalt(sb)), 'Seite „Mappen“: kein PDA');
    /* Nachrichten */
    const post = [];
    const rahmen = { contentWindow: { postMessage(m, z) { post.push(m); } } };
    S.pdaRahmen = () => rahmen;
    pruefe(S.pdaMelden({ typ: 'abgleichen' }) === true && post[0].quelle === 'mappen' && post[0].typ === 'abgleichen', 'Mappen meldet an CLIE mit quelle „mappen“');
    pruefe(/if \(was === 'geschrieben'\) \{ pdaMelden\(\{ typ: 'abgleichen' \}\); \}/.test(SKRIPT), 'nach eigenem Hochladen: CLIE gleicht ab');
    let abgl = 0; const altA = S.abgleichen, altT = S.tokenGueltig;
    S.abgleichen = () => { abgl++; return Promise.resolve(true); }; S.tokenGueltig = () => true;
    S.pdaNachricht({ source: {}, data: { quelle: 'clie', typ: 'abgeglichen' } });
    pruefe(abgl === 0, 'Nachricht eines fremden Fensters: ignoriert');
    S.pdaNachricht({ source: rahmen.contentWindow, data: { quelle: 'clie', typ: 'abgeglichen' } });
    pruefe(abgl === 1, 'CLIE hat abgeglichen: Mappen holt den Stand');
    S.abgleichen = altA; S.tokenGueltig = altT;
    S.innerWidth = 2560; S.innerHeight = 1400; S.zumRegal();
    S.pdaNachricht({ source: rahmen.contentWindow, data: { quelle: 'clie', typ: 'mappe', id: 'p-carport' } });
    pruefe(S.mp.id === 'p-carport' && S.mp.sicht === 'ordner', '„Mappe öffnen“ aus CLIE schlägt die Mappe auf');
    pruefe(/id="pdaPlatz"/.test(inhalt(sb)), 'offene Mappe am breiten Schreibtisch: der PDA bleibt rechts liegen');
  }

  /* ============================================================ */
  console.log('\n86. Mappe als Hülle: ohne Meilensteine, Aufgaben, Ende und Zeitstrahl (0.62.0)');
  {
    /* Fehlerarten: Meilensteine gehen bei der Umstellung verloren statt in eine Notiz; die Umstellung legt die Notiz
       bei jedem Laden/Abgleich neu an; Landkarte, Jahresstrahl, Verlauf, Reiter „Aufgaben“, „+ Meilenstein“ oder
       das Ende tauchen wieder auf; ein Paket von Claude legt doch Meilensteine/Ende an oder hängt Aufgaben an Mappen;
       ein Rest ruft eine ausgebaute Funktion auf. */
    const b = bestand();
    b.projekte.filter(p => p.id === 'p-pv')[0].meilensteine = [
      { id: 'ms1', titel: 'Vertrag', datum: '2026-10-20', erreicht: true },
      { id: 'ms2', titel: 'Verkabelung', datum: '2027-01-15', erreicht: false },
      { id: 'ms3', titel: 'Ohne Datum', datum: '', erreicht: false }];
    b.projekte.filter(p => p.id === 'p-carport')[0].ende = '2027-06-30';
    b.mappen = (b.mappen || []).filter(m => m.id !== 'mp-plan').concat([{ id: 'mp-plan', art: 'plan', name: '12-Monats-Plan', jahr: '26/27',
      meilensteine: [{ id: 'r1', titel: 'Q1-Review', datum: '2027-03-08', erreicht: false }], geaendert: 1 }]);
    const sb = mitBestand(b), S = sb.S;
    /* Umstellung */
    pruefe(/lokalLaden\(\);\s*meilensteineArchivieren\(\);/.test(SKRIPT) && /rohSichern\(\);\s*meilensteineArchivieren\(\);/.test(SKRIPT), 'Umstellung läuft nach dem Laden und nach jedem Abgleich');
    const n = S.meilensteineArchivieren();
    const mpv = S.mappeSatz('mp-p-pv'), sp = (mpv && mpv.seiten || []).filter(s => s.titel === 'Meilensteine (Archiv)');
    pruefe(n === 2 && sp.length === 1, 'jede Mappe mit Meilensteinen bekommt genau eine Notiz „Meilensteine (Archiv)“');
    pruefe(/Aus den Meilensteinen dieser Mappe übernommen am/.test(sp[0].text) && /- \[x\] Vertrag · 20\.10\.2026/.test(sp[0].text) && /- \[ \] Verkabelung · 15\.01\.2027/.test(sp[0].text) && /- \[ \] Ohne Datum$/m.test(sp[0].text), 'Notiz: Hinweis woher, erreicht als [x], mit Datum');
    pruefe(S.finde('projekte', 'p-pv').meilensteine.length === 0 && S.OFFEN['projekte|p-pv'] && S.OFFEN['mappen|mp-p-pv'], 'danach ist die Liste leer — beides geht in den Abgleich');
    const plan = S.mappeSatz('mp-plan');
    pruefe(!('meilensteine' in plan) && plan.seiten.filter(s => s.titel === 'Meilensteine (Archiv)' && /Q1-Review · 08\.03\.2027/.test(s.text)).length === 1, 'auch der Plan: Reviews in die Archiv-Notiz');
    pruefe(S.meilensteineArchivieren() === 0 && S.mappeSatz('mp-p-pv').seiten.filter(s => s.titel === 'Meilensteine (Archiv)').length === 1, 'ein zweites Mal ändert nichts');
    /* Schreibtisch und iPad ohne Landkarte und Strahl */
    S.innerWidth = 2560; S.innerHeight = 1400; S.zumRegal();
    let h = inhalt(sb);
    pruefe(/<div class="tisch" style="[^"]*"><div class="schrank">/.test(h) && !/wandkarte|Landkarte|Du bist hier/.test(h) && /class="aktenfeld"/.test(h), 'Schreibtisch ohne Landkarte, die Akten liegen oben');
    pruefe(/\.tisch \.aktenfeld\{grid-column:1;grid-row:1 \/ 3\}/.test(QUELLE), 'das Aktenfeld nimmt die ganze Höhe');
    S.innerWidth = 820; S.innerHeight = 1180; S.hochSeiteSetzen('mappen');
    pruefe(/class="hoch mappenseite"/.test(inhalt(sb)) && !/class="strahl"|<svg/.test(inhalt(sb).split('class="hmappen"')[0]), 'iPad hochkant, Seite „Mappen“: ohne Jahresstrahl');
    /* Projektmappe */
    S.innerWidth = 1180; S.innerHeight = 1400;
    S.mappeOeffnen('p-carport');
    h = inhalt(sb);
    pruefe(/Worum es geht/.test(h) && !/Verlauf|Meilenstein|Ende 30\.06\.2027/.test(h), 'Deckblatt: „Worum es geht“, kein Verlauf, keine Meilensteine, kein Ende');
    pruefe(!/reiterWahl\('aufgaben'\)/.test(h) && /reiterWahl\('notizen'\)/.test(h) && /reiterWahl\('dokumente'\)/.test(h), 'Reiter: Deckblatt · Notizen · Dokumente — kein „Aufgaben“');
    S.mappeOeffnen('p-carport', 'aufgaben');
    pruefe(S.mp.reiter === 'deckblatt', 'ein alter Verweis auf den Reiter „Aufgaben“ landet auf dem Deckblatt');
    S.mappeBearbeiten('p-carport');
    pruefe(!/id="fEnde"/.test(fenster(sb)) && /Worum es geht/.test(fenster(sb)), 'Bearbeiten: kein „Ende geplant“');
    S.fensterZu();
    S.mappeNeuFenster('projekt');
    pruefe(/Die Hülle um ein Thema: Notizen und Dokumente/.test(fenster(sb)) && !/Meilensteine|Vorhaben auch in CLIE/.test(fenster(sb)), 'Neue Mappe: als Hülle beschrieben, nicht mehr als Vorhaben in CLIE');
    S.fensterZu();
    /* Plan und Ziel-Mappen */
    S.mappeOeffnen('mp-plan');
    h = inhalt(sb);
    pruefe(!/\+ Meilenstein|meilensteinFenster|Reviews als|von \d+ Meilensteinen|class="ms/.test(h) && /Meilensteine \(Archiv\)/.test(h) && /Mappen im Plan/.test(h) && !/reiterWahl\('aufgaben'\)/.test(h), 'Planmappe: ohne Meilensteine und ohne Reiter „Aufgaben“');
    pruefe(!S.SONDER_REITER.some(r => r[0] === 'aufgaben') && !S.PLAN_REITER.some(r => r[0] === 'aufgaben'), 'Plan- und Ziel-Mappen: keine Aufgaben-Reiter');
    /* Register: vorn nur von Hand */
    pruefe(!S.istVorgezogen(S.finde('projekte', 'p-carport')) && S.eintragVon(S.finde('projekte', 'p-carport')).info === '', 'im Register: kein Datum, keine Aufgabenzahl — vorn nur von Hand');
    /* Von Claude */
    const paket = { mappen: 1, projekte: [{ name: 'Gartenhaus', ende: '2027-08-01', meilensteine: [{ titel: 'Fundament', datum: '2027-04-01' }], aufgaben: [{ titel: 'Holz bestellen' }] }],
      aufgaben: [{ titel: 'Schrauben kaufen', mappe: 'Carport & Pflaster' }] };
    S.importFenster(JSON.stringify(paket));
    sb.el('fImport').value = JSON.stringify(paket);
    S.importPruefen();
    const f = fenster(sb);
    pruefe(/„Gartenhaus“: 1 Meilenstein wird nicht übernommen/.test(f) && /„Gartenhaus“: das Ende 01\.08\.2027 wird nicht übernommen/.test(f), 'Paket: Meilensteine und Ende als Hinweis, nicht übernommen');
    S.importUebernehmen();
    const gh = S.liste('projekte').filter(p => p.name === 'Gartenhaus')[0];
    const auf = t2 => S.liste('aufgaben').filter(a => a.titel === t2)[0];
    pruefe(gh && !gh.ende && !(gh.meilensteine || []).length, 'neue Mappe ohne Ende und Meilensteine');
    pruefe(auf('Holz bestellen') && auf('Holz bestellen').projektId === null && auf('Schrauben kaufen') && auf('Schrauben kaufen').projektId === null && auf('Schrauben kaufen').bereich === 'kb-haus', 'Aufgaben aus dem Paket: ohne Mappe ins To-Do (die Mappe gibt nur den Bereich)');
    /* Ausgebautes ist weg */
    const weg = ['meilensteinFenster', 'meilensteinOk', 'meilensteinWeg', 'zeitstrahlHtml', 'strahlHtml', 'karteHtml', 'karteDaten', 'alsNaechstes', 'faelligVon', 'naechsterMeilenstein', 'aufgabenHtml', 'planZeitraum', 'zielfahneSvg'];
    pruefe(weg.every(x => typeof S[x] === 'undefined') && !weg.some(x => new RegExp('\\b' + x + '\\(').test(SKRIPT)), 'ausgebaute Funktionen sind weg und werden nirgends mehr aufgerufen');
    pruefe(!/\.wandkarte|\.zeitstrahl|\.hoch \.strahl/.test((QUELLE.match(/<style>[\s\S]*?<\/style>/) || [''])[0]), 'auch ihr CSS ist weg');
  }

  /* ============================================================ */
  console.log('\n87. Sammlung „Projekte“ für Collections aus den Mappen (0.63.0)');
  {
    /* Fehlerarten: die Sammlung entsteht doppelt (zweimal, zwei Geräte) oder nach dem Löschen in CLIE wieder;
       Vorlagen kommen mit; Status oder Kategorie falsch; die alten Meilensteine fehlen oder sind unlesbar;
       das Format passt nicht zu CLIE (Felder, Gruppe, Filter, Datensätze). */
    const b = bestand();
    b.projekte.filter(p => p.id === 'p-pv')[0].meilensteine = [
      { id: 'ms1', titel: 'Vertrag', datum: '2026-10-20', erreicht: true },
      { id: 'ms2', titel: 'Verkabelung', datum: '2027-01-15', erreicht: false }];
    b.projekte.filter(p => p.id === 'p-carport')[0].status = 'ruht';
    b.projekte.push({ id: 'p-vl', name: 'Projektvorlage', istVorlage: true, kontext: 'privat', status: 'laufend', geaendert: 1 });
    b.projekte.push({ id: 'p-alt', name: 'Altes Projekt', kontext: 'privat', status: 'abgeschlossen', geaendert: 1 });
    b.grabsteine = [];
    const sb = mitBestand(b), S = sb.S;
    S.meilensteineArchivieren();   /* wie nach dem Laden: die Meilensteine stehen jetzt in der Archiv-Notiz */
    pruefe(/meilensteineArchivieren\(\);[^\n]*\n\s*var projN = projekteSammlungAnlegen\(\);/.test(SKRIPT), 'läuft nach jedem Abgleich, mit dem Serverstand');
    const n = S.projekteSammlungAnlegen();
    const sa = S.finde('sammlungen', 'sa-mappen-projekte');
    const echte = S.liste('projekte').filter(p => p.istVorlage !== true).length;
    pruefe(sa && n === echte && sa.name === 'Projekte' && sa.art === 'frei' && sa.vorlage === false && sa.herkunft === 'mappen-projekte', 'Sammlung „Projekte“ angelegt — je Mappe ein Eintrag, ohne Vorlagen');
    pruefe(sa.felder.map(f => f.id + ':' + f.typ).join(',') === 'projekt:text,kategorie:auswahl,status:auswahl,meilensteine:text'
      && sa.felder[2].werte.join('/') === 'läuft/ruht/fertig' && sa.felder[1].werte.indexOf('Haus & Projekte') >= 0, 'Felder: Projekt · Kategorie (Lebensbereiche) · Status · Meilensteine');
    pruefe(sa.gruppe === 'kategorie' && sa.gruppenAn === true && sa.filter.length === 1 && sa.filter[0].feld === 'status' && sa.filter[0].op === 'gleich' && sa.filter[0].wert === 'läuft', 'nach Kategorie gruppiert, Filter „Läuft“');
    const d = id => S.liste('datensaetze').filter(x => x.sammlung === 'sa-mappen-projekte' && x.id === 'sd-mp-' + id)[0];
    pruefe(d('p-pv') && d('p-pv').werte.projekt === 'PV, Speicher, Wallbox' && d('p-pv').werte.kategorie === 'Haus & Projekte' && d('p-pv').werte.status === 'läuft', 'Eintrag: Name, Kategorie, Status');
    pruefe(d('p-pv').werte.meilensteine === '✓ Vertrag 20.10.26 · Verkabelung 15.01.27', 'die alten Meilensteine als eine Zeile (✓ = erreicht)');
    pruefe(d('p-carport').werte.status === 'ruht' && d('p-alt').werte.status === 'fertig' && !d('p-vl'), 'ruht bleibt ruht, abgeschlossen wird „fertig“, Vorlagen nicht');
    pruefe(S.OFFEN['sammlungen|sa-mappen-projekte'] && S.OFFEN['datensaetze|sd-mp-p-pv'], 'alles geht in den Abgleich');
    pruefe(S.projekteSammlungAnlegen() === 0 && S.liste('sammlungen').filter(x => x.id === 'sa-mappen-projekte').length === 1, 'ein zweites Mal: nichts');
    const b2 = bestand();
    b2.grabsteine = [{ s: 'sammlungen', id: 'sa-mappen-projekte', z: 5 }];
    const sb2 = mitBestand(b2);
    pruefe(sb2.S.projekteSammlungAnlegen() === 0 && !sb2.S.finde('sammlungen', 'sa-mappen-projekte'), 'in CLIE gelöscht (Grabstein): sie kommt nicht wieder');
    pruefe(/In CLIE gibt es jetzt die Sammlung „Projekte“/.test(SKRIPT), 'Meldung, wenn sie angelegt wurde');
  }

  /* ============================================================ */
  console.log('\n88. Lebensweise ohne Gewohnheiten — die sind eine Sammlung in CLIE (0.64.0)');
  {
    /* Fehlerart: die Lebensweise zeigt weiter die alten Gewohnheiten (dort abgehakte Tage kämen nie in CLIE an)
       oder öffnet einen Reiter, den es nicht mehr gibt; Verweise auf ausgebaute Funktionen (gw…) brechen den Start;
       die alten Sätze in „kurs“ werden gelöscht statt als Sicherung stehen zu bleiben. */
    const b = bestand();
    b.kurs = (b.kurs || []).concat([{ id: 'gw-a', typ: 'gewohnheit', titel: 'Abend mit Absicht', zustand: 'ueben', tage: [isoHeute()], geaendert: 1 }]);
    const sb = mitBestand(b), S = sb.S;
    const e = S.registerBlaetter()[0].e.filter(x => x.id === 'mp-sp-lebensweise')[0];
    pruefe(e && e.name === 'Lebensweise' && !/Übung/.test(e.info), 'Register: Lebensweise ohne Zahl in Übung');
    S.mp.reiter = 'gewohnheiten';
    S.mappeOeffnen('mp-sp-lebensweise');
    const h = inhalt(sb);
    pruefe(/reiterWahl\('vision'\)/.test(h) && /reiterWahl\('notizen'\)/.test(h) && !/reiterWahl\('gewohnheiten'\)/.test(h) && !/Abend mit Absicht/.test(h), 'Reiter Vision · Notizen; keine Gewohnheiten mehr, auch nicht über einen alten Reiter');
    pruefe(/Collections → Gewohnheiten/.test(h), 'Hinweis: die Gewohnheiten stehen in CLIE (Collections)');
    pruefe(S.liste('kurs').some(x => x.id === 'gw-a'), 'die alten Sätze bleiben in „kurs“ stehen (CLIE übernimmt sie)');
    const reste = ['gwAlle', 'gwSuchen', 'gwTagUm', 'gwFenster', 'gwOk', 'gwKarteHtml', 'lwGewohnheitenHtml', 'GW_MAX', 'GW_STREIFEN', '.gwk']
      .filter(w => new RegExp('(^|[^A-Za-z0-9_])' + w.replace('.', '\\.') + '([^A-Za-z0-9_]|$)').test(QUELLE.replace(/\/\*[\s\S]*?\*\//g, '')));
    pruefe(!reste.length, 'kein Verweis mehr auf die ausgebauten Gewohnheiten' + (reste.length ? ' — noch: ' + reste.join(', ') : ''));
  }

  /* ============================================================ */
  console.log('\n89. Akten in drei Spalten, die Pinnwand rechts über die ganze Höhe (0.65.0)');
  {
    /* Fehlerart: die zuletzt genutzten Akten liegen wieder in einer Reihe quer unter der Pinnwand,
       überlappen sich in den Spalten oder die Pinnwand bleibt eine Aktenhöhe niedrig; auf schmalem
       Schreibtisch (eng) bricht die alte, überlappende Lage. */
    const sb = mitBestand(bestand()), S = sb.S;
    const L = S.aktenLage({ g: 18, h: 900, akb: 2000 });
    pruefe(L.spalten === true && L.pinX === 3 * L.w + 3 * L.g && L.pinH === 3 * L.h + 2 * L.g, 'breit: drei Spalten, Pinnwand rechts daneben und so hoch wie drei Akten');
    const ids = ['a', 'b', 'c'].map(x => ({ id: x }));
    const lage = [];
    for (let i = 0; i < 6; i++) { lage.push([(i % 3) * (L.w + L.g), L.y2 + Math.floor(i / 3) * (L.h + L.g)]); }
    const doppelt = lage.some((p, i) => lage.some((q, j) => j !== i && p[0] === q[0] && p[1] === q[1]));
    pruefe(!doppelt && lage[3][1] === L.y2 + L.h + L.g && lage[5][0] === 2 * (L.w + L.g), 'sechs zuletzt genutzte: zwei Reihen à drei, keine liegt auf einer anderen');
    const html = S.aktenHtml(S.registerBlaetter(), { g: 18, h: 900, akb: 2000 });
    const tops = [...html.matchAll(/class="akte"[^>]*style="left:(\d+)px;top:(\d+)px/g)].map(m => Number(m[2]));
    pruefe(tops.every(t => t === 0 || t === Math.round(L.y2) || t === Math.round(L.y2 + L.h + L.g)), 'gezeichnet: Akten nur in den drei Reihen');
    pruefe(new RegExp('class="pinnwand" style="left:' + Math.round(L.pinX) + 'px;width:\\d+px;height:' + Math.round(L.pinH) + 'px').test(html), 'gezeichnet: die Pinnwand über die ganze Höhe');
    const E = S.aktenLage({ g: 14, h: 500, akb: 700 });
    pruefe(E.spalten === false && E.pinH === E.h, 'schmaler Schreibtisch: wie bisher (eine Reihe, überlappend)');
  }

  /* ============================================================ */
  console.log('\n90. PDA ohne Schalter „Metapher“ und ohne Tasten, etwas höher (0.66.0)');
  {
    /* Fehlerart: Schalter oder Tasten kommen zurück; der PDA lässt oben Platz für den Schalter frei
       oder ragt aus dem Platz; das Seitenverhältnis fällt auf das alte 34:56 zurück. */
    const sb = mitBestand(bestand()), S = sb.S;
    const b = { left: 100, top: 200, width: 340, height: 900 };
    const l = S.pdaLage(b);
    pruefe(Math.abs(l.h / l.w - 64 / 34) < 0.001 && l.w <= 340 && Math.abs(l.y + l.h - 1100) < 0.5 && Math.abs((l.x - 100) * 2 + l.w - 340) < 0.5, 'Gerät höher als bisher (34:64), unten mittig im Platz');
    const n = S.pdaLage({ left: 0, top: 0, width: 600, height: 500 });
    pruefe(n.h === 500 && n.y === 0, 'wenig Höhe: der PDA nutzt die ganze Höhe, ohne Abzug für einen Schalter');
    pruefe(!/pdaschalter|pdatasten|pdaMetapher/.test(QUELLE), 'kein Schalter „Metapher“, keine Tasten unten im Rahmen');
    pruefe(/e\.className = 'pda metapher';/.test(SKRIPT), 'immer im Gehäuse');
    pruefe(/<title>Mappen 0\.66\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.66\.0'/.test(SKRIPT), 'Fassung 0.66.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n91. PDA mit festem Bildschirm 320 × 480, als Ganzes skaliert (0.67.0)');
  {
    /* Fehlerart: der Bildschirm passt sich wieder dem Platz an (andere Breite → CLIE bricht anders um,
       Home und Tagesblatt passen nicht mehr); das Gerät ragt aus dem Platz; es sitzt nicht unten mittig. */
    const sb = mitBestand(bestand()), S = sb.S;
    pruefe(S.PDA_SCHIRM_B === 320 && S.PDA_SCHIRM_H === 480 && /\.pda iframe\{flex:none;width:320px;height:480px/.test(QUELLE), 'Bildschirm immer 320 × 480');
    const b = { left: 100, top: 200, width: 340, height: 900 };
    const l = S.pdaLage(b);
    pruefe(Math.abs(l.w / l.h - S.PDA_B / S.PDA_H) < 0.001 && l.w <= 340 - 8 + 0.01 && Math.abs(l.y + l.h - 1100) < 0.5 && Math.abs((l.x - 100) * 2 + l.w - 340) < 0.5,
      'schmaler Platz: Gerät auf die Breite skaliert, unten mittig');
    const n = S.pdaLage({ left: 0, top: 0, width: 900, height: 400 });
    pruefe(Math.abs(n.h - 400) < 0.01 && Math.abs(n.k - 400 / S.PDA_H) < 0.0001, 'niedriger Platz: Gerät auf die Höhe skaliert');
    pruefe(/e\.style\.transform = 'scale\(' \+ l\.k\.toFixed\(4\) \+ '\)'/.test(SKRIPT) && /e\.style\.width = PDA_B \+ 'px'/.test(SKRIPT), 'das Gerät hat seine Originalgröße und wird mit transform skaliert');
    pruefe(/<title>Mappen 0\.67\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.67\.0'/.test(SKRIPT), 'Fassung 0.67.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n92. Projekte (Bonsai) wieder ausgebaut — Schreibblock zurück, Daten bleiben (0.69.0)');
  {
    /* Fehlerarten: Reste der Projekte-Ansicht (Funktionen, Schublade, Ordner) bleiben; der Schreibblock
       fehlt oben rechts; die Sammlung „bonsai“ aus der workbench.json geht beim Sichern verloren. */
    const b = bestand();
    b.bonsai = [{ id: 'bv', eltern: '', titel: 'Carport stellen', kuerzel: 'CP', rang: 1, geaendert: 5 }, { id: 'bs1', eltern: 'bv', titel: 'Statik anfragen', rang: 1, geaendert: 5 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000; S.mp.filter = 'privat'; S.zeichne();
    const h = inhalt(sb);
    pruefe(/<section class="sblock">/.test(h) && typeof S.schreibblockHtml === 'function' && !/bsdesk|bsNeuesVorhaben/.test(h), 'oben rechts wieder der Schreibblock');
    const fronten = [...h.matchAll(/onclick="schubladeAuf\('([^']+)'\)"/g)].map(x => x[1]).filter(i => i !== 'arbeit');
    pruefe(fronten[fronten.length - 1] === 'notiz' && fronten.indexOf('bonsai') < 0, 'keine Schublade „Projekte“, der Notizblock ist wieder die letzte');
    pruefe(!/function bs[A-Z]|BS_ID|\.bsz\b/.test(QUELLE), 'keine Reste der Projekte-Ansicht');
    S.merken('projekte', S.finde('projekte', 'p-pv')); S.lokalSichern();
    const roh = JSON.parse(sb.speicher['mappen-roh']);
    pruefe(Array.isArray(roh.bonsai) && roh.bonsai.length === 2 && roh.bonsai[1].titel === 'Statik anfragen', 'die Sammlung „bonsai“ bleibt beim Sichern erhalten');
    pruefe(/<title>Mappen 0\.69\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.69\.0'/.test(SKRIPT), 'Fassung 0.69.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n93. Deckblatt als Notiz — 📎 an den Deckel, 📱 in CLIE angepinnt (0.70.0)');
  {
    /* Fehlerarten: Aufschlagen ändert schon etwas (legt das Deckblatt an); der alte Text „Worum es geht“ fehlt;
       Schreiben/Abhaken landet nicht im Deckblatt oder wird nicht gemerkt; das Deckblatt lässt sich löschen,
       verschieben, umbenennen oder ziehen; 📱 legt die Notiz ohne Anpinnen an oder überschreibt den Titel;
       „Bearbeiten …“ löscht den alten Text; Plan-Mappen verlieren ihren Zielzustand; die alten Zettel verschwinden. */
    const b = bestand();
    b.mappen = [{ id: 'mp-p-carport', art: 'projekt', projektId: 'p-carport', zielzustand: 'Carport für zwei Autos auf der Baulücke.', geaendert: 1 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    S.mappeOeffnen('p-carport');
    let h = inhalt(sb);
    const satz = () => S.mappeSatz('mp-p-carport');
    pruefe(/Deckblatt · Notiz/.test(h) && /<div class="mdp">Carport für zwei Autos auf der Baulücke\.<\/div>/.test(h) && !/Worum es geht/.test(h), 'Deckblatt zeigt den alten Text als Notiz — ohne das Feld „Worum es geht“');
    pruefe(/schreibenAn\('seite','db-p-carport'\)/.test(h) && /nzDeckelUm\('db-p-carport'\)/.test(h) && /nzClieUm\('db-p-carport'\)/.test(h) && !/nzLoeschFrage\('db-|nzStern\('db-|nzVerschiebenFenster\('db-/.test(h), 'Werkzeuge: ✎ Bearbeiten, 📎, 📱 — kein Löschen, ★, Verschieben');
    pruefe(!(satz().seiten || []).length, 'Aufschlagen legt nichts an');
    pruefe(/reiterWahl\('notizen'\)/.test(h) && /reiterWahl\('dokumente'\)/.test(h), 'unten die Verweise auf Notizen und Dokumente');
    S.mappeBearbeiten('p-carport');
    pruefe(!/id="fZiel"/.test(fenster(sb)), '„Bearbeiten …“ ohne „Worum es geht“');
    S.mappeOk('p-carport');
    pruefe(satz().zielzustand === 'Carport für zwei Autos auf der Baulücke.', 'und lässt das alte Feld stehen');
    /* Schreiben legt an */
    S.schreibenAn('seite', 'db-p-carport');
    const d = (satz().seiten || [])[0];
    pruefe(d && d.deckblatt && d.id === 'db-p-carport' && d.text === 'Carport für zwei Autos auf der Baulücke.' && S.OFFEN['mappen|mp-p-carport'] && S.SCHREIBT && S.SCHREIBT.id === 'db-p-carport', 'Bearbeiten legt das Deckblatt an — mit dem alten Text, Editor offen');
    S.ED.text = '## Worum es geht\nCarport für zwei Autos.\n[] Statiker anrufen'; S.ED.imDom = false; S.edSpeichern(); S.schreibenEnde();
    pruefe(S.deckblattVon(satz()).text === '## Worum es geht\nCarport für zwei Autos.\n[] Statiker anrufen', 'Text gespeichert im Deckblatt');
    S.mdHaken('seite', 'db-p-carport', 2);
    pruefe(/\[x\] Statiker/.test(S.deckblattVon(satz()).text), 'Kästchen auf dem Deckblatt abhaken');
    /* Reiter Notizen */
    h = S.nzUebersichtHtml(S.finde('projekte', 'p-carport'));
    const karte = h.match(/<div class="nzk db" data-nz="db-p-carport" data-erste="1"><span class="dbmark">Deckblatt<\/span>[\s\S]*?<div class="nzunt">(<span[^>]*><\/span>)/);
    pruefe(karte && /nzgriff leer/.test(karte[1]) && h.indexOf('data-nz="db-p-carport"') < h.indexOf('data-nz="erste-p-carport"'), 'im Reiter Notizen vorn, als Deckblatt markiert, nicht zum Ziehen');
    const vorher = JSON.stringify(satz());
    S.nzLoeschen('db-p-carport'); S.nzVerschieben('db-p-carport', 'p-pv'); S.nzStern('db-p-carport'); S.nzUmbenennenFenster('db-p-carport');
    pruefe(JSON.stringify(satz()) === vorher && !/Notiz umbenennen/.test(fenster(sb)), 'nicht löschbar, nicht verschiebbar, kein ★, nicht umbenennbar');
    S.fensterZu();
    /* 📎 */
    S.nzDeckelUm('db-p-carport');
    pruefe(S.istAngeheftet(satz(), 'db-p-carport'), '📎 heftet es an den Aktendeckel');
    pruefe(/class="unterschrift">Deckblatt<\/span>/.test(S.deckelHtml(satz(), 'Carport')), 'auf dem Deckel als „Deckblatt“');
    /* 📱 */
    S.nzClieUm('db-p-carport');
    const g = S.liste('gedanken').filter(x => x.mappeSeite === 'db-p-carport')[0];
    pruefe(g && g.angepinnt === true && g.titel === 'Carport & Pflaster — Deckblatt' && g.mappeName === 'Carport & Pflaster' && S.deckblattVon(satz()).clie === g.id && S.OFFEN['gedanken|' + g.id], '📱: in CLIE als Notiz, oben angepinnt, mit Namen der Mappe');
    g.text = 'in CLIE geändert'; g.titel = 'anders';
    const d2 = S.deckblattVon(satz());
    pruefe(d2.text === 'in CLIE geändert' && d2.titel === 'Deckblatt', 'Änderungen aus CLIE kommen an — der Titel bleibt „Deckblatt“');
    /* andere Mappen-Arten */
    S.mappeOeffnen('p-alt');
    pruefe(S.istArchiviert(S.finde('projekte', 'p-alt')) && S.deckblattAnlegen(S.finde('projekte', 'p-alt')) === null, 'archiviert: kein Deckblatt angelegt');
    S.mappeBearbeiten('mp-plan');
    pruefe(S.istSonderId('mp-plan') && /id="fZiel"/.test(fenster(sb)), 'Plan-Mappen behalten ihren Zielzustand');
    S.fensterZu();
    pruefe(/<title>Mappen 0\.70\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.70\.0'/.test(SKRIPT), 'Fassung 0.70.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n94. Deckblatt jeder Mappe: nur Titel und Notiz, alles Weitere im ⋯ (0.71.0)');
  {
    /* Fehlerarten: auf dem Deckblatt steht wieder mehr als Titel und Notiz; das ⋯ fehlt oder seine Punkte rufen
       Falsches; Pläne/Ziel-Mappen/Lebensweise haben kein Deckblatt oder verlieren ihre Listen (Reiter Mappen/Ziele);
       der Zielzustand eines Plans fehlt im Deckblatt; „Bearbeiten …“ löscht ihn; ein Deckblatt in einer Plan-Mappe
       lässt sich nicht anlegen, anheften oder nach CLIE geben. */
    const b = bestand();
    b.mappen = [{ id: 'mp-plan', art: 'plan', name: '12-Monats-Plan', jahr: '26/27', zielzustand: 'Ein ruhiges Jahr mit Fortschritt.', geaendert: 1 },
      { id: 'mp-p-carport', art: 'projekt', projektId: 'p-carport', imPlan: true, zielzustand: 'Carport für zwei Autos.', geaendert: 1 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    const seite = h => h.indexOf('class="dbkopf"') >= 0 ? h.slice(h.indexOf('class="dbkopf"')) : h;
    /* Projektmappe */
    S.mappeOeffnen('p-carport');
    let h = seite(inhalt(sb));
    pruefe(/^class="dbkopf"><h2>Carport &amp; Pflaster<\/h2><button type="button" class="dbmehr"/.test(h) && /<div class="mdp">Carport für zwei Autos\.<\/div>/.test(h), 'Projektmappe: Titel, ⋯ und die Notiz');
    pruefe(!/LÄUFT|Haus &amp; Projekte · privat|Gehört zu|Keinem Ziel|Notizen ›|Dokumente ›|Archivieren|Nach vorn holen|class="knopfreihe"/.test(h), 'sonst nichts: kein Stempel, Bereich, „Gehört zu“, Verweise, Knöpfe');
    pruefe(/\.dbkopf \+ #schreibFeld \.edauf\{display:none\}/.test(QUELLE), 'auch kein „✎ Bearbeiten“ über dem Text — das steht im ⋯ (und Doppelklick)');
    S.dbMenueUm('p-carport'); h = seite(inhalt(sb));
    pruefe(/class="dbmenue"/.test(h) && /schreibenAn\('seite','db-p-carport'\)/.test(h) && /nzDeckelUm\('db-p-carport'\)/.test(h) && /nzClieUm\('db-p-carport'\)/.test(h)
      && /mappeBearbeiten\('p-carport'\)/.test(h) && /vorziehenUm\('p-carport'\)/.test(h) && /archivFenster\('p-carport'\)/.test(h), '⋯: Text bearbeiten, 📎, 📱, Bearbeiten …, Nach vorn holen, Archivieren …');
    pruefe(/onclick="mp\.dbMenue='';nzDeckelUm/.test(h), 'ein Punkt schließt das ⋯ zuerst');
    S.reiterWahl('notizen');
    pruefe(S.mp.dbMenue === '', 'Reiterwechsel schließt das ⋯');
    /* Plan */
    S.mappeOeffnen('mp-plan');
    h = inhalt(sb);
    pruefe(/<h2>12-Monats-Plan<\/h2>/.test(seite(h)) && /Ein ruhiges Jahr mit Fortschritt\./.test(seite(h)) && !/Mappen im Plan|Zielzustand/.test(seite(h)), 'Plan: Titel und Notiz mit dem alten Zielzustand');
    pruefe(/reiterWahl\('mappen'\)/.test(h) && /reiterWahl\('lehrplan'\)/.test(h), 'Plan: Reiter „Mappen“ (und Lehrplan wie bisher)');
    S.reiterWahl('mappen');
    pruefe(/Mappen im Plan · 1/.test(inhalt(sb)) && /mappeOeffnen\('p-carport'\)/.test(inhalt(sb)), 'Reiter „Mappen“: die Mappen im Plan');
    S.mappeBearbeiten('mp-plan');
    pruefe(!/id="fZiel"/.test(fenster(sb)), 'Bearbeiten …: ohne Zielzustand');
    S.sonderMappeOk('mp-plan');
    pruefe(S.sonderMappe('mp-plan').zielzustand === 'Ein ruhiges Jahr mit Fortschritt.', 'und lässt das alte Feld stehen');
    S.nzDeckelUm('db-mp-plan');
    const dp = S.deckblattVon(S.sonderMappe('mp-plan'));
    pruefe(dp && dp.text === 'Ein ruhiges Jahr mit Fortschritt.' && S.istAngeheftet(S.sonderMappe('mp-plan'), 'db-mp-plan'), 'Plan: 📎 legt das Deckblatt an und heftet es an');
    S.nzClieUm('db-mp-plan');
    const g = S.liste('gedanken').filter(x => x.mappeSeite === 'db-mp-plan')[0];
    pruefe(g && g.angepinnt === true && g.titel === '12-Monats-Plan — Deckblatt', 'Plan: 📱 in CLIE, angepinnt');
    S.mdHaken('seite', 'db-mp-plan', 0);
    pruefe(S.seitenVon(S.sonderTraeger('mp-plan'))[0].id === 'db-mp-plan', 'im Reiter Notizen steht das Deckblatt vorn');
    /* Ziel-Mappe */
    S.mappeOeffnen('mp-ziele');
    h = inhalt(sb);
    pruefe(/<h2>Private Ziele<\/h2>/.test(seite(h)) && !/78 kg/.test(seite(h)) && /reiterWahl\('ziele'\)/.test(h), 'Ziel-Mappe: Titel und Notiz, Reiter „Ziele“');
    S.reiterWahl('ziele'); h = inhalt(sb);
    pruefe(/78 kg bis Mitte 2027/.test(h) && !/Berufliches Ziel/.test(h) && /zielFenster\('','mp-ziele'\)">\+ Ziel/.test(h), 'Reiter „Ziele“: die Ziele mit „+ Ziel“');
    S.reiterWahl('deckblatt'); S.dbMenueUm('mp-ziele');
    pruefe(/zielFenster\(\\?'\\?',\\?'mp-ziele\\?'\)|zielFenster\('','mp-ziele'\)/.test(inhalt(sb)) && /mappeBearbeiten\('mp-ziele'\)/.test(inhalt(sb)), 'Ziel-Mappe: ⋯ mit „+ Ziel“ und Bearbeiten …');
    /* Lebensweise */
    S.mappeOeffnen('mp-sp-lebensweise');
    h = inhalt(sb);
    pruefe(/<h2>Lebensweise<\/h2>/.test(h) && /reiterWahl\('vision'\)/.test(h) && /reiterWahl\('notizen'\)/.test(h) && /reiterWahl\('deckblatt'\)/.test(h), 'Lebensweise: Deckblatt · Vision · Notizen');
    S.reiterWahl('vision');
    pruefe(/Collections → Gewohnheiten/.test(inhalt(sb)), 'Vision wie bisher');
    /* archiviert */
    S.mappeOeffnen('p-alt'); S.dbMenueUm('p-alt');
    h = seite(inhalt(sb));
    pruefe(/zurueckInsRegal\('p-alt'\)/.test(h) && !/schreibenAn|archivFenster/.test(h), 'archiviert: nur lesen, im ⋯ „Zurück ins Register“');
    pruefe(/<title>Mappen 0\.71\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.71\.0'/.test(SKRIPT), 'Fassung 0.71.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n95. Haftzettel groß: dritte Seite (iPad), ⤢ am PC, Bereiche 30 % / 3 Spalten mit Titeln (0.72.0)');
  {
    /* Fehlerarten: die dritte Seite fehlt oder Wischen springt falsch; die Bereiche haben nicht 30 % / drei gleiche
       Spalten; Titel lassen sich nicht ändern, werden doppelt gespeichert oder nicht abgeglichen; ein Zettel landet
       nach dem Ziehen im falschen Bereich oder verliert seine Lage; die kleine Pinnwand verschiebt sich mit;
       der Schalter „Eingeteilt“ geht verloren. */
    const sb = mitBestand(bestand()), S = sb.S;
    S.innerWidth = 820; S.innerHeight = 1180; S.mp.filter = 'privat'; S.zeichne();
    pruefe(/hochSeiteSetzen\('haftzettel'\)">Haftzettel/.test(sb.el('leiste').innerHTML), 'iPad hochkant: oben Tag · Mappen · Haftzettel');
    S.hochSeiteSetzen('mappen');
    pruefe(/class="hoch mappenseite"/.test(inhalt(sb)) && /class="pinnwand"/.test(inhalt(sb)) && /wandAuf\(\)/.test(inhalt(sb)), 'Seite Mappen behält die kleine Pinnwand, mit ⤢');
    const ev = (x, y, ziel) => ({ clientX: x, clientY: y, isPrimary: true, target: ziel || { closest: () => null } });
    S.wischStart(ev(600, 500)); S.wischEnde(ev(400, 510));
    pruefe(S.hochSeite() === 'haftzettel', 'von Mappen nach links wischen: Haftzettel');
    S.wischStart(ev(600, 500)); S.wischEnde(ev(400, 510));
    pruefe(S.hochSeite() === 'haftzettel', 'Haftzettel ist die letzte Seite');
    S.wischStart(ev(300, 500)); S.wischEnde(ev(500, 505));
    pruefe(S.hochSeite() === 'mappen', 'nach rechts: zurück zu Mappen');
    S.wischStart(ev(600, 500, { closest: () => ({}) })); S.wischEnde(ev(300, 500));
    pruefe(S.hochSeite() === 'mappen', 'auf einem Zettel: kein Wechsel');
    S.hochSeiteSetzen('haftzettel');
    let h = inhalt(sb);
    pruefe(/class="hoch wandhoch"/.test(h) && /class="pinnwand wand"/.test(h) && /○ ○ ●/.test(h), 'dritte Seite: die Wand seitenfüllend');
    /* Bereiche */
    const B = S.zwBereiche(800, 1000, true);
    pruefe(B.length === 4 && B[0].k === 'oben' && Math.abs(B[0].h + B[0].y + 12 - 300) <= 12 && B[1].w === B[2].w && B[2].w === B[3].w && B[1].y === B[2].y && B[3].x + B[3].w <= 800, 'oben 30 %, darunter drei gleich breite Spalten');
    pruefe(['Eingang', 'Heute', 'Diese Woche', 'Später'].every(t => h.indexOf('>' + t + '<small>') >= 0) && /data-zwb="s3"/.test(h) && /aria-pressed="true"/.test(h), 'Titel Eingang · Heute · Diese Woche · Später, Schalter an');
    /* Titel ändern */
    S.zwTitelAuf('s2');
    pruefe(/id="zwTitelEd"/.test(inhalt(sb)), 'Titel antippen: Eingabefeld');
    S.zwTitelTaste({ key: 'Enter', target: { value: '  Warten auf …  ' }, preventDefault() {} }, 's2');
    S.zwTitelSetzen('s2', 'nochmal');   /* blur danach: darf nichts mehr tun */
    pruefe(S.zwLesen().titel.s2 === 'Warten auf …' && S.OFFEN['zettelwand|zw'], 'Enter speichert (einmal), wird abgeglichen');
    S.zwTitelAuf('s1'); S.zwTitelSetzen('s1', '   ');
    pruefe(S.zwLesen().titel.s1 === 'Heute', 'leerer Titel: wieder der Vorgabe-Titel');
    /* Zettel ablegen */
    S.zettelNeu(S.ZETTEL_FARBEN[0]); S.zettelNeu(S.ZETTEL_FARBEN[1]);
    const zl = S.zettelListe();
    pruefe(zl.length > 0 && zl.every(z => S.zwBereichVon(z) === 'oben'), 'Zettel ohne Bereich stehen im Eingang');
    const z = zl[0], xAlt = z.x, yAlt = z.y;
    const feld = { getAttribute: a => ({ 'data-w': '800', 'data-h': '1000', 'data-ein': '1' })[a] };
    const el = { parentNode: feld, style: { left: String(B[3].x + 20) + 'px', top: String(B[3].y + 200) + 'px' } };
    S.zwAblegen(z, el);
    pruefe(z.wb === 's3' && z.wx > 0 && z.wx < 1 && z.wy > 0 && z.wy < 1 && z.x === xAlt && z.y === yAlt && S.OFFEN['zettel|' + z.id], 'losgelassen in der dritten Spalte: Bereich und Lage als Anteil — die kleine Pinnwand bleibt');
    const p = S.zwLage(z, B[3], 0);
    pruefe(Math.abs(p.x - (B[3].x + 20)) <= 1 && Math.abs(p.y - (B[3].y + 200)) <= 1, 'und liegt genau dort wieder');
    const B2 = S.zwBereiche(1600, 800, true);
    const p2 = S.zwLage(z, B2[3], 0);
    pruefe(p2.x >= B2[3].x && p2.x + 180 <= B2[3].x + B2[3].w + 1 && p2.y >= B2[3].y, 'am PC (anderes Format): im selben Bereich');
    S.zeichne(); h = inhalt(sb);
    pruefe(/>Später<small>1<\/small>/.test(h), 'die Zahl am Titel zählt mit');
    /* Schalter */
    S.zwEingeteiltUm(); h = inhalt(sb);
    pruefe(!S.zwLesen().eingeteilt && !/data-zwb=/.test(h) && /aria-pressed="false"/.test(h), 'Eingeteilt aus: freie Wand ohne Bereiche');
    const el2 = { parentNode: { getAttribute: a => ({ 'data-w': '800', 'data-h': '1000', 'data-ein': '0' })[a] }, style: { left: '300px', top: '400px' } };
    S.zwAblegen(z, el2);
    pruefe(z.wb === 's3' && typeof z.fx === 'number' && typeof z.fy === 'number', 'frei abgelegt: eigene Lage, der Bereich bleibt gemerkt');
    S.zwEingeteiltUm();
    pruefe(S.zwLesen().eingeteilt, 'wieder an');
    /* PC */
    S.innerWidth = 1600; S.innerHeight = 1000; S.zumRegal();
    pruefe(/class="tisch"/.test(inhalt(sb)) && /wandAuf\(\)/.test(inhalt(sb)), 'am PC: die kleine Pinnwand mit ⤢');
    S.wandAuf(); h = inhalt(sb);
    pruefe(S.mp.sicht === 'wand' && /class="wandseite"/.test(h) && /data-zwb="oben"/.test(h) && /‹ Schreibtisch/.test(sb.el('leiste').innerHTML), '⤢ am PC: die große Wand mit den Bereichen, zurück zum Schreibtisch');
    S.zumRegal();
    pruefe(/class="tisch"/.test(inhalt(sb)), 'zurück am Schreibtisch');
    pruefe(/<title>Mappen 0\.72\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.72\.0'/.test(SKRIPT), 'Fassung 0.72.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n96. Kleine Pinnwand am PC eingeteilt (0.73.0)');
  {
    /* Fehlerarten: die Pinnwand am Schreibtisch zeigt die Bereiche nicht; die Zettel sind zu groß für die Spalten;
       ein Zettel landet klein in einem anderen Bereich als groß; Ziehen rechnet mit der vollen Zettelgröße;
       die niedrige Pinnwand auf dem iPad (Seite Mappen) wird unlesbar eingeteilt. */
    const sb = mitBestand(bestand()), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000; S.mp.filter = 'privat'; S.zeichne();
    S.zettelNeu(S.ZETTEL_FARBEN[0]); S.zettelNeu(S.ZETTEL_FARBEN[2]);
    const z = S.zettelListe()[0]; z.wb = 's2'; z.wx = 0.5; z.wy = 0.2;
    let h = S.pinnwandHtml(900, 420, 700);
    pruefe(/class="pinnwand wand klein" style="left:900px;width:420px;height:700px"/.test(h) && /data-zwb="oben"/.test(h) && /data-zwb="s3"/.test(h), 'am Schreibtisch: die Pinnwand mit Bereichen, an ihrer Stelle');
    pruefe((h.match(/zettelNeu\('#/g) || []).length === 5 && /wandAuf\(\)/.test(h) && !/zwEingeteiltUm/.test(h), 'oben die fünf Farben und ⤢ (der Schalter nur groß)');
    const k = Number((h.match(/data-k="([\d.]+)"/) || [])[1]);
    const B = S.zwBereiche(420, 700 - 34, true);
    pruefe(k < 1 && k >= 0.45 && 180 * k <= B[1].w - 10 && new RegExp('scale\\(' + k + '\\)').test(h), 'Zettel verkleinert, damit sie in die Spalten passen');
    pruefe(/>Diese Woche<small>1<\/small>/.test(h), 'derselbe Bereich wie groß');
    const p = S.zwLage(z, B[2], 0, k);
    pruefe(p.x >= B[2].x && p.x + 180 * k <= B[2].x + B[2].w + 1, 'und darin an der anteiligen Stelle');
    /* ablegen auf der kleinen Pinnwand */
    const feld = { getAttribute: a => ({ 'data-w': '420', 'data-h': String(700 - 34), 'data-ein': '1', 'data-k': String(k) })[a] };
    S.zwAblegen(z, { parentNode: feld, style: { left: String(B[1].x + 2) + 'px', top: String(B[1].y + 60) + 'px' } });
    pruefe(z.wb === 's1' && z.wx >= 0 && z.wx <= 0.1, 'klein abgelegt in Spalte 1 — mit der kleinen Zettelgröße gerechnet');
    /* niedrig: frei wie bisher */
    h = S.pinnwandHtml(0, 600, 190);
    pruefe(/<div class="pinnwand" style=/.test(h) && !/data-zwb/.test(h), 'niedrige Pinnwand (iPad, Seite Mappen): frei wie bisher');
    S.zwEingeteiltUm();
    pruefe(/<div class="pinnwand" style=/.test(S.pinnwandHtml(900, 420, 700)), 'Eingeteilt aus: auch am Schreibtisch frei');
    S.zwEingeteiltUm();
    S.innerWidth = 2200; S.innerHeight = 1400; S.zeichne();
    pruefe(/class="pinnwand wand klein"/.test(inhalt(sb)), 'im Schreibtisch gezeichnet');
    pruefe(/<title>Mappen 0\.73\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.73\.0'/.test(SKRIPT), 'Fassung 0.73.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n97. Pläne und Ziel-Mappen löschen über das ⋯ (0.74.0)');
  {
    /* Fehlerarten: Löschen ist nur noch hinter „Bearbeiten …“ zu finden; der 12-Monats-Plan (fest) lässt sich löschen;
       das Deckblatt einer gelöschten Mappe bleibt als Mappen-Notiz in CLIE hängen; die Mappen im Plan gehen mit verloren. */
    const sb = mitBestand(bestand()), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000; S.zeichne();
    S.sonderNeuFenster('plan'); sb.el('fName').value = 'Plan 2027'; S.sonderNeuOk('plan');
    const id = S.weiterePlaene()[0].id;
    S.dbMenueUm(id);
    pruefe(new RegExp("sonderLoeschFrage\\('" + id + "'\\)").test(inhalt(sb)), 'weiterer Plan: im ⋯ „Löschen …“');
    S.mappeOeffnen('mp-plan'); S.dbMenueUm('mp-plan');
    pruefe(!/sonderLoeschFrage/.test(inhalt(sb)), 'der 12-Monats-Plan: kein Löschen');
    S.mappeOeffnen('p-carport'); const m = S.mappeZumAendern(S.finde('projekte', 'p-carport')); m.planId = id; S.merken('mappen', m);
    S.mappeOeffnen(id); S.nzClieUm('db-' + id);
    const g = S.liste('gedanken').filter(x => x.mappeSeite === 'db-' + id)[0];
    S.sonderLoeschFrage(id);
    pruefe(/Plan löschen\?/.test(fenster(sb)) && /1 Mappe gehört dazu/.test(fenster(sb)), 'fragt nach, nennt die Mappen im Plan');
    S.sonderLoeschen(id);
    pruefe(!S.mappeSatz(id) && S.mp.sicht === 'regal' && S.finde('projekte', 'p-carport') && !S.mappeVon(S.finde('projekte', 'p-carport')).planId, 'gelöscht — die Mappe bleibt, gehört zu keinem Plan mehr');
    const g2 = S.finde('gedanken', g.id);
    pruefe(g2 && !g2.mappeSeite, 'das Deckblatt bleibt in CLIE als freie Notiz');
    pruefe(/<title>Mappen 0\.74\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.74\.0'/.test(SKRIPT), 'Fassung 0.74.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n98. Alle Mappen löschbar — auch 12-Monats-Plan, Private Ziele, Lebensweise (0.75.0)');
  {
    /* Fehlerarten: die festen Mappen tauchen nach dem Löschen von selbst wieder auf (auch nach dem Abgleich);
       Projektmappen hängen weiter am gelöschten Plan; Ziele verschwinden; ein Lehrplan des gelöschten Plans
       zählt weiter; das Zurückholen fehlt oder bringt alte Inhalte mit; Projektmappen sind im ⋯ nicht löschbar. */
    const b = bestand();
    b.mappen = [{ id: 'mp-p-carport', art: 'projekt', projektId: 'p-carport', imPlan: true, geaendert: 1 }, { id: 'mp-plan', art: 'plan', name: '12-Monats-Plan', jahr: '26/27', zielzustand: 'Alt', geaendert: 1 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000; S.zeichne();
    /* Menüs */
    for (const id of ['mp-plan', 'mp-ziele', 'mp-sp-lebensweise']) {
      S.mappeOeffnen(id); S.reiterWahl('deckblatt'); S.dbMenueUm(id);
      pruefe(new RegExp("sonderLoeschFrage\\('" + id + "'\\)").test(inhalt(sb)), id + ': im ⋯ „Löschen …“');
    }
    S.mappeOeffnen('p-carport'); S.dbMenueUm('p-carport');
    pruefe(/mappeLoeschFrage\('p-carport'\)/.test(inhalt(sb)), 'Projektmappe: im ⋯ „Löschen …“');
    /* 12-Monats-Plan */
    S.sonderLoeschFrage('mp-plan');
    pruefe(/Plan löschen\?/.test(fenster(sb)) && /Schublade „Plan & Ziele“/.test(fenster(sb)), 'Nachfrage sagt, wo man ihn zurückholt');
    S.sonderLoeschen('mp-plan');
    pruefe(S.festGeloescht('mp-plan') && S.mappeSatz('mp-plan').geloescht === true && !S.mappeSatz('mp-plan').zielzustand && S.OFFEN['mappen|mp-plan'], 'gelöscht: ein Satz „gelöscht“, ohne Inhalt, abgeglichen');
    pruefe(!S.registerBlaetter()[0].e.some(e => e.id === 'mp-plan') && !S.allePlaene().some(m => m.id === 'mp-plan') && S.lpPlaene().indexOf('mp-plan') < 0, 'nirgends mehr: Register, Pläne, Lehrpläne');
    pruefe(!S.mappeSatz('mp-p-carport').imPlan && S.planVon(S.mappeSatz('mp-p-carport')) === '', 'die Mappe im Plan bleibt — ohne Plan');
    S.mappeOeffnen('mp-plan');
    pruefe(S.mp.sicht === 'regal', 'aufschlagen geht nicht mehr');
    /* Private Ziele */
    S.sonderLoeschen('mp-ziele');
    pruefe(S.festGeloescht('mp-ziele') && S.finde('ziele', 'z-78') && S.zielMappeVon(S.finde('ziele', 'z-78')) === '' && !S.alleZielMappen().some(m => m.id === 'mp-ziele'), 'Private Ziele weg — die Ziele bleiben (CLIE), in keiner Mappe');
    S.zielFenster('', '');
    pruefe(/<option value="" selected>– keiner –<\/option>/.test(fenster(sb)), 'neues Ziel: ohne Ziel-Mappe');
    S.fensterZu();
    /* Lebensweise */
    S.sonderLoeschen('mp-sp-lebensweise');
    pruefe(S.festGeloescht('mp-sp-lebensweise') && !S.registerBlaetter()[0].e.some(e => e.id === 'mp-sp-lebensweise'), 'Lebensweise weg');
    /* zurückholen */
    S.mp.lade = 'plan'; S.zeichne();
    const h = inhalt(sb);
    pruefe(/festZurueckholen\('mp-plan'\)">↺ 12-Monats-Plan/.test(h) && /festZurueckholen\('mp-ziele'\)">↺ Private Ziele/.test(h) && /↺ Lebensweise/.test(h), 'Schublade „Plan & Ziele“: ↺ zum Zurückholen');
    S.festZurueckholen('mp-plan');
    pruefe(!S.festGeloescht('mp-plan') && S.mp.id === 'mp-plan' && S.sonderMappe('mp-plan').name === '12-Monats-Plan' && !S.sonderMappe('mp-plan').zielzustand, 'zurückgeholt: wieder da, leer');
    pruefe(S.registerBlaetter()[0].e.some(e => e.id === 'mp-plan'), 'und im Register');
    pruefe(/<title>Mappen 0\.75\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.75\.0'/.test(SKRIPT), 'Fassung 0.75.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n99. „‹ Alle Notizen“ führt zur Übersicht — auch bei Deckblatt und einer Notiz (0.76.0)');
  {
    /* Fehlerart: mit Deckblatt und genau einer weiteren Notiz („2 / 2“) schlug der Reiter Notizen immer die
       Notiz auf; „‹ Alle Notizen“ führte zurück auf dieselbe Notiz, die Übersicht war nicht zu erreichen. */
    const b = bestand();
    b.mappen = [{ id: 'mp-p-carport', art: 'projekt', projektId: 'p-carport', zielzustand: 'Carport.', geaendert: 1 }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    const p = S.finde('projekte', 'p-carport');
    S.mappeOeffnen('p-carport', 'notizen');
    let h = inhalt(sb);
    pruefe(S.seitenVon(p).length === 2 && /2 \/ 2/.test(h) && /onclick="nzZu\(\)">‹ Alle Notizen/.test(h), 'Deckblatt + eine Notiz: die Notiz schlägt sich auf, „2 / 2“, „‹ Alle Notizen“');
    S.nzZu(); h = inhalt(sb);
    pruefe(S.nzOffen(p) === '' && /nzNeuFenster\('p-carport'\)/.test(h) && !/class="nzpos"/.test(h), '„‹ Alle Notizen“: die Übersicht aller Notizen');
    S.nzAuf('p-carport', 'erste-p-carport');
    pruefe(S.nzOffen(p) === 'erste-p-carport', 'aus der Übersicht eine Notiz wählen: sie schlägt sich auf');
    S.nzZu(); S.reiterWahl('aufgaben'); S.reiterWahl('notizen');
    pruefe(S.nzOffen(p) === 'erste-p-carport', 'Reiter neu gewählt: wie bisher gleich die Notiz');
    S.nzZu(); S.mappeOeffnen('p-pv', 'notizen');
    pruefe(S.nzOffen(S.finde('projekte', 'p-pv')) === 'erste-p-pv', 'Übersicht gilt nur für die Mappe, in der sie gewählt wurde');
    pruefe(/<title>Mappen 0\.76\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.76\.0'/.test(SKRIPT), 'Fassung 0.76.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n100. Eigene Reiter: anlegen, ordnen, umbenennen, löschen, verschieben, Vorlagen (0.77.0)');
  {
    /* Fehlerarten: Notizen eines eigenen Reiters tauchen im Standard-Reiter auf (oder umgekehrt), ein gelöschter
       Reiter nimmt seinen Inhalt mit, eine Vorlage verliert Reiter oder Notiz-Inhalt, Reiter-Namen ungeschützt im HTML. */
    const b = bestand();
    b.mappen = [{ id: 'mp-p-carport', art: 'projekt', projektId: 'p-carport', zielzustand: 'Carport.', geaendert: 1,
      seiten: [{ id: 'sn-a', titel: 'Allgemein', text: 'A', geaendert: 1 }],
      dokumente: [{ id: 'dok-1', name: 'Bauantrag', typ: 'sonstiges', datum: '2026-12-01', link: 'https://example.org/a' }] }];
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    const p = S.finde('projekte', 'p-carport');
    S.mappeOeffnen('p-carport', 'deckblatt');
    let h = inhalt(sb);
    pruefe(/class="t\d rtplus" onclick="reiterNeuFenster\(\)"/.test(h) && /reiterWahl\('notizen'\)">Notizen/.test(h) && /reiterWahl\('dokumente'\)">Dokumente/.test(h), 'Trennblätter: Notizen, Dokumente und „+“');
    S.reiterNeuFenster();
    pruefe(/id="fRtName"/.test(fenster(sb)) && /<option value="dokumente">Dokumente/.test(fenster(sb)), '„+“: Name und Art');
    sb.el('fRtName').value = 'Bau<planung>'; sb.el('fRtArt').value = 'notizen'; S.reiterNeuOk();
    const m0 = S.mappeLesen(p), rb = m0.reiter.filter(r => r.art === 'notizen' && /^rt-/.test(r.id))[0];
    pruefe(rb && rb.name === 'Bau<planung>' && S.mp.reiter === rb.id, 'neuer Notizen-Reiter gespeichert und aufgeschlagen');
    h = inhalt(sb);
    pruefe(/>Bau&lt;planung&gt;<\/button>/.test(h) && !/>Bau<planung>/.test(h), 'Reiter-Name im HTML geschützt');
    pruefe(S.seitenVon(p).length === 0 && /Noch keine Notizen/.test(h), 'eigener Reiter beginnt leer — die Notizen des Standards stehen nicht darin');
    S.nzNeuFenster('p-carport'); sb.el('fNzTitel').value = 'Fundament'; S.nzNeuOk('p-carport'); S.schreibenEnde();
    const sf = S.mappeLesen(p).seiten.filter(x => x.titel === 'Fundament')[0];
    pruefe(sf && sf.reiter === rb.id && S.seitenVon(p).length === 1, '+ Notiz im eigenen Reiter: liegt dort');
    S.nzZu(); h = inhalt(sb);
    pruefe(/class="nzzur"/.test(inhalt((S.nzAuf('p-carport', sf.id), sb))), 'eine Notiz im eigenen Reiter: „‹ Alle Notizen“ ist da');
    S.reiterWahl('notizen');
    pruefe(!S.seitenVon(p).some(x => x.id === sf.id) && S.seitenVon(p).some(x => x.id === 'sn-a'), 'Standard-Reiter zeigt die Notiz des eigenen Reiters nicht');
    pruefe(S.alleSeitenVon(p).some(x => x.id === sf.id), 'alle Notizen (Suche, Löschen) enthalten sie weiter');
    /* verschieben zwischen Reitern */
    S.nzVerschiebenFenster('sn-a');
    pruefe(/nzInReiter\('sn-a','rt-/.test(fenster(sb)), 'Verschieben: Reiter dieser Mappe stehen oben');
    S.nzInReiter('sn-a', rb.id);
    pruefe(S.mappeLesen(p).seiten.filter(x => x.id === 'sn-a')[0].reiter === rb.id, 'Notiz in den eigenen Reiter verschoben');
    S.nzInReiter('sn-a', 'notizen');
    pruefe(!('reiter' in S.mappeLesen(p).seiten.filter(x => x.id === 'sn-a')[0]), 'und zurück in den Standard');
    S.seiteOeffnen(sf.id);
    pruefe(S.mp.reiter === rb.id && S.nzOffen(p) === sf.id, 'Notiz öffnen (z. B. vom Deckel): schlägt ihren Reiter auf');
    /* Dokumente-Reiter */
    S.reiterNeuFenster(); sb.el('fRtName').value = 'Angebote'; sb.el('fRtArt').value = 'dokumente'; S.reiterNeuOk();
    const ra = S.mappeLesen(p).reiter.filter(r => r.name === 'Angebote')[0];
    h = inhalt(sb);
    pruefe(ra && ra.art === 'dokumente' && /Noch keine Dokumente in diesem Reiter/.test(h) && !/Bauantrag/.test(h) && !/Schlüsseldokumente/.test(h), 'Dokumente-Reiter: eigene Liste, ohne Ablage');
    S.dokumentFenster('mp-p-carport', ''); sb.el('fName').value = 'Angebot Zimmerei'; sb.el('fTyp').value = 'sonstiges'; sb.el('fDatum').value = '2026-12-20'; sb.el('fLink').value = 'https://example.org/z';
    S.dokumentOk('mp-p-carport', '');
    const dz = S.mappeLesen(p).dokumente.filter(d => d.name === 'Angebot Zimmerei')[0];
    pruefe(dz && dz.reiter === ra.id && /Angebot Zimmerei/.test(inhalt(sb)), '+ Dokument im eigenen Reiter: liegt dort');
    S.reiterWahl('dokumente'); h = inhalt(sb);
    pruefe(/Bauantrag/.test(h) && !/Angebot Zimmerei/.test(h) && /dokReiterFenster\('mp-p-carport','dok-1'\)/.test(h), 'Standard-Dokumente: ohne die des Reiters, mit ↗');
    S.dokInReiter('mp-p-carport', 'dok-1', ra.id);
    pruefe(S.mappeLesen(p).dokumente.filter(d => d.id === 'dok-1')[0].reiter === ra.id, 'Dokument in einen anderen Reiter verschoben');
    /* ordnen und umbenennen */
    S.reiterOrdnenFenster();
    pruefe(/reiterSchieben\('notizen',-1\)" disabled/.test(fenster(sb)) && !/reiterLoeschFrage\('notizen'\)/.test(fenster(sb)) && /reiterLoeschFrage\('rt-/.test(fenster(sb)), 'Ordnen: Standard nicht löschbar, eigene schon');
    S.reiterSchieben(ra.id, -1); S.reiterSchieben(ra.id, -1);
    pruefe(S.mappeLesen(p).reiter.map(r => r.id).join() === ['notizen', ra.id, 'dokumente', rb.id].join(), 'Reihenfolge gespeichert');
    pruefe(S.rtTabs(p, false).map(r => r[0]).join() === ['notizen', ra.id, 'dokumente', rb.id].join(), 'Trennblätter in dieser Reihenfolge');
    S.reiterUmbenennenFenster('notizen'); sb.el('fRtName').value = 'Allgemeines'; S.reiterUmbenennenOk('notizen');
    pruefe(/reiterWahl\('notizen'\)">Allgemeines/.test(inhalt(sb)), 'Standard-Reiter umbenannt');
    /* Vorlage speichern */
    S.vorlagenFenster(); sb.el('fVlName').value = 'Bauprojekt'; S.vorlageSpeichern();
    const v = S.vorlagen()[0];
    pruefe(v && v.name === 'Bauprojekt' && v.reiter.length === 4 && v.seiten.some(x => x.titel === 'Fundament' && x.reiter === rb.id) && v.deckblatt === 'Carport.', 'Vorlage: Reiter, Notizen mit Reiter, Deckblatt');
    pruefe(!JSON.stringify(v).includes('Zimmerei'), 'Vorlage ohne Dokumente');
    /* löschen: Inhalt wandert */
    S.reiterLoeschFrage(rb.id);
    pruefe(/wandern|wandert/.test(fenster(sb)) && /gelöscht wird nichts/.test(fenster(sb)), 'Löschen fragt und sagt, wohin der Inhalt wandert');
    S.reiterLoeschen(rb.id); S.reiterLoeschen(ra.id);
    const m2 = S.mappeLesen(p);
    pruefe(!m2.reiter.some(r => /^rt-/.test(r.id)) && m2.seiten.some(x => x.id === sf.id && !x.reiter) && m2.dokumente.every(d => !d.reiter), 'Reiter gelöscht, Notizen und Dokumente im Standard');
    S.reiterWahl('notizen');
    pruefe(S.seitenVon(p).some(x => x.id === sf.id), 'gewanderte Notiz steht im Standard-Reiter');
    /* Vorlage in neue Mappe */
    S.mappeNeuFenster('projekt');
    pruefe(/id="fVorlage"[\s\S]*Bauprojekt/.test(fenster(sb)), 'Neue Mappe: Vorlage wählbar');
    sb.el('fName').value = 'Gartenhaus'; sb.el('fVorlage').value = v.id; S.mappeNeuOk();
    const pg = S.liste('projekte').filter(x => x.name === 'Gartenhaus')[0], mg = S.mappeLesen(pg);
    const rg = mg.reiter.filter(r => /^rt-/.test(r.id));
    pruefe(rg.length === 2 && rg.every(r => r.id !== ra.id && r.id !== rb.id) && rg.some(r => r.name === 'Bau<planung>'), 'neue Mappe: eigene Reiter mit neuen Kennungen');
    const fg = mg.seiten.filter(x => x.titel === 'Fundament')[0];
    pruefe(fg && fg.id !== sf.id && rg.some(r => r.id === fg.reiter), 'Notiz kopiert, im passenden Reiter');
    pruefe(S.deckblattAnsicht(pg).text === 'Carport.' && !(mg.dokumente || []).length, 'Deckblatt aus der Vorlage, keine Dokumente');
    S.vorlageEinfuegen(v.id);
    pruefe(S.mappeLesen(pg).reiter.filter(r => /^rt-/.test(r.id)).length === 2, 'nochmals einfügen: gleichnamige Reiter werden mitbenutzt');
    /* Plan und Lebensweise */
    S.mappeOeffnen('mp-plan', 'deckblatt');
    pruefe(/rtplus/.test(inhalt(sb)) && /reiterWahl\('mappen'\)/.test(inhalt(sb)), 'Plan: „+“ hinter den festen Reitern');
    S.mappeOeffnen('mp-sp-lebensweise', 'deckblatt');
    pruefe(/rtplus/.test(inhalt(sb)) && !/reiterWahl\('dokumente'\)/.test(inhalt(sb)), 'Lebensweise: „+“, weiterhin ohne Dokumente');
    S.vorlageLoeschen(v.id);
    pruefe(!S.vorlagen().length, 'Vorlage gelöscht');
    pruefe(/<title>Mappen 0\.77\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.77\.0'/.test(SKRIPT), 'Fassung 0.77.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n101. Plan-Mappe in Projektmappe umwandeln (0.78.0)');
  {
    /* Fehlerarten: beim Umwandeln geht Inhalt verloren (Deckblatt, Notizen, Dokumente, Reiter), Verweise oder die
       CLIE-Notiz zeigen noch auf die alte Deckblatt-Kennung, Aufgaben hängen an einer Mappe, die es nicht mehr gibt. */
    const b = bestand();
    b.mappen = (b.mappen || []).concat([
      { id: 'mp-sp-fahr', art: 'plan', name: 'Fahrplan', jahr: '2027', ablage: 'https://example.org/ablage', ruecken: 'FP', geaendert: 1,
        reiter: [{ id: 'notizen', name: 'Notizen', art: 'notizen' }, { id: 'rt-x', name: 'Ideen', art: 'notizen' }, { id: 'dokumente', name: 'Dokumente', art: 'dokumente' }],
        seiten: [{ id: 'db-mp-sp-fahr', deckblatt: true, titel: 'Deckblatt', text: 'Worum es geht.', clie: 'g-db', geaendert: 1 },
                 { id: 'sn-f1', titel: 'Idee 1', text: 'Text', reiter: 'rt-x', geaendert: 1 }],
        angeheftet: [{ id: 'db-mp-sp-fahr' }],
        dokumente: [{ id: 'dok-f', name: 'Plan.pdf', typ: 'sonstiges', link: 'https://example.org/p' }] },
      { id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', planId: 'mp-sp-fahr', geaendert: 1 }]);
    b.gedanken = (b.gedanken || []).concat([{ id: 'g-db', text: 'Worum es geht.', mappeSeite: 'db-mp-sp-fahr', mappeName: 'Fahrplan', geaendert: 1 }]);
    b.aufgaben = (b.aufgaben || []).concat([{ id: 'a-fp', titel: 'Am Plan', mappeId: 'mp-sp-fahr', verweise: [{ art: 'seite', id: 'db-mp-sp-fahr' }], geaendert: 1 }]);
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    S.mappeOeffnen('mp-sp-fahr', 'deckblatt');
    S.dbMenueUm('mp-sp-fahr');
    pruefe(/planZuProjektFrage\('mp-sp-fahr'\)/.test(inhalt(sb)), '⋯ eines Plans: „In Projektmappe umwandeln …“');
    pruefe(!S.istUmwandelbarPlan('mp-sp-lebensweise') && !S.istUmwandelbarPlan('mp-ziele') && S.istUmwandelbarPlan('mp-plan'), 'nicht für Lebensweise und Ziel-Mappen, auch für den 12-Monats-Plan');
    S.planZuProjektFrage('mp-sp-fahr');
    pruefe(/die eine Mappe im Plan bleibt/.test(fenster(sb)) && /das Jahr \(2027\)/.test(fenster(sb)), 'Rückfrage sagt, was entfällt');
    const p = S.planZuProjekt('mp-sp-fahr');
    const m = S.mappeLesen(p);
    pruefe(p && S.finde('projekte', p.id).name === 'Fahrplan' && !S.finde('mappen', 'mp-sp-fahr'), 'neues Projekt „Fahrplan“, der Plan ist weg');
    pruefe(m.ablage === 'https://example.org/ablage' && m.ruecken === 'FP' && !m.jahr && m.art === 'projekt' && m.projektId === p.id, 'Ablage und Rücken ziehen mit, Jahr nicht');
    pruefe(m.dokumente.length === 1 && m.reiter.some(r => r.id === 'rt-x' && r.name === 'Ideen') && m.seiten.some(x => x.id === 'sn-f1' && x.reiter === 'rt-x'), 'Dokumente, Reiter und Notizen ziehen mit');
    const d = S.deckblattVon(m);
    pruefe(d && d.id === 'db-' + p.id && S.deckblattAnsicht(p).text === 'Worum es geht.', 'Deckblatt mit neuer Kennung und Text');
    pruefe(S.finde('gedanken', 'g-db').mappeSeite === 'db-' + p.id && S.seiteClieNotiz(d), 'Deckblatt in CLIE bleibt verbunden');
    pruefe(S.istAngeheftet(m, 'db-' + p.id), 'am Aktendeckel bleibt es angeheftet');
    const a = S.finde('aufgaben', 'a-fp');
    pruefe(a.projektId === p.id && !a.mappeId && a.verweise[0].id === 'db-' + p.id, 'Aufgabe hängt am Projekt, Verweis aufs Deckblatt umgehängt');
    pruefe(!S.finde('mappen', 'mp-p-pv').planId, 'Mappe im Plan: bleibt, ohne Plan');
    pruefe(S.mp.id === p.id && S.mp.reiter === 'deckblatt', 'die neue Projektmappe ist aufgeschlagen');
    /* 12-Monats-Plan */
    const sb2 = mitBestand(bestand()), S2 = sb2.S;
    const p2 = S2.planZuProjekt('mp-plan');
    pruefe(p2 && S2.festGeloescht('mp-plan') && S2.finde('projekte', p2.id).name === '12-Monats-Plan', '12-Monats-Plan: Projektmappe, der Plan als gelöscht vermerkt');
    pruefe(!S2.istUmwandelbarPlan('mp-plan'), 'gelöschter Plan lässt sich nicht nochmals umwandeln');
    pruefe(/<title>Mappen 0\.78\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.78\.0'/.test(SKRIPT), 'Fassung 0.78.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n102. Markdown: ####, Einklappen, Zitat und Wichtig-Kasten, Pfeile, Trenner-Knopf (0.79.0)');
  {
    /* Fehlerarten: eingeklappte Abschnitte verschlucken zu viel oder zu wenig, Kasten-Zeilen zerfallen in einzelne
       Absätze, Pfeile werden in Links oder als rohes &gt; gezeigt, Einklappen ändert die falsche Zeile. */
    const text = ['# Carport', '## Planung', '### Fundament', '#### Randnotiz', 'Platte -> Statiker', 'A <- B <-> C => D',
      '---', '> Wer billig baut,', '> baut zweimal.', '>! Schneelast!', '>! Vor dem Bau klären.', '## Kosten …', '- Holz', '### Dach', 'Ziegel', '## Termine', 'Mai',
      '[Link](https://example.org/a->b)'].join('\n');
    const b = bestand();
    b.projekte.forEach(p => { if (p.id === 'p-pv') { p.flaeche = text; } });
    const sb = mitBestand(b), S = sb.S;
    const h = S.mdHtml(text, 'projekt', 'p-pv');
    pruefe(/<div class="mdh1">Carport<\/div>/.test(h) && /class="mdh4"><button[^>]*>▾<\/button>Randnotiz/.test(h), '# und #### als Überschrift');
    pruefe(/class="mdh2"><button type="button" class="mdkl" onclick="event.stopPropagation\(\);mdKlappen\('projekt','p-pv',1\)" aria-expanded="true"/.test(h), '## klappbar (▾), mit Zeilennummer');
    pruefe(!/mdKlappen\('projekt','p-pv',0\)/.test(h), '# (Titel) klappt nicht');
    pruefe(/Platte → Statiker/.test(h) && /A ← B ↔ C ⇒ D/.test(h), 'Pfeile → ← ↔ ⇒');
    pruefe(/href="https:\/\/example.org\/a-&gt;b"/.test(h), 'in Links bleibt -> unverändert');
    pruefe(/<div class="mdzitat"><div>Wer billig baut,<\/div><div>baut zweimal.<\/div><\/div>/.test(h), '> Zitat: zwei Zeilen in einem Kasten');
    pruefe(/<div class="mdwicht"><div><b>Schneelast!<\/b><\/div><div>Vor dem Bau klären.<\/div><\/div>/.test(h), '>! Wichtig: ein Kasten, erste Zeile fett');
    pruefe(/class="mdh2 zu"><button[^>]*aria-expanded="false"[^>]*>▸<\/button>Kosten<\/div>/.test(h) && !/Holz|Ziegel|>Dach</.test(h), 'eingeklappt: ▸, Inhalt samt Unterüberschrift verborgen');
    pruefe(/>Termine<\/div>/.test(h) && /Mai/.test(h), 'die nächste gleich hohe Überschrift beendet das Einklappen');
    S.mdKlappen('projekt', 'p-pv', 11);
    pruefe(S.finde('projekte', 'p-pv').flaeche.split('\n')[11] === '## Kosten', 'aufklappen: „ …“ fällt im Text weg');
    S.mdKlappen('projekt', 'p-pv', 1);
    pruefe(S.finde('projekte', 'p-pv').flaeche.split('\n')[1] === '## Planung …', 'zuklappen: „ …“ steht im Text (gilt überall)');
    pruefe(!S.mdKlappen('projekt', 'p-pv', 4), 'eine normale Zeile lässt sich nicht klappen');
    const h2 = S.mdHtml(S.finde('projekte', 'p-pv').flaeche, 'projekt', 'p-pv');
    pruefe(!/Fundament|Schneelast/.test(h2) && /Kosten/.test(h2), 'eingeklappte Planung verbirgt alles bis „Kosten“');
    pruefe(S.seiteLesbar('## Planung …') === 'Planung' && S.seiteLesbar('>! Wichtig') === 'Wichtig' && S.seiteLesbar('#### Klein') === 'Klein', 'Vorschau ohne Zeichen');
    pruefe(S.reinerText('>! Achtung -> los\n### Kopf …') === 'Achtung → los\nKopf', 'reiner Text: ohne Zeichen, mit Pfeil');
    pruefe(/\n> Wichtig\n/.test(S.spiegelMarkdown('T', 'a\n>! Wichtig\nb')) && /### Kopf\n/.test(S.spiegelMarkdown('T', '## Kopf …')), 'Google-Doc-Spiegel: Kasten als Zitat, ohne „ …“');
    /* Schreibleiste */
    S.innerWidth = 1600; S.innerHeight = 1000;
    S.mappeOeffnen('p-pv', 'notizen');
    S.schreibenAn('projekt', 'p-pv');
    const ed = sb.el('edDoc');
    pruefe(/edKnopf\('trenner'\)/.test(inhalt(sb)) && /edKnopf\('zitat'\)/.test(inhalt(sb)) && /edKnopf\('wichtig'\)/.test(inhalt(sb)), 'Leiste: —, ❝ und !');
    if (ed) {
      ed.value = 'Zeile'; ed.selectionStart = ed.selectionEnd = 2;
      S.edKnopf('h'); const h1 = ed.value; S.edKnopf('h'); const h2b = ed.value; S.edKnopf('h'); const h3 = ed.value; S.edKnopf('h'); const h4 = ed.value; S.edKnopf('h'); const h5 = ed.value;
      pruefe([h1, h2b, h3, h4, h5].join('|') === '## Zeile|### Zeile|#### Zeile|# Zeile|Zeile', 'H wechselt ## → ### → #### → # → keine: ' + [h1, h2b, h3, h4, h5].join(' | '));
      ed.value = 'Gedanke'; ed.selectionStart = ed.selectionEnd = 0; S.edKnopf('wichtig');
      pruefe(ed.value === '>! Gedanke', '! setzt „>! “');
      S.edKnopf('zitat');
      pruefe(ed.value === '> Gedanke', '❝ macht daraus ein Zitat');
      S.edKnopf('zitat');
      pruefe(ed.value === 'Gedanke', '❝ nochmals: wieder normal');
      ed.value = 'oben'; ed.selectionStart = ed.selectionEnd = 4; S.edKnopf('trenner');
      pruefe(ed.value === 'oben\n\n---\n', '— setzt einen Trenner darunter: ' + JSON.stringify(ed.value));
    } else { pruefe(false, 'Editor-Feld fehlt'); }
    S.schreibenEnde(true);
    pruefe(/<title>Mappen 0\.79\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.79\.0'/.test(SKRIPT), 'Fassung 0.79.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n103. Pultordner mit Fächern (0.80.0)');
  {
    /* Fehlerarten: Notizen oder Dokumente eines Fachs erscheinen in einem anderen Fach, Status/Kurzbeschreibung gehen
       beim Ordnen oder Umbenennen verloren, beim Löschen oder Herauslösen verschwindet Inhalt. */
    const sb = mitBestand(bestand()), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    S.mappeNeuFenster('pult');
    pruefe(/mappeNeuFenster\('pult'\)"><b>Pultordner/.test(fenster(sb)), 'Neu ins Regal: Pultordner wählbar');
    sb.el('fName').value = 'Haus & Garten'; S.mappeNeuOk();
    const p = S.liste('projekte').filter(x => x.name === 'Haus & Garten')[0], m0 = S.mappeLesen(p);
    pruefe(p && m0.pult === true && S.rtVonSatz(m0).length === 0, 'Pultordner: ohne Reiter Notizen/Dokumente');
    let h = inhalt(sb);
    pruefe(/class="pultschilder"/.test(h) && /fachFenster\(''\)"><span class="nr">\+/.test(h), 'Deckblatt zeigt die Schilder mit „+ Neues Fach“');
    S.reiterNeuFenster();
    pruefe(/id="fFachName"/.test(fenster(sb)) && /id="fFachStatus"/.test(fenster(sb)) && /id="fFachKurz"/.test(fenster(sb)), '„+“ am Rand: gleich ein Fach');
    sb.el('fFachName').value = 'Carport'; sb.el('fFachStatus').value = 'läuft'; sb.el('fFachKurz').value = 'Auf der **Baulücke**.'; S.fachOk('');
    S.fachFenster(''); sb.el('fFachName').value = 'Müll<dach>'; sb.el('fFachStatus').value = 'Idee'; sb.el('fFachKurz').value = ''; S.fachOk('');
    const fl = S.fachListe(S.mappeLesen(p)), f1 = fl[0], f2 = fl[1];
    pruefe(fl.length === 2 && f1.status === 'läuft' && f1.kurz === 'Auf der **Baulücke**.' && S.mp.reiter === f2.id, 'zwei Fächer mit Status und Kurzbeschreibung');
    S.reiterWahl(f1.id); h = inhalt(sb);
    pruefe(/class="fachkopf"><h2><span class="fnr">1<\/span> Carport/.test(h) && /class="fstatus">läuft/.test(h) && /<b>Baulücke<\/b>/.test(h), 'Fach-Blatt: Nummer, Name, Status, Kurzbeschreibung');
    pruefe(/\+ Notiz/.test(h) && /<div class="lbl">Dokumente<\/div>/.test(h) && /Noch keine Dokumente in diesem Reiter/.test(h), 'Notizen und Dokumente auf einem Blatt');
    pruefe(/reiterWahl\('rt-[^']+'\)">1 Carport/.test(h) && /class="t\d fach f1/.test(h), 'Reiter nummeriert und farbig');
    S.nzNeuFenster(p.id); sb.el('fNzTitel').value = 'Maße'; S.nzNeuOk(p.id); S.schreibenEnde(true); S.nzZu();
    S.dokumentFenster(S.mappeLesen(p).id, ''); sb.el('fName').value = 'Angebot.pdf'; sb.el('fTyp').value = 'sonstiges'; sb.el('fDatum').value = '2026-12-20'; sb.el('fLink').value = 'https://example.org/a';
    S.dokumentOk(S.mappeLesen(p).id, '');
    const m1 = S.mappeLesen(p);
    pruefe(m1.seiten.some(x => x.titel === 'Maße' && x.reiter === f1.id) && m1.dokumente.some(d => d.name === 'Angebot.pdf' && d.reiter === f1.id), 'Notiz und Dokument liegen im Fach');
    h = inhalt(sb);
    pruefe(/Maße/.test(h) && /Angebot\.pdf/.test(h), 'beide auf dem Fach-Blatt');
    S.reiterWahl(f2.id); h = inhalt(sb);
    pruefe(!/Maße/.test(h) && !/Angebot\.pdf/.test(h) && /Müll&lt;dach&gt;/.test(h), 'anderes Fach: leer, Name geschützt');
    S.reiterWahl('deckblatt'); h = inhalt(sb);
    pruefe(/reiterWahl\('rt-[^']+'\)"><span class="nr">1<\/span><span class="nm">Carport<\/span><span class="st">läuft/.test(h), 'Schild: Nummer, Name, Status');
    /* bearbeiten, ordnen */
    S.fachFenster(f1.id); sb.el('fFachName').value = 'Carport'; sb.el('fFachStatus').value = 'wartet'; sb.el('fFachKurz').value = 'Neu.'; S.fachOk(f1.id);
    S.reiterSchieben(f2.id, -1);
    const fl2 = S.fachListe(S.mappeLesen(p));
    pruefe(fl2[0].id === f2.id && fl2[1].status === 'wartet' && fl2[1].kurz === 'Neu.', 'Ordnen behält Status und Kurzbeschreibung');
    /* Verschieben zwischen Fächern */
    const sid = S.mappeLesen(p).seiten.filter(x => x.titel === 'Maße')[0].id;
    S.nzVerschiebenFenster(sid);
    pruefe(new RegExp("nzInReiter\\('" + sid + "','" + f2.id + "'\\)").test(fenster(sb)), 'Notiz: anderes Fach als Ziel');
    /* herauslösen */
    S.mappeOeffnen(p.id, f1.id);
    const q = S.fachHerausloesen(f1.id), mq = S.mappeLesen(q), mp2 = S.mappeLesen(p);
    pruefe(q && q.name === 'Carport' && q.beschreibung === 'wartet' && mq.zielzustand === 'Neu.', 'herausgelöst: eigene Projektmappe mit Kurzbeschreibung und Status');
    pruefe(mq.seiten.some(x => x.id === sid && !x.reiter) && mq.dokumente.some(d => d.name === 'Angebot.pdf' && !d.reiter), 'Notiz und Dokument ziehen mit');
    pruefe(!S.fachListe(mp2).some(r => r.id === f1.id) && !mp2.seiten.some(x => x.id === sid) && !(mp2.dokumente || []).some(d => d.name === 'Angebot.pdf'), 'aus dem Pultordner entfernt');
    /* Fach mit Inhalt löschen: Notizen wandern in einen Reiter Notizen */
    S.mappeOeffnen(p.id, f2.id);
    S.nzNeuFenster(p.id); sb.el('fNzTitel').value = 'Idee'; S.nzNeuOk(p.id); S.schreibenEnde(true);
    S.reiterLoeschen(f2.id);
    const m3 = S.mappeLesen(p);
    pruefe(m3.reiter.some(r => r.id === 'notizen') && m3.seiten.some(x => x.titel === 'Idee' && !x.reiter), 'Fach gelöscht: Notiz wandert in „Notizen“, den es dann gibt');
    /* Fach auch in einer normalen Mappe */
    S.mappeOeffnen('p-pv', 'deckblatt'); S.reiterNeuFenster();
    pruefe(/<option value="fach">Fach/.test(fenster(sb)), 'normale Mappe: Reiter-Art „Fach“ wählbar');
    pruefe(/<title>Mappen 0\.80\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.80\.0'/.test(SKRIPT), 'Fassung 0.80.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n104. CLIE als iPad über den Mappen (0.81.0)');
  {
    /* Fehlerarten: das iPad hat das falsche Seitenverhältnis oder ragt aus dem Fenster, der Rahmen wird neu
       angelegt (CLIE lädt neu, der Stand ist weg), die Wahl geht verloren, Esc oder „Mappe öffnen“ lassen es offen. */
    const sb = mitBestand(bestand()), S = sb.S;
    const v = S.IPAD_SCHIRM_B / S.IPAD_SCHIRM_H;
    pruefe(Math.abs(v - 1640 / 2360) < 0.003, 'Bildschirm im Verhältnis des iPad Air 10.9 hochkant (1640 × 2360): ' + v.toFixed(3));
    const l = S.ipadLage(1920, 1080);
    pruefe(l.y >= 56 && l.y + l.h <= 1080 && l.x >= 0 && l.x + l.w <= 1920 && Math.abs((l.x + l.w / 2) - 960) < 1, 'Full HD: mittig, ganz im Fenster');
    pruefe(l.k > 1.1, 'Full HD: größer als 1:1, Schrift wie am iPad (Faktor ' + l.k.toFixed(2) + ')');
    const k = S.ipadLage(1280, 720);
    pruefe(k.y + k.h <= 720 && k.x >= 0, 'kleines Fenster: passt ebenfalls');
    S.mp.ipad = undefined; S.localStorage.removeItem('mappen-pda-ipad');
    pruefe(S.pdaIpadAn() === false, 'voreingestellt: CLIE als PDA');
    S.pdaIpad(true);
    S.mp.ipad = undefined;
    pruefe(S.pdaIpadAn() === true && S.localStorage.getItem('mappen-pda-ipad') === '1', 'die Wahl bleibt auf dem Gerät');
    pruefe(/if \(pdaIpadAn\(\)\) \{ pdaIpad\(false\); \}/.test(SKRIPT), 'eine Mappe aus CLIE öffnen: das iPad klappt ein');
    pruefe(/e\.key === 'Escape' && mp\.ipad\) \{ pdaIpad\(false\); \}/.test(SKRIPT), 'Esc klappt ein');
    pruefe((SKRIPT.match(/createElement\('div'\);\s*e\.id = 'pda';/g) || []).length === 1 && /e\.className = 'pda ipad';/.test(SKRIPT), 'derselbe Rahmen wird umgesetzt, nicht neu angelegt');
    S.pdaIpad(false);
    pruefe(/<title>Mappen 0\.81\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.81\.0'/.test(SKRIPT), 'Fassung 0.81.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n105. Link zu einer Mappe (0.82.0)');
  {
    /* Fehlerarten: der Link trägt eine falsche oder unverschlüsselte Kennung, Raute bleibt stehen (Neuladen öffnet
       wieder), gelöschte oder unbekannte Mappen werden aufgeschlagen, aus CLIE kommt eine Plan-Mappe nicht an. */
    const sb = mitBestand(bestand()), S = sb.S;
    S.innerWidth = 1600; S.innerHeight = 1000;
    S.mappeOeffnen('p-pv', 'deckblatt'); S.dbMenueUm('p-pv');
    pruefe(/mappeLinkFenster\('p-pv'\)/.test(inhalt(sb)), '⋯: „Link zu dieser Mappe …“');
    const url = S.mappeLink('p-pv');
    pruefe(/mappen\.html#mappe=p-pv$/.test(url) || /#mappe=p-pv$/.test(url), 'Link: …mappen.html#mappe=<Kennung> — ' + url);
    pruefe(S.mappeAusLink(S.mappeLink('mp-sp-ä b')) === 'mp-sp-ä b', 'Kennung verschlüsselt und zurück');
    S.mappeLinkFenster('p-pv');
    pruefe(/id="fMappeLink"[^>]*readonly value="[^"]*#mappe=p-pv"/.test(fenster(sb)) && /mappeLinkKopieren\(\)/.test(fenster(sb)), 'Fenster mit Link zum Kopieren');
    S.fensterZu();
    pruefe(S.mappeGibtEs('mp-plan') && S.mappeGibtEs('p-pv') && !S.mappeGibtEs('p-gibtsnicht') && !S.mappeGibtEs(''), 'Plan (auch ohne eigenen Satz) und Projekt gibt es, Unbekanntes nicht');
    S.zumRegal();
    S.location.hash = '#mappe=p-pv';
    pruefe(S.mappeLinkAufrufen() === true && S.mp.id === 'p-pv' && S.mp.sicht === 'ordner', 'Raute beim Start: Mappe aufgeschlagen');
    S.location.hash = '#mappe=p-gibtsnicht';
    pruefe(S.mappeLinkAufrufen() === false, 'unbekannte Mappe: nicht aufgeschlagen');
    pruefe(/mappeLinkAufrufen\(\);\s*\/\* 0\.82\.0/.test(SKRIPT) && /addEventListener\('hashchange', mappeLinkAufrufen\)/.test(SKRIPT), 'beim Start und bei neuer Raute');
    pruefe(/if \(mappeGibtEs\(id\)\) \{ mappeOeffnen\(id\); \}/.test(SKRIPT), 'Nachricht „mappe“ aus CLIE: auch Pläne ohne eigenen Satz');
    pruefe(/<title>Mappen 0\.82\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.82\.0'/.test(SKRIPT), 'Fassung 0.82.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n106. Schreibblock zum Schreiben (0.83.0)');
  {
    /* Fehlerarten: Getipptes geht beim Neuzeichnen verloren, die Markierung wird ignoriert (alles statt Teil),
       verschobener Text bleibt doppelt stehen oder verschwindet ohne Ziel, Rückgängig fehlt, Text ungeschützt. */
    const sb = mitBestand(bestand()), S = sb.S;
    S.innerWidth = 1920; S.innerHeight = 1080;
    S.zumRegal();
    let h = inhalt(sb);
    pruefe(/<textarea id="sbText"[^>]*oninput="sbGetippt\(this.value\)"/.test(h) && /blockOeffnen\(''\)" title="die freien Notizen">Notizblock \(\d+\)/.test(h), 'Blatt zum Schreiben, Notizblock als Knopf');
    pruefe(/sbKopieren\(\)/.test(h) && /sbMappeFenster\(\)/.test(h) && /sbInNotizblock\(\)/.test(h) && /sbAbreissen\(\)/.test(h) && /sbGross\(true\)/.test(h), 'Knöpfe: Kopieren, → Mappe, → Notizblock, Abreißen, ⤢');
    S.sbTextSetzen('Einkauf\n- Batterien <AA>\n\nZimmerei anrufen -> Termin');
    S.zumRegal(); h = inhalt(sb);
    pruefe(/Batterien &lt;AA&gt;/.test(h) && S.finde('schreibblock', 'sb').text.startsWith('Einkauf'), 'Text gespeichert (Sammlung „schreibblock“) und geschützt angezeigt');
    /* ganzes Blatt → Notizblock */
    const ta = sb.el('sbText');
    ta.value = S.sbText(); ta.selectionStart = ta.selectionEnd = 0;
    const vorher = S.liste('gedanken').length;
    S.sbInNotizblock();
    const g = S.liste('gedanken').filter(x => x.titel === 'Einkauf')[0];
    pruefe(g && /Batterien <AA>/.test(g.text) && S.liste('gedanken').length === vorher + 1 && S.sbText() === '', 'ohne Markierung: das ganze Blatt wird eine Notiz (erste Zeile = Titel), das Blatt ist leer');
    S.zumRegal();
    pruefe(/sbZurueck\(\)/.test(inhalt(sb)), '„↶ Rückgängig“ erscheint');
    S.sbZurueck();
    pruefe(S.sbText().startsWith('Einkauf'), 'Rückgängig holt das Blatt zurück');
    /* markierter Teil → Mappe (Fach) */
    S.zumRegal();
    const ta2 = sb.el('sbText'), v = S.sbText(), a = v.indexOf('Zimmerei');
    ta2.value = v; ta2.selectionStart = a; ta2.selectionEnd = v.length;
    S.sbMappeFenster();
    pruefe(/„Zimmerei anrufen -&gt; Termin“ \(der markierte Teil\)/.test(fenster(sb)) && /sbInMappe\('p-pv',''\)/.test(fenster(sb)), 'markiert: nur der Teil, Mappen zur Wahl');
    S.sbInMappe('p-pv', '');
    const m = S.mappeLesen(S.finde('projekte', 'p-pv'));
    pruefe(m.seiten.some(x => x.titel === 'Zimmerei anrufen -> Termin') && S.sbText().indexOf('Zimmerei') < 0 && S.sbText().startsWith('Einkauf'), 'Teil liegt in der Mappe, nur er ist vom Blatt verschwunden');
    /* Abreißen */
    S.sbAbreissen();
    pruefe(S.sbText() === '' && S.mp.sbUndo && S.mp.sbUndo.startsWith('Einkauf'), 'Abreißen leert, Rückgängig möglich');
    S.sbGetippt('neu');
    pruefe(S.mp.sbUndo === null, 'nach dem Weitertippen kein Rückgängig mehr');
    /* groß */
    S.sbGross(true); h = inhalt(sb);
    pruefe(/class="sbschleier" onclick="sbGross\(false\)"/.test(h) && /class="sblock gross"/.test(h), '⤢: groß über den Mappen, Klick daneben klappt ein');
    pruefe(/e\.key === 'Escape' && mp\.sbGross\) \{ sbGross\(false\); \}/.test(SKRIPT), 'Esc macht ihn wieder klein');
    S.sbGross(false);
    pruefe(/sbVorher = sbFokusVorher\(\)/.test(SKRIPT) && /sbFokusNachher\(sbVorher\)/.test(SKRIPT), 'Neuzeichnen behält Getipptes, Fokus und Markierung');
    pruefe(/<title>Mappen 0\.83\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.83\.0'/.test(SKRIPT), 'Fassung 0.83.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n107. Pultordner erkennbar wie ein Leitz: Marmor, Schilder, bunte Reiter, Farbe wählbar (0.84.0)');
  {
    /* Fehlerarten: Pultordner sieht aus wie jede Mappe, die gewählte Farbe wird übergangen, normale Mappen bekommen
       den Marmor, die Schilder fehlen auf dem Deckel oder stehen doppelt (Deckel und Deckblatt). */
    const sb = mitBestand(bestand()), S = sb.S;
    S.innerWidth = 1920; S.innerHeight = 1080;
    S.mappeNeuFenster('pult'); sb.el('fName').value = 'Haus & Garten'; S.mappeNeuOk();
    const p = S.liste('projekte').filter(x => x.name === 'Haus & Garten')[0];
    S.fachFenster(''); sb.el('fFachName').value = 'Carport'; sb.el('fFachStatus').value = 'läuft'; sb.el('fFachKurz').value = ''; S.fachOk('');
    S.fachFenster(''); sb.el('fFachName').value = 'Heizung'; sb.el('fFachStatus').value = ''; sb.el('fFachKurz').value = ''; S.fachOk('');
    pruefe(S.mappeFarbe(p) === '#262626' && S.istPultMappe(p) && !S.istPultMappe(S.finde('projekte', 'p-pv')), 'Standardfarbe schwarz, nur der Pultordner ist einer');
    S.mappeBearbeiten(p.id);
    pruefe(/class="fchip std an" data-f="" style="background:#262626"/.test(fenster(sb)), 'Bearbeiten: „Standard“ ist schwarz, andere Farben wählbar');
    S.fensterZu();
    S.mappeZumAendern(p).farbe = '#2d4a7a'; S.merken('mappen', S.mappeZumAendern(p));
    pruefe(S.mappeFarbe(p) === '#2d4a7a', 'gewählte Farbe (Marine) gilt');
    /* aufgeschlagen: Marmor, Schilder auf dem Deckel, nicht doppelt auf dem Deckblatt */
    S.mappeOeffnen(p.id, 'deckblatt');
    let h = inhalt(sb);
    pruefe(/class="spread pultspread"><div class="blatt links marmor" style="background:#2d4a7a"/.test(h), 'aufgeschlagen: marmorierter Deckel in der Farbe');
    pruefe(/<div class="pdeckel"><button type="button" class="pds" style="margin-left:0px" onclick="reiterWahl\('rt-[^']+'\)"><b>1<\/b><span>Carport<\/span><small>läuft<\/small>/.test(h) && /margin-left:10px[^>]*><b>2<\/b><span>Heizung/.test(h), 'Schilder auf dem Deckel, gestaffelt, mit Nummer und Status');
    pruefe(/fachFenster\(''\)"><b>\+<\/b><span>Neues Fach/.test(h) && !/class="pultschilder"/.test(h), '„+ Neues Fach“ auf dem Deckel, das Deckblatt zeigt die Schilder nicht doppelt');
    S.innerWidth = 820; S.innerHeight = 1180; S.mappeOeffnen(p.id, 'deckblatt');
    pruefe(/class="pultschilder"/.test(inhalt(sb)), 'hochkant ohne Deckel: Schilder wie bisher auf dem Deckblatt');
    /* Akten und Register */
    S.innerWidth = 1920; S.innerHeight = 1080; S.zumRegal();
    const e = S.eintragVon(p);
    pruefe(e.pult === true && S.eintragVon(S.finde('projekte', 'p-pv')).pult === false, 'Eintrag weiß, ob Pultordner');
    const k = S.pultKarteHtml(p.id);
    pruefe((k.match(/<i style="width:/g) || []).length === 3 && (k.match(/<i style="background:#/g) || []).length === 3 && S.pultKarteHtml('p-pv') === '', 'Karte: Schilder und bunte Reiter (mind. drei), normale Mappe ohne');
    S.akteSetzen(0, p.id); h = inhalt(sb);
    pruefe(new RegExp('class="aktedeckel marmor pultkarte" style="background:#2d4a7a" onclick="mappeOeffnen\\(\'' + p.id + '\'\\)"').test(h) && /class="pschilder"/.test(h) && /class="preiter"/.test(h), 'Akte auf dem Tisch: marmoriert, mit Schildern und bunten Reitern');
    pruefe(!/class="aktedeckel marmor pultkarte"[^>]*mappeOeffnen\('p-pv'\)/.test(h), 'normale Akte ohne Marmor');
    pruefe(/\(e\.pult \? '<i class="pmarke" aria-hidden="true"><\/i>' : ''\) \+ esc\(e\.name\)/.test(SKRIPT), 'Register: kleines Pultordner-Zeichen vor dem Namen');
    pruefe(/<title>Mappen 0\.84\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.84\.0'/.test(SKRIPT), 'Fassung 0.84.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n108. Mappe in einen Pultordner einordnen; Links im Fach (0.85.0)');
  {
    /* Fehlerarten: beim Einordnen gehen Notizen, Dokumente, Deckblatt-Text oder Links verloren, Aufgaben wandern in
       den Pultordner (sollen sie nicht) oder verschwinden, Verweise zeigen ins Leere, Pläne/Pultordner lassen sich
       einordnen, ein Fach-Link schlägt das Fach nicht auf. */
    const b = bestand();
    b.mappen = (b.mappen || []).concat([{ id: 'mp-p-pv', art: 'projekt', projektId: 'p-pv', zielzustand: 'Anlage aufs Dach.', ablage: 'https://drive.google.com/drive/folders/abc',
      leitdoc: 'https://example.org/leit', geaendert: 1, ersteTitel: 'Erste',
      seiten: [{ id: 'sn-pv1', titel: 'Angebote', text: 'A', geaendert: 1 }], dokumente: [{ id: 'dok-pv', name: 'Vertrag.pdf', typ: 'sonstiges', link: 'https://example.org/v' }] }]);
    b.projekte.forEach(x => { if (x.id === 'p-pv') { x.flaeche = 'Notiz aus CLIE'; } });
    b.aufgaben = (b.aufgaben || []).concat([{ id: 'a-pv', titel: 'Zähler tauschen', projektId: 'p-pv', status: 'offen', verweise: [{ art: 'seite', id: 'sn-pv1' }], geaendert: 1 }]);
    const sb = mitBestand(b), S = sb.S;
    S.innerWidth = 1920; S.innerHeight = 1080;
    S.mappeNeuFenster('pult'); sb.el('fName').value = 'Haus'; S.mappeNeuOk();
    const q = S.liste('projekte').filter(x => x.name === 'Haus')[0];
    pruefe(S.istEinordbar('p-pv') && !S.istEinordbar(q.id) && !S.istEinordbar('mp-plan'), 'einordbar: Projektmappen, nicht Pultordner oder Pläne');
    S.mappeOeffnen('p-pv', 'deckblatt'); S.dbMenueUm('p-pv');
    pruefe(/einordnenFenster\('p-pv'\)/.test(inhalt(sb)), '⋯: „In Pultordner einordnen …“');
    S.einordnenFenster('p-pv');
    pruefe(new RegExp("einordnenFrage\\('p-pv','" + q.id + "'\\)").test(fenster(sb)), 'Auswahl der Pultordner');
    S.einordnenFrage('p-pv', q.id);
    pruefe(/\d offene Aufgaben? bleib(t|en)<\/b> in CLIE, aber ohne Mappe/.test(fenster(sb)) && /Ablage und Leit-Doc werden Links des Fachs/.test(fenster(sb)), 'Rückfrage: Aufgaben bleiben ohne Mappe, Links ziehen mit');
    const r = S.mappeInPult('p-pv', q.id);
    const qm = S.mappeLesen(S.finde('projekte', q.id));
    pruefe(r && r.art === 'fach' && r.name === 'PV, Speicher, Wallbox', 'neues Fach mit dem Namen der Mappe: ' + (r && r.name));
    pruefe(r.kurz === 'Anlage aufs Dach.' && r.ablage === 'https://drive.google.com/drive/folders/abc' && r.leitdoc === 'https://example.org/leit', 'Deckblatt → Kurzbeschreibung, Ablage und Leit-Doc → Links des Fachs');
    pruefe(qm.seiten.some(x => x.id === 'sn-pv1' && x.reiter === r.id) && qm.seiten.some(x => x.titel === 'Erste' && x.text === 'Notiz aus CLIE' && x.reiter === r.id), 'Notizen (auch die erste) im Fach');
    pruefe(qm.dokumente.some(d => d.id === 'dok-pv' && d.reiter === r.id), 'Dokument im Fach');
    const a = S.finde('aufgaben', 'a-pv');
    pruefe(a && !a.projektId && a.verweise[0].id === 'sn-pv1', 'Aufgabe bleibt, ohne Mappe — Verweis auf die Notiz gilt weiter');
    pruefe(!S.finde('projekte', 'p-pv') && !S.finde('mappen', 'mp-p-pv'), 'die Mappe ist aus dem Regal verschwunden');
    pruefe(S.mp.id === q.id && S.mp.reiter === r.id, 'der Pultordner ist beim neuen Fach aufgeschlagen');
    let h = inhalt(sb);
    pruefe(/fachLinkOeffnen\('rt-[^']+','ablage'\)">📁 Ablage ›/.test(h) && /fachLinkOeffnen\('rt-[^']+','leitdoc'\)">Leit-Doc ›/.test(h), 'Fach zeigt seine Links');
    pruefe(new RegExp("mappeLinkFenster\\('" + q.id + "','" + r.id + "'\\)").test(h), 'Fach hat einen eigenen Link (🔗)');
    /* Fach bearbeiten: Links */
    S.fachFenster(r.id);
    pruefe(/id="fFachAblage"[^>]*value="https:\/\/drive.google.com\/drive\/folders\/abc"/.test(fenster(sb)) && /id="fFachLeit"/.test(fenster(sb)), 'Fach bearbeiten: Ablage und Leit-Doc');
    sb.el('fFachName').value = r.name; sb.el('fFachStatus').value = ''; sb.el('fFachKurz').value = r.kurz; sb.el('fFachAblage').value = 'kein link'; sb.el('fFachLeit').value = '';
    S.fachOk(r.id);
    pruefe(S.rtFinde(S.mappeLesen(S.finde('projekte', q.id)), r.id).ablage === 'https://drive.google.com/drive/folders/abc', 'ungültiger Link wird abgewiesen');
    S.fensterZu();
    /* Fach-Link */
    const url = S.mappeLink(q.id, r.id);
    pruefe(S.fachAusLink(url) === r.id && S.mappeAusLink(url) === q.id, 'Fach-Link: …#mappe=<Pultordner>&fach=<Fach>');
    S.zumRegal(); S.location.hash = '#mappe=' + q.id + '&fach=' + r.id;
    pruefe(S.mappeLinkAufrufen() && S.mp.id === q.id && S.mp.reiter === r.id, 'Fach-Link schlägt das Fach auf');
    /* vom Pultordner aus holen */
    S.mappeOeffnen(q.id, 'deckblatt'); h = inhalt(sb);
    pruefe(new RegExp("einordnenHolenFenster\\('" + q.id + "'\\)").test(h), 'Deckel: „Mappe einordnen …“');
    S.einordnenHolenFenster(q.id);
    pruefe(/einordnenFrage\('p-alt'|einordnenFrage\('p-/.test(fenster(sb)) && !new RegExp("einordnenFrage\\('" + q.id).test(fenster(sb)), 'Auswahl der Mappen, ohne den Pultordner selbst');
    pruefe(/<title>Mappen 0\.85\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.85\.0'/.test(SKRIPT), 'Fassung 0.85.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n109. To-Do: in Kategorie und Alle nur die Außenfrist (0.86.0)');
  {
    /* Fehlerart: Ansichten ohne Planung zeigen das Planungsdatum (oder den nächsten Routinentag) statt der
       Außenfrist, sortieren nach Planung; Datum/Heute/Woche zeigen umgekehrt plötzlich die Frist */
    const sb = mitBestand(bestand()), S = sb.S;
    const h = S.isoDatum(), p = (n) => S.tagePlus(h, n);
    const neu = (id, t, o) => S.merken('aufgaben', Object.assign({ id: id, titel: t, status: 'offen', planung: 'backlog', frist: '', kontext: 'privat', geaendert: 1 }, o || {}));
    neu('mf1', 'Frist spät', { planung: p(1), frist: p(20) });
    neu('mf2', 'Frist früh', { planung: p(6), frist: p(3) });
    neu('mf3', 'Nur geplant', { planung: p(2) });
    const z = (id, nur) => S.todoZeileHtml(S.finde('aufgaben', id), true, '', '', nur);
    pruefe(/class="afrist" title="Außenfrist">⚑ /.test(z('mf1', true)) && !new RegExp(S.kurzDatum(p(1)).replace('.', '\\.')).test(z('mf1', true)), 'Frist-Modus: ⚑ Außenfrist, kein Planungsdatum');
    pruefe(!/<small/.test(z('mf3', true).replace(/<small class="tzeit">.*?<\/small>/, '')) || !/afrist/.test(z('mf3', true)), 'ohne Frist: rechts nichts');
    pruefe(new RegExp(S.kurzDatum(p(2)).replace('.', '\\.')).test(z('mf3', false)), 'Datum/Heute/Woche: weiter Planungsdatum');
    const l = S.todoSortieren([S.finde('aufgaben', 'mf3'), S.finde('aufgaben', 'mf1'), S.finde('aufgaben', 'mf2')], 'datum', true).map(a => a.id);
    pruefe(l.join() === 'mf2,mf1,mf3', 'sortiert nach Außenfrist, ohne Frist zuletzt: ' + l.join());
    pruefe(/todoSortieren\(l, show\.sort, true\)\.map\(function \(a\) \{ return todoZeileHtml\(a, true, '', '', true\); \}\)/.test(SKRIPT) && /todoSortieren\(nach\[k\], show\.sort === 'kat' \? 'datum' : show\.sort, true\)/.test(SKRIPT), 'Alle und Kategorie nutzen den Frist-Modus');
    pruefe(/<title>Mappen 0\.86\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.86\.0'/.test(SKRIPT), 'Fassung 0.86.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n110. Week Book aus Mappen öffnen (0.87.0)');
  {
    /* Fehlerart: der Knopf fehlt, schickt eine falsche Nachricht oder bleibt stehen, wenn der PDA weg ist */
    pruefe(/function pdaWeekBook\(\) \{ return pdaMelden\(\{ typ: 'oeffne', app: 'weekbook' \}\); \}/.test(SKRIPT), 'Knopf schickt „oeffne weekbook“ an CLIE');
    pruefe(/pdaZusatz\('pdaWbKnopf', 'pdaknopf', '▥ Week Book', pdaWeekBook\)/.test(SKRIPT), 'Knopf „Week Book“ neben dem PDA');
    pruefe((SKRIPT.match(/weg\(wb\)/g) || []).length === 2, 'ohne PDA verschwindet auch der Knopf');
    pruefe(/<title>Mappen 0\.87\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.87\.0'/.test(SKRIPT), 'Fassung 0.87.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n111. Helper statt Week Book (0.88.0, CLIE 0.190.0)');
  {
    /* Fehlerart: der Knopf schickt noch „weekbook“ (gibt es in CLIE nicht mehr) oder heißt noch Week Book */
    pruefe(/function pdaHelper\(\) \{ return pdaMelden\(\{ typ: 'oeffne', app: 'helper' \}\); \}/.test(SKRIPT) && !/app: 'weekbook'/.test(SKRIPT), 'Knopf schickt „oeffne helper“ an CLIE');
    pruefe(/pdaZusatz\('pdaWbKnopf', 'pdaknopf', '✓ Helper', pdaHelper\)/.test(SKRIPT) && !/Week Book im CLIE/.test(SKRIPT), 'Knopf „Helper“ neben dem PDA');
    pruefe(/<title>Mappen 0\.88\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.88\.0'/.test(SKRIPT), 'Fassung 0.88.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n112. CLIE meldet „abgeglichen“, während Mappen selbst abgleicht (0.89.0)');
  {
    /* Fehlerart: die Meldung des eingebetteten CLIE wird verworfen, weil Mappen gerade abgleicht —
       neue Memos aus CLIE fehlen dann im Notizblock bis zum nächsten Abgleich */
    const sb = mitBestand(bestand()), S = sb.S;
    const rahmen = { contentWindow: { postMessage() {} } };
    S.pdaRahmen = () => rahmen;
    let abgl = 0; const altA = S.abgleichen, altT = S.tokenGueltig;
    S.abgleichen = () => { abgl++; return Promise.resolve(true); }; S.tokenGueltig = () => true;
    S.sync.laeuft = true;
    S.pdaNachricht({ source: rahmen.contentWindow, data: { quelle: 'clie', typ: 'abgeglichen' } });
    pruefe(abgl === 1, 'Meldung bei laufendem Abgleich wird nicht verworfen');
    S.sync.laeuft = false;
    S.abgleichen = altA; S.tokenGueltig = altT;
    pruefe(/if \(sync\.laeuft && !n\) \{ abgleichPlanen\(\); return Promise\.resolve\(false\); \}/.test(SKRIPT), 'abgleichen() plant bei laufendem Abgleich einen zweiten Lauf');
    /* Ein Memo, wie CLIE es anlegt, steht im Notizblock (Filter Privat) */
    S.merken('gedanken', { id: 'clie-memo-1', titel: 'Aus CLIE', text: '', kontext: 'privat', ordnung: 10, geaendert: Date.now(), angelegt: S.isoDatum() });
    S.mp.filter = 'privat';
    pruefe(S.blockNotizen(false).some(g => g.id === 'clie-memo-1'), 'neues CLIE-Memo erscheint im Notizblock');
    pruefe(/<title>Mappen 0\.89\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.89\.0'/.test(SKRIPT), 'Fassung 0.89.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n113. CLIE im PDA folgt dem Filter von Mappen (0.90.0)');
  {
    /* Fehlerart: CLIE im PDA legt Aufgaben mit „▼ Alle“ als privat ohne Kategorie an — unter „Beruf“ oder einer
       Kategorie zeigt Mappen sie nicht; Mappen muss Privat/Beruf und die Kategorie an CLIE melden */
    const sb = mitBestand(bestand()), S = sb.S;
    const post = [];
    S.pdaRahmen = () => ({ contentWindow: { postMessage(m) { post.push(m); } } });
    S.filterSetzen('beruf');
    let m = post.filter(x => x.typ === 'filter').pop();
    pruefe(m && m.quelle === 'mappen' && m.filter === 'beruf' && m.kat === '', '„Beruf“ wird an CLIE gemeldet');
    S.filterSetzen('privat');
    m = post.filter(x => x.typ === 'filter').pop();
    pruefe(m && m.filter === 'privat', '„Privat“ wird an CLIE gemeldet');
    const kat = S.liste('kurs').filter(b => b && b.typ === 'bereich' && !b.aus && S.katPasstFilter(b.id))[0];
    if (kat) {
      S.katSetzen(kat.id);
      m = post.filter(x => x.typ === 'filter').pop();
      pruefe(m && m.kat === kat.id, 'gewählte Kategorie wird an CLIE gemeldet');
      S.katSetzen('');
    }
    post.length = 0;
    const rahmen = S.pdaRahmen();
    S.pdaRahmen = () => rahmen;
    S.pdaNachricht({ source: rahmen.contentWindow, data: { quelle: 'clie', typ: 'bereit' } });
    pruefe(post.some(x => x.typ === 'filter' && x.filter === 'privat'), 'meldet CLIE „bereit“, bekommt es den Filter');
    /* Eine Aufgabe, wie CLIE sie unter ▼ Arbeit anlegt, steht unter „Beruf“ */
    S.mp.filter = 'beruf';
    pruefe(S.aufgabePasst({ id: 'x1', titel: 'B', kontext: 'beruflich', bereich: 'kb-arbeit' }), 'CLIE-Aufgabe mit Kategorie Arbeit passt zu „Beruf“');
    S.mp.filter = 'privat';
    pruefe(/<title>Mappen 0\.90\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.90\.0'/.test(SKRIPT), 'Fassung 0.90.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n114. Textgröße des eingebetteten CLIE per transform statt zoom (0.91.0)');
  {
    /* Fehlerart: Safari am iPad zeigt CLIE riesig und überlappend, weil CSS-zoom im skalierten Rahmen falsch
       gerechnet wird; Mappen muss den Rahmen um 1/Faktor vergrößern und per transform verkleinern */
    const sb = mitBestand(bestand()), S = sb.S;
    const post = [];
    const ifr = { style: {}, contentWindow: { postMessage(m) { post.push(m); } } };
    const schirm = { style: {} };
    S.pdaRahmen = () => ifr;
    S.pdaElement = () => ({ querySelector: (q) => q === '.pdaschirm' ? schirm : ifr });
    S.mp.ipad = false; S.mp.pdaFaktor = 1;
    pruefe(S.pdaTextFaktor(0.62) === true, 'Faktor 0,62 wird übernommen');
    pruefe(schirm.style.width === '320px' && schirm.style.height === '480px', 'PDA: Schirm bleibt 320 × 480');
    pruefe(ifr.style.width === '516px' && ifr.style.height === '774px' && /scale\(0\.62/.test(ifr.style.transform), 'PDA: Rahmen 516 × 774, verkleinert auf 62 %');
    S.mp.ipad = true; S.pdaSchirmSetzen();
    pruefe(schirm.style.width === '540px' && ifr.style.width === '871px', 'iPad: Schirm 540, Rahmen 540/0,62');
    pruefe(S.pdaTextFaktor(0.62) === false && S.pdaTextFaktor(5) === false && S.pdaTextFaktor('x') === false, 'gleicher oder unsinniger Faktor ändert nichts');
    S.pdaNachricht({ source: ifr.contentWindow, data: { quelle: 'clie', typ: 'text', faktor: 0.5 } });
    pruefe(S.mp.pdaFaktor === 0.5 && ifr.style.width === '1080px', 'Meldung „text“ aus CLIE setzt den Faktor');
    post.length = 0;
    S.pdaNachricht({ source: ifr.contentWindow, data: { quelle: 'clie', typ: 'bereit' } });
    pruefe(post.some(x => x.typ === 'modus' && x.ipad === true), 'auf „bereit“ meldet Mappen den Modus (iPad/PDA)');
    pruefe(/pdaPlatzieren\(\);\s*pdaModusMelden\(\);/.test(SKRIPT), 'Umschalten iPad/PDA meldet den Modus');
    pruefe(/\.pda \.pdaschirm\{[^}]*overflow:hidden/.test(QUELLE) && /\.pda \.pdaschirm iframe\{[^}]*transform-origin:0 0/.test(QUELLE), 'Schirm schneidet ab, Rahmen skaliert von oben links');
    pruefe(/<title>Mappen 0\.91\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.91\.0'/.test(SKRIPT), 'Fassung 0.91.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n115. Knopf „▦ Woche“ öffnet den Wochenblick im CLIE (0.92.0)');
  {
    /* Fehlerart: Knopf fehlt, schickt die falsche App oder bleibt stehen, wenn der PDA weg ist */
    const sb = mitBestand(bestand()), S = sb.S;
    const post = [];
    S.pdaRahmen = () => ({ contentWindow: { postMessage(m) { post.push(m); } } });
    S.pdaWochenblick();
    pruefe(post.some(m => m.typ === 'oeffne' && m.app === 'wochenblick' && m.quelle === 'mappen'), 'Knopf schickt „oeffne wochenblick“ an CLIE');
    pruefe(/pdaZusatz\('pdaWblKnopf', 'pdaknopf', '▦ Woche', pdaWochenblick\)/.test(SKRIPT), 'Knopf „▦ Woche“ neben dem PDA');
    pruefe((SKRIPT.match(/weg\(wbl\)/g) || []).length === 2, 'Knopf verschwindet mit dem PDA');
    pruefe(/<title>Mappen 0\.92\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.92\.0'/.test(SKRIPT), 'Fassung 0.92.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n116. Routinen mit Enddatum (0.93.0, wie CLIE 0.210.0)');
  {
    /* Fehlerart: Routine läuft über ihr Enddatum hinaus, Feld fehlt, Enddatum vor Start angenommen */
    const sb = mitBestand(bestand()), S = sb.S;
    const a = { id: 'rbm', titel: 'Kur', wiederholung: { takt: 'woche', intervall: 1, tage: [1, 2, 3, 4, 5], tag: 1 }, ab: '2027-01-04', bis: '2027-01-15', status: 'offen' };
    pruefe(S.aufgabeFaelligAn(a, '2027-01-15') && !S.aufgabeFaelligAn(a, '2027-01-18'), 'fällig bis zum Enddatum, danach nicht');
    pruefe(/id="rtBis"/.test(SKRIPT) && /w\('rtBis'\)/.test(SKRIPT), 'Routinen-Fenster hat das Feld „Bis“');
    pruefe(/f\.bis && f\.ab && f\.bis < f\.ab/.test(SKRIPT) && /if \(f\.bis\) \{ a\.bis = f\.bis; \} else \{ delete a\.bis; \}/.test(SKRIPT), 'Enddatum vor Start abgelehnt, leer entfernt es');
    pruefe(/<title>Mappen 0\.93\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.93\.0'/.test(SKRIPT), 'Fassung 0.93.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n117. Routinen aussetzen — Zeiträume und Urlaub (0.94.0, wie CLIE 0.212.0)');
  {
    /* Fehlerart: Mappen zeigt eine Routine fällig, die CLIE im Urlaub/Zeitraum aussetzt */
    const sb = mitBestand(bestand()), S = sb.S;
    const a = { id: 'aum', titel: 'AzDO', wiederholung: { takt: 'woche', intervall: 1, tage: [1, 2, 3, 4, 5], tag: 1 }, status: 'offen', aussetzen: [{ von: '2027-01-11', bis: '2027-01-13' }] };
    pruefe(!S.aufgabeFaelligAn(a, '2027-01-12') && S.aufgabeFaelligAn(a, '2027-01-14'), 'Zeitraum: ausgesetzt, danach fällig');
    delete a.aussetzen;
    S.ROH.outlooktermine = [{ id: 'u', titel: 'Urlaub Familie', datum: '2027-01-18', bisDatum: '2027-01-19', ganztags: true }];
    S.ROH.tagesarten = [{ id: 'ta-2027-01-21', art: 'urlaub' }, { id: 'ta-2027-01-19', art: 'arbeit' }];
    pruefe(S.aufgabeFaelligAn(a, '2027-01-18'), 'ohne Häkchen im Urlaub fällig');
    a.urlaubAus = true;
    pruefe(!S.aufgabeFaelligAn(a, '2027-01-18') && !S.aufgabeFaelligAn(a, '2027-01-21'), 'mit Häkchen: Outlook-Urlaub und von Hand gesetzter Urlaub ausgesetzt');
    pruefe(S.aufgabeFaelligAn(a, '2027-01-19') && S.aufgabeFaelligAn(a, '2027-01-20'), 'von Hand „Arbeit“ hat Vorrang; nach dem Urlaub wieder fällig');
    S.ROH.tagesarten.push({ id: 'ta-woerter', woerter: 'Messe' });
    pruefe(S.aufgabeFaelligAn(a, '2027-01-18'), 'eigene Urlaubswörter aus CLIE gelten');
    pruefe(/im Urlaub aussetzen/.test(SKRIPT) && /routineAussetzenDazu\(\)/.test(SKRIPT) && /z\.bis >= heuteA/.test(SKRIPT), 'Fenster mit Häkchen und Zeiträumen, Abgelaufenes fällt beim Speichern weg');
    pruefe(/<title>Mappen 0\.94\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.94\.0'/.test(SKRIPT), 'Fassung 0.94.0 im Titel und in APP_VERSION');
  }

  /* ============================================================ */
  console.log('\n118. Eingetippter Aussetz-Zeitraum geht beim OK nicht verloren (0.95.0)');
  {
    /* Fehlerart: von/bis eingetippt ohne „＋ Zeitraum“ — beim OK verworfen */
    pruefe(/an Urlaubstagen aussetzen/.test(SKRIPT) && /routineAussetzenDazu\(\)/.test(SKRIPT) && /z\.bis >= heuteA/.test(SKRIPT), 'Fenster mit Häkchen und Zeiträumen, Abgelaufenes fällt beim Speichern weg');
    const blk = SKRIPT.split('function routineUebernehmen')[1].split('\nfunction ')[0];
    pruefe(/getElementById\('rtAusVon'\)/.test(blk) && /f\.aussetzen\.push\(\{ von: av, bis: ab2 \}\)/.test(blk), 'OK übernimmt den eingetippten Zeitraum');
    pruefe(/ab2 < av/.test(blk), 'Ende vor Anfang abgelehnt');
    pruefe(/<title>Mappen 0\.95\.0<\/title>/.test(QUELLE) && /var APP_VERSION = '0\.95\.0'/.test(SKRIPT), 'Fassung 0.95.0 im Titel und in APP_VERSION');
  }

  console.log('\nERGEBNIS: ' + anzOk + ' ok, ' + anzFail + ' fehlgeschlagen, ' + anzWarn + ' Warnungen' + (anzAbgeloest ? ', ' + anzAbgeloest + ' abgelöst (Today/To-Do seit 0.61.0 im PDA; Meilensteine, Aufgaben-Reiter, Ende, Zeitstrahl seit 0.62.0; Gewohnheiten der Lebensweise seit 0.64.0; „Worum es geht“ seit 0.70.0 im Deckblatt; Deckblatt nur Titel und Notiz seit 0.71.0)' : ''));
  process.exit(anzFail ? 1 : 0);
})();
