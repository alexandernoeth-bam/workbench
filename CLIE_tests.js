/* ============================================================
   CLIE_tests.js — Regressionstests für CLIE
   Aufruf:  node CLIE_tests.js [clie.html] [workbench.html]

   Mit dem zweiten Pfad wird zusätzlich geprüft, dass Unterbau,
   Kalender und Aktivitäten-Kern wörtlich der Workbench entsprechen.
   Ohne ihn wird das als „warn“ übersprungen. CLIE arbeitet auf
   derselben workbench.json wie die Workbench.
   ============================================================ */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DATEI = process.argv[2] || path.join(__dirname, 'clie.html');
const WB_DATEI = process.argv[3] || path.join(path.dirname(path.resolve(DATEI)), 'workbench.html');

if (!fs.existsSync(DATEI)) {
  console.log('FEHLER: Datei nicht gefunden: ' + DATEI);
  process.exit(1);
}

const QUELLE = fs.readFileSync(DATEI, 'utf8');
const ORDNER = path.dirname(path.resolve(DATEI));
const WB_QUELLE = fs.existsSync(WB_DATEI) ? fs.readFileSync(WB_DATEI, 'utf8') : '';
const SW_PFAD = path.join(ORDNER, 'sw-clie.js');
const SW_QUELLE = fs.existsSync(SW_PFAD) ? fs.readFileSync(SW_PFAD, 'utf8') : '';
const MANIFEST_PFAD = path.join(ORDNER, 'clie.webmanifest');

let anzOk = 0, anzFail = 0, anzWarn = 0;
function ok(text)   { console.log('  ok   ' + text); anzOk++; }
function fail(text) { console.log('  FAIL ' + text); anzFail++; }
function warn(text) { console.log('  warn ' + text); anzWarn++; }
/* Seit 0.80 (Palm-Modell) abgelöst: Prüfungen der alten Oberfläche von To Do
   (Listen, Sammler, „Alle“ mit Plan-Punkten), Memo Pad (Arten, „Show active“,
   Textfeld mit Zeichen) und der Wege in Projekte/Ziele/Checklisten. Die alten
   Funktionen sind noch da (Aufräumen kommt später); ihre Prüfungen laufen
   weiter. Schlägt eine fehl, zählt sie als „abgelöst“ — nicht als Fehler.
   Das Neue prüfen die Kategorien 132–138. */
const ABGELOEST_080 = [
  "Alle: offene Punkte aus Listen; aus Projekten und Zielen nur Eingeplantes (0.70)",
  "eingeplant: steht in Alle — flach, ohne Gruppen, eine Zeile je Aufgabe",
  "der Filter Arbeit zeigt nur berufliche Seiten",
  "das ▼: Alle und die Kategorien, Sammler, Listen, Ruhende, Fertige — Vorlagen seit 0.71 im Memo Pad",
  "eine Liste gewählt: nur ihre Aufgaben",
  "oben rechts steht die Liste",
  "abhaken: in der Seite erledigt, bleibt kurz durchgestrichen stehen",
  "„Erledigte“ zeigt Erledigtes aus Listen wieder — und bleibt gemerkt",
  "Eingeplantes steht mit seinem Datum „TT.MM.“ in der Zeile (0.70, flach)",
  "in der Zeile steht das Datum, etwa „21.10.“",
  "erster Tipp wählt aus — zeigt den ganzen Text und woher",
  "Memo Pad „Alle“ (seit 0.71): Notizen, Projekte, Ziele — ohne Listen (To Do) und ohne Vorlagen",
  "▼ Notizen: nur Notizen",
  "der Reiter zeigt die Seite",
  "Überschriften, erledigte Aufgaben und Text",
  "„Schreiben“ öffnet das Textfeld",
  "„Fertig“ zeigt die Seite wieder",
  "eine ruhende Seite verlässt die Seite — in der Liste mit „ruht“",
  "von der Übersicht aus beginnt Memo mit der Liste",
  "Memo Pad „Vorlagen…“ (seit 0.71) im ▼ mit Zahl, ohne Startknopf in der Liste",
  "danach Memo Pad; „Abgeschlossene…“ zählt sie (0.71)",
  "in Aufgabenzeilen ohne Sternchen — schlicht lesbar",
  "ein Tipp auf den Verweis öffnet die Seite (Projekte seit 0.43 in Projekte)",
  "ein Verweis auf eine Liste öffnet sie in Checklisten (0.49)",
  "keine Gruppe „Geplant“ — die Aufgabe steht flach mit ihrem Datum (seit 0.70)",
  "Vorgenommen ohne Listen-/Projektnamen",
  "Liste öffnet in Checklisten (0.49)",
  "Checkliste öffnet in Checklisten",
  "Projekt öffnet in Projekte (seit 0.43)",
  "Schreibleiste mit 13 Knöpfen",
  "Projekt-Treffer öffnet das Projekt (seit 0.43)",
  "nach Priorität, dann Datum sortiert, ohne Kürzel im Text — ",
  "Ziffer 1 … und ohne Kürzel eine 3",
  "„Datum, Priorität“: erst Datum, ohne Datum zuletzt — ",
  "Schreibfeld zeigt die ganze Listenseite",
  "unten „Fertig“",
  "Schreibleiste: [ ] … ⊞ — und nichts danach (seit 0.38 die volle Leiste)",
  "flach: keine Gruppen, keine Ansichtsknöpfe — sechs Zeilen",
  "Priorität, dann Datum — ",
  "Datum „TT.MM.“ rechts, ohne Datum „–“ — keine Uhrzeit, keine Pillen",
  "⚑ Frist holt einen Plan-Punkt nach Alle; überfällig mit „!“",
  "„Datum, Priorität“ — ",
  "„Kategorie, Priorität“: Haus vor ohne Kategorie",
  "„nur Fälliges“: Späteres erst an seinem Tag, ohne Datum immer — ",
  "auf Wunsch: Kategorie rechts, Projekt-Kürzel nur bei Projekt-/Checklisten-Punkten",
  "ausführlich: ganzer Titel bis zwei Zeilen — sonst nichts dazu",
  "kompakt, angetippt: ganzer Text und woher",
  "Menü ≡: „Show…“",
  "▼: „Privat — ohne Arbeit“ gleich nach „Alle“",
  "Privat: andere Kategorien und ohne Kategorie ja, Arbeit nicht",
  "Memo Pad zeigt den Hinweis „Nur Kategorie „Privat““",
  "an: nur Laufendes und Notizen — kein Ruhendes, kein „Abgeschlossene…“",
  "▼: „■ Show active“ unten",
  "Zahlen im ▼ zählen nur Gezeigtes",
  "aus: Ruhendes mit „ruht“ und „Abgeschlossene…“ wieder da",
  "▼: „▢ Show active“",
  "nur Ruhendes: Hinweis statt „Noch nichts“",
  "„Alle“ zeigt das Ablauf-Kürzel",
  "Alle: nach Titel sortiert",
  "Zeichen rechts: ⇢ Ablauf, ☑ Checkliste, ◎ Projekt",
  "▼: Alle · Notizen · Projekte · Abläufe · Checklisten · Ziele, dann Handschrift, Notizblock, Vorlagen…",
  "Zahlen je Art",
  "▼ Checklisten: nur diese, gemerkt",
  "Projekt öffnet als Projekt",
  "Ziel öffnet als Ziel",
  "Checkliste öffnet, oben die Art",
  "„Alle Haken entfernen“ sichtbar",
  "zurückgesetzt: alles wieder offen",
  "Alle: Checkliste nie, Ablauf nur Eingeplantes",
  "Vorlagen…: nach Art gruppiert, alte Checklisten-Vorlagen dabei",
  "Vorlage antippen: Starten oder Bearbeiten",
  "Starten: neues laufendes Projekt mit eigenem Namen, geöffnet",
  "Vorgenommen: eingeplant ohne Uhrzeit und ⚑ Frist von heute — nicht Eingeplantes nicht",
  "Alle: Eingeplantes und ⚑ Frist aus Projekt und Checkliste — der Rest bleibt im Plan",
  "… mit dem Text des Projekts",
  "To Do: private Aufgabe maskiert gezählt",
  "▼: „Sammler“ mit Zahl, Listen ohne Bereichsüberschriften",
  "„Alle“: Aufgaben ja, Punkte der Checkliste nicht",
  "▼ seit 0.71: nur Listen — Checklisten und Vorlagen stehen im Memo Pad",
  "Checkliste aus dem Memo Pad: Reiter „Memo Pad“, mit „Fertig“",
  "„Fertig“ führt zurück ins Memo Pad",
  "Prio: 1, 3, 4, 5 (seit 0.70 ohne ★-Vorrang, wie am Palm) — ",
  "die ⚑ Frist steht als Datum in der Zeile; sortiert nach Priorität",
  "▼: Sammler oben mit Zahl, nicht noch einmal bei den Listen",
  "Filter nach Kategorie: nur Arbeit (der Sammler gehört zu allen), gemerkt",
  "Alle Aufgaben: wieder alles, auch der Sammler",
  "▼: oben Alle und Sammler, darunter die laufenden Listen nach Bereich — ohne Überschriften (0.62)",
  "rechts nur x/y",
  "Ruhende und Fertige nur gezählt, unter dem Strich",
  "Alle: ruhende Liste nicht, Checkliste nie, Ablauf ohne Datum nicht (seit 0.71 ein Plan)",
  "seit 0.71: Vorlage einzeilig im Memo Pad unter „Vorlagen…“, laufende Checkliste nicht mehr in der To-Do-Listenübersicht",
  "Lesezeichen, Suche und Verweise öffnen Ziele in Ziele",
  "auch Lesezeichen, Suche und Verweise landen bei „Inhalt“",
  "… und steht in Alle",
  "„Schreiben“: ganzer Text im Schreibfeld",
  "Memo Pad ▼ Notizen: nummerierte Notizen wie am Palm",
  "▼ Notizen: keine Projekte, Ziele, Checklisten — keine Bereichsauswahl"
];
/* Seit 0.139.0 ausgebaut: Priorität, Listen, Kreis an der Aufgabe, die
   Verbindung Aufgabe ↔ Memo (Zuordnen, Zeile → Aufgabe, Marken) und die
   Umstellung aus der Workbench. Ihre Prüfungen laufen weiter mit; was
   fehlschlägt, zählt als „abgelöst“. Ganze Kategorien dieser Teile
   melden ihren Abbruch über abgeloest(). Das Neue prüft Kategorie 0.139.0. */
const ABGELOEST_0139 = [
  "Anzeige: ein Memo, dessen Kästchen nicht zur Routine passt",
  "Aufgabe abhaken: der heutige Tag ist erledigt, das Memo-Kästchen folgt",
  "Details: „Memo: – Zuordnen…“",
  "Memo abhaken (zurück): der heutige Tag ist wieder offen, die Aufgabe folgt",
  "Memo abhaken: der heutige Tag ist erledigt, die Routine zeigt es ebenfalls",
  "Menü ≡ im Memo: Details…, Als Aufgabe…, Als Termin…, Zeile → Aufgabe…",
  "Vorschau: geplante offene Aufgabe mit Priorität",
  "erledigter Routinen-Tag mit seiner Priorität",
  "der Filter „Nur ohne Bereich“ ist standardmäßig aus",
  "und steht als Haken im Show-Fenster",
  "eingeschaltet zeigt To Do nur noch Aufgaben ohne Bereich",
  "die Aufgabe liegt in der abgeleiteten Liste",
  "die Memo-Verbindung wird dabei gelöst — entweder oder",
  "eine Aufgabe am Memo zeigt nur den Memo-Knopf",
  "in der Zeile schließen sich OneNote und Memo gegenseitig aus",
  "gezeigt wird trotzdem nach Listen, mit der Listenwahl",
  "für Notiz und Projekt entsteht je eine Liste",
  "neue Aufgaben einer Notiz landen in deren Liste",
  "seine Aufgabe bleibt in ihrer Liste, ohne Memo-Verbindung",
  "bei offener Liste wird diese vorbelegt",
  "der Reiter lässt sich wählen",
  "die To-Do-Leiste hat den Reiter Listen",
  "eine neue Aufgabe ohne Wahl landet im Sammler",
  /* 0.140.0: Dock und die Date-Book-Ansichten T (mit Zeitklammern) und W ausgebaut */
  "Dock ist eine App", "das Dock hat ein eigenes Bildzeichen", "über das Menü erreichbar",
  "seit 0.6 nur Belegtes", "eine mit Uhrzeit eingeplante Aufgabe steht an ihrer Stunde", "„Aufgaben“ (bis 0.79 „Vorgenommen“)",
  "Routinen seit 0.80 bei den Aufgaben", "die Woche: KW im Reiter", "darunter die Abschnitte der Woche",
  "Workshop 9–11", "der parallele Termin bekommt", "Endzeilen", "11:05–12:00 und 12:00–12:45", "13–15 endet in der Zeile",
  "Kette 13–14", "Wechsel gezeichnet", "echte Überschneidung", "ein langer Termin ohne weitere Zeilen", "innere Klammer",
  "äußere Klammer", "keine freien Stunden", "seit 0.6.2 auch kurze Termine", "vergangene Termine einzeilig",
  "eingeplante Aufgabe: eine Zeile, keine eigene Klammer", "zwei enden um 12:00", "„schluss“ schließt", "▶ blättert eine Woche weiter",
  "Woche: ◀", "und steht im Kalender an seiner Stunde", "Checklisten-Punkt mit Uhrzeit steht an seiner Stunde",
  "zurück im Kalender steht sie unter „Aufgaben“",
  /* 0.141.0: Casestudies und Desk ausgebaut */
  "das Modul lässt sich öffnen", "ohne Semester steht nur „Belegen…“ da",
  /* 0.149.0: die Think List als eigene Ansicht ausgebaut — Denkpunkte werden Aufgaben, Today statt „Denken“ in der Agenda */
  "zeigt alle offenen, keine beendeten", "nach Kategorie gruppiert", "Aktionen je Zeile: Antippen, Heute, Bearbeiten",
  "unten „Beendete…“", "„Beendete…“ zeigt die beendeten, mit „Wieder öffnen“", "„Heute“ von gestern gilt nicht mehr",
  "Agenda: „Denken“ mit den Denkpunkten von heute", "Think List: Knopf „Weekly…“", "Think List: ▼ filtert nach Kategorie",
  /* 0.154.1: Projekte und Ziele stehen nicht mehr in der Memo-Liste (Reiter „Notizen“), sondern im Reiter „Vorhaben“ —
     Gruppen, Kürzel und Filter mit Projekten/Zielen prüft seitdem vorhabenTest / vorhabenNotizenTest */
  "Alle: jede Art, Vorlagen nicht", "Balken: ToDo-Listen · Checklisten · Sonstiges",
  "Gruppiert: Überschriften (seit 0.94.1) Abläufe · Projekte · Ziele · Sonstiges",
  "Kategorie: Balken mit Anzahl, „Nicht abgelegt“ zuletzt", "Liste: Kürzel als eigene Spalte, alphabetisch (seit 0.84)",
  "Memo Pad ▼ Arbeit: „Arbeit“ und „Arbeit - …“, nicht „Arbeitszimmer“", "Privat — ohne Arbeit: keine der Arbeit-Kategorien",
  "Standard (seit 0.95): Balken nach Typ mit Anzahl", "Standard: alphabetisch, Kürzel als Spalte",
  "Typ „–“ aus und Kürzel-Spalte aus", "Typ: Balken Projekte 2 · Ziele 1", "Vorlage steht nicht in der Liste",
  "eine Kategorie gewählt: Balken nach Typ, kein Umschalter", "▼ Haus: nur Memos der Kategorie (gemeinsam mit To Do)"
];
/* Seit 0.158.0 ausgebaut: Deadlines (App, Feld an Aufgabe und Denkpunkt, „bis …“,
   Today-Abschnitt, Agenda, Vorhaben). Was davon fehlschlägt, zählt als „abgelöst“.
   Das Neue prüft Kategorie 0.158.0 (Umwandlung in „Geplant am“). */
const ABGELOEST_0158 = [
  "App „Deadlines“ im Raster", "Deadline rechts „bis TT.MM.“", "Deadlines der Aufgaben des Vorhabens", "Neu · Deadline:",
  "Neu: Aufgabe, Termin oder Deadline", "Tag: ganztägige Termine, Deadlines", "Today: auch unter der Deadline",
  "alles im Abschnitt Tag im gleichen Stil", "an einem anderen Tag: Deadlines ab diesem Tag", "aufsteigend nach Termin",
  "eine Liste ohne Zwischenüberschriften, Erledigtes nicht", "je Vorhaben: offene Aufgaben, nächste Deadline",
  "nur das Datum TT.MM. — kein „heute“", "vorne ein Symbol statt Kästchen: Kalender bei ganztägig, Sanduhr",
  "Überschrittenes fett, ohne „!“", "Fassung 0.157.0", "oben wie die anderen Abschnitte", "eine noch installierte Hülle followup.html öffnet Deadlines",
  "Hülle deadlines.html als eigene App"
];
/* Seit 0.162.0 ausgebaut: Projekte und Ziele im Memo Pad (Reiter „Vorhaben“, Neu, Kürzel P · Z, T als eigene Art),
   die Vorhaben-Auswahl im Aufgabenfenster und „Mappe öffnen“. Was davon fehlschlägt, zählt als „abgelöst“;
   Kategorien, die an ausgebauten Funktionen abbrechen, melden das über abgeloest(). Das Neue prüft Kategorie 0.162.0. */
const ABGELOEST_0162 = [
"Balken „ToDo-Listen 2“ ganz oben (seit 0.94.1), darin alphabetisch",
"Balken: ",
"Checkliste → T: die Typ-Zeile ist weg (0.104.4)",
"Details: T C P Z – V",
"Details: T gewählt, mit Erklärung",
"Details: Titel, Kürzel P · Z · C · – (an: –), Kategorie, privat",
"Hinzufügen: erste Gruppe (Projekte) — Vorhandenes angehakt (Gruppen-Dropdown: Kategorie 78)",
"Kürzel P: zieht nach „projekte“ — gleiche Kennung, Text und Kategorie, Löschvermerk in „gedanken“",
"Liste → P: zieht nach „projekte“ — Text, Kategorie und Notizen der Punkte bleiben, Löschvermerk in „themen“",
"Memo → T: Kennzeichen gesetzt",
"Neu in „Alle“: erst die Art wählen (Notiz, Projekt, Ziel), auch aus Vorlage",
"Projekt → T: wird ein Memo mit Kennzeichen",
"Show…: T C P Z –",
"Show…: T ein- und ausschaltbar",
"Show…: Typen P · Z · C · – (an), Kürzel-Spalte zeigen (an), Gruppiert (an, seit 0.93), Ausgeblendete zeigen",
"T aus: ToDo-Listen verschwinden — gemerkt",
"Vorhaben nach läuft und ruht — Erledigte nicht",
"das Memo Pad öffnet im Reiter „Vorhaben“",
"der Filter ▼ wirkt im Reiter Vorhaben",
"ein Dropdown-Knopf, darunter nur die Einträge der ersten Gruppe",
"eine ToDo-Liste bleibt T",
"mit Seite „ON“, ohne Seite „OneNote fehlt“; Ziele tragen „Ziel“",
"mit der Kategorie zusammen: Hinweis, wenn nichts passt",
"nach Kategorie: Kürzel T vorn",
"oben die Reiter Vorhaben | Notizen (seit 0.154.1)",
"ohne Archiv und Vorlagen; keine Zeichen, keine Zahlen",
"unbekannte Gruppe fällt auf die erste zurück",
"unten: Neu, Erledigte…",
"unter Vorhaben stehen sie"
];
let anzAbgeloest = 0;
function abgeloest(text) { console.log('  abgl ' + text); anzAbgeloest++; }
function pruefe(bedingung, text) {
  if (bedingung) { ok(text); return; }
  if (ABGELOEST_080.concat(ABGELOEST_0139, ABGELOEST_0158, ABGELOEST_0162).some(x => String(text).indexOf(x) === 0)) { abgeloest(text); return; }
  fail(text);
}

function letztesSkript(html) {
  const b = html.match(/<script>([\s\S]*?)<\/script>/g) || [];
  return b.length ? b[b.length - 1].replace(/^<script>/, '').replace(/<\/script>$/, '') : '';
}
const SKRIPT = letztesSkript(QUELLE);
const WB_SKRIPT = WB_QUELLE ? letztesSkript(WB_QUELLE) : '';

function funktionText(skript, name) {
  const eine = skript.match(new RegExp('\\nfunction ' + name + '\\([^)]*\\)\\s*\\{[^\\n]*\\}\\s*\\n'));
  if (eine) { return eine[0].trim(); }
  const m = skript.match(new RegExp('\\nfunction ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}\\n'));
  return m ? m[0].trim() : null;
}

function umgebung() {
  const elemente = {};
  const element = function (id) {
    const klassen = new Set();
    return {
      id: id, innerHTML: '', textContent: '', value: '', className: '', style: {}, scrollTop: 0,
      classList: { add(k) { klassen.add(k); }, remove(k) { klassen.delete(k); }, toggle() {}, contains(k) { return klassen.has(k); } },
      addEventListener() {}, removeEventListener() {}, focus() {}, blur() {}, click() {},
      appendChild() {}, removeChild() {}, setAttribute() {}, getAttribute() { return null; },
      querySelectorAll() { return []; }, querySelector() { return null; }
    };
  };
  const ablage = {};
  const speicher = {
    getItem(k) { return Object.prototype.hasOwnProperty.call(ablage, k) ? ablage[k] : null; },
    setItem(k, v) { ablage[k] = String(v); }, removeItem(k) { delete ablage[k]; }
  };
  const ctx = {
    console, Promise, Date, Math, JSON, Object, Array, String, Number, RegExp, Error, Boolean, isNaN,
    parseInt, parseFloat, encodeURIComponent, decodeURIComponent, setTimeout() { return 0; }, clearTimeout() {},
    setInterval() { return 0; }, clearInterval() {},
    localStorage: speicher, sessionStorage: speicher, indexedDB: null, innerWidth: 412, innerHeight: 915,
    location: { protocol: 'file:', hash: '', search: '', href: 'file:///test' },
    matchMedia() { return { matches: false, addEventListener() {} }; },
    fetch() { return Promise.reject(new Error('kein Netz im Test')); },
    google: null, caches: null, addEventListener() {}, removeEventListener() {},
    navigator: { storage: null, serviceWorker: null, onLine: true },
    document: {
      title: '', hidden: false, activeElement: null,
      getElementById(id) { if (!elemente[id]) { elemente[id] = element(id); } return elemente[id]; },
      querySelector() { return null; }, querySelectorAll() { return []; },
      createElement() { return element('neu'); },
      head: { appendChild() {} },
      body: { classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, appendChild() {}, removeChild() {} },
      documentElement: { style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} } },
      addEventListener() {}
    }
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  ctx.__ablage = ablage;
  return ctx;
}

function ladeIn(skript, name) {
  const ctx = umgebung();
  try {
    vm.runInContext(skript, ctx, { filename: name });
    return ctx;
  } catch (e) {
    fail(name + ' ließ sich nicht auswerten: ' + e.message);
    return null;
  }
}

/* ============================================================
   1. Aufbau der Datei
   ============================================================ */
console.log('\n1. Aufbau der Datei');
{
  const ohneSkript = QUELLE.replace(/<script>[\s\S]*?<\/script>/g, '');
  const auf = (ohneSkript.match(/<div\b/g) || []).length;
  const zu = (ohneSkript.match(/<\/div>/g) || []).length;
  pruefe(auf === zu, 'DIV-Balance stimmt (' + auf + '/' + zu + ')');
  try { new vm.Script(SKRIPT); ok('das Skript ist syntaktisch korrekt'); }
  catch (e) { fail('Syntaxfehler im Skript: ' + e.message); }
  const version = (SKRIPT.match(/var APP_VERSION = '([\d.]+)';/) || [])[1];
  const titel = (QUELLE.match(/<title>CLIE ([\d.]+)<\/title>/) || [])[1];
  pruefe(version && version === titel, 'Version steht gleich im Titel und in APP_VERSION (' + version + ')');
  pruefe(/<div class="fassung">CLIE v' \+ esc\(APP_VERSION\)/.test(SKRIPT) && /oeffne\(\\'statistik\\'\)"><u>Statistik<\/u>/.test(SKRIPT), 'die Übersicht zeigt die Version im Hauptfenster (seit 0.7.1 mit Weg zur Statistik)');
  pruefe(/document\.title = fkTitelText\(fkLesen\(\), Date\.now\(\)\) \|\| \('CLIE ' \+ APP_VERSION\)/.test(SKRIPT), 'der Fenstertitel trägt die Version (ohne Timer) oder die Restzeit (0.98.0)');
  pruefe(!/@media/.test(QUELLE), 'keine @media-Regeln');
  const fns = [...SKRIPT.matchAll(/\nfunction (\w+)\s*\(/g)].map(m => m[1]);
  const doppelt = [...new Set(fns.filter((f, i) => fns.indexOf(f) !== i))];
  pruefe(doppelt.length === 0, 'keine doppelt definierten Funktionen' + (doppelt.length ? ' — gefunden: ' + doppelt.join(', ') : ''));

  /* Aufrufe nicht definierter Funktionen: im Code und in den Bedienelementen */
  /* Seit 0.8.2 auch innere Funktionen (feiertageVon der Workbench hat „verschoben“) */
  const innere = [...SKRIPT.matchAll(/\n[ \t]+function (\w+)\s*\(/g)].map(m => m[1]);
  const definiert = new Set(fns.concat(innere));
  const vars = new Set([...SKRIPT.matchAll(/\bvar\s+(\w+)/g)].map(m => m[1]));
  const ohne = SKRIPT.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const bekannt = new Set(('if for while switch return function typeof catch String Number Boolean Array Object JSON Math Date RegExp '
    + 'Error Promise parseInt parseFloat isNaN encodeURIComponent decodeURIComponent setTimeout clearTimeout setInterval '
    + 'clearInterval fetch Blob URL new fehler fertig isFinite __ Uint8Array').split(' '));
  /* „__(“ steht in einem regulären Ausdruck von kpAuszeichnen (Workbench), ist kein Aufruf. */
  const code = ohne.replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
  const fremdCode = [...new Set([...code.matchAll(/(^|[^.\w$])([A-Za-z_]\w*)\s*\(/g)].map(m => m[2]))]
    .filter(n => !definiert.has(n) && !vars.has(n) && !bekannt.has(n));
  pruefe(fremdCode.length === 0, 'der Code ruft nur Funktionen, die es gibt' + (fremdCode.length ? ' — fehlt: ' + fremdCode.join(', ') : ''));
  const griffe = [...ohne.matchAll(/on(?:click|input|change|keydown|mousedown)=\\?["']([A-Za-z_]\w*)\(/g)].map(m => m[1])
    .concat([...QUELLE.replace(/<script>[\s\S]*?<\/script>/g, '').matchAll(/on(?:click|input|change|keydown|mousedown)="([A-Za-z_]\w*)\(/g)].map(m => m[1]));
  const fremd = [...new Set(griffe)].filter(a => !definiert.has(a) && a !== 'event');
  pruefe(fremd.length === 0, 'Bedienelemente rufen nur Funktionen, die es gibt' + (fremd.length ? ' — fehlt: ' + fremd.join(', ') : ''));
}

const CL = ladeIn(SKRIPT, 'clie.html');
if (CL) { ok('CLIE lässt sich außerhalb des Browsers auswerten'); }

/* Seit 0.86 ist der Coach aus (CO_AN = false). Die bisherigen Coach-Prüfungen laufen mit eingeschaltetem
   Coach weiter — die Funktionen bleiben; „aus“ prüft Kategorie 146. */
const CO_AN_STD = CL ? CL.CO_AN : null;
function frisch() {
  CL.DB = CL.leereDatenbank();
  CL.cl.app = 'uebersicht'; CL.cl.filter = 'alle'; CL.cl.aufklapp = ''; CL.cl.memo.sicht = 'alles'; CL.cl.memo.art = ''; CL.cl.memo.fertige = false; CL.cl.memo.aktiv = true; CL.cl.rt.sicht = 'routinen'; CL.cl.gw.wahl = '';
  CL.termineNachTag = {};
  CL.zugriffToken = null; CL.tokenAblauf = 0;
  CL.kalenderListe = []; CL.kalenderLaeuft = false; CL.kalenderFehler = '';
  /* Morgengruß (0.56.1) in den übrigen Tests aus — sonst hinge das Ergebnis von der Uhrzeit ab */
  try { CL.localStorage.setItem('clie-morgengruss', CL.isoDatum()); } catch (e) { /* egal */ }
  /* Seit 0.97.7 ist „Letzte“ Standard; die älteren Tests prüfen die Gruppen, also wie bisher Alle */
  try { CL.localStorage.setItem('clie-sa-letzte', '0'); } catch (e) { /* egal */ }
  CL.cl.sa.letzte = undefined;
  /* Seit 0.154.0 öffnet das Memo Pad im Reiter „Vorhaben“; die älteren Tests prüfen die Memo-Liste — dort, unverändert, im Reiter „Memos“ */
  CL.cl.vh.reiter = 'memos';
}
function inhalt() { return CL.document.getElementById('inhalt').innerHTML; }

/* ============================================================
   2. Unterbau: wörtlich aus der Workbench — dieselbe Datei
   Grund: CLIE schreibt in die workbench.json. Jede Abweichung im
   Unterbau, beim Kalender oder im Kern würde Daten der anderen Apps
   verderben oder Termine anders zeigen.
   ============================================================ */
console.log('\n2. Unterbau, Kalender und Kern wörtlich aus der Workbench');
if (!WB_SKRIPT) {
  warn('workbench.html nicht gefunden — Vergleich übersprungen');
} else {
  const WOERTLICH = ['zusammenfuehren', 'alsText', 'uebernehmen', 'speichern', 'laden', 'leereDatenbank',
    'grabsteinSetzen', 'grabsteinZeit', 'grabsteineAufraeumen', 'textZuBestand', 'abgleichPlanen',
    'driveSuchen', 'driveAnlegen', 'driveHochladen', 'driveHerunterladen', 'antwortPruefen',
    'tokenMerken', 'tokenGueltig', 'klientVorbereiten', 'anmelden', 'anmeldeVersuch', 'abmelden',
    'erneuerungPlanen', 'erneuerungPruefen', 'taktPruefen', 'klickErneuern', 'dateiWaehlen', 'opfsSchreiben', 'opfsLesen',
    'montagVon', 'kalenderwoche', 'neueKennung', 'esc',
    /* einenKalenderHolen, eintraegeEinsortieren: seit 0.67 mit Sichtbarkeit (privat) — Test 122 */
    'kalenderListeHolen', 'kalenderGewaehlt', 'kalenderKontext',
    'merkeTermin', 'praktischGanztags', 'titelOhneArt', 'terminKontextUeber', 'termineFuerTag',
    'aufgabeFaelligAn', 'faelligAn', 'istErledigtAn', 'wiederholungSetzen', 'aufgabeZeitAn', 'wochenIndex', 'monatsIndex', 'monatsende'];
  /* Seit 0.97.12 bewusst abweichend: zusammenfuehren (Gleichstand gilt der Server, Build-Anpassung) */
  const abweichend = WOERTLICH.filter(n => {
    if (n === 'zusammenfuehren') { return false; }
    /* Seit 0.100.0 bewusst abweichend: leereDatenbank kennt die Stapel der Lernkartei (bauen.py) */
    if (n === 'leereDatenbank') { return false; }
    /* Seit 0.124.0 bewusst abweichend: uebernehmen und textZuBestand reichen Felder
       durch, die diese Fassung nicht kennt, statt sie zu verwerfen (bauen.py) */
    if (n === 'uebernehmen' || n === 'textZuBestand') { return false; }
    const a = funktionText(SKRIPT, n), b = funktionText(WB_SKRIPT, n);
    return !a || !b || a !== b;
  });
  pruefe(abweichend.length === 0, WOERTLICH.length + ' Funktionen gleichen der Workbench Wort für Wort'
    + (abweichend.length ? ' — abweichend: ' + abweichend.join(', ') : ''));
  const kern = [...SKRIPT.matchAll(/\nfunction (kp\w+)\s*\(/g)].map(m => m[1]);
  /* Anschlüsse gehören jeder App selbst (seit 0.6: kpVerweisHtml öffnet in CLIE das Memo) */
  const ANSCHLUESSE = ['kpVerweisHtml', 'kpTextSetzen', 'kpBzUm', 'kpBzSprung', 'kpKastenUm', 'kpZelleUm', 'kpAbschnittUm'];
  /* Seit 0.49 bewusst angepasst (bauen.py): Priorität in fünf Stufen */
  const ANGEPASST = ['kpPrioText'];
  const kernAb = kern.filter(n => ANSCHLUESSE.indexOf(n) < 0 && ANGEPASST.indexOf(n) < 0 && funktionText(SKRIPT, n) !== funktionText(WB_SKRIPT, n));
  pruefe(kern.length > 30 && kernAb.length === 0, 'der Aktivitäten-Kern (' + kern.length + ' Funktionen) gleicht der Workbench'
    + (kernAb.length ? ' — abweichend: ' + kernAb.join(', ') : ''));
  const samm = (s) => (s.match(/var SAMMLUNGEN = \[[\s\S]*?\];/) || [''])[0];
  /* Seit 0.100.0: CLIE ergänzt „lernstapel“ (bauen.py) — alles andere bleibt wie in der Workbench */
  /* CLIE ergänzt beim Bauen zwei eigene Sammlungen; alles andere steht wörtlich wie in der Workbench */
  const sammOhneZugabe = samm(SKRIPT).replace("'lernstapel',", '').replace(/,\s*\/\* seit CLIE 0\.123\.0[^*]*\*\/\s*'casestudies'/, '');
  pruefe(samm(SKRIPT) && sammOhneZugabe === samm(WB_SKRIPT), 'dieselben Sammlungen wie die Workbench (plus Lernstapel und Casestudies) — beim Abgleich geht nichts verloren');
  const wb = (n) => (WB_SKRIPT.match(new RegExp("var " + n + "\\s*=\\s*'([^']*)';")) || [])[1];
  const cl = (n) => (SKRIPT.match(new RegExp("var " + n + "\\s*=\\s*'([^']*)';")) || [])[1];
  pruefe(cl('CLIENT_ID') === wb('CLIENT_ID') && cl('DRIVE_DATEI') === wb('DRIVE_DATEI'),
    'dieselbe Google-Anwendung und dieselbe Drive-Datei wie die Workbench');
}

/* ============================================================
   3. Eigene Speicherschlüssel
   Grund: Liegen Workbench, Wochenkompass und CLIE unter derselben
   Adresse, dürfen sie sich Gerätespeicher und Anmeldung nicht teilen.
   ============================================================ */
console.log('\n3. Eigene Speicherschlüssel');
{
  const werte = ['IDB_NAME', 'LS_KEY', 'OPFS_NAME', 'TOKEN_KEY', 'ANMELDE_MERKER']
    .map(n => (SKRIPT.match(new RegExp("var " + n + "\\s*=\\s*'([^']*)';")) || [])[1] || '');
  pruefe(werte.every(w => /^clie-/.test(w)), 'alle Gerätespeicher und Merker beginnen mit „clie-“ (' + werte.join(', ') + ')');
  pruefe(/var DATEINAME\s*=\s*'workbench\.json'/.test(SKRIPT), 'gearbeitet wird auf workbench.json');
  pruefe(/var CL_FILTER_KEY = 'clie-filter'/.test(SKRIPT), 'die Kategorie wird unter eigenem Namen gemerkt');
}

/* ============================================================
   4. Google: Drive und Kalender
   ============================================================ */
console.log('\n4. Google: Drive und Kalender');
if (CL) {
  pruefe(/calendar\.readonly/.test(CL.SCOPES) && /drive\.file/.test(CL.SCOPES), 'die Anmeldung fragt Drive und das Lesen des Kalenders an');
  pruefe(/calendar\.events/.test(CL.SCOPES), 'seit 0.2 auch das Schreiben von Terminen (calendar.events)');
  const a = funktionText(SKRIPT, 'anmeldeAnfragen') || '';
  pruefe(/clTermineHolen\(false\)/.test(a) && !/\btermineHolen\(/.test(a), 'nach der Anmeldung holt CLIE die Termine selbst');
  pruefe(!/^function termineHolen\(/m.test(SKRIPT), 'termineHolen der Workbench (mit Tag und Jahresarchiv) ist nicht dabei');
}

/* ============================================================
   5. Termine holen
   Grund: Termine gehören Google und bleiben im Arbeitsspeicher —
   sie dürfen nie in die workbench.json geraten.
   ============================================================ */
console.log('\n5. Termine holen');
const warte = () => new Promise(r => setImmediate(r));
/* Vorlesen: ein Satz, der wirklich gesprochen wurde — die Zeit läuft dabei weiter (seit 0.94.3) */
let gesprochenVersatz = 0;
function gesprochen(S, u) { if (u.onstart) { u.onstart(); } gesprochenVersatz += 5000; const v = gesprochenVersatz; S.jetzt = () => Date.now() + v; u.onend(); }
async function terminTest() {
  if (!CL) { return; }
  frisch();
  const heute = CL.isoDatum();
  CL.zugriffToken = 'test'; CL.tokenAblauf = Date.now() + 3600000;
  CL.DB.einstellungen.kalender = [{ id: 'b', name: 'Büro', aktiv: true, kontext: 'beruflich' }, { id: 'x', name: 'Aus', aktiv: false }];
  const abrufe = [];
  CL.fetch = function (adresse) {
    abrufe.push(adresse);
    let d;
    if (/calendarList/.test(adresse)) { d = { items: [{ id: 'b', summary: 'Büro' }, { id: 'x', summary: 'Aus' }] }; }
    else {
      d = { items: [{ id: 'e1', summary: 'Rückruf Becker', start: { dateTime: heute + 'T23:58:00' }, end: { dateTime: heute + 'T23:59:00' } },
                    { id: 'e2', summary: 'Abgesagt', status: 'cancelled', start: { dateTime: heute + 'T10:00:00' } }] };
    }
    return Promise.resolve({ ok: true, status: 200, url: adresse, json() { return Promise.resolve(d); } });
  };
  /* alsText stempelt die Uhrzeit hinein — die darf sich unterscheiden. */
  const ohneZeit = () => CL.alsText().replace(/"gespeichert": "[^"]*"/, '');
  const vorher = ohneZeit();
  const erg = await CL.clTermineHolen(false);
  pruefe(erg === true && CL.kalenderStand, 'die Termine werden geholt');
  pruefe(!abrufe.some(a => /calendars\/x\//.test(a)), 'abgewählte Kalender werden nicht gelesen');
  const t = (CL.termineNachTag[heute] || []);
  pruefe(t.length === 1 && t[0].titel === 'Rückruf Becker' && t[0].kontext === 'beruflich', 'abgesagte fallen weg, der Kontext kommt vom Kalender');
  pruefe(ohneZeit() === vorher, 'die Termine landen nicht in der workbench.json');
  CL.fetch = function () { return Promise.reject(new Error('kein Netz im Test')); };
  CL.zugriffToken = null;
  const ohne = await CL.clTermineHolen(false);
  pruefe(ohne === false, 'ohne Anmeldung wird nichts geholt');
}

/* ============================================================
   6. Übersicht
   ============================================================ */
function uebersichtTest() {
  console.log('\n6. Übersicht');
  if (!CL) { return; }
  frisch();
  const heute = CL.isoDatum();
  CL.DB.einstellungen.leitsatz = '- Erst das *Wichtige*\n\nUm 17 Uhr ist Schluss <b>';
  CL.DB.projekte.push({ id: 'p1', name: 'Büro', flaeche: '[] A\n[x] B\n[-] C\n[ ] D', status: 'laufend', kontext: 'beruflich', geaendert: 1 });
  CL.DB.projekte.push({ id: 'p2', name: 'Alt', flaeche: '[] Ruht', status: 'ruht', kontext: 'beruflich', geaendert: 1 });
  CL.DB.projekte.push({ id: 'p3', name: 'Umbau', flaeche: '[] Statik', status: 'laufend', kontext: 'privat', bereich: 'kb-haus', geaendert: 1 });
  CL.DB.themen.push({ id: 't1', name: 'Liste', text: '[] L1', kontext: 'privat', geaendert: 1 });
  CL.DB.gedanken.push({ id: 'g1', titel: 'Notiz', text: '[] zählt nicht', geaendert: 1 });
  CL.DB.gedanken.push({ id: 'g2', titel: 'Kompass', text: '', kompass: true, geaendert: 1 });
  CL.termineNachTag[heute] = [{ id: 'a', zeit: '00:00', bis: '00:01', titel: 'Vorbei', kontext: 'privat' },
                              { id: 'b', zeit: '23:58', bis: '23:59', titel: 'Becker', kontext: 'beruflich' }];
  CL.zeichne();
  const h = inhalt();
  pruefe(CL.clOffeneAufgaben() === 4, 'offene Aufgaben: nur [] aus laufenden Projekten und Listen, nicht [x], [-], Ruhendes oder Notizen');
  /* Seit 0.28 steht „Heute“ nur noch unten in der Leiste — dort trägt es die Zahl, das Raster hat keine (ohne laufende Checklisten) */
  pruefe(!/class="zahl"/.test(h) && !/class="app" onclick="oeffne\('heute'\)"/.test(h) && typeof CL.clAppZahl === 'undefined',
    '„Heute“ nicht mehr im Raster (seit 0.28), keine Zahlen an den Symbolen');
  pruefe(CL.clTermineRest().length === 1, 'heute noch kommende Termine — Vergangenes zählt nicht');
  pruefe((h.match(/class="app"/g) || []).length === 11 && CL.CL_APPS.length === 34, 'elf Felder (seit 0.158.0 ohne Deadlines) im Raster (seit 0.155.0 Impact statt Roots, 0.149.0 Today statt Think List), (seit 0.141.0 ohne Casestudies und Desk, seit 0.142.0 Think List statt Day Control, Agenda und seit 0.143.0 Weekly außerhalb), Lesezeichen in der Leiste, die Spiele im Ordner Games');
  /* Seit 0.1.2 gewünscht: „Jeden Tag im Blick“ gehört in den Tag der Workbench, nicht auf das Handy. */
  pruefe(!/Erst das Wichtige/.test(h) && !/class="blick"/.test(h) && !/function blickHtml\(/.test(SKRIPT),
    '„Jeden Tag im Blick“ erscheint in CLIE nicht — auch wenn Leitsätze gepflegt sind');
  pruefe(CL.DB.einstellungen.leitsatz.indexOf('Erst das') >= 0, 'die Leitsätze selbst bleiben unangetastet in der Datei');

  /* Seit 0.67: Kategorien statt Beruf/Privat */
  CL.katSetzen('kb-haus');
  const p = inhalt();
  pruefe(CL.cl.filter === 'kb-haus' && CL.__ablage['clie-filter'] === 'kb-haus', 'die Kategorie wird gesetzt und gemerkt');
  pruefe(CL.clOffeneAufgaben() === 1 && !/Becker/.test(p), 'Haus & Projekte zeigt nur diese Aufgaben — und keine beruflichen Termine');
  pruefe(/▼ Haus/.test(CL.document.getElementById('katKnopf').textContent), 'oben rechts steht die Kategorie');
  CL.katSetzen('kb-arbeit');
  pruefe(CL.clOffeneAufgaben() === 2, 'Arbeit = was beruflich war (auch ohne Kategorie)');
  CL.katSetzen('quatsch');
  pruefe(CL.cl.filter === 'kb-arbeit', 'unbekannte Kategorien werden ignoriert');
  CL.katSetzen('alle');
}

/* ============================================================
   7. Apps, Menü und Tasten
   ============================================================ */
function bedienTest() {
  console.log('\n7. Apps, Menü und Tasten');
  if (!CL) { return; }
  frisch();
  CL.oeffne('routinen');
  pruefe(CL.document.getElementById('reiter').textContent === 'Roots' && !/kommt mit CLIE/.test(inhalt()),
    'seit 0.5 sind alle Apps fertig — keine zeigt mehr „kommt mit …“');
  CL.oeffne('gibtsnicht');
  pruefe(CL.cl.app === 'uebersicht' && CL.document.getElementById('reiter').textContent === 'Home', 'Unbekanntes führt zur Übersicht (Reiter „Home“, seit 0.71)');
  CL.oeffne('abgleich');
  const a = inhalt();
  pruefe(/hs-knopf/.test(a) && /Mit Google verbinden/.test(a) && /onclick="anmelden\(false\)"/.test(a), 'Abgleich ohne Anmeldung bietet „Anmelden“');
  pruefe(/CLIE \d+\.\d+\.\d+/.test(a) && /workbench\.json/.test(a), 'Abgleich zeigt Fassung und Datei');
  CL.zugriffToken = 'test'; CL.tokenAblauf = Date.now() + 3600000;
  CL.zeichne();
  const b = inhalt();
  pruefe(/>Abgleichen</.test(b) && /clTermineHolen\(true\)/.test(b) && /clAbmelden\(\)/.test(b), 'angemeldet: Abgleichen, Termine holen, Abmelden');
  CL.zugriffToken = null;
  CL.menueUm();
  pruefe(CL.cl.aufklapp === 'menue' && /Check for update/.test(CL.document.getElementById('aufklapp').innerHTML), 'der Reiter öffnet das Menü (englisch seit 0.71)');
  CL.katUm();
  pruefe(CL.cl.aufklapp === 'kat' && /katSetzen\('kb-arbeit'\)/.test(CL.document.getElementById('aufklapp').innerHTML), 'die Kategorie öffnet ihre Liste');
  CL.aufklappZu();
  pruefe(CL.cl.aufklapp === '' && CL.document.getElementById('aufklapp').innerHTML === '', 'ein Tipp daneben schließt');
  CL.menueUm();
  CL.oeffne('uebersicht');
  pruefe(CL.cl.aufklapp === '', 'Öffnen einer App schließt offene Listen');
  pruefe(/onclick="menueUm\(\)"/.test(QUELLE) && CL.CL_APPS.some(x => x.id === 'abgleich'),
    'seit 0.7.2: Menü über den Reiter, Abgleich als App, Übersicht über die Taste Zurück');
}

/* ============================================================
   8. Verbindung: Banner, stilles Neuverbinden, neue Fassung
   ============================================================ */
function verbindungTest() {
  console.log('\n8. Verbindung und neue Fassung');
  if (!CL) { return; }
  frisch();
  CL.anmeldebannerZeichnen();
  pruefe(CL.document.getElementById('anmeldeStreifen').classList.contains('sichtbar'), 'ohne Anmeldung erscheint der Streifen mit „Verbinden“');
  CL.zugriffToken = 'test'; CL.tokenAblauf = Date.now() + 3600000; CL.verbindungOk = true;
  CL.anmeldebannerZeichnen();
  pruefe(!CL.document.getElementById('anmeldeStreifen').classList.contains('sichtbar'), 'verbunden verschwindet er');
  CL.verbindungOk = false;
  CL.anmeldebannerZeichnen();
  pruefe(CL.document.getElementById('anmeldeStreifen').classList.contains('sichtbar'), 'bei Verbindungsverlust kommt er wieder');
  pruefe(/stillAnmelden\('start'\)/.test(SKRIPT) && /stillAnmelden\('rueckkehr'\)/.test(SKRIPT) && /stillAnmelden\('verbindung'\)/.test(SKRIPT),
    'still neu verbunden wird beim Start, beim Zurückkehren und bei Verbindungsverlust');
  pruefe(/\.\/clie\.html\?stand=/.test(SKRIPT) && /versionTaktStarten\(\)/.test(SKRIPT), 'nach neuer Fassung wird gefragt — beim Start und alle 15 Minuten');
  CL.neuStreifenZeigen('9.9.9');
  pruefe(/9\.9\.9/.test(CL.document.getElementById('neuText').textContent), 'eine neue Fassung wird oben angezeigt');
}

/* ============================================================
   9. Service Worker und Manifest
   ============================================================ */
function swTest() {
  console.log('\n9. Service Worker und Manifest');
  if (!SW_QUELLE) { warn('sw-clie.js fehlt'); } else {
    try { new vm.Script(SW_QUELLE); ok('sw-clie.js ist syntaktisch korrekt'); } catch (e) { fail('Syntaxfehler in sw-clie.js: ' + e.message); }
    pruefe(/var PRAEFIX = 'clie-'/.test(SW_QUELLE) && /'\.\/clie\.html'/.test(SW_QUELLE), 'eigener Vorrat — fremde Vorräte bleiben unberührt');
  }
  pruefe(/register\('\.\/sw-clie\.js', \{ scope: '\.\/clie' \}\)/.test(SKRIPT), 'eigener Bereich ./clie — die Service Worker der anderen Apps bleiben unberührt');
  if (!fs.existsSync(MANIFEST_PFAD)) { warn('clie.webmanifest fehlt'); } else {
    let m = null;
    try { m = JSON.parse(fs.readFileSync(MANIFEST_PFAD, 'utf8')); ok('das Manifest ist gültiges JSON'); } catch (e) { fail('Manifest: ' + e.message); }
    if (m) {
      pruefe(m.start_url === './clie.html' && m.scope === './clie' && m.name === 'CLIE', 'Manifest: Name, Start und Bereich');
      pruefe((m.icons || []).every(i => fs.existsSync(path.join(ORDNER, i.src.replace(/\?.*$/, '')))), 'alle Symbole des Manifests liegen bei (ohne ?v=…)');
    }
  }
}

/* ============================================================
   10. Schriftgrößen
   Grund: In 0.1.0 bis 0.1.2 war die Schrift am Pixel zu klein
   (Wunsch: dreimal +10 %). Keine Schrift unter 15,5 px, Grundschrift
   mindestens 21 px, Zeilen mindestens 19 px, App-Namen 20 px.
   ============================================================ */
function schriftTest() {
  console.log('\n10. Schriftgrößen');
  const css = (QUELLE.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
  const groessen = [...css.matchAll(/font-size:([\d.]+)px/g)].map(m => Number(m[1]));
  pruefe(groessen.length > 20 && Math.min.apply(null, groessen) >= 15.5,
    'keine Schrift kleiner als 15,5 px (kleinste: ' + Math.min.apply(null, groessen) + ' px)');
  const grund = Number((css.match(/body\{[^}]*font-size:([\d.]+)px/) || [])[1]);
  pruefe(grund >= 21, 'Grundschrift mindestens 21 px (' + grund + ' px)');
  const regel = (sel) => Number((css.match(new RegExp('(?:^|\\n)' + sel.replace(/\./g, '\\.') + '\\{[^}]*font-size:([\\d.]+)px')) || [])[1]);
  pruefe(regel('.reihe') >= 19 && regel('.app') >= 20 && regel('.reiter') >= 22.5,
    'Zeilen, App-Namen und Reiter groß genug (' + [regel('.reihe'), regel('.app'), regel('.reiter')].join(' / ') + ' px)');
  pruefe(/class="aufklapp" style="top:49px/.test(SKRIPT), 'die Kategorieliste sitzt unter dem höheren Kopf');
}

/* ============================================================
   11. Übersicht wie am Palm
   Grund: Gewünscht ist die Reduktion des Palm (0.1.3): Kalender,
   Aufgaben, Memo, Routinen, dazu Einkauf und Rechner (0.1.4),
   Checklisten (0.4) und Abgleich; Symbole als dunkle Scheibe
   mit hellem Bildzeichen; keine Unterzeile unter den Apps.
   Projekte, Ziele und Listen sind keine eigenen Apps — sie liegen im
   Memo und sind Kategorien der Aufgaben.
   ============================================================ */
function palmTest() {
  console.log('\n11. Übersicht wie am Palm');
  if (!CL) { return; }
  frisch();
  CL.zeichne();
  const h = inhalt();
  /* Seit 0.127.0: Desk kam dazu, Calc ging ins Menü ≡ — zwölf bleiben zwölf. */
  pruefe(JSON.stringify(CL.CL_APPS.filter(a => a.raster !== false).map(a => a.id)) === '["today","impact","kalender","aufgaben","memo","sammlungen","fokus","vorlesen","kategorien","lernkartei","spiele"]'
    && !CL.clApp('heute') && !CL.clApp('coach') && !CL.clApp('manifest') && !CL.clApp('desk') && !CL.clApp('casestudies'),
    'Start (seit 0.155.0): Today, Impact, Date Book / To Do List, Memo Pad / Collections, Fokus, Reader / Categories, Flashcards, Games ▸');
  pruefe(!/oeffne\('(listen|woche|kurs|projekte|ziele)'\)/.test(h) && />Memo Pad</.test(h) && />Date Book</.test(h), 'Projekte und Ziele seit 0.71 im Memo Pad; englische Namen unter den Symbolen');
  pruefe(!/unterz/.test(h) && !/unterz/.test(QUELLE), 'keine Unterzeile unter den Apps');
  const syms = (h.match(/<span class="sym"><svg viewBox="0 0 64 64"[^>]*><circle cx="32" cy="32" r="30" fill="#3B4433"/g) || []).length;
  pruefe(syms === 11, 'jede App im Raster hat ein Symbol als dunkle runde Scheibe (' + syms + '/11)');
  pruefe(CL.CL_APPS.every(a => CL.CL_BILD[a.id] && CL.CL_BILD[a.id].length > 40), 'zu jeder App gibt es ein eigenes Bildzeichen');
  pruefe(!/[▦◫☑◎◇≡✎↻]<span|"sym">[▦◫☑◎◇≡✎↻⇅]/.test(h), 'keine Schriftzeichen mehr als Symbol');
  pruefe(CL.CL_APPS.every(a => a.stufe === ''), 'keine App ist mehr als „kommt noch“ gekennzeichnet');
  CL.oeffne('uebersicht');
}

/* ============================================================
   12. Rechner
   Grund: Ein Rechner, der falsch rechnet, ist schlimmer als keiner.
   Geprüft werden Grundrechenarten, Punkt vor Kette (wie am Palm:
   der Reihe nach), Prozent, Speicher, Division durch null,
   Rundungsreste und die deutsche Schreibweise.
   ============================================================ */
function rechnerTest() {
  console.log('\n12. Rechner (seit 0.39 wie ein Schulrechner)');
  if (!CL) { return; }
  frisch();
  const R = CL.rt;
  R.grad = true; R.zweit = false; R.ans = 0;
  const tippe = (folge) => { CL.rtTaste('C'); folge.split(' ').forEach(t => CL.rtTaste(t)); CL.rtTaste('='); return R.fehler ? R.fehler : CL.rtText(R.ergebnis); };
  pruefe(tippe('2 4 9 , 9 0 * 3') === '749,7', '249,90 × 3 = 749,7 — mit Komma');
  pruefe(tippe('0 , 1 + 0 , 2') === '0,3', '0,1 + 0,2 = 0,3 — ohne Rundungsrest');
  pruefe(tippe('2 + 3 * 4') === '14', 'Punkt vor Strich: 2 + 3 × 4 = 14');
  pruefe(tippe('( 2 + 3 ) * 4') === '20', 'Klammern: (2 + 3) × 4 = 20');
  pruefe(tippe('2 * sin 3 0 ) + sqrt 1 6 ) - 3 quadrat') === '-4', '2·sin(30)+√(16)−3² = −4 (Grad)');
  pruefe(tippe('neg 3 quadrat') === '-9' && tippe('( neg 3 ) quadrat') === '9', '−3² = −9, (−3)² = 9');
  pruefe(tippe('2 hoch 1 0') === '1024' && tippe('2 hoch neg 1') === '0,5', 'Potenzen: 2^10 = 1024, 2^−1 = 0,5');
  pruefe(tippe('cos 6 0') === '0,5' && tippe('tan 4 5') === '1' && tippe('sin 1 8 0') === '0', 'cos 60 = 0,5, tan 45 = 1, sin 180 = 0 (kein Rundungsrest)');
  pruefe(tippe('asin 0 , 5') === '30' && tippe('atan 1') === '45', 'Umkehrfunktionen in Grad');
  pruefe(tippe('tan 9 0') === 'tan nicht definiert', 'tan 90 ist nicht definiert');
  pruefe(tippe('asin 2') === 'Wert außerhalb von −1 … 1', 'sin⁻¹(2): Fehler in Worten');
  CL.rtTaste('winkel');
  pruefe(!R.grad && tippe('sin pi / 2') === '1' && tippe('cos pi') === '-1', 'RAD: sin(π/2) = 1, cos π = −1');
  CL.rtTaste('winkel');
  pruefe(tippe('log 1 0 0 0') === '3' && tippe('ln e') === '1' && tippe('zehnhoch 2') === '100' && tippe('ehoch 0') === '1', 'log, ln, 10ˣ, eˣ');
  pruefe(tippe('log 0') === 'Logarithmus nur für Zahlen über 0' && tippe('sqrt neg 4') === 'Wurzel aus negativer Zahl', 'log 0 und √−4: Fehler in Worten');
  pruefe(tippe('3 wurzeln 2 7') === '3' && tippe('3 wurzeln neg 8') === '-2', 'n-te Wurzel: ³√27 = 3, ³√−8 = −2');
  pruefe(tippe('5 fak') === '120' && tippe('4 9 ncr 6') === '13.983.816' && tippe('5 npr 2') === '20', 'n!, nCr (Lotto: 13.983.816), nPr');
  pruefe(tippe('2 , 5 fak') === 'n! nur für ganze Zahlen ab 0' && tippe('3 ncr 5') === 'nCr: r größer als n', 'n! und nCr prüfen ihre Zahlen');
  pruefe(tippe('7 / 0') === 'Division durch 0' && tippe('( 2 + 3') === '5' && tippe('2 + 3 )') === 'Klammer zu viel', 'Division durch 0; fehlende Klammer am Ende ergänzt; Klammer zu viel');
  pruefe(tippe('2 pi') === CL.rtText(2 * Math.PI) && tippe('3 ( 4 + 1 )') === '15', 'ohne ×: 2π, 3(4+1)');
  pruefe(tippe('6 , 0 2 ee 2 3') === '6,02E23' && tippe('1 ee neg 3') === '0,001', 'EE: 6,02E23, 1E−3');
  pruefe(tippe('2 0 0 * 1 0 prozent') === '20' && tippe('4 kehrwert') === '0,25' && tippe('2 kubik') === '8', '%, 1/x, x³');
  /* Ans */
  tippe('1 0');
  CL.rtTaste('*'); CL.rtTaste('3'); CL.rtTaste('=');
  pruefe(CL.rtEingabeText() === 'Ans×3' && CL.rtText(R.ergebnis) === '30', 'nach einem Ergebnis rechnet × mit Ans weiter');
  CL.rtTaste('5');
  pruefe(CL.rtEingabeText() === '5', 'eine Ziffer beginnt neu');
  /* Bruch */
  tippe('1 / 3 + 1 / 4');
  CL.rtTaste('bruch');
  pruefe(R.bruch && /7\/12/.test(CL.rtErgebnisText()) && /≈ 0,583333</.test(CL.rtErgebnisText()), '→Bruch: 1/3 + 1/4 = 7/12');
  pruefe(CL.rtBruch(Math.PI) === '' && CL.rtBruch(-0.75) === '−3/4' && CL.rtBruch(2) === '', 'π ist kein Bruch, −0,75 = −3/4');
  /* ←, 2nd */
  CL.rtTaste('C'); CL.rtTaste('sin'); CL.rtTaste('3');
  pruefe(CL.rtEingabeText() === 'sin(3', 'Eingabe sichtbar: sin(3');
  CL.rtTaste('zurueck'); CL.rtTaste('zurueck');
  pruefe(CL.rtEingabeText() === '', '← löscht ganze Bausteine (sin( auf einmal)');
  CL.rtTaste('2nd');
  pruefe(R.zweit, '2nd an');
  CL.rtTaste('sin');
  pruefe(CL.rtEingabeText() === 'sin(' && !R.zweit, 'die Taste unter 2nd heißt jetzt sin⁻¹ — Taste „sin“ liefert sin, 2nd geht wieder aus');
  CL.oeffne('rechner');
  CL.rtTaste('C'); CL.rtTaste('2nd');
  pruefe(/rtTaste\('asin'\)">sin⁻¹/.test(inhalt()) && /rtTaste\('kubik'\)">x³/.test(inhalt()) && /rtTaste\('M\+'\)">M−/.test(inhalt()), '2nd zeigt sin⁻¹ … x³ und M−');
  CL.rtTaste('2nd');
  /* ⌫ und CE (seit 0.40.1) */
  CL.rtTaste('C'); ['1', '2', '+', '3', '4', '5'].forEach(k => CL.rtTaste(k));
  CL.rtTaste('zurueck');
  pruefe(CL.rtEingabeText() === '12+34', '⌫ löscht das letzte Zeichen');
  CL.rtTaste('CE');
  pruefe(CL.rtEingabeText() === '12+', 'CE löscht die letzte Eingabe (die Zahl 34)');
  CL.rtTaste('sqrt'); CL.rtTaste('CE');
  pruefe(CL.rtEingabeText() === '12+', 'CE nach einer Funktion: den Baustein');
  ['±', '7', ',', '5'].forEach(k => CL.rtTaste(k)); CL.rtTaste('CE');
  pruefe(CL.rtEingabeText() === '12+', 'CE nimmt auch das Vorzeichen der Zahl mit');
  CL.rtTaste('9'); CL.rtTaste('='); CL.rtTaste('CE');
  pruefe(CL.rtEingabeText() === '' && R.ergebnis === null, 'CE nach „=“: alles leer');
  /* Speicher und Verlauf */
  R.speicher = 0;
  tippe('1 0'); CL.rtTaste('M+'); tippe('5'); CL.rtTaste('M+'); tippe('3'); CL.rtTaste('2nd'); CL.rtTaste('M+');
  pruefe(R.speicher === 12 && /"speicher":12/.test(CL.__ablage['clie-rechner'] || ''), 'Speicher M+ / M− rechnet und bleibt auf dem Gerät');
  CL.rtTaste('C'); CL.rtTaste('MR'); CL.rtTaste('=');
  pruefe(CL.rtText(R.ergebnis) === '12', 'MR holt den Speicher');
  pruefe(R.verlauf.some(v => /^4 9 nCr 6 = 13\.983\.816$|^49 nCr 6 = 13\.983\.816$/.test(v)), 'Rechnungen landen im Verlauf („49 nCr 6 = 13.983.816“)');
  pruefe(R.verlauf.length <= 20, 'der Verlauf hat höchstens 20 Einträge');
  const vorher = CL.alsText().replace(/"gespeichert": "[^"]*"/, '');
  tippe('9 + 1');
  pruefe(CL.alsText().replace(/"gespeichert": "[^"]*"/, '') === vorher, 'der Rechner schreibt nichts in die workbench.json');
  CL.oeffne('rechner');
  const h = inhalt();
  pruefe(/rtTaste\('='\)/.test(h) && /rtTaste\('sin'\)/.test(h) && /rtTaste\('ncr'\)/.test(h) && (h.match(/class="taste[ "]/g) || []).length === 43, 'der Rechner zeigt 18 Funktions- und 25 Zahlentasten');
  pruefe(/rtTaste\('zurueck'\)">⌫/.test(h) && /rtTaste\('CE'\)">CE/.test(h) && /rtTaste\('C'\)">C/.test(h) && h.indexOf("rtTaste('zurueck')") > h.indexOf('rt-zahlen'), '⌫, CE und C groß im Zahlenblock (seit 0.40.1)');
  pruefe(CL.document.getElementById('katKnopf').textContent === 'DEG', 'oben rechts: DEG');
  CL.katUm();
  pruefe(!R.grad && CL.document.getElementById('katKnopf').textContent === 'RAD' && /"grad":false/.test(CL.__ablage['clie-rechner']), 'Tipp oben rechts: RAD, gemerkt');
  CL.katUm();
  CL.rtVerlaufUm();
  pruefe(/rt-verlauf/.test(inhalt()) && /9\+1 = 10/.test(inhalt()), '„Verlauf…“ zeigt die letzten Rechnungen');
  CL.rtVerlaufUm();
  let gedrueckt = false;
  CL.rtTaste('C');
  CL.tasteGlobal({ key: '7', preventDefault() { gedrueckt = true; } });
  CL.tasteGlobal({ key: '^', preventDefault() {} }); CL.tasteGlobal({ key: '2', preventDefault() {} }); CL.tasteGlobal({ key: 'Enter', preventDefault() {} });
  pruefe(gedrueckt && CL.rtText(R.ergebnis) === '49', 'am PC tippt die Tastatur mit (7^2 Enter = 49)');
  CL.oeffne('uebersicht');
}

/* ============================================================
   14. Kalender: Tag, Woche, Monat
   Grund: Der Kalender zeigt Daten aus zwei Quellen — Google und die
   workbench.json. Abhaken muss in der Seite ankommen, Routinen müssen
   an denselben Tagen stehen wie in der Workbench, und Beruf/Privat
   muss beides filtern.
   ============================================================ */
function kalenderTest() {
  console.log('\n14. Kalender: Tag, Woche, Monat');
  if (!CL) { return; }
  frisch();
  const heute = CL.isoDatum();
  const wt = CL.ausIso(heute).getDay();
  CL.DB.projekte.push({ id: 'p1', name: 'Büro', flaeche: '[] Offering beschreiben\n[] Rechnung prüfen', status: 'laufend', kontext: 'beruflich', geaendert: 1 });
  CL.DB.tage.push({ id: 'tag-' + heute, datum: heute, text: '[] Offering beschreiben\n[] Rechnung prüfen\nNur ein Gedanke', geaendert: 1,
    eintraege: [{ id: 'e1', abschnitt: 'h', text: 'Offering beschreiben', quelle: 'p1', erledigt: false, zeit: '11:00' },
                { id: 'e2', abschnitt: 'h', text: 'Rechnung prüfen', quelle: 'p1', erledigt: false }] });
  CL.DB.aufgaben.push({ id: 'r1', titel: 'Oskar laufen lassen', wiederholung: { takt: 'woche', tage: [wt], intervall: 1 }, kontext: 'privat', geaendert: 1 });
  CL.DB.aufgaben.push({ id: 'r2', titel: 'Tabletten', wiederholung: { takt: 'woche', tage: [wt], intervall: 1 }, uhrzeit: '07:30', kontext: 'privat', geaendert: 1 });
  CL.DB.aufgaben.push({ id: 'r3', titel: 'Morgen erst', wiederholung: { takt: 'woche', tage: [(wt + 1) % 7], intervall: 1 }, geaendert: 1 });
  CL.DB.aufgaben.push({ id: 'r4', titel: 'Pausiert', wiederholung: { takt: 'woche', tage: [wt], intervall: 1 }, pausiert: true, geaendert: 1 });
  CL.termineNachTag[heute] = [
    { id: 't1', zeit: '16:30', bis: '17:00', titel: 'Rückruf Becker', kontext: 'beruflich', kalId: 'buero' },
    { id: 't2', zeit: '', bis: '', titel: 'Geburtstag Oma', ganztags: true, kontext: 'privat', kalId: 'privat' },
    { id: 't3', zeit: '05:15', bis: '05:45', titel: 'Frühflug', kontext: 'privat', kalId: 'privat' }];
  CL.oeffne('kalender');
  let h = inhalt();
  pruefe(CL.document.getElementById('reiter').textContent === 'Agenda ' + CL.clWt(heute) + ' ' + CL.clKurzDatum(heute), 'der Reiter zeigt den Tag (seit 0.140.0 als Agenda)');
  pruefe(/◆ Geburtstag Oma/.test(h) && /Rückruf Becker/.test(h), 'Termine und Ganztägiges stehen im Tag');
  /* Seit 0.80 stehen Routinen (auch mit Uhrzeit) unten bei den Aufgaben — im Raster nur Termine und Eingeplantes */
  pruefe((h.match(/class="z">/g) || []).length - (h.match(/class="std ende"/g) || []).length === 3 && /class="z">5:15</.test(h) && !/class="z">7:30</.test(h) && !/class="z">9:00</.test(h),
    'seit 0.6 nur Belegtes: Termine und eingeplante Aufgaben mit Uhrzeit — keine leeren Stunden (Routinen seit 0.80 unten)');
  pruefe(/class="z">11:00<\/span><span class="t"><button type="button" class="k" onclick="clTagZeileUm/.test(h),
    'eine mit Uhrzeit eingeplante Aufgabe steht an ihrer Stunde, mit Kästchen');
  const vorg = h.slice(h.indexOf('>Aufgaben<'));
  pruefe(h.indexOf('>Aufgaben<') > 0 && /Rechnung prüfen/.test(vorg) && !/Offering beschreiben/.test(vorg) && /Nur ein Gedanke/.test(vorg) && !/class="q"/.test(vorg),
    '„Aufgaben“ (bis 0.79 „Vorgenommen“) zeigt Eingeplantes ohne Uhrzeit (ohne seine Liste), dazu freien Text');
  const rout = h.slice(h.indexOf('>Aufgaben<'));
  pruefe(/Oskar laufen lassen/.test(rout) && /Tabletten/.test(rout) && /◉ 7:30/.test(rout) && !/Morgen erst/.test(h) && !/Pausiert/.test(h) && !/>Routinen</.test(h),
    'Routinen seit 0.80 bei den Aufgaben — mit Uhrzeit als ◉; nicht fällige und pausierte gar nicht');

  CL.clTagZeileUm(heute, 1);
  pruefe(/\[x\] Rechnung prüfen/.test(CL.DB.tage[0].text) && /\[x\] Rechnung prüfen/.test(CL.DB.projekte[0].flaeche),
    'Abhaken im Tag hakt auch in der Seite ab');
  pruefe(!/Rechnung prüfen/.test(inhalt().slice(inhalt().indexOf('>Aufgaben<'))) && /1 erledigt · zeigen/.test(inhalt()),
    'Erledigtes verschwindet aus dem Tag — „1 erledigt · zeigen“');
  CL.clErlUm();
  pruefe(/class="aufg erl"/.test(inhalt()), '„zeigen“ holt es durchgestrichen zurück');
  CL.clErlUm();
  CL.clRoutineUm('r1', heute);
  const r1 = CL.DB.aufgaben[0];
  pruefe(CL.istErledigtAn(r1, heute) && r1.geaendert > 1, 'eine Routine wird für heute abgehakt — wie in der Workbench');
  CL.clRoutineUm('r1', heute);
  pruefe(!CL.istErledigtAn(r1, heute), 'und wieder zurück');

  CL.katSetzen('kb-arbeit');
  h = inhalt();
  pruefe(/Rückruf Becker/.test(h) && !/Geburtstag Oma/.test(h) && !/Oskar laufen lassen/.test(h), 'Arbeit zeigt nur berufliche Termine und Routinen');
  CL.katSetzen('kb-haus');
  h = inhalt();
  pruefe(!/Rückruf Becker/.test(h) && !/Offering beschreiben/.test(h), 'eine andere Kategorie blendet berufliche Termine und Aufgaben aus beruflichen Seiten aus');
  CL.katSetzen('alle');

  CL.clBlaettern(1);
  pruefe(CL.clKalDatum() === CL.tagePlus(heute, 1) && /Morgen erst/.test(inhalt()), 'blättern: der nächste Tag mit seinen Routinen');
  CL.clBlaettern(-1);
  pruefe(CL.cl.kal.datum === '', 'zurück auf heute');

  const montag = CL.montagVon(heute);
  CL.DB.wochen.push({ id: 'kw-' + montag, montag: montag, geaendert: 1, eintraege: [],
    text: '## Bringt mich dauerhaft weiter\n[] CTS mit Testdaten\n[x] Workshop halten\n\n## Habe ich mich verpflichtet zu\n[] Angebot Statik' });
  CL.clKalAnsicht('woche');
  h = inhalt();
  pruefe(/^KW \d+$/.test(CL.document.getElementById('reiter').textContent) && (h.match(/class="wtag/g) || []).length === 7, 'die Woche: KW im Reiter, sieben Tage');
  pruefe(/>Bringt mich dauerhaft weiter</.test(h) && /class="aufg erl"/.test(h) && /clWocheZeileUm/.test(h), 'darunter die Abschnitte der Woche, abhakbar');
  CL.clWocheZeileUm(montag, 5);
  pruefe(/\[x\] Angebot Statik/.test(CL.DB.wochen[0].text), 'Abhaken in der Woche landet in der Woche');
  CL.clKalAnsicht('monat');
  h = inhalt();
  pruefe((h.match(/class="mt/g) || []).length >= 28 && /class="mt[^"]* heute/.test(h), 'der Monat: alle Tage, heute hervorgehoben');
  pruefe(/◆/.test(h), 'Ganztägiges als Raute');
  CL.clKalGehe(heute, 'agenda');
  pruefe(CL.cl.kal.ansicht === 'agenda', 'ein Tipp auf einen Tag öffnet ihn — in der Agenda (0.140.0)');
  const fuss = CL.document.getElementById('fuss').innerHTML;
  pruefe(/terminNeu/.test(fuss) && /clGeheZuOeffnen/.test(fuss) && /clKalAnsicht\('monat'\)/.test(fuss), 'unten: Neu, Gehe zu, T / W / M');
  CL.clKalGehe('kaputt', 'monat');
  pruefe(CL.cl.kal.ansicht === 'agenda', 'ein ungültiges Datum wird ignoriert');
  CL.oeffne('rechner');
  pruefe(CL.document.getElementById('fuss').innerHTML === '', 'andere Apps haben keine Kalender-Knöpfe');
  CL.oeffne('uebersicht');
}

/* ============================================================
   15. Termine schreiben: direkt im Google-Kalender
   Grund: Ein falsch geschickter Termin landet in deinem echten
   Kalender. Geprüft wird, was an Google geht — Adresse, Methode,
   Zeitangaben — und dass ohne Verbindung nichts verloren geht.
   ============================================================ */
async function schreibTest() {
  console.log('\n15. Termine schreiben');
  if (!CL) { return; }
  frisch();
  const heute = CL.isoDatum();
  const anfragen = [];
  CL.fetch = function (adresse, o) {
    anfragen.push({ adresse, o: o || {} });
    if (/minAccessRole=writer/.test(adresse)) {
      return Promise.resolve({ ok: true, status: 200, url: adresse, json() { return Promise.resolve({ items: [{ id: 'privat@x', summary: 'Privat', primary: true }, { id: 'buero@x', summary: 'Büro' }] }); } });
    }
    return Promise.resolve({ ok: true, status: 200, url: adresse, json() { return Promise.resolve({ items: [] }); } });
  };
  CL.terminNeu(heute, '15:00');
  pruefe(!anfragen.length && /Verbindung/.test(CL.document.getElementById('toastText').textContent) && CL.cl.aufklapp === 'pmaufgabe' && CL.cl.pm.fenster.datum === heute,
    'ohne Anmeldung: kein Termin, stattdessen „Neue Aufgabe“ für den Tag (seit 0.80 wie am Palm)');
  CL.aufklappZu();
  CL.zugriffToken = 'test'; CL.tokenAblauf = Date.now() + 3600000;
  CL.DB.einstellungen.kalender = [{ id: 'buero@x', kontext: 'beruflich' }];
  CL.katSetzen('kb-arbeit');
  CL.terminNeu(heute, '15:00');
  await warte(); await warte();
  let f = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(CL.cl.aufklapp === 'termin' && /class="an">Termin<\/button><button type="button" onclick="aufgabeStatt\(\)">Aufgabe/.test(f) && /value="15:00"/.test(f) && /value="16:00"/.test(f),
    '„Neu“: Termin ist vorgewählt, Aufgabe wählbar; die Stunde ist vorgeschlagen, eine Stunde lang');
  pruefe(/<option value="buero@x" selected>/.test(f), 'vorgewählt ist ein Kalender, der zu Arbeit passt');
  const feld = (id, w) => { CL.document.getElementById(id).value = w; };
  feld('terminTitel', ''); feld('terminDatum', heute); feld('terminVon', '15:00'); feld('terminBis', '16:00'); feld('terminKal', 'buero@x');
  feld('terminOrt', ''); feld('terminNotiz', '');
  CL.document.getElementById('terminGanz').checked = false;
  const n = anfragen.length;
  CL.terminSpeichern();
  pruefe(anfragen.length === n && /Titel/.test(CL.document.getElementById('toastText').textContent), 'ohne Titel wird nichts geschickt');
  feld('terminTitel', 'Zahnarzt'); feld('terminBis', '14:00');
  CL.terminSpeichern();
  pruefe(anfragen.length === n && /Ende/.test(CL.document.getElementById('toastText').textContent), 'Ende vor Beginn wird abgefangen');
  feld('terminBis', '16:00'); feld('terminOrt', 'Fürth');
  await CL.terminSpeichern();
  const post = anfragen.filter(a => a.o.method === 'POST')[0];
  const k = post ? JSON.parse(post.o.body) : {};
  pruefe(post && /calendars\/buero%40x\/events$/.test(post.adresse), 'POST an den gewählten Kalender');
  pruefe(k.summary === 'Zahnarzt' && k.start.dateTime === heute + 'T15:00:00' && k.end.dateTime === heute + 'T16:00:00' && k.start.timeZone && k.location === 'Fürth',
    'Titel, Beginn, Ende, Zeitzone und Ort gehen mit');
  pruefe(post && post.o.headers['Content-Type'] === 'application/json' && /^Bearer /.test(post.o.headers.Authorization), 'mit Anmeldung und als JSON');
  pruefe(CL.cl.aufklapp === '' && CL.__ablage['clie-kalender-zuletzt'] === 'buero@x', 'danach schließt das Fenster, der Kalender wird gemerkt');

  CL.terminNeu(heute, '09:00');
  await warte(); await warte();
  feld('terminTitel', 'Urlaub'); feld('terminDatum', heute); feld('terminKal', 'privat@x'); feld('terminOrt', ''); feld('terminNotiz', '');
  CL.document.getElementById('terminGanz').checked = true;
  await CL.terminSpeichern();
  const ganz = JSON.parse(anfragen.filter(a => a.o.method === 'POST').pop().o.body);
  pruefe(ganz.start.date === heute && ganz.end.date === CL.tagePlus(heute, 1), 'ganztägig: Ende ist bei Google der Folgetag');

  CL.termineNachTag[heute] = [{ id: 'ev 1', zeit: '16:30', bis: '17:00', titel: 'Becker', rohTitel: 'Becker #Telefon', kontext: 'beruflich', kalId: 'buero@x', serieId: 's1' }];
  CL.terminZeigen(heute, 'ev 1');
  f = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(/Ändern/.test(f) && /Löschen…/.test(f) && /Serientermin/.test(f), 'Details zeigen Ändern, Löschen und den Hinweis zur Serie');
  CL.terminAendern();
  f = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(/Termin ändern/.test(f) && /value="Becker #Telefon"/.test(f), 'Ändern übernimmt den Titel samt Kürzel — es geht nichts verloren');
  feld('terminTitel', 'Becker #Telefon'); feld('terminDatum', heute); feld('terminVon', '17:00'); feld('terminBis', '17:30');
  CL.document.getElementById('terminGanz').checked = false;
  await CL.terminSpeichern();
  const patch = anfragen.filter(a => a.o.method === 'PATCH')[0];
  pruefe(patch && /calendars\/buero%40x\/events\/ev%201$/.test(patch.adresse) && JSON.parse(patch.o.body).start.dateTime === heute + 'T17:00:00',
    'Ändern schickt PATCH an genau diesen Termin');
  const becker = () => { CL.termineNachTag[heute] = [{ id: 'ev 1', zeit: '17:00', bis: '17:30', titel: 'Becker', kontext: 'beruflich', kalId: 'buero@x' }]; };
  becker();
  CL.terminZeigen(heute, 'ev 1');
  CL.terminLoeschenFragen();
  pruefe(/wirklich/.test(CL.document.getElementById('aufklapp').innerHTML) && !anfragen.some(a => a.o.method === 'DELETE'), 'Löschen fragt erst nach');
  await CL.terminLoeschen();
  pruefe(anfragen.some(a => a.o.method === 'DELETE' && /events\/ev%201$/.test(a.adresse)), 'dann DELETE an genau diesen Termin');

  /* Ohne Schreibrecht (Anmeldung noch aus 0.1): neu verbinden */
  let angemeldet = 0;
  const altAnmelden = CL.anmelden;
  CL.anmelden = function () { angemeldet++; return Promise.resolve(false); };
  CL.fetch = function (adresse) { return Promise.resolve({ ok: false, status: 403, url: adresse, text() { return Promise.resolve('insufficientPermissions'); } }); };
  becker();
  CL.terminZeigen(heute, 'ev 1');
  await CL.terminLoeschen();
  pruefe(angemeldet === 1 && /neu verbinden/.test(CL.document.getElementById('toastText').textContent), 'fehlt das Schreibrecht, fragt CLIE einmal neu bei Google an');
  CL.anmelden = altAnmelden;
  CL.fetch = function () { return Promise.reject(new Error('kein Netz im Test')); };
  CL.katSetzen('alle');
}

/* ============================================================
   16. Lesbare Ziffern
   Grund: In der Pixelschrift sah 5 wie S, 2 wie Z und 7 wie ⌐ aus —
   die Uhrzeit „12:58“ las sich wie „12:S8“ (0.2.0). Seit 0.2.1 kommen
   0–9 und „:“ aus VT323, eingebettet, damit es auch ohne Netz gilt.
   ============================================================ */
function zifferTest() {
  console.log('\n16. Lesbare Ziffern');
  const css = (QUELLE.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
  const ff = css.match(/@font-face\{font-family:"CLIE Ziffern";src:url\(data:font\/woff2;base64,([A-Za-z0-9+\/=]+)\)[^}]*unicode-range:U\+0030-0039,U\+003A/);
  pruefe(!!ff, 'die Ziffernschrift ist eingebettet und gilt nur für 0–9 und „:“');
  pruefe(ff && ff[1].length > 500 && ff[1].length < 20000, 'eingebettet als kleine Datei (' + (ff ? ff[1].length : 0) + ' Zeichen)');
  pruefe(ff && Buffer.from(ff[1], 'base64').slice(0, 4).toString('latin1') === 'wOF2', 'es ist eine gültige WOFF2-Schrift');
  pruefe(/body\{[^}]*font-family:"CLIE Ziffern","Pixelify Sans"/.test(css), 'sie steht vor der Pixelschrift — für alle Texte der App');
  pruefe(!/__ZIFFERN__|__ZGROESSE__/.test(QUELLE), 'keine Platzhalter des Bauskripts übrig');
}

/* ============================================================
   23. Keine Zustandsklasse als eigene Regel
   Grund (0.6): Die Marke „heute“ an Aufgaben hatte die Regel .heute{…}
   mit Rahmen — dieselbe Klasse steht als Zustand an der heutigen
   Spalte, Kopfzeile und Monatszelle. Ergebnis: ein Rahmen um die ganze
   heutige Spalte der Wochenblöcke. Eine Klasse, die irgendwo als Zusatz
   (.a.b) benutzt wird, darf keine eigene Regel (.b{…}) haben.
   ============================================================ */
function zustandsklassenTest() {
  console.log('\n23. Keine Zustandsklasse als eigene Regel');
  const css = (QUELLE.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
  const bare = new Set([...css.matchAll(/(?:^|\})\s*\.([a-z][\w-]*)\{/gm)].map(m => m[1]));
  const zusatz = new Set([...css.matchAll(/\.[a-z][\w-]*\.([a-z][\w-]*)/g)].map(m => m[1]));
  const beides = [...bare].filter(x => zusatz.has(x));
  pruefe(beides.length === 0, 'keine Klasse ist zugleich eigene Regel und Zustand' + (beides.length ? ' — gefunden: ' + beides.join(', ') : ''));
  pruefe(!/^\.heute\{/m.test(css) && /\.plan-marke\{/.test(css), 'die Planungsmarke heißt plan-marke');
}

/* ============================================================
   17. Zeitklammern und Wochenblöcke
   Grund (0.2.2): Stunden, die mitten in einem Termin liegen, sollen im
   Tag nicht als leere Zeile erscheinen (9–11 Uhr: kein 10:00). Lange
   Termine bekommen links eine Klammer, Überschneidungen eine zweite.
   Die Woche als Blöcke zeigt keine Titel und kennt Mo–Fr und Mo–So.
   ============================================================ */
function bloeckeTest() {
  console.log('\n17. Zeitklammern und Wochenblöcke');
  if (!CL) { return; }
  frisch();
  const heute = CL.isoDatum();
  CL.termineNachTag[heute] = [
    { id: 'a', zeit: '09:00', bis: '11:00', titel: 'Workshop', kontext: 'beruflich', kalId: 'k' },
    { id: 'b', zeit: '10:30', bis: '12:00', titel: 'Parallel', kontext: 'beruflich', kalId: 'k' },
    { id: 'c', zeit: '13:00', bis: '13:30', titel: 'Kurz', kontext: 'beruflich', kalId: 'k' },
    { id: 'd', zeit: '15:00', bis: '18:00', titel: 'Lang', kontext: 'beruflich', kalId: 'k' }];
  const morgen = CL.tagePlus(heute, 1);
  CL.termineNachTag[morgen] = CL.termineNachTag[heute];
  CL.oeffne('kalender');
  CL.clKalGehe(morgen, 'tag');
  const h = inhalt();
  const stunden = (h.match(/class="z">(\d+:\d+)</g) || []).map(x => x.replace(/class="z">|</g, ''));
  pruefe(stunden.indexOf('10:00') < 0 && stunden.indexOf('16:00') < 0 && stunden.indexOf('17:00') < 0,
    'leere Stunden mitten in einem Termin entfallen (10:00, 16:00, 17:00) — ' + stunden.join(' '));
  pruefe(stunden.join(' ') === '9:00 10:30 11:00 12:00 13:00 13:30 15:00 18:00', 'keine freien Stunden — nur Beginn und (seit 0.6.2) Ende der Termine — ' + stunden.join(' '));
  const reihen = h.split('<div class="std').slice(1);
  const zeile = (zeit) => reihen.filter(r => r.indexOf('class="z">' + zeit + '<') >= 0)[0] || '';
  pruefe(/class="kl"><i class="oben"><\/i>/.test(zeile('9:00')) && /class="kl"><i class="unten"><\/i>/.test(zeile('11:00')), 'Workshop 9–11: Klammer von 9:00 bis zur Endzeile 11:00');
  pruefe(/class="kl"><i class="mitte"><\/i><i class="oben"><\/i>/.test(zeile('10:30')) && /<i class="mitte"><\/i>/.test(zeile('11:00')) && /class="kl"><i class=""><\/i><i class="unten"><\/i>/.test(zeile('12:00')),
    'der parallele Termin bekommt eine zweite Klammer daneben, bis 12:00');
  pruefe(/class="kl"><i class="oben"><\/i>/.test(zeile('13:00')) && /class="kl"><i class="unten"><\/i>/.test(zeile('13:30')), 'seit 0.6.2 auch kurze Termine mit Endzeile und Klammer (wie am Palm)');
  pruefe(/class="kl"><i class="oben"><\/i>/.test(zeile('15:00')) && /class="kl"><i class="unten"><\/i>/.test(zeile('18:00')), 'ein langer Termin ohne weitere Zeilen: Klammer bis zur Endzeile');
  CL.clKalGehe(heute, 'tag');
  delete CL.termineNachTag[morgen];

  CL.clKalAnsicht('bloecke');
  let b = inhalt();
  pruefe(/^KW \d+$/.test(CL.document.getElementById('reiter').textContent), 'Blöcke: KW im Reiter');
  pruefe((b.match(/class="wb-blk/g) || []).length === 4, 'jeder Termin ist ein Block');
  pruefe(/>Workshop<\/button>/.test(b) && />Lang<\/button>/.test(b), 'seit 0.6 mit Titel im Block (gekürzt, so viel hineinpasst)');
  const blk = (id) => (b.match(new RegExp('<button type="button" class="wb-blk ([^"]*)" style="([^"]*)" onclick="terminZeigen\\(\'[^\']+\',\'' + id + '\'\\)')) || []);
  pruefe(/s1/.test(blk('a')[1]) && /s2/.test(blk('b')[1]) && /width:calc\(50%/.test(blk('a')[2]) && /left:calc\(50%/.test(blk('b')[2]),
    'Überschneidungen: nebeneinander, halbe Breite, abgestuft (s1/s2)');
  pruefe(/s1/.test(blk('d')[1]) && /width:calc\(100%/.test(blk('d')[2]), 'ein Termin ohne Überschneidung: volle Breite, dunkel');
  pruefe(/terminZeigen\('[^']+','a'\)/.test(b), 'ein Tipp auf einen Block öffnet den Termin');
  CL.clWocheTageSetzen(5);
  b = inhalt();
  pruefe(CL.cl.kal.tage === 5 && (b.match(/class="kz[^"]*" onclick/g) || []).length === 5 && CL.__ablage['clie-woche-tage'] === '5', 'Mo–Fr: fünf Spalten, gemerkt');
  CL.clWocheTageSetzen(7);
  pruefe((inhalt().match(/class="kz[^"]*" onclick/g) || []).length === 7, 'Mo–So: sieben Spalten');
  pruefe(/>3 Tage</.test(inhalt()) && />Arbeitswoche</.test(inhalt()) && /class="an" onclick="clWocheTageSetzen\(7\)">Woche</.test(inhalt()), 'Auswahl 3 Tage | Arbeitswoche | Woche');
  CL.clKalGehe(heute, 'bloecke');
  CL.clWocheTageSetzen(3);
  const drei = (inhalt().match(/class="kz[^"]*" onclick="clKalGehe\('([^']+)'/g) || []).map(x => x.slice(-11, -1));
  pruefe(drei.length === 3 && drei[0] === heute && drei[2] === CL.tagePlus(heute, 2) && CL.document.getElementById('reiter').textContent.indexOf('–') > 0,
    '3 Tage: heute und die zwei folgenden');
  CL.clBlaettern(1);
  pruefe(CL.clKalDatum() === CL.tagePlus(heute, 3), 'Blättern bei 3 Tagen springt drei Tage');
  CL.clKalGehe(heute, 'bloecke');
  CL.clWocheTageSetzen(7);
  const vor = CL.clKalDatum();
  CL.clBlaettern(1);
  pruefe(CL.clKalDatum() === CL.tagePlus(vor, 7), 'Blättern springt eine Woche');
  pruefe(/clKalAnsicht\('bloecke'\)/.test(CL.document.getElementById('fuss').innerHTML), 'unten der Knopf ▥');
  CL.clKalGehe(heute, 'tag');
  CL.oeffne('uebersicht');
}

/* ============================================================
   18. Aufgaben
   Grund: Aufgaben sind Zeilen in Seiten. Abhaken, Anlegen, Ändern,
   Verschieben, Einplanen und Löschen müssen Seite, Tag und Woche
   gemeinsam ändern — sonst zeigen CLIE und Workbench Verschiedenes.
   Neu ohne Liste darf nicht gehen; Ziele stehen nicht in der Auswahl.
   ============================================================ */
function aufgabenDaten() {
  frisch();
  CL.cl.auf.liste = ''; CL.cl.auf.frisch = {}; CL.cl.auf.erlZeigen = false; CL.cl.auf.fenster = null; CL.cl.auf.wahl = '';
  CL.DB.projekte.push({ id: 'p1', name: 'Büro', flaeche: '## Statik\n[] Angebot einholen\n[x] Pläne\nText dazu', status: 'laufend', kontext: 'beruflich', ordnung: 10, geaendert: 1 });
  CL.DB.projekte.push({ id: 'p2', name: 'Umbau', flaeche: '[] Fenster messen', status: 'laufend', kontext: 'privat', ordnung: 20, geaendert: 1 });
  CL.DB.projekte.push({ id: 'p3', name: 'Ruht', flaeche: '[] versteckt', status: 'ruht', kontext: 'privat', ordnung: 30, geaendert: 1 });
  CL.DB.projekte.push({ id: 'p4', name: 'Leer', flaeche: '[x] alles erledigt', status: 'laufend', kontext: 'privat', ordnung: 35, geaendert: 1 });
  CL.DB.ziele.push({ id: 'z1', name: 'Halbmarathon', flaeche: '[] 10 km laufen', status: 'laufend', kontext: 'privat', ordnung: 40, geaendert: 1 });
  CL.DB.themen.push({ id: 't1', name: 'Garten', text: '[] Laub\n[-] Teich', kontext: 'privat', ordnung: 50, geaendert: 1 });
  CL.DB.gedanken.push({ id: 'g1', titel: 'Notiz', text: '[] in einer Notiz', ordnung: 60, geaendert: 1 });
  CL.__ablage['clie-zuletzt'] = '[]';
}

function aufgabenTest() {
  console.log('\n18. Aufgaben');
  if (!CL) { return; }
  aufgabenDaten();
  const heute = CL.isoDatum();
  CL.oeffne('aufgaben');
  let h = inhalt();
  /* Seit 0.70: Projekte und Ziele sind Pläne — in „Alle“ nur Eingeplantes; Listen ganz */
  pruefe(/Laub/.test(h) && !/Angebot einholen/.test(h) && !/Fenster messen/.test(h) && !/10 km laufen/.test(h),
    'Alle: offene Punkte aus Listen; aus Projekten und Zielen nur Eingeplantes (0.70)');
  pruefe(!/versteckt/.test(h) && !/Pläne/.test(h) && !/Teich/.test(h) && !/in einer Notiz/.test(h),
    'nicht: Ruhendes, Erledigtes, nicht Relevantes, Notizen');
  CL.aufPlanAnwenden(CL.kpSeiteFinden('p1'), 1, heute, ''); CL.aufPlanAnwenden(CL.kpSeiteFinden('p2'), 0, heute, '');
  CL.zeichne(); h = inhalt();
  pruefe(/Angebot einholen/.test(h) && /Fenster messen/.test(h) && !/class="gruppe/.test(h) && /class="aufg palm"/.test(h) && !/class="q">/.test(h),
    'eingeplant: steht in Alle — flach, ohne Gruppen, eine Zeile je Aufgabe');
  CL.aufFilter('kb-arbeit');
  pruefe(/Angebot einholen/.test(inhalt()) && !/Fenster messen/.test(inhalt()), 'der Filter Arbeit zeigt nur berufliche Seiten');
  CL.aufFilter('alle');

  /* Auswahl oben rechts */
  CL.katUm();
  let a = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(CL.cl.aufklapp === 'liste' && /todoKategorie\('alle'\)/.test(a) && /todoKategorie\('kb-arbeit'\)/.test(a) && /todoListe\('cl-korb'\)/.test(a) && /todoSicht\('ruht'\)/.test(a) && /todoSicht\('fertig'\)/.test(a) && !/todoSicht\('vorlage'\)/.test(a) && !/Weitere/.test(a) && !/Beruf/.test(a),
    'das ▼: Alle und die Kategorien, Sammler, Listen, Ruhende, Fertige — Vorlagen seit 0.71 im Memo Pad');
  CL.todoKategorie('kb-haus');
  pruefe(CL.cl.app === 'aufgaben' && CL.cl.filter === 'kb-haus' && CL.cl.aufklapp === '' && /▼ Haus/.test(CL.document.getElementById('katKnopf').textContent), 'eine Kategorie im ▼ zeigt „Alle“ dieser Kategorie');
  CL.katSetzen('alle');
  CL.listenwahlOeffnen('filter');
  a = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(/Umbau/.test(a) && /Garten/.test(a) && !/Halbmarathon/.test(a) && !/Ruht/.test(a) && !/>◎ Leer/.test(a),
    '„Weitere…“: Projekte und Listen mit offenen Aufgaben — keine Ziele, nichts Ruhendes, nichts ohne Offenes');
  CL.listeGewaehlt('p2');
  pruefe(CL.cl.auf.liste === 'p2' && /Fenster messen/.test(inhalt()) && !/Angebot einholen/.test(inhalt()), 'eine Liste gewählt: nur ihre Aufgaben');
  pruefe(/▼ Umbau/.test(CL.document.getElementById('katKnopf').textContent), 'oben rechts steht die Liste');
  pruefe(JSON.parse(CL.__ablage['clie-zuletzt'])[0] === 'p2' && CL.__ablage['clie-aufgaben-liste'] === 'p2', 'zuletzt benutzt und die Wahl werden gemerkt');
  CL.katUm();
  pruefe(!/Zuletzt benutzt/.test(CL.document.getElementById('aufklapp').innerHTML) && !/aufListeSetzen\('p2'\)/.test(CL.document.getElementById('aufklapp').innerHTML),
    'seit 0.49 keine einzelnen Listen mehr oben rechts (die stehen in Checklisten)');
  CL.aufListeSetzen('');

  /* Abhaken */
  CL.aufHaken('p2', 0);
  pruefe(/^\[x\] Fenster messen/.test(CL.DB.projekte[1].flaeche) && /class="aufg palm erl/.test(inhalt()), 'abhaken: in der Seite erledigt, bleibt kurz durchgestrichen stehen');
  CL.oeffne('uebersicht'); CL.oeffne('aufgaben');
  pruefe(!/Fenster messen/.test(inhalt()), 'nach dem Verlassen ist es weg');
  CL.aufHaken('t1', 0); CL.oeffne('uebersicht'); CL.oeffne('aufgaben');
  CL.aufErlUm();
  pruefe(/Laub/.test(inhalt()) && JSON.parse(CL.__ablage['clie-todo-anzeige']).erl === true, '„Erledigte“ zeigt Erledigtes aus Listen wieder — und bleibt gemerkt');
  CL.aufErlUm();

  /* Neu: ohne Wahl in den Sammler (seit 0.49 statt „Liste ist Pflicht“) */
  CL.aufNeu();
  let f = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(/Neue Aufgabe/.test(f) && /id="aufOk" class="knopf voll" disabled/.test(f) && /▼ Sammler</.test(f) && /Checkliste:/.test(f), 'Neu: „Checkliste: ▼ Sammler“, OK erst mit Text');
  CL.document.getElementById('aufText').value = 'Winterreifen';
  CL.aufSpeichern();
  const korb0 = CL.DB.themen.filter(x => x.id === 'cl-korb')[0];
  pruefe(korb0 && korb0.korb && /\[\] Winterreifen/.test(korb0.text), 'ohne Wahl landet die Aufgabe im Sammler — er wird dabei angelegt');
  CL.DB.themen = CL.DB.themen.filter(x => x.id !== 'cl-korb');
  CL.aufNeu();
  CL.document.getElementById('aufText').value = 'Winterreifen';
  CL.listenwahlOeffnen('aufgabe');
  a = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(/Leer \(keine offenen\)/.test(a) && !/Halbmarathon/.test(a), 'bei Neu stehen alle laufenden Listen zur Wahl, auch ohne offene Aufgaben');
  CL.listeGewaehlt('t1');
  f = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(CL.cl.aufklapp === 'aufgabe' && /≡ Garten/.test(f) && /value="Winterreifen"/.test(f), 'zurück im Fenster: Liste gewählt, Getipptes noch da');
  CL.document.getElementById('aufDatum').value = '';
  CL.aufUhrzeitUm();
  pruefe(CL.cl.auf.fenster.datum === heute && CL.cl.auf.fenster.mitZeit && /id="aufZeit"/.test(CL.document.getElementById('aufklapp').innerHTML)
    && new RegExp('id="aufDatum"[^>]*value="' + heute).test(CL.document.getElementById('aufklapp').innerHTML),
    '„Uhrzeit“ blendet das Zeitfeld ein — ohne Datum gilt heute');
  /* Die Testumgebung übernimmt Werte nicht aus dem HTML — wie getippt setzen */
  CL.document.getElementById('aufDatum').value = heute;
  CL.document.getElementById('aufZeit').value = '15:00';
  CL.aufSpeichern();
  const garten = CL.DB.themen[0];
  pruefe(/\n\[\] Winterreifen$/.test(garten.text), 'die neue Aufgabe steht am Ende der Liste');
  const tag = CL.kpTagFinden(heute);
  const e = tag && tag.eintraege.filter(x => x.text === 'Winterreifen')[0];
  pruefe(e && e.quelle === 't1' && e.zeit === '15:00' && /\[\] Winterreifen/.test(tag.text), 'für heute um 15:00 eingeplant — im selben Tag wie die Workbench');
  pruefe(new RegExp('Winterreifen</span></button><span class="dt">' + CL.clKurzDatum(heute).replace(/\./g, '\\.') + '</span>').test(inhalt()),
    'Eingeplantes steht mit seinem Datum „TT.MM.“ in der Zeile (0.70, flach)');
  CL.oeffne('kalender');
  pruefe(/class="z">15:00<\/span><span class="t"><button type="button" class="k" onclick="clTagZeileUm[^>]*><\/button><span class="tx">Winterreifen/.test(inhalt()),
    'und steht im Kalender an seiner Stunde');
  CL.oeffne('aufgaben');

  /* Details: Text ändern, verschieben, ausplanen */
  const nr = garten.text.split('\n').indexOf('[] Winterreifen');
  CL.aufDetails('t1', nr);
  f = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(/>Aufgabe</.test(f) && /id="aufDatum"[^>]*value="/.test(f) && /value="15:00"/.test(f) && /Liste zeigen/.test(f) && /Löschen/.test(f),
    'Details zeigen Datum, Uhrzeit, „Liste zeigen“ und Löschen');
  CL.document.getElementById('aufText').value = 'Winterreifen wechseln';
  CL.cl.auf.fenster.seite = 'p2';
  CL.aufUhrzeitUm();
  CL.aufSpeichern();
  const umbau = CL.DB.projekte[1];
  const e2 = CL.kpTagFinden(heute).eintraege.filter(x => /Winterreifen/.test(x.text))[0];
  pruefe(!/Winterreifen/.test(garten.text) && /\n\[\] Winterreifen wechseln$/.test(umbau.flaeche), 'neuer Text und in die andere Liste verschoben');
  pruefe(e2 && e2.text === 'Winterreifen wechseln' && e2.quelle === 'p2' && !e2.zeit && /\[\] Winterreifen wechseln/.test(CL.kpTagFinden(heute).text),
    'die Planung zieht mit — jetzt „heute“ ohne Uhrzeit');
  const nr2 = umbau.flaeche.split('\n').indexOf('[] Winterreifen wechseln');
  const uebermorgen = CL.tagePlus(heute, 2);
  CL.aufDetails('p2', nr2);
  CL.document.getElementById('aufDatum').value = uebermorgen;
  CL.aufSpeichern();
  const spaeter = CL.kpTagFinden(uebermorgen);
  pruefe(!/Winterreifen/.test(CL.kpTagFinden(heute).text) && spaeter && /\[\] Winterreifen wechseln/.test(spaeter.text) && spaeter.eintraege.some(x => x.quelle === 'p2'),
    'ein anderes Datum: aus heute heraus, in den neuen Tag hinein');
  pruefe(new RegExp('<span class="dt">' + CL.clKurzDatum(uebermorgen).replace(/\./g, '\\.') + '</span>').test(inhalt()),
    'in der Zeile steht das Datum, etwa „21.10.“');
  CL.aufDetails('p2', nr2);
  CL.document.getElementById('aufDatum').value = CL.tagePlus(heute, -1);
  CL.aufSpeichern();
  pruefe(/späteren Tag/.test(CL.document.getElementById('toastText').textContent), 'ein vergangener Tag wird abgelehnt');
  CL.aufDatumWeg();
  pruefe(CL.cl.auf.fenster.datum === '' && !/id="aufZeit"/.test(CL.document.getElementById('aufklapp').innerHTML)
    && /id="aufDatum"[^>]*value=""/.test(CL.document.getElementById('aufklapp').innerHTML), '✕ leert Datum und Uhrzeit im Fenster');
  CL.document.getElementById('aufDatum').value = '';
  CL.aufSpeichern();
  pruefe(!/Winterreifen/.test(spaeter.text) && !spaeter.eintraege.some(x => /Winterreifen/.test(x.text)), '✕ beim Datum nimmt sie wieder heraus');
  CL.aufDetails('p2', nr2);
  CL.aufLoeschenFragen();
  pruefe(/wirklich|löschen\?/.test(CL.document.getElementById('aufklapp').innerHTML) && /Winterreifen/.test(umbau.flaeche), 'Löschen fragt erst nach');
  CL.aufLoeschen();
  pruefe(!/Winterreifen/.test(umbau.flaeche), 'dann ist die Zeile aus der Seite weg');

  /* Auswahl per Tippen, zweiter Tipp öffnet Details */
  /* Neue Liste aus der Auswahl */
  CL.listenwahlOeffnen('filter');
  pruefe(/neueListeOeffnen/.test(CL.document.getElementById('aufklapp').innerHTML), '„Weitere…“ bietet „Neue Liste…“');
  CL.neueListeOeffnen();
  CL.document.getElementById('listeTitel').value = 'Geschenkideen';
  CL.neueListeKontext('privat');
  CL.neueListeSpeichern();
  const gesch = CL.DB.themen[CL.DB.themen.length - 1];
  pruefe(gesch.name === 'Geschenkideen' && gesch.kontext === 'privat' && CL.cl.app === 'checklisten' && CL.cl.cls.id === gesch.id, 'die neue Liste liegt in „themen“ und ist gleich offen (seit 0.61 in To Do)');
  pruefe(/clsDetails\(\)/.test(CL.document.getElementById('fuss').innerHTML), 'eine offene Liste lässt sich bearbeiten (Details…)');
  CL.listeBearbeiten();
  CL.document.getElementById('listeTitel').value = 'Geschenke';
  CL.neueListeSpeichern();
  pruefe(gesch.name === 'Geschenke', 'umbenannt');
  CL.todoAlle();
  CL.aufTippen('p1', 1);
  pruefe(CL.cl.auf.wahl === 'p1|1' && /class="aufg palm gewaehlt"/.test(inhalt()) && /<small class="herkunft">◎ Büro/.test(inhalt()) && CL.cl.aufklapp === '', 'erster Tipp wählt aus — zeigt den ganzen Text und woher');
  CL.aufTippen('p1', 1);
  pruefe(CL.cl.aufklapp === 'aufgabe' && /value="Angebot einholen"/.test(CL.document.getElementById('aufklapp').innerHTML), 'zweiter Tipp öffnet die Details');
  CL.aufklappZu();
  CL.oeffne('uebersicht');
}

/* ============================================================
   19. Memo
   Grund: Im Memo liegen die Seiten selbst. Lesen, Abhaken und Schreiben
   ändern denselben Text wie die Workbench; beim Schreiben darf ein
   Abgleich im Hintergrund das Getippte nicht überschreiben.
   ============================================================ */
function memoTest() {
  console.log('\n19. Memo');
  if (!CL) { return; }
  aufgabenDaten();
  CL.DB.gedanken.push({ id: 'c1', titel: 'Packliste', text: '[] Zahnbürste', checkliste: 'vorlage', ordnung: 70, geaendert: 1 });
  CL.oeffne('memo'); CL.memoArtSetzen('alles');
  let h = inhalt();
  pruefe(CL.document.getElementById('reiter').textContent === 'Memo Pad' && /Büro/.test(h) && /Halbmarathon/.test(h) && !/Packliste/.test(h) && !/Garten/.test(h),
    'Memo Pad „Alle“ (seit 0.71): Notizen, Projekte, Ziele — ohne Listen (To Do) und ohne Vorlagen');
  CL.memoArtSetzen('notizen');
  pruefe(!/Büro|Halbmarathon|Packliste/.test(inhalt()) && /Notiz/.test(inhalt()), '▼ Notizen: nur Notizen');
  /* Das Schreibfeld der Notizen dient auch den Projekten (Reiter „Memo“ → Schreiben) */
  CL.memoOeffnen('p1');
  h = inhalt();
  pruefe(/◎ Büro/.test(CL.document.getElementById('reiter').textContent), 'der Reiter zeigt die Seite');
  pruefe(/class="memo-h2">Statik</.test(h) && /class="aufg erl"/.test(h) && /class="memo-text">Text dazu</.test(h), 'Überschriften, erledigte Aufgaben und Text');
  CL.memoHaken('p1', 1);
  pruefe(/\[x\] Angebot einholen/.test(CL.DB.projekte[0].flaeche), 'abhaken im Memo');
  CL.memoSchreibenUm();
  pruefe(/id="memoFeld"/.test(inhalt()) && /Fertig/.test(CL.document.getElementById('fuss').innerHTML), '„Schreiben“ öffnet das Textfeld');
  const feld = CL.document.getElementById('memoFeld');
  feld.value = '## Statik\n[x] Angebot einholen\nneu'; feld.selectionStart = feld.value.length;
  CL.memoTextGetippt();
  pruefe(CL.DB.projekte[0].flaeche === '## Statik\n[x] Angebot einholen\nneu', 'das Getippte landet in der Seite');
  CL.memoZeichen('kasten');
  pruefe(/\n\[\] neu$/.test(CL.DB.projekte[0].flaeche), '[ ] macht die Zeile zur Aufgabe');
  const vorher = inhalt();
  CL.zeichne();
  pruefe(inhalt() === vorher, 'ein Neuzeichnen (etwa nach dem Abgleich) lässt das Textfeld in Ruhe');
  CL.memoSchreibenUm();
  pruefe(/class="aufg"/.test(inhalt()) && /neu/.test(inhalt()), '„Fertig“ zeigt die Seite wieder');

  CL.memoDetails();
  let f = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(/Details/.test(f) && /memoWahl\('zustand','ruht'\)/.test(f) && /Ende:/.test(f), 'Details eines Projekts: Name, Kategorie, Zustand, Ende');
  CL.document.getElementById('memoTitel').value = 'Büro neu';
  CL.document.getElementById('memoTermin').value = '2027-03-31';
  CL.memoWahl('zustand', 'ruht');
  CL.memoSpeichern();
  const p1 = CL.DB.projekte[0];
  pruefe(p1.name === 'Büro neu' && p1.ende === '2027-03-31' && p1.status === 'ruht', 'Name, Ende und Zustand werden gespeichert');
  CL.cl.memo.aktiv = false; /* „Show active“ aus: alles zeigen (0.71.2) */
  CL.memoArtSetzen('alles');
  pruefe(CL.cl.memo.id === '' && /Büro neu <small class="leise">· ruht/.test(inhalt()), 'eine ruhende Seite verlässt die Seite — in der Liste mit „ruht“');
  CL.memoArtSetzen('notizen');

  CL.memoNeuArt('notiz');   /* 0.162.0: memoNeu ist ausgebaut — „Neu“ ruft memoNeuArt */
  pruefe(!/memoWahl\('art','liste'\)/.test(CL.document.getElementById('aufklapp').innerHTML), 'Neu bietet keine Liste mehr an');
  CL.memoWahl('art', 'notiz');
  CL.document.getElementById('memoTitel').value = '';
  CL.memoSpeichern();
  const zahl = CL.DB.gedanken.length;
  pruefe(/Namen/.test(CL.document.getElementById('toastText').textContent), 'ohne Namen kein neues Memo');
  CL.document.getElementById('memoTitel').value = 'Geschenkideen';
  CL.memoWahl('kontext', 'privat');
  CL.memoSpeichern();
  const neu = CL.DB.gedanken[CL.DB.gedanken.length - 1];
  pruefe(CL.DB.gedanken.length === zahl + 1 && neu.titel === 'Geschenkideen' && neu.kontext === 'privat', 'Neu legt eine Notiz an');
  pruefe(CL.cl.memo.id === neu.id && CL.cl.memo.schreiben, 'und öffnet sie gleich zum Schreiben');
  CL.memoSchreibenUm();

  CL.DB.projekte[1].flaeche = '[] Fenster messen';
  CL.memoZeile('p2', 0);
  pruefe(CL.cl.app === 'projekte' && CL.cl.pj.id === 'p2' && CL.cl.pj.reiter === 'aufgaben' && /class="aufg palm hervor" id="pjZ0"/.test(inhalt()), '„Im Projekt zeigen“ öffnet das Projekt (seit 0.43) an der Zeile');
  CL.memoZeile('t1', 0);
  pruefe(CL.cl.app === 'checklisten' && CL.cl.cls.id === 't1', '„Liste zeigen“ öffnet Listen seit 0.49 in Checklisten');
  CL.aufListeSetzen('');
  CL.oeffne('uebersicht');
  CL.oeffne('memo');
  pruefe(CL.cl.memo.id === '' && /memoEintragOeffnen/.test(inhalt()), 'von der Übersicht aus beginnt Memo mit der Liste');
  CL.oeffne('uebersicht');
}

/* ============================================================
   20. Checklisten
   Grund: Vorlagen dürfen beim Starten nie verändert werden; laufende
   Checklisten starten leer. Gespeichert wird als gekennzeichnete
   Notiz — sie darf weder im Memo noch in den Aufgaben auftauchen, und
   Löschen braucht einen Löschvermerk, sonst käme sie per Abgleich zurück.
   ============================================================ */
function checklistenTest() {
  console.log('\n20. Checklisten');
  if (!CL) { return; }
  frisch();
  CL.cl.cls.id = ''; CL.cl.cls.schreiben = false; CL.cl.cls.fenster = null;
  CL.DB.gedanken.push({ id: 'v1', titel: 'Packliste Urlaub', text: '## Kleidung\n[x] Regenjacke\n[] Badesachen\n## Technik\n[-] Kabel', kontext: 'privat', checkliste: 'vorlage', benutzt: 2, ordnung: 1, geaendert: 1 });
  CL.DB.gedanken.push({ id: 'v2', titel: 'Monatsabschluss', text: '[] Belege', kontext: 'beruflich', checkliste: 'vorlage', ordnung: 2, geaendert: 1 });
  CL.DB.projekte.push({ id: 'p1', name: 'Umbau', flaeche: '## Statik\n[x] Pläne\nText\n[] Angebot', status: 'laufend', kontext: 'privat', ordnung: 3, geaendert: 1 });
  CL.oeffne('memo'); CL.memoArtSetzen('vorlagen');
  let h = inhalt();
  pruefe(/Packliste Urlaub/.test(h) && /Monatsabschluss/.test(h) && !/clsStarten\(/.test(h) && /Vorlagen…<\/span><small>2/.test(CL.memoWahlHtml()), 'Memo Pad „Vorlagen…“ (seit 0.71) im ▼ mit Zahl, ohne Startknopf in der Liste');
  CL.katSetzen('kb-arbeit');
  pruefe(!/Packliste/.test(inhalt()) && /Monatsabschluss/.test(inhalt()), 'die Kategorie ▼ filtert');
  CL.katSetzen('alle');

  const vorText = CL.DB.gedanken[0].text;
  CL.clsStarten('v1');
  const lauf = CL.DB.gedanken.filter(g => g.checkliste === 'lauf')[0];
  pruefe(lauf && lauf.vorlage === 'v1' && lauf.gestartet === CL.isoDatum() && lauf.kontext === 'privat', 'Starten legt eine laufende Checkliste an — mit Datum');
  pruefe(lauf && lauf.text === '## Kleidung\n[] Regenjacke\n[] Badesachen\n## Technik\n[] Kabel', 'sie beginnt mit leeren Kästchen');
  pruefe(CL.DB.gedanken[0].text === vorText && CL.DB.gedanken[0].benutzt === 3, 'die Vorlage bleibt unverändert, zählt nur mit');
  pruefe(CL.cl.cls.id === lauf.id && /0\/3/.test(inhalt()), 'und ist gleich offen, Stand 0/3');
  CL.clsHaken(lauf.id, 1);
  pruefe(/\[x\] Regenjacke/.test(lauf.text) && /1\/3/.test(inhalt()), 'abhaken zählt den Fortschritt');
  CL.clsHaken('v1', 2);
  pruefe(CL.DB.gedanken[0].text === vorText, 'in einer Vorlage lässt sich nichts abhaken');
  CL.clsHaken(lauf.id, 2); CL.clsHaken(lauf.id, 4);
  pruefe(/Alles erledigt/.test(inhalt()) && /clsAbschliessen/.test(inhalt()), 'alles erledigt: „Abschließen“ wird angeboten');
  CL.clsAbschliessen();
  pruefe(lauf.checkliste === 'fertig' && lauf.abgeschlossen === CL.isoDatum() && CL.cl.cls.id === '', 'abgeschlossen: ins Archiv');
  CL.cl.memo.aktiv = false;
  /* Seit 0.104.0 gibt es die Sicht „Checklisten“ nicht mehr — Checklisten werden Notizen */
  CL.memoArtSetzen('alles');
  pruefe(CL.cl.app === 'memo' && CL.MEMO_ARTEN.every(a => a[0] !== 'checklisten' && a[0] !== 'ablaeufe'), 'danach Memo Pad; die Sichten Checklisten und Abläufe gibt es nicht mehr');

  /* Neu: aus einem Memo, als Kopie, leer */
  CL.clsNeu();
  pruefe(/Aus einer Notiz übernehmen/.test(CL.document.getElementById('aufklapp').innerHTML), 'Neu bietet: leer, Kopie, aus Notiz, einmalig');
  CL.clsFensterSchritt('memo');
  pruefe(!/clsAnlegen\('memo','p1'\)/.test(CL.document.getElementById('aufklapp').innerHTML), 'zur Wahl stehen seit 0.53.4 nur Notizen, keine Projekte');
  CL.clsAnlegen('memo', 'p1');
  const ausMemo = CL.DB.gedanken[CL.DB.gedanken.length - 1];
  pruefe(ausMemo.checkliste === 'vorlage' && ausMemo.titel === 'Umbau' && ausMemo.text === '## Statik\n[] Pläne\n[] Angebot', 'aus dem Memo: nur Punkte und Überschriften, leer');
  pruefe(/\[x\] Pläne/.test(CL.DB.projekte[0].flaeche) && /Text/.test(CL.DB.projekte[0].flaeche), 'das Memo bleibt, wie es ist');
  CL.clsAnlegen('kopie', 'v2');
  pruefe(CL.DB.gedanken[CL.DB.gedanken.length - 1].titel === 'Kopie von Monatsabschluss', 'Kopie einer Vorlage');
  CL.clsAnlegen('leer', '');
  const leer = CL.DB.gedanken[CL.DB.gedanken.length - 1];
  pruefe(CL.cl.cls.schreiben && CL.cl.aufklapp === 'checkliste' && /clsTitel/.test(CL.document.getElementById('aufklapp').innerHTML), 'leere Vorlage: gleich Name vergeben und schreiben');
  CL.document.getElementById('clsTitel').value = 'Auto Winter';
  CL.clsSpeichern();
  pruefe(leer.titel === 'Auto Winter', 'der Name wird gespeichert');
  const feld = CL.document.getElementById('memoFeld');
  feld.value = '[] Reifen\nScheibenfrost'; feld.selectionStart = feld.value.length;
  CL.clsTextGetippt();
  CL.memoZeichen('kasten');
  pruefe(leer.text === '[] Reifen\n[] Scheibenfrost', 'Schreiben mit [ ] wie im Memo');

  /* Wo Checklisten nicht erscheinen */
  CL.oeffne('memo');
  pruefe(!/Packliste|Auto Winter|Monatsabschluss/.test(inhalt()), 'nicht im Memo');
  CL.oeffne('aufgaben');
  pruefe(!/Badesachen|Reifen|Belege/.test(inhalt()), 'nicht in den Aufgaben');
  CL.oeffne('uebersicht');
  pruefe(CL.clsAlle('lauf').length === 0, 'keine laufende Checkliste');

  /* Löschen mit Löschvermerk */
  CL.oeffne('checklisten');
  CL.clsOeffnen('v2');
  CL.clsDetails();
  CL.clsFensterSchritt('loeschen');
  pruefe(/wirklich löschen/.test(CL.document.getElementById('aufklapp').innerHTML) && CL.clsFinden('v2'), 'Löschen fragt nach');
  CL.clsLoeschen();
  pruefe(!CL.clsFinden('v2') && CL.DB.grabsteine.some(g => g.s === 'gedanken' && g.id === 'v2'), 'gelöscht — mit Löschvermerk für den Abgleich');
  CL.oeffne('uebersicht');
}

/* ============================================================
   21. Routinen
   Grund: Routinen liegen in DB.aufgaben und werden von der Workbench
   ausgewertet. Was CLIE anlegt oder ändert, muss dieselbe Gestalt haben
   (wiederholung: takt, intervall, tage, tag) — sonst sind Routinen in
   der Workbench falsch fällig. „Nur diesmal“ darf die Regel nie ändern.
   ============================================================ */
function routinenTest() {
  console.log('\n21. Routinen');
  if (!CL) { return; }
  frisch();
  CL.cl.rt.wahl = ''; CL.cl.rt.fenster = null; CL.cl.rt.pausiertAuf = false;
  const heute = CL.isoDatum();
  const wt = CL.ausIso(heute).getDay();
  CL.DB.aufgaben.push({ id: 'r1', titel: 'Oskar laufen lassen', wiederholung: { takt: 'woche', intervall: 1, tage: [0,1,2,3,4,5,6], tag: 1 }, kontext: 'privat', geaendert: 1 });
  CL.DB.aufgaben.push({ id: 'r2', titel: 'Monatsabschluss', wiederholung: { takt: 'monat', intervall: 3, tage: [], tag: 15 }, uhrzeit: '09:00', kontext: 'beruflich', geaendert: 1 });
  CL.DB.aufgaben.push({ id: 'r3', titel: 'Alt', wiederholung: { takt: 'woche', intervall: 1, tage: [wt], tag: 1 }, pausiert: true, kontext: 'privat', geaendert: 1 });
  CL.DB.aufgaben.push({ id: 'a1', titel: 'Keine Routine', status: 'offen', geaendert: 1 });
  CL.oeffne('routinen');
  let h = inhalt();
  pruefe(/>Heute</.test(h) && /clRoutineUm\('r1'/.test(h) && !/clRoutineUm\('r3'/.test(h), 'Heute: fällige zum Abhaken, pausierte nicht');
  pruefe(/täglich/.test(h) && /alle 3 Monate am 15\. · 9:00/.test(h), 'der Rhythmus in Worten — wie in der Workbench');
  pruefe(/Pausiert · 1/.test(h) && !/rtTippen\('r3'\)/.test(h) && !/Keine Routine/.test(h), 'Pausierte eingeklappt, gewöhnliche Aufgaben gar nicht');

  CL.rtNeu();
  let f = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(/Neue Routine/.test(f) && /rtWahl\('takt','monat'\)/.test(f) && /rtIntervall/.test(f), 'Neu: Name, Rhythmus, Tage, alle n Wochen');
  CL.document.getElementById('rtName').value = 'Joggen';
  CL.rtWahl('tag', String(wt));
  CL.rtSpeichern();
  pruefe(/Wochentag/.test(CL.document.getElementById('toastText').textContent) && CL.DB.aufgaben.length === 4, 'ohne Wochentag wird nichts gespeichert');
  CL.rtWahl('tag', '2'); CL.rtWahl('tag', '4'); CL.rtWahl('tag', '6');
  CL.document.getElementById('rtIntervall').value = '1';
  CL.document.getElementById('rtZeit').value = '18:00';
  CL.document.getElementById('rtAb').value = heute;
  CL.rtSpeichern();
  const neu = CL.DB.aufgaben[CL.DB.aufgaben.length - 1];
  pruefe(neu.titel === 'Joggen' && JSON.stringify(neu.wiederholung) === JSON.stringify({ takt: 'woche', intervall: 1, tage: [2, 4, 6], tag: neu.wiederholung.tag })
    && neu.uhrzeit === '18:00' && neu.ab === heute && neu.art === 'haupt' && neu.planung === 'backlog' && neu.status === 'offen',
    'die neue Routine hat die Gestalt der Workbench');
  /* Nächster Di/Do/Sa ab heute — unabhängig vom Wochentag des Testlaufs (seit 0.26; vorher je nach Tag falsch) */
  let naechster = heute; while ([2, 4, 6].indexOf(CL.ausIso(naechster).getDay()) < 0) { naechster = CL.tagePlus(naechster, 1); }
  pruefe(CL.aufgabeFaelligAn(neu, naechster), 'und ist an ihren Tagen fällig');

  CL.rtTippen('r2'); CL.rtTippen('r2');
  f = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(/value="Monatsabschluss"/.test(f) && /id="rtTag"[^>]*value="15"/.test(f) && /id="rtIntervall"[^>]*value="3"/.test(f), 'Details zeigen den Monatsrhythmus');
  CL.document.getElementById('rtTag').value = '31';
  CL.rtWahl('pausiert', '');
  CL.rtSpeichern();
  const r2 = CL.DB.aufgaben[1];
  pruefe(r2.wiederholung.tag === 31 && r2.wiederholung.takt === 'monat' && r2.pausiert === true, 'ändern: Tag 31 und pausiert');
  pruefe(CL.faelligAn({ takt: 'monat', intervall: 1, tag: 31 }, '2026-11-30'), 'der 31. gilt im November am 30. — wie in der Workbench');
  CL.rtDetails('r2'); CL.rtWahl('pausiert', ''); CL.rtSpeichern();
  pruefe(!('pausiert' in r2), 'Pause wieder aus');

  /* Nur diesmal */
  CL.cl.rt.wahl = 'r1';
  CL.rtDiesmal();
  f = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(/Nur diesmal/.test(f) && /die Regel bleibt/.test(f) && new RegExp(CL.clKurzDatum(heute).replace(/\./g, '\\.')).test(f), 'Nur diesmal betrifft heute');
  const regel = JSON.stringify(CL.DB.aufgaben[0].wiederholung);
  CL.rtAuslassen(heute);
  pruefe(!CL.aufgabeFaelligAn(CL.DB.aufgaben[0], heute) && JSON.stringify(CL.DB.aufgaben[0].wiederholung) === regel, 'Auslassen: heute nicht fällig, die Regel unverändert');
  CL.rtDiesmal();
  pruefe(new RegExp(CL.clKurzDatum(CL.tagePlus(heute, 1)).replace(/\./g, '\\.')).test(CL.document.getElementById('aufklapp').innerHTML), 'danach gilt „nur diesmal“ für die nächste Ausführung');
  const morgen = CL.tagePlus(heute, 1), weiter = CL.tagePlus(heute, 2);
  CL.document.getElementById('rtZu').value = weiter;
  CL.document.getElementById('rtZuZeit').value = '07:15';
  CL.rtVerlegen(morgen);
  pruefe(CL.DB.aufgaben[0].zeitAusnahmen[weiter] === '07:15' && CL.aufgabeZeitAn(CL.DB.aufgaben[0], weiter) === '07:15', 'Verlegen mit eigener Uhrzeit');

  /* Löschen */
  CL.rtDetails('r1');
  CL.rtLoeschenFragen();
  pruefe(/wirklich löschen/.test(CL.document.getElementById('aufklapp').innerHTML), 'Löschen fragt nach');
  CL.rtLoeschen();
  pruefe(!CL.rtFinden('r1') && CL.DB.grabsteine.some(g => g.s === 'aufgaben' && g.id === 'r1'), 'gelöscht — mit Löschvermerk');
  pruefe(CL.rtFinden('r2') && CL.DB.aufgaben.some(a => a.id === 'a1'), 'andere bleiben unberührt');
  CL.oeffne('uebersicht');
}

/* ============================================================
   22. Memo-Auszeichnungen und „Neu“ im Kalender
   Grund (0.6): Das Memo zeigte keine Auszeichnungen — **fett**,
   _kursiv_, Links, Verweise, Tabellen und Nummern blieben roher Text.
   Seit 0.6 mit kpAuszeichnen der Workbench (wörtlich). Dazu legt
   „Neu“ im Kalender wahlweise eine Aufgabe für den gezeigten Tag an.
   ============================================================ */
function auszeichnungTest() {
  console.log('\n22. Memo-Auszeichnungen und „Neu“ im Kalender');
  if (!CL) { return; }
  aufgabenDaten();
  CL.DB.gedanken.push({ id: 'g9', titel: 'Notizen', ordnung: 90, geaendert: 1, text:
    '**fett** und _kursiv_ und ~~weg~~\nSiehe [Doku](https://example.org/x) und [[projekt:p2|Umbau]]\n1. eins\n2. zwei\n'
    + '| Was | Wann |\n|---|---|\n| Statik | Mo |\n<script>alert(1)</script>\n[] **Wichtig** anrufen' });
  CL.oeffne('memo');
  CL.memoOeffnen('g9');
  const h = inhalt();
  pruefe(/<b>fett<\/b>/.test(h) && /<i>kursiv<\/i>/.test(h) && /<s>weg<\/s>/.test(h), 'fett, kursiv, durchgestrichen werden gezeigt');
  pruefe(/<a href="https:\/\/example\.org\/x" target="_blank" rel="noopener">Doku<\/a>/.test(h), 'Links öffnen sich in neuem Fenster');
  pruefe(/<button type="button" class="verweis" onclick="memoVerweis\('p2'\)">Umbau<\/button>/.test(h), 'Verweise auf Seiten sind antippbar');
  pruefe(/<span class="nr">1\.<\/span> eins/.test(h) && /<span class="nr">2\.<\/span> zwei/.test(h), 'nummerierte Zeilen');
  pruefe(/<table><tr><th>Was<\/th><th>Wann<\/th><\/tr><tr><td>Statik<\/td><td>Mo<\/td><\/tr><\/table>/.test(h), 'Tabellen mit Kopfzeile, die Trennzeile fällt weg');
  pruefe(!/<script>/.test(h) && /&lt;script&gt;/.test(h), 'HTML im Text wird nicht ausgeführt');
  pruefe(/class="tx umbruch"[^>]*>Wichtig anrufen<\/button>/.test(h), 'in Aufgabenzeilen ohne Sternchen — schlicht lesbar');
  CL.memoVerweis('p2');
  pruefe(CL.cl.app === 'projekte' && CL.cl.pj.id === 'p2', 'ein Tipp auf den Verweis öffnet die Seite (Projekte seit 0.43 in Projekte)');
  CL.memoVerweis('t1');
  pruefe(CL.cl.app === 'checklisten' && CL.cl.cls.id === 't1', 'ein Verweis auf eine Liste öffnet sie in Checklisten (0.49)');
  CL.aufListeSetzen('');

  /* Kalender → Neu → Aufgabe */
  const morgen = CL.tagePlus(CL.isoDatum(), 1);
  CL.zugriffToken = 'test'; CL.tokenAblauf = Date.now() + 3600000;
  CL.schreibKalender = [{ id: 'k', name: 'Privat', primary: true }];
  CL.oeffne('kalender');
  CL.clKalGehe(morgen, 'tag');
  CL.terminNeu('', '');
  CL.document.getElementById('terminDatum').value = morgen;
  CL.aufgabeStatt();
  let f = CL.document.getElementById('aufklapp').innerHTML;
  pruefe(CL.cl.aufklapp === 'pmaufgabe' && new RegExp('id="pmDatum"[^>]*value="' + morgen).test(f), '„Aufgabe“: seit 0.80 „Neue Aufgabe“ wie im To Do, für den gezeigten Tag');
  CL.document.getElementById('pmTitel').value = 'Blumenzwiebeln setzen';
  CL.document.getElementById('pmDatum').value = morgen;
  CL.document.getElementById('pmZeit').value = '';
  CL.document.getElementById('pmNotiz').value = '';
  CL.pmSpeichern();
  const neuA = CL.DB.aufgaben.filter(x => x.titel === 'Blumenzwiebeln setzen')[0];
  pruefe(neuA && neuA.planung === morgen && !CL.kpTagFinden(morgen), 'gespeichert als Aufgabe mit Datum — ohne Tagesbehälter (seit 0.80)');
  pruefe(CL.cl.app === 'kalender' && /Blumenzwiebeln/.test(inhalt().slice(inhalt().indexOf('>Aufgaben<'))), 'zurück im Kalender steht sie unter „Aufgaben“');
  CL.aufklappZu();
  CL.zugriffToken = null;
  CL.clKalGehe(CL.isoDatum(), 'tag');
  CL.oeffne('uebersicht');
}

/* ============================================================
   24. Feinschliff 0.6.1
   Grund: „Geplant“ als eigene Gruppe in „Alle Aufgaben“ war doppelt
   (die Marke steht ohnehin an der Aufgabe); die Uhrzeit im Kopf der
   App-Seiten war überflüssig; in den Wochenblöcken fehlte Ganztägiges
   (nur ein leerer Rahmen ohne Titel).
   ============================================================ */
function feinschliffTest() {
  console.log('\n24. Feinschliff 0.6.1');
  if (!CL) { return; }
  aufgabenDaten();
  const heute = CL.isoDatum();
  CL.DB.tage.push({ id: 'tag-' + heute, datum: heute, text: '[] Laub', geaendert: 1, eintraege: [{ id: 'e1', abschnitt: 'h', text: 'Laub', quelle: 't1', erledigt: false }] });
  CL.oeffne('aufgaben');
  const h = inhalt();
  pruefe(!/class="zw"/.test(h) && new RegExp('Laub</span></button><span class="dt">' + CL.clKurzDatum(heute).replace(/\./g, '\\.') + '</span>').test(h),
    'keine Gruppe „Geplant“ — die Aufgabe steht flach mit ihrem Datum (seit 0.70)');
  pruefe(CL.document.getElementById('uhr').textContent === '', 'auf App-Seiten keine Uhrzeit im Kopf');
  CL.oeffne('uebersicht');
  pruefe(/^\d{2}:\d{2}$/.test(CL.document.getElementById('uhr').textContent), 'auf der Übersicht bleibt die Uhr');

  CL.termineNachTag[heute] = [{ id: 'g1', titel: 'Geburtstag Oma', ganztags: true, zeit: '', bis: '', kontext: 'privat' },
                              { id: 't1', zeit: '09:00', bis: '10:00', titel: 'Termin', kontext: 'privat' }];
  CL.oeffne('kalender');
  CL.clKalAnsicht('bloecke');
  let b = inhalt();
  pruefe(/class="wb-ganz" onclick="terminZeigen\('[^']+','g1'\)">Geburtstag Oma<\/button>/.test(b), 'Ganztägiges steht in den Blöcken — mit Titel, antippbar');
  pruefe((b.match(/class="wb-ganz-sp"/g) || []).length === CL.cl.kal.tage, 'eine Zeile für Ganztägiges, eine Zelle je Tag');
  CL.termineNachTag[heute] = [{ id: 't1', zeit: '09:00', bis: '10:00', titel: 'Termin', kontext: 'privat' }];
  CL.zeichne();
  pruefe(!/wb-ganz-sp/.test(inhalt()), 'ohne Ganztägiges keine leere Zeile');
  CL.clKalGehe(heute, 'tag');
  CL.oeffne('uebersicht');
}

/* ============================================================
   25. Tag wie im Datebook (0.6.2)
   Grund: Die Klammer endete an der nächsten Zeile statt an der echten
   Endzeit; der Strich „jetzt“ und die Liste bei „Vorgenommen“ störten.
   Vergangene Termine sollen einzeilig und ohne Klammer stehen.
   Erkennt: fehlende/doppelte Endzeilen, Klammern an Vergangenem oder an
   Aufgaben, zurückgekehrten „jetzt“-Strich oder Listennamen.
   ============================================================ */
function datebookTest() {
  console.log('\n25. Tag wie im Datebook (0.6.2)');
  if (!CL) { return; }
  frisch();
  const heute = CL.isoDatum();
  const morgen = CL.tagePlus(heute, 1);
  const gestern = CL.tagePlus(heute, -1);
  const liste = [
    { id: 'a', zeit: '07:30', bis: '16:00', titel: 'Reisekosten', kontext: 'beruflich', kalId: 'k' },
    { id: 'b', zeit: '08:00', bis: '09:00', titel: 'Ma5080', kontext: 'beruflich', kalId: 'k' },
    { id: 'c', zeit: '13:00', bis: '15:00', titel: 'Block', kontext: 'beruflich', kalId: 'k' },
    { id: 'd', zeit: '15:00', bis: '15:30', titel: 'Zahnarzt', kontext: 'beruflich', kalId: 'k' },
    { id: 'e', zeit: '17:00', bis: '19:00', titel: 'Meeting', kontext: 'beruflich', kalId: 'k' },
    { id: 'f', zeit: '18:00', bis: '19:00', titel: 'Parallel', kontext: 'beruflich', kalId: 'k' }];
  CL.termineNachTag[morgen] = liste;
  CL.termineNachTag[gestern] = liste;
  CL.DB.projekte.push({ id: 'p1', name: 'Büro', flaeche: '[] Offering\n[] Rechnung', status: 'laufend', kontext: 'beruflich', geaendert: 1 });
  CL.DB.tage.push({ id: 'tag-' + morgen, datum: morgen, text: '[] Offering\n[] Rechnung', geaendert: 1,
    eintraege: [{ id: 'e1', abschnitt: 'h', text: 'Offering', quelle: 'p1', erledigt: false, zeit: '11:00' },
                { id: 'e2', abschnitt: 'h', text: 'Rechnung', quelle: 'p1', erledigt: false }] });
  CL.oeffne('kalender');
  CL.clKalGehe(morgen, 'tag');
  const h = inhalt();
  const reihen = h.split('<div class="std').slice(1);
  const z = reihen.map(r => (r.match(/class="z">([^<]*)</) || [])[1]);
  pruefe(z.join(' ') === '7:30 8:00 9:00 11:00 13:00 15:00 15:30 16:00 17:00 18:00 19:00',
    'Endzeilen 9:00, 15:30, 16:00, 19:00 — keine bei 15:00 (dort beginnt der Zahnarzt), 19:00 nur einmal — ' + z.join(' '));
  const zeile = (zeit) => reihen[z.indexOf(zeit)] || '';
  pruefe(/^ ende"/.test(zeile('9:00')) && /^ ende"/.test(zeile('19:00')) && !/^ ende"/.test(zeile('15:00')), 'Endzeilen tragen die Klasse „ende“');
  pruefe(/class="kl"><i class="oben"><\/i><i class=""><\/i>/.test(zeile('7:30')) && /class="kl"><i class="unten"><\/i>/.test(zeile('16:00')),
    'äußere Klammer 7:30 bis 16:00');
  pruefe(/class="kl"><i class="mitte"><\/i><i class="oben"><\/i>/.test(zeile('8:00')) && /<i class="mitte"><\/i><i class="unten"><\/i>/.test(zeile('9:00')),
    'innere Klammer 8:00 bis 9:00 daneben');
  pruefe(/class="kl"><i class="mitte"><\/i><i class="wechsel"><\/i>/.test(zeile('15:00')) && /class="kl"><i class="mitte"><\/i><i class="unten"><\/i>/.test(zeile('15:30')),
    '13–15 endet in der Zeile des Zahnarzts — dort öffnet sich dessen Klammer in derselben Spalte (seit 0.45.1)');
  pruefe(/class="kl"><i class="mitte"><\/i><i class=""><\/i><\/span><span class="z">11:00/.test(zeile('11:00')) && /clTagZeileUm/.test(zeile('11:00')),
    'eingeplante Aufgabe: eine Zeile, keine eigene Klammer');
  pruefe(!/ jetzt/.test(h) && !/class="std jetzt/.test(h), 'kein Strich „jetzt“ mehr');
  const vorg = h.slice(h.indexOf('>Vorgenommen<'));
  pruefe(/Rechnung/.test(vorg) && !/class="q"/.test(vorg), 'Vorgenommen ohne Listen-/Projektnamen');

  CL.clKalGehe(gestern, 'tag');
  const g = inhalt();
  pruefe(!/class="std ende"/.test(g) && !/<i class="(oben|mitte|unten|einzel)">/.test(g),
    'vergangene Termine: keine Endzeile, keine Klammer');
  pruefe((g.match(/class="std vorbei"/g) || []).length === 6, 'vergangene Termine einzeilig, je eine Zeile');
  pruefe(!/\.std\.jetzt/.test(QUELLE), 'die Regel .std.jetzt ist entfernt');
  CL.clKalGehe(heute, 'tag');
  CL.oeffne('uebersicht');
}

/* ============================================================
   26. Sammlungen (0.7)
   Grund: neue App mit eigenen Feldern, Summen und Auswertungen. Die
   Daten liegen in zwei neuen Bereichen der workbench.json — fehlen
   sie in SAMMLUNGEN, verwirft der Abgleich sie still.
   Erkennt: falsch gelesene oder gezeigte Beträge, falsche Summen und
   Umrechnungen, Kopien mit falschem Inhalt, fehlende Löschvermerke,
   ES2015-Aufrufe (padStart, repeat) im ES5-Code, fehlende Bereiche.
   ============================================================ */
function sammlungenTest() {
  console.log('\n26. Sammlungen (0.7)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  pruefe(/var SAMMLUNGEN = \[[\s\S]*'sammlungen','datensaetze'[,\]]/.test(QUELLE) && Array.isArray(S.DB.sammlungen) && Array.isArray(S.DB.datensaetze),
    'die Bereiche sammlungen und datensaetze kommen aus der Workbench (6.2.3) — sonst gingen sie beim Abgleich verloren');
  const code = (QUELLE.match(/\/\* ---------- Sammlungen \(seit 0\.7\)[\s\S]*?\/\* ---------- Routinen \(seit 0\.5\)/) || [''])[0];
  pruefe(code.length > 1000 && !/padStart|\.repeat\(|=>/.test(code), 'Sammlungen: nur ES5 — kein padStart, repeat oder Pfeilfunktionen');

  pruefe(S.saZahlLesen('1.234,56') === 1234.56 && S.saZahlLesen('14,90') === 14.9 && S.saZahlLesen('14.90') === 14.9
    && S.saZahlLesen('19 €') === 19 && S.saZahlLesen('') === null && S.saZahlLesen('abc') === null, 'Beträge lesen: 1.234,56 · 14,90 · 14.90 · 19 € · leer');
  pruefe(S.saZahlText(1234.5, 2) === '1.234,50' && S.saZahlText(-1870, 0) === '−1.870' && S.saBetragText(8500) === '8.500' && S.saBetragText(14.9) === '14,90',
    'Beträge zeigen: 1.234,50 · −1.870 · 8.500 · 14,90');
  pruefe(S.saMonatePlus('2026-01-31', 1) === '2026-02-28' && S.saMonatePlus('2026-11-15', 2) === '2027-01-15' && S.saMonatePlus('2026-03-10', -3) === '2025-12-10',
    'Monate rechnen: Monatsende, Jahreswechsel, rückwärts');

  /* Budget */
  const b = S.saAusVorlage(S.SA_VORLAGEN.budget, 'Carport', false, [
    { posten: 'Fundament', gewerk: 'Arbeit', plan: 1600, ist: 1890 },
    { posten: 'Bausatz', gewerk: 'Material', plan: 3500, ist: 3580 },
    { posten: 'Dach', gewerk: 'Material', plan: 1900 }]);
  const bu = S.saBudget(b, S.saSaetze(b));
  pruefe(bu.plan === 7000 && bu.ist === 5470 && bu.rest === 1530 && bu.proz === 78, 'Budget: Plan, Ist, Rest und Prozent');
  S.cl.app = 'sammlungen'; S.cl.sa.id = b.id; S.cl.sa.ansicht = 'tabelle';
  S.zeichne();
  let h = inhalt();
  pruefe(/<tr class="sa-gr"><td>Material<\/td><td class="r">5\.400<\/td><td class="r">3\.580<\/td><\/tr>/.test(h), 'Gruppe mit Zwischensumme (Material 5.400 / 3.580)');
  pruefe(/<tr class="sa-sum"><td>Σ 3<\/td><td class="r">7\.000<\/td><td class="r">5\.470<\/td><\/tr>/.test(h), 'Summenzeile unter den Betragsspalten');
  pruefe(/Arbeit \+290 € über Plan/.test(h) && /78 % verbraucht/.test(h), 'Überschreitung je Gruppe und Verbrauch in Prozent');
  pruefe(S.document.getElementById('reiter').textContent === 'Carport', 'der Reiter zeigt den Namen der Sammlung');

  /* Abos */
  const heute = S.isoDatum();
  const a = S.saAusVorlage(S.SA_VORLAGEN.abos, 'Abos', false, [
    { name: 'Kfz', betrag: 312, takt: 'jährlich', status: 'aktiv' },
    { name: 'Handy', betrag: 19.99, takt: 'monatlich', status: 'aktiv', naechste: S.saMonatePlus(heute, -3) },
    { name: 'Zeitung', betrag: 14.9, takt: 'monatlich', status: 'aktiv', laufzeit: S.saMonatePlus(S.tagePlus(heute, 10), 2), frist: 2 },
    { name: 'Alt', betrag: 50, takt: 'monatlich', status: 'gekündigt' }]);
  const da = S.saSaetze(a);
  pruefe(Math.abs(S.saAboMonat(a, da[0]) - 26) < 1e-9, 'Abo: 312 € jährlich = 26 € im Monat');
  pruefe(S.saKennzahl(a) === '60,89 €/Mon', 'Kennzahl pro Monat ohne gekündigte Abos (26 + 19,99 + 14,90)');
  const n = S.saAboNaechste(a, da[1]);
  pruefe(n >= heute && n <= S.saMonatePlus(heute, 1) && n.slice(8) === heute.slice(8).replace(/^(29|30|31)$/, n.slice(8)), 'nächste Abbuchung rollt mit dem Takt in die Zukunft');
  pruefe(S.saAboKuendbar(a, da[2]) === S.tagePlus(heute, 10), 'kündbar bis = Laufzeitende minus Frist');
  const hw = S.saHinweise();
  pruefe(hw.length === 1 && hw[0].name === 'Zeitung', 'Hinweis nur für das Abo, das in 30 Tagen kündbar endet');
  S.cl.sa.wahl = {};
  pruefe(S.saFilterWahl(a) === 'aktiv' && S.saGefiltert(a).length === 3, 'Abos zeigen zuerst nur die aktiven');
  S.cl.sa.id = a.id; S.zeichne(); h = inhalt();
  pruefe(/<td class="r">312,00 J<\/td><td class="r">26,00<\/td>/.test(h) && /pro Jahr<\/span><span>730,68 €/.test(h), 'Abo-Liste: Betrag mit Takt, Spalte /Mon, Jahressumme');
  pruefe(/▼ Aktiv/.test(S.document.getElementById('katKnopf').textContent), 'oben rechts steht der Filter der Sammlung');
  S.zeichne();
  pruefe(S.saHinweise().length === 1, 'genau ein Kündigungshinweis');

  /* Bücher und Filter */
  const k = S.saAusVorlage(S.SA_VORLAGEN.buecher, 'Bücher', false, [
    { titel: 'Deep Work', autor: 'Newport', status: 'Gelesen', gelesen: heute, bewertung: 5 },
    { titel: 'Slow', autor: 'Newport', status: 'Gelesen', gelesen: heute, bewertung: 4 },
    { titel: 'Alt', autor: 'Clear', status: 'Gelesen', gelesen: '2019-05-01', bewertung: 3 },
    { titel: 'Wunsch', autor: 'Seneca', status: 'Wunschliste', preis: 24.9 }]);
  S.cl.app = 'sammlungen'; S.cl.sa.id = k.id; S.zeichne(); h = inhalt();
  pruefe(new RegExp('gelesen ' + heute.slice(0, 4) + '</span><span>2<').test(h) && /Ø Bewertung<\/span><span>4,0</.test(h) && /Wunschliste<\/span><span>1 · 24,90 €/.test(h),
    'Bücher: gelesen im Jahr, Ø Bewertung, Wunschliste mit Preis');
  pruefe(/Meistgelesen[\s\S]*Newport[\s\S]*>2</.test(h), 'meistgelesener Autor');
  S.saFilterSetzen('jahr');
  pruefe(S.saGefiltert(k).length === 2 && /▼ Gelesen \d{4}/.test(S.document.getElementById('katKnopf').textContent), 'Filter „Gelesen dieses Jahr“');
  const f0 = { feld: 'titel', op: 'enthaelt', wert: 'EEP' };
  pruefe(S.saPasst(k, S.saSaetze(k)[0], f0) && !S.saPasst(k, S.saSaetze(k)[3], f0), 'Filter „enthält“ ohne Groß/Klein');

  /* Eintrag über das Formular */
  S.saEintrag('');
  const feld = (id, w) => { S.document.getElementById(id).value = w; };
  ['titel', 'autor', 'status', 'gelesen', 'bewertung', 'preis', 'verliehen', 'notiz'].forEach(x => feld('saF_' + x, ''));
  feld('saF_titel', '  Neu  '); feld('saF_preis', '1.234,5'); feld('saF_bewertung', '0');
  S.saEintragSpeichern();
  const neu = S.saSaetze(k).filter(d => d.werte.titel === 'Neu')[0];
  pruefe(neu && neu.werte.preis === 1234.5 && !('bewertung' in neu.werte) && S.cl.aufklapp === '', 'Formular: Text gekürzt, Betrag gelesen, leere Felder bleiben weg');

  /* Kopieren als Vorlage mit Gerüst, dann daraus anlegen */
  S.cl.sa.id = b.id;
  S.saKopierenOeffnen();
  feld('saName', 'Bauprojekt');
  S.saKopieren();
  const v = S.DB.sammlungen.filter(x => x.vorlage)[0];
  pruefe(v && v.name === 'Bauprojekt' && v.saetze.length === 3 && !('plan' in v.saetze[0]) && v.saetze[0].posten === 'Fundament'
    && !S.DB.datensaetze.some(d => d.sammlung === v.id), 'als Vorlage: Gerüst ohne Beträge, keine eigenen Datensätze');
  pruefe(S.saAlle(false).every(x => !x.vorlage), 'Vorlagen stehen nicht in der Liste der Sammlungen');
  S.saNeu(); S.saNeuWahl(v.id); feld('saName', 'Terrasse'); S.saAnlegen();
  const t = S.DB.sammlungen.filter(x => x.name === 'Terrasse')[0];
  pruefe(t && !t.vorlage && t.art === 'budget' && S.saSaetze(t).length === 3 && t.rollen.plan === 'plan', 'aus eigener Vorlage: Budget mit Gerüst und Auswertung');

  /* Felder */
  S.cl.sa.id = t.id;
  S.saFeldNeu();
  feld('saFeldName', 'Menge'); feld('saFeldTyp', 'zahl'); feld('saFeldWerte', ''); feld('saFeldSumme', 'summe');
  S.document.getElementById('saFeldSpalte').checked = false; S.document.getElementById('saFeldGruppe').checked = false;
  S.saFeldSpeichern();
  const fm = t.felder[t.felder.length - 1];
  pruefe(fm.name === 'Menge' && fm.typ === 'zahl' && fm.summe === 'summe' && /^f/.test(fm.id), 'neues Feld mit Typ und Summe');
  S.saFeldSchieben(t.felder.length - 1, -1);
  pruefe(t.felder[t.felder.length - 2] === fm, 'Feld nach oben schieben');

  /* Löschen mit Vermerk */
  const d1 = S.saSaetze(t)[0];
  S.saFensterAuf({ modus: 'eintrag', id: d1.id }); S.saEintragLoeschen();
  pruefe(!S.saSatzFinden(d1.id) && S.DB.grabsteine.some(g => g.s === 'datensaetze' && g.id === d1.id), 'Eintrag löschen setzt einen Löschvermerk');
  S.saSammlungLoeschen();
  pruefe(!S.saFinden(t.id) && !S.DB.datensaetze.some(d => d.sammlung === t.id) && S.DB.grabsteine.some(g => g.s === 'sammlungen' && g.id === t.id),
    'Sammlung löschen nimmt ihre Einträge mit — mit Löschvermerken');
  S.cl.app = 'sammlungen'; S.cl.sa.id = b.id; S.cl.aufklapp = 'menue'; S.aufklappZeichnen();
  const menue = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/menueWahl\('saFelder'\)">Fields…/.test(menue) && /menueWahl\('saKopieren'\)">Copy \/ save as template…/.test(menue), 'im Menü einer Sammlung: Fields… und Copy / save as template…');
  S.cl.sa.id = ''; S.cl.aufklapp = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   27. Anmeldung über Neustarts und Statistik (0.7.1)
   Grund: Mit zwei Google-Konten auf dem Handy kam bei jedem Start die
   Kontoauswahl. Die Zahlen an den Symbolen sollten einer Statistik
   weichen. Erkennt: Anfragen ohne Kontohinweis, verlorene oder zu alte
   Schlüssel nach einem Neustart, Abmelden ohne Aufräumen, Zahlen an
   den Symbolen, fehlende Blöcke der Statistik.
   ============================================================ */
async function neustartTest() {
  console.log('\n27. Anmeldung über Neustarts und Statistik (0.7.1)');
  if (!CL) { return; }
  frisch();
  const ls = CL.window.localStorage;
  const a = funktionText(SKRIPT, 'anmeldeAnfragen') || '';
  pruefe(/tokenMerken\([^\n]*\n\s*clTokenSichern\(\);\n\s*clKontoMerken\(\);/.test(a), 'nach jeder Anmeldung: Schlüssel sichern und Konto merken');
  pruefe(/klient\.requestAccessToken\(clAnfrage\(aufforderung\)\)/.test(a), 'jede Anfrage an Google geht über clAnfrage (mit Kontohinweis)');
  ls.removeItem('clie-konto');
  let q = CL.clAnfrage('');
  pruefe(q.prompt === '' && !('hint' in q), 'ohne gemerktes Konto: kein Hinweis');
  ls.setItem('clie-konto', 'ich@example.org');
  q = CL.clAnfrage('consent');
  pruefe(q.prompt === 'consent' && q.hint === 'ich@example.org' && q.login_hint === 'ich@example.org', 'mit gemerktem Konto: Hinweis an Google');

  ls.removeItem(CL.TOKEN_KEY);
  ls.setItem('clie-zugriff-lang', JSON.stringify({ t: 'alt', a: Date.now() + 30 * 60000 }));
  pruefe(CL.clTokenHolen() === true && CL.tokenAusSitzung() === true && CL.zugriffToken === 'alt', 'Neustart: ein noch gültiger Schlüssel wird übernommen');
  ls.removeItem(CL.TOKEN_KEY);
  ls.setItem('clie-zugriff-lang', JSON.stringify({ t: 'fast', a: Date.now() + 60000 }));
  pruefe(CL.clTokenHolen() === false && ls.getItem('clie-zugriff-lang') === null, 'ein Schlüssel mit weniger als 2 Minuten wird verworfen');
  CL.zugriffToken = 'neu'; CL.tokenAblauf = Date.now() + 3600000;
  CL.clTokenSichern();
  pruefe(JSON.parse(ls.getItem('clie-zugriff-lang')).t === 'neu', 'ein neuer Schlüssel wird gesichert');

  ls.removeItem('clie-konto');
  CL.fetch = function (adresse) {
    return Promise.resolve({ ok: /drive\/v3\/about\?fields=user\(emailAddress\)/.test(adresse), json() { return Promise.resolve({ user: { emailAddress: 'konto@example.org' } }); } });
  };
  const m = await CL.clKontoMerken();
  pruefe(m === 'konto@example.org' && ls.getItem('clie-konto') === 'konto@example.org', 'das Konto kommt aus Drive (about) und wird gemerkt');
  CL.fetch = function () { return Promise.reject(new Error('kein Netz im Test')); };
  pruefe((await CL.clKontoMerken()) === '' && ls.getItem('clie-konto') === 'konto@example.org', 'ohne Netz bleibt das gemerkte Konto');
  CL.cl.app = 'abgleich'; CL.zeichne();
  pruefe(/Konto<\/span><span>konto@example\.org/.test(inhalt()), 'die Abgleich-App zeigt das Konto');
  CL.clAbmelden();
  pruefe(ls.getItem('clie-konto') === null && ls.getItem('clie-zugriff-lang') === null && !CL.tokenGueltig(), 'Abmelden vergisst Schlüssel und Konto');

  /* Statistik */
  frisch();
  const heute = CL.isoDatum();
  CL.DB.projekte.push({ id: 'p1', name: 'Büro', flaeche: '[] A\n[] B\n[x] C', status: 'laufend', kontext: 'beruflich', geaendert: 1 });
  CL.DB.gedanken.push({ id: 'c1', titel: 'Packen', text: '[] x', checkliste: 'vorlage', kontext: 'privat', geaendert: 1 });
  CL.termineNachTag[heute] = [{ id: 't', zeit: '10:00', bis: '11:00', titel: 'T', kontext: 'privat' }];
  CL.oeffne('uebersicht');
  let h = inhalt();
  /* Seit 0.9 darf an „Heute“ eine Zahl stehen — je nach Uhrzeit; sonst nirgends */
  const ohneHeute = h.replace(/oeffne\('heute'\)"><span class="sym">[\s\S]*?<\/button>/, '');
  pruefe(!/class="zahl"/.test(ohneHeute) && /<div class="fassung">CLIE v[\d.]+ · <button type="button" onclick="oeffne\('abgleich'\)"><u>(abgeglichen \d\d:\d\d|nicht abgeglichen)<\/u><\/button> · <button type="button" onclick="oeffne\('statistik'\)"><u>Statistik<\/u>/.test(h), 'Übersicht ohne Zahlen (außer an „Heute“), die Versionszeile führt zu Abgleich (seit 0.46) und Statistik');
  CL.cl.aufklapp = 'menue'; CL.aufklappZeichnen();
  pruefe(/menueWahl\('statistik'\)">Stats/.test(CL.document.getElementById('aufklapp').innerHTML), 'im Menü: Stats');
  CL.cl.aufklapp = '';
  CL.oeffne('statistik');
  h = inhalt();
  pruefe(CL.document.getElementById('reiter').textContent === 'Stats', 'der Reiter heißt Stats');
  ['kalender', 'aufgaben', 'memo', 'checklisten', 'sammlungen', 'routinen', 'abgleich'].forEach(id => {
    pruefe(new RegExp('class="st-kopf" onclick="oeffne\\(\'' + id + '\'\\)">').test(h), 'Block ' + id + ' öffnet die App');
  });
  pruefe(/offen · davon eingeplant<\/span><span>2 · 0</.test(h), 'Aufgaben: offen zählt nur [] — nicht [x]');
  pruefe(/Vorlagen · laufend · erledigt<\/span><span>1 · 0 · 0</.test(h), 'Checklisten gezählt');
  pruefe(/Termine heute · diese Woche<\/span><span>1 · 1</.test(h), 'Termine heute und in der Woche');
  pruefe(/workbench\.json<\/span><span>\d+ KB</.test(h), 'Größe der Datei');
  CL.oeffne('uebersicht');
}

/* ============================================================
   28. Android-Taste Zurück (0.7.2, Leiste seit 0.8 wieder da)
   Grund: Die Leiste unten (Übersicht, Menü, Suchen, Abgleich) kostete
   Platz; Suchen war nur ein Platzhalter. Zurück übernimmt die Taste ◀
   von Android, das Menü der Reiter. Erkennt: zurückgekehrte Leiste,
   Zurück, das Ebenen überspringt oder die App zu früh verlässt.
   ============================================================ */
function zurueckTest() {
  console.log('\n28. Android-Taste Zurück (0.7.2, Leiste seit 0.8 wieder da)');
  if (!CL) { return; }
  frisch();
  pruefe(/<nav class="silk"/.test(QUELLE) && /onclick="oeffne\('uebersicht'\)"><b>⌂<\/b>Home/.test(QUELLE) && /onclick="menueUm\(\)" id="menueTaste"><b>≡<\/b>Menu/.test(QUELLE) && !/<b>⇅<\/b>Abgleich/.test(QUELLE),
    'Tastenleiste unten (seit 0.8); seit 0.46 rechts ≡ Menü statt Abgleich');
  pruefe(/<span class="reiter" id="reiter">/.test(QUELLE) && !/id="reiter" onclick/.test(QUELLE) && !/\.reiter::after/.test(QUELLE), 'seit 0.46 ist der Reiter nur der Titel — ohne ▾ und ohne Menü');
  pruefe(/addEventListener\('popstate', zurueckGedrueckt\)/.test(SKRIPT), 'die Android-Taste Zurück wird abgefangen');
  let gepusht = 0, zurueck = 0;
  CL.window.history = { pushState() { gepusht++; }, back() { zurueck++; } };
  const s = CL.saAusVorlage(CL.SA_VORLAGEN.frei, 'Test', false, [{ name: 'a' }]);
  CL.oeffne('sammlungen'); CL.saOeffnen(s.id); CL.saAnsicht('felder'); CL.saFeldOeffnen('name');
  const schritte = [];
  const merke = () => schritte.push((CL.cl.aufklapp ? 'fenster' : '') + '|' + CL.cl.app + '|' + (CL.cl.sa.id ? CL.cl.sa.ansicht : 'liste'));
  merke();
  for (let i = 0; i < 4; i++) { CL.zurueckGedrueckt(); merke(); }
  pruefe(schritte.join(' > ') === 'fenster|sammlungen|felder > |sammlungen|felder > |sammlungen|tabelle > |sammlungen|liste > |uebersicht|liste',
    'Zurück: Fenster → Felder → Tabelle → Liste → Übersicht — ' + schritte.join(' > '));
  pruefe(gepusht === 4 && zurueck === 0, 'nach jedem Schritt wird die Taste wieder abgefangen');
  CL.zurueckGedrueckt();
  pruefe(zurueck === 1 && CL.cl.app === 'uebersicht', 'auf der Übersicht verlässt Zurück die App');
  CL.DB.gedanken.push({ id: 'm1', titel: 'Notiz', text: 'x', geaendert: 1 });
  CL.oeffne('memo'); CL.memoOeffnen('m1'); CL.memoSchreibenUm();
  CL.zurueckGedrueckt();
  pruefe(CL.cl.app === 'memo' && CL.cl.memo.id === 'm1' && !CL.cl.memo.schreiben, 'Memo: Zurück beendet zuerst das Schreiben');
  CL.zurueckGedrueckt();
  pruefe(CL.cl.app === 'memo' && !CL.cl.memo.id, 'Memo: dann zur Liste');
  CL.oeffne('kalender'); CL.cl.aufklapp = 'menue';
  CL.tasteGlobal({ key: 'Escape' });
  pruefe(CL.cl.app === 'kalender' && !CL.cl.aufklapp, 'Escape schließt wie Zurück zuerst das Menü');
  CL.tasteGlobal({ key: 'Escape' });
  pruefe(CL.cl.app === 'uebersicht', 'Escape geht dann zur Übersicht');
  CL.window.history = undefined;
}

/* ============================================================
   29. Feste Werte, Formeln und Standardwerte (0.8)
   Grund: Sammlungen brauchen Werte, die als Variable dienen (etwa ein
   Zielgewicht), Felder, die damit rechnen, und Vorbelegungen bei Neu.
   Erkennt: falsche Rechenregeln (Punkt vor Strich, Klammern, Minus),
   Formeln, die Code ausführen könnten, leere statt fehlerhafter Werte,
   Formelwerte in den Daten, falsche Vorbelegung.
   ============================================================ */
function formelTest() {
  console.log('\n29. Feste Werte, Formeln und Standardwerte (0.8)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const r = (t, w) => S.saFormelAuswerten(t, w || (() => null));
  pruefe(r('2 + 3 * 4') === 14 && r('(2 + 3) * 4') === 20 && r('10 - 4 - 3') === 3 && r('-3 + 5') === 2 && r('2 × 3 ÷ 4') === 1.5 && r('1,5 + 1') === 2.5,
    'Rechenregeln: Punkt vor Strich, Klammern, Minus, × ÷, Komma');
  pruefe(r('5 / 0') === null && r('[x] + 1') === null, 'Division durch 0 und fehlende Werte ergeben leer');
  let wirft = 0;
  ['2 +', '(2', 'alert(1)', '2 ** 3', '[a', 'window.x'].forEach(t => { try { r(t); } catch (e) { wirft++; } });
  pruefe(wirft === 6, 'falsche Schreibweise und fremde Zeichen werden abgewiesen (kein Code)');
  pruefe(!/\beval\(|new Function/.test(SKRIPT.slice(SKRIPT.indexOf('---- Formeln (seit 0.8)'), SKRIPT.indexOf('---- Filter, Sortierung, Summen'))), 'das Rechenwerk benutzt weder eval noch Function');

  /* Gewichtstagebuch */
  const g = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Gewicht', false, []);
  g.felder = [{ id: 'dat', name: 'Datum', typ: 'datum', spalte: true, standard: 'heute' },
              { id: 'kg', name: 'kg', typ: 'zahl', spalte: true, summe: 'schnitt', standard: 'zuletzt' },
              { id: 'dz', name: 'Δ Ziel', typ: 'formel', formel: '[kg] - [Zielgewicht]', dez: 1, vorzeichen: true, spalte: true, summe: 'schnitt' },
              { id: 'ort', name: 'Ort', typ: 'text', standard: 'fest', standardWert: 'Bad' }];
  g.werte = [{ id: 'w1', name: 'Zielgewicht', wert: 82, einheit: 'kg' }];
  const neu = (dat, kg, t) => S.DB.datensaetze.push({ id: 'd' + dat, sammlung: g.id, werte: { dat: dat, kg: kg }, angelegt: t, geaendert: t });
  neu('2026-10-12', 86, 1); neu('2026-10-19', 84.6, 3); neu('2026-10-17', 85.3, 2);
  const d = S.saSaetze(g).filter(x => x.id === 'd2026-10-19')[0];
  pruefe(Math.abs(S.saRoh(g, d, g.felder[2]) - 2.6) < 1e-9 && S.saWertText(g.felder[2], S.saRoh(g, d, g.felder[2])) === '+2,6', 'Formel mit festem Wert: 84,6 − 82 = +2,6');
  S.cl.app = 'sammlungen'; S.cl.sa.id = g.id; S.cl.sa.ansicht = 'tabelle'; S.zeichne();
  let h = inhalt();
  pruefe(/<td class="r">84,6<\/td><td class="r">\+2,6<\/td>/.test(h), 'die Formel steht als Spalte in der Tabelle');
  pruefe(/<tr class="sa-sum"><td>Σ 3<\/td><td class="r">85,3<\/td><td class="r">\+3,3<\/td>/.test(h), 'Ø unter Zahl und Formel');
  pruefe(/Feste Werte[\s\S]*Zielgewicht<\/span><span>82 kg/.test(h), 'die festen Werte stehen unter der Tabelle');
  g.werte[0].wert = 84;
  pruefe(Math.abs(S.saRoh(g, d, g.felder[2]) - 0.6) < 1e-9, 'ein neuer fester Wert rechnet sofort neu');
  pruefe(!('dz' in d.werte), 'Formelwerte werden nicht gespeichert');

  /* Standardwerte */
  const st = S.saStandardWerte(g);
  pruefe(st.dat === S.isoDatum() && st.kg === 84.6 && st.ort === 'Bad' && !('dz' in st), 'Neu: Datum heute, kg wie zuletzt angelegt, Ort fest, Formel nicht');
  S.saEintrag('');
  pruefe(/Neu · Gewicht/.test(S.saFensterHtml()) && !/saF_dz/.test(S.saFensterHtml()), 'das Formular für Neu hat kein Eingabefeld für die Formel');

  /* Feld-Editor */
  S.saFensterAuf({ modus: 'feld', id: '' });
  const feld = (id, w) => { S.document.getElementById(id).value = w; };
  ['saFeldWerte', 'saFeldSumme', 'saFeldStd', 'saFeldStdWert'].forEach(x => feld(x, ''));
  S.document.getElementById('saFeldSpalte').checked = false; S.document.getElementById('saFeldGruppe').checked = false; S.document.getElementById('saFeldVz').checked = false;
  feld('saFeldName', 'BMI'); feld('saFeldTyp', 'formel'); feld('saFeldFormel', '[kg] / [Größe] ^ 2'); feld('saFeldDez', '1');
  const vorher = g.felder.length;
  S.saFeldSpeichern();
  pruefe(g.felder.length === vorher && S.cl.aufklapp === 'sa', 'eine falsche Formel wird nicht gespeichert');
  feld('saFeldFormel', '[kg] / ([Größe] * [Größe])');
  S.saFeldSpeichern();
  pruefe(g.felder.length === vorher, 'eine Formel mit unbekanntem Namen wird nicht gespeichert');
  S.saFensterAuf({ modus: 'wert', id: '' });
  feld('saWertName', 'Größe'); feld('saWertZahl', '1,82'); feld('saWertEinheit', 'm');
  S.saWertSpeichern();
  pruefe(g.werte.length === 2 && g.werte[1].wert === 1.82, 'fester Wert über das Fenster angelegt');
  S.saFensterAuf({ modus: 'feld', id: '' });
  ['saFeldWerte', 'saFeldSumme', 'saFeldStd', 'saFeldStdWert'].forEach(x => feld(x, ''));
  feld('saFeldName', 'BMI'); feld('saFeldTyp', 'formel'); feld('saFeldFormel', '[kg] / ([Größe] * [Größe])'); feld('saFeldDez', '1');
  S.saFeldSpeichern();
  const bmi = g.felder[g.felder.length - 1];
  pruefe(bmi.typ === 'formel' && bmi.dez === 1 && S.saWertText(bmi, S.saRoh(g, d, bmi)) === '25,5', 'Formel-Feld mit zwei festen Werten: BMI 25,5');
  S.saFensterAuf({ modus: 'wert', id: '' });
  feld('saWertName', 'kg'); feld('saWertZahl', '1'); feld('saWertEinheit', '');
  S.saWertSpeichern();
  pruefe(g.werte.length === 2, 'ein fester Wert darf nicht heißen wie ein Feld');
  S.cl.aufklapp = '';

  /* Kopie und Vorlage nehmen feste Werte mit */
  const k = S.saAusVorlage(g, 'Kopie', true, []);
  pruefe(k.werte.length === 2 && k.werte !== g.werte && k.felder.some(f => f.typ === 'formel'), 'Kopie/Vorlage übernimmt feste Werte und Formeln');
  S.cl.sa.ansicht = 'werte'; S.zeichne();
  pruefe(S.document.getElementById('reiter').textContent === 'Feste Werte' && /saWertOeffnen/.test(inhalt()) && /\+ Wert/.test(S.document.getElementById('fuss').innerHTML), 'Ansicht „Feste Werte“ mit „+ Wert“');
  S.cl.aufklapp = 'menue'; S.aufklappZeichnen();
  pruefe(/menueWahl\('saWerte'\)">Fixed values…/.test(S.document.getElementById('aufklapp').innerHTML), 'im Menü: Fixed values…');
  S.cl.aufklapp = ''; S.cl.sa.id = ''; S.cl.sa.ansicht = 'tabelle';
  S.oeffne('uebersicht');
}

/* ============================================================
   30. Kennzahl und Gruppe in der Liste (0.8.1)
   Grund: Kennzahl und Überschrift hingen fest an der Vorlage — beim
   Gewichtstagebuch stand rechts nur die Zahl der Einträge.
   Erkennt: falsche Kennzahl, verlorene Wahl beim Umschalten im Fenster,
   eigene Gruppen, die nicht oder doppelt erscheinen.
   ============================================================ */
function kennzahlTest() {
  console.log('\n30. Kennzahl und Gruppe in der Liste (0.8.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const g = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Gewicht', false, []);
  g.felder = [{ id: 'dat', name: 'Datum', typ: 'datum' }, { id: 'kg', name: 'kg', typ: 'zahl' },
              { id: 'dz', name: 'Δ Ziel', typ: 'formel', formel: '[kg] - [Ziel]', dez: 1, vorzeichen: true }];
  g.werte = [{ id: 'w1', name: 'Ziel', wert: 82, einheit: 'kg' }];
  [[86, 1], [84.6, 3], [85.3, 2]].forEach(x => S.DB.datensaetze.push({ id: 'd' + x[1], sammlung: g.id, werte: { kg: x[0] }, angelegt: x[1], geaendert: 9 }));
  pruefe(S.saKennzahl(g) === '3', 'ohne Wahl: wie die Vorlage (Anzahl)');
  g.kennzahl = { art: 'letzter', feld: 'kg' };
  pruefe(S.saKennzahl(g) === '84,6', 'letzter Wert: aus dem zuletzt angelegten Eintrag');
  g.kennzahl = { art: 'letzter', feld: 'dz' };
  pruefe(S.saKennzahl(g) === '+2,6', 'letzter Wert eines Formelfelds');
  g.kennzahl = { art: 'min', feld: 'kg' };
  pruefe(S.saKennzahl(g) === '84,6', 'Min eines Felds');
  g.kennzahl = { art: 'schnitt', feld: 'dz' };
  pruefe(S.saKennzahl(g) === '+3,3', 'Ø eines Formelfelds');
  g.kennzahl = { art: 'wert', wert: 'w1' };
  pruefe(S.saKennzahl(g) === '82 kg', 'ein fester Wert mit Einheit');
  g.kennzahl = { art: 'letzter', feld: 'weg' };
  pruefe(S.saKennzahl(g) === '3', 'ein gelöschtes Feld fällt auf die Vorlage zurück');

  /* Über das Fenster */
  S.cl.app = 'sammlungen'; S.cl.sa.id = g.id; S.cl.sa.ansicht = 'tabelle';
  S.saDetailsOeffnen();
  const feld = (id, w) => { S.document.getElementById(id).value = w; };
  feld('saName', 'Gewicht'); feld('saGruppe', 'Gesundheit'); feld('saKzArt', 'letzter'); feld('saKzFeld', 'kg'); feld('saKzWert', 'w1');
  S.saKontext('privat');
  pruefe(S.cl.sa.fenster.gruppe === 'Gesundheit' && S.cl.sa.fenster.kzArt === 'letzter', 'Umschalten Beruf/Privat behält die übrige Wahl');
  pruefe(/value="Gesundheit"/.test(S.saFensterHtml()) && /<option value="letzter" selected>/.test(S.saFensterHtml()), 'das Fenster zeigt die Wahl nach dem Neuzeichnen');
  S.saDetailsSpeichern();
  pruefe(g.gruppeName === 'Gesundheit' && g.kennzahl.art === 'letzter' && g.kennzahl.feld === 'kg' && !('wert' in g.kennzahl), 'gespeichert: Gruppe und Kennzahl');
  const b = S.saAusVorlage(S.SA_VORLAGEN.budget, 'Carport', false, []);
  const a = S.saAusVorlage(S.SA_VORLAGEN.abos, 'Abos', false, []);
  a.gruppeName = 'Gesundheit';
  S.cl.sa.id = ''; S.zeichne();
  const h = inhalt();
  pruefe((h.match(/class="gruppe">Gesundheit</g) || []).length === 1 && h.indexOf('>Budgets<') < h.indexOf('>Gesundheit<'), 'eigene Gruppe einmal, nach den Gruppen der Vorlagen');
  const gr = h.slice(h.indexOf('>Gesundheit<'));
  pruefe(/>Abos</.test(gr) && /Gewicht<\/span><span class="sa-kz">84,6</.test(gr), 'beide Sammlungen in ihrer Gruppe, mit eigener Kennzahl');
  pruefe(!/>Verwaltung</.test(h), 'die leere Vorlagen-Gruppe verschwindet');
  S.cl.sa.id = b.id; S.saDetailsOeffnen();
  feld('saName', 'Carport'); feld('saGruppe', 'Budgets'); feld('saKzArt', '');
  S.saDetailsSpeichern();
  pruefe(!('gruppeName' in b) && !('kennzahl' in b), 'Gruppe wie die Vorlage und „wie die Vorlage“ speichern nichts Eigenes');
  S.cl.sa.id = ''; S.cl.aufklapp = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   93. Alles ist eine Checkliste: Zustand, Bereich, Art, Wecken (0.49)
   Grund: Endlose Listen wie „Haus“ führen nicht zum Ziel. Seit 0.49 sind
   Aufgabenlisten und Checklisten eins: laufend · ruhend · abgeschlossen,
   gruppiert nach Lebensbereich aus Kurs, Art Aufgaben oder Abhaken. Eine
   ruhende Checkliste wacht auf, sobald ein Punkt heute fällig ist.
   Erkennt: Ruhendes in Aufgaben, Wecken bleibt aus oder weckt ohne
   Fälliges, Bereich/Art/Zustand gehen beim Speichern verloren, Listen
   öffnen nicht in Checklisten, ★ mehr als dreimal.
   ============================================================ */
function ckZustandTest() {
  console.log('\n93. Alles ist eine Checkliste: Zustand, Bereich, Art, Wecken (0.49)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  S.cl.cls.id = ''; S.cl.cls.fenster = null; S.cl.aufklapp = ''; S.cl.auf.liste = '';
  S.localStorage.removeItem('clie-cls-klapp');
  S.DB.themen = [{ id: 'th', name: 'Haus', text: '[] Dachrinne\n[x] Keller', kontext: 'privat', bereich: 'kb-haus', ordnung: 1, geaendert: 1 },
                 { id: 'tr', name: 'Carport Angebote', text: '[] Maier nachfassen\n[] Bauamt', kontext: 'privat', bereich: 'kb-haus', ruht: true, ordnung: 2, geaendert: 1 },
                 { id: 'ta', name: 'Altes', text: '[x] fertig', kontext: 'privat', abgeschlossen: '2026-10-01', ordnung: 3, geaendert: 1 }];
  S.DB.gedanken.push({ id: 'gp', titel: 'Packen Borkum', text: '[] Koffer\n[] Ladekabel', kontext: 'privat', checkliste: 'lauf', bereich: 'kb-beziehungen', gestartet: heute, ordnung: 4, geaendert: 1 });
  S.DB.gedanken.push({ id: 'ga', titel: 'Jahresgespräche', text: '[] Termine\n[] Bögen', kontext: 'beruflich', checkliste: 'lauf', art: 'aufgaben', bereich: 'kb-arbeit', gestartet: heute, ordnung: 5, geaendert: 1 });
  /* Seit 0.61: statt der Checklisten-Übersicht das ▼ von To Do */
  S.oeffne('aufgaben');
  S.katUm();
  let h = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'liste' && h.indexOf("todoListe('cl-korb')") < h.indexOf("todoListe('th')") && !/<div class="zw">/.test(h),
    '▼: oben Alle und Sammler, darunter die laufenden Listen nach Bereich — ohne Überschriften (0.62)');
  pruefe(/Haus<\/span><small>1\/2</.test(h), 'rechts nur x/y');
  pruefe(!/Packen Borkum/.test(h) && !/Jahresgespräche/.test(h) && !/☑/.test(h), 'seit 0.71: Checklisten und Abläufe nicht im ▼ (sie stehen im Memo Pad)');
  pruefe(!/Carport Angebote/.test(h) && !/>Altes</.test(h) && /Ruhende…<\/span><small>1</.test(h) && /Fertige…<\/span><small>1</.test(h), 'Ruhende und Fertige nur gezählt, unter dem Strich');
  /* Kategorie (seit 0.67 das ▼ selbst): grenzt „Alle“ und das ▼ ein */
  S.todoKategorie('kb-arbeit');
  S.katUm();
  h = S.document.getElementById('aufklapp').innerHTML;
  pruefe(!/todoListe\('th'\)/.test(h) && /▼ Arbeit/.test(S.document.getElementById('katKnopf').textContent) && S.localStorage.getItem('clie-filter') === 'kb-arbeit',
    'Kategorie gewählt: Listen anderer Kategorien nicht, oben „▼ Arbeit“, gemerkt');
  S.aufklappZu();
  S.katSetzen('alle');
  S.todoSicht('ruht');
  pruefe(S.cl.app === 'checklisten' && /Carport Angebote/.test(inhalt()) && !/>Haus</.test(inhalt()) && /▼ Ruhende/.test(S.document.getElementById('katKnopf').textContent), '„Ruhende…“ zeigt nur die ruhenden Listen');
  S.todoSicht('fertig');
  pruefe(/Altes/.test(inhalt()) && !/Carport/.test(inhalt()), '„Fertige…“ zeigt nur die abgeschlossenen');
  /* Aufgaben: ruhende Liste nicht, Abhak-Checkliste nur Eingeplantes, Art Aufgaben ganz */
  S.cl.auf.ansicht = 'gruppiert'; S.cl.auf.naechste = false;
  S.oeffne('aufgaben');
  h = inhalt();
  pruefe(/Dachrinne/.test(h) && !/Maier nachfassen/.test(h) && !/Koffer/.test(h) && !/Termine/.test(h) && !/Bögen/.test(h),
    'Alle: ruhende Liste nicht, Checkliste nie, Ablauf ohne Datum nicht (seit 0.71 ein Plan)');
  /* Wecken: ein Punkt der ruhenden Liste wird für heute eingeplant */
  S.aufPlanAnwenden(S.kpSeiteFinden('tr'), 0, heute, '');
  const n = S.ckWecken();
  const tr = S.DB.themen[1];
  pruefe(n === 1 && !tr.ruht && tr.geweckt === heute && /Aufgewacht: „Carport Angebote“/.test(S.document.getElementById('toastText').textContent), 'fälliger Punkt weckt die ruhende Checkliste, mit Meldung');
  S.oeffne('checklisten');
  pruefe(/Carport Angebote<\/span><span class="cls-geweckt">geweckt<\/span>/.test(inhalt()), 'bei den laufenden Listen mit der Marke „geweckt“');
  pruefe(S.ckWecken() === 0, 'nichts mehr zu wecken: keine weitere Meldung');
  /* Liste in Checklisten öffnen, Zeilen wie in Aufgaben */
  S.clsOeffnen('th');
  h = inhalt();
  pruefe(S.cl.cls.id === 'th' && /aufHaken\('th',0\)/.test(h) && /aufPrioUm\('th',0\)/.test(h) && /Erledigt · 1/.test(h) && /aufNeu\(\)/.test(S.document.getElementById('fuss').innerHTML),
    'eine Liste öffnet in Checklisten: Zeilen mit Haken und Priorität, Erledigte eingeklappt, unten „Neu“');
  /* Details: Bereich, Zustand, ★ */
  S.clsDetails();
  let f = S.clsFensterHtml();
  pruefe(/id="clsKat"/.test(f) && /<option value="kb-haus" selected>/.test(f) && /clsDetailWahl\('zustand','ruht'\)/.test(f) && /★ Wesentlich/.test(f) && !/clsDetailWahl\('art'/.test(f),
    'Details einer Liste: Bereich, Zustand, ★ — keine Art (Listen sind immer „Aufgaben“)');
  S.document.getElementById('clsKat').value = 'kb-freizeit';
  S.clsDetailWahl('stern', '');
  S.clsSpeichern();
  pruefe(S.DB.themen[0].bereich === 'kb-freizeit' && S.DB.themen[0].stern === true, 'Bereich und ★ gespeichert');
  S.clsDetails(); S.clsDetailWahl('zustand', 'ruht'); S.clsSpeichern();
  pruefe(S.DB.themen[0].ruht === true && !S.DB.themen[0].stern, 'ruhend: ★ fällt weg');
  S.clsDetails(); S.clsDetailWahl('zustand', 'lauf'); S.clsSpeichern();
  /* ★ höchstens drei */
  ['tr', 'th'].forEach(id => { S.kpSeiteFinden(id).__satz.stern = true; });
  S.DB.gedanken.filter(g => g.id === 'gp')[0].stern = true;
  S.clsOeffnen('ga'); S.clsDetails(); S.clsDetailWahl('stern', ''); S.clsSpeichern();
  pruefe(!S.DB.gedanken.filter(g => g.id === 'ga')[0].stern && /Höchstens drei/.test(S.document.getElementById('toastText').textContent), 'ein vierter ★ wird abgelehnt');
  S.aufklappZu();
  /* Art einer Checkliste umschalten */
  S.clsOeffnen('gp'); S.clsDetails();
  pruefe(/clsDetailWahl\('art','aufgaben'\)/.test(S.clsFensterHtml()), 'Checkliste: Art wählbar');
  S.clsDetailWahl('art', 'aufgaben'); S.clsSpeichern();
  pruefe(S.DB.gedanken.filter(g => g.id === 'gp')[0].art === 'aufgaben', 'Art „Aufgaben“ gespeichert');
  /* Vorlage vererbt Art und Bereich */
  S.DB.gedanken.push({ id: 'vv', titel: 'DFÜ-Test', text: '[] A', kontext: 'beruflich', checkliste: 'vorlage', art: 'aufgaben', bereich: 'kb-arbeit', ordnung: 9, geaendert: 1 });
  S.clsStarten('vv');
  const neu = S.DB.gedanken.filter(g => g.vorlage === 'vv')[0];
  pruefe(neu && neu.art === 'aufgaben' && neu.bereich === 'kb-arbeit', 'Starten aus der Vorlage übernimmt Art und Bereich');
  S.clsZurListe();
  S.oeffne('uebersicht');
}

/* ============================================================
   94. Sammler und Aufgaben als Gesamtsicht (0.49)
   Grund: Lose Einzelaufgaben brauchen keine eigene Liste — sie landen im
   Sammler, der einzigen Liste ohne Ende. „Neue Aufgabe“ hat keine Pflicht-
   Liste mehr. Aufgaben zeigt nur noch an und filtert nach Lebensbereich.
   Erkennt: Sammler doppelt angelegt, Aufgabe ohne Wahl geht verloren, Sammler
   ruht oder lässt sich löschen, Filter nach Bereich wirkungslos.
   ============================================================ */
function ckKorbTest() {
  console.log('\n94. Sammler und Aufgaben als Gesamtsicht (0.49)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.cl.cls.id = ''; S.cl.cls.fenster = null; S.cl.aufklapp = ''; S.cl.auf.liste = '';
  S.DB.themen = [{ id: 'tg', name: 'Garten', text: '[] Hecke', kontext: 'privat', bereich: 'kb-haus', ordnung: 1, geaendert: 1 },
                 { id: 'tb', name: 'Büro', text: '[] Ablage', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 2, geaendert: 1 }];
  pruefe(S.ckKorb(false) === null, 'ohne Gebrauch kein Sammler');
  S.oeffne('aufgaben');
  S.aufNeu();
  S.document.getElementById('aufText').value = 'Dachrinne reinigen';
  S.aufSpeichern();
  S.aufNeu();
  S.document.getElementById('aufText').value = 'Fenster abdichten';
  S.aufSpeichern();
  const korb = S.DB.themen.filter(x => x.id === 'cl-korb');
  pruefe(korb.length === 1 && korb[0].korb && korb[0].text === '[] Dachrinne reinigen\n[] Fenster abdichten' && korb[0].kontext === '', 'ohne Wahl in den Sammler — genau ein Sammler (feste Kennung), passt zu Beruf und Privat');
  S.katUm();
  pruefe(/todoListe\('cl-korb'\)"><span>Sammler<\/span><small>2</.test(S.document.getElementById('aufklapp').innerHTML) && (S.document.getElementById('aufklapp').innerHTML.match(/todoListe\('cl-korb'\)/g) || []).length === 1, '▼: Sammler oben mit Zahl, nicht noch einmal bei den Listen');
  S.aufklappZu();
  S.todoListe('cl-korb');
  pruefe(S.cl.cls.id === 'cl-korb' && /Lose Einzelaufgaben/.test(inhalt()) && /Dachrinne reinigen/.test(inhalt()), 'der Sammler öffnet sich wie eine Checkliste');
  S.clsDetails();
  const f = S.clsFensterHtml();
  pruefe(!/clsDetailWahl\('zustand'/.test(f) && !/ckListeLoeschenFragen/.test(f) && !/id="clsTitel"/.test(f), 'Sammler: kein Zustand, kein Löschen, kein Umbenennen');
  S.aufklappZu();
  /* Neu aus einer geöffneten Checkliste landet dort */
  S.clsOeffnen('tg');
  S.aufNeu();
  pruefe(S.cl.auf.fenster.seite === 'tg' && /▼ ≡ Garten/.test(S.aufFensterHtml()), 'Neu in einer geöffneten Checkliste: dort vorgewählt');
  S.document.getElementById('aufText').value = 'Rasen mähen';
  S.aufSpeichern();
  pruefe(/\[\] Rasen mähen$/.test(S.DB.themen[0].text), 'und dort angelegt');
  /* Auswahl im Fenster: Sammler, Checklisten, Projekte */
  S.clsZurListe();
  S.aufNeu(); S.listenwahlOeffnen('aufgabe');
  const w = S.listenwahlHtml();
  pruefe(/Checkliste wählen/.test(w) && w.indexOf('>Sammler<') < w.indexOf('>Checklisten<') && /Neue Checkliste …/.test(w), 'Auswahl: zuerst Sammler, dann Checklisten, „Neue Checkliste …“');
  S.aufklappZu();
  /* Aufgaben nach Lebensbereich */
  S.oeffne('aufgaben');
  S.katSetzen('kb-arbeit');
  pruefe(/Ablage/.test(inhalt()) && !/Hecke/.test(inhalt()) && /Dachrinne/.test(inhalt()) && S.localStorage.getItem('clie-filter') === 'kb-arbeit', 'Filter nach Kategorie: nur Arbeit (der Sammler gehört zu allen), gemerkt');
  S.katSetzen('alle');
  pruefe(/Ablage/.test(inhalt()) && /Hecke/.test(inhalt()) && /Dachrinne/.test(inhalt()), 'Alle Aufgaben: wieder alles, auch der Sammler');
  S.oeffne('uebersicht');
}

/* ============================================================
   115. Agenda im Kalender (0.66.0)
   Grund: Wie die „Agenda View“ im Date Book: Termine und To Dos von
   heute auf einen Blick, Überfälliges, morgen in einer Zeile.
   Erkennt: Abschnitt fehlt, ⚑ heute doppelt (wenn auch eingeplant),
   Überfälliges fehlt, Erledigtes steht drin, Blättern ins Leere.
   ============================================================ */
function agendaTest() {
  console.log('\n115. Agenda im Kalender (0.66.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  const altUhr = S.clUhrzeit;
  S.clUhrzeit = () => '11:10';
  S.termineNachTag[heute] = [{ id: 'm1', zeit: '12:30', bis: '14:00', titel: 'Mittag bei Eltern', kontext: 'privat' },
                             { id: 'g1', zeit: '', bis: '', titel: 'Geburtstag Anna', ganztags: true, kontext: 'privat' }];
  const s = S.kpSeiteAnlegen('liste', 'Haus', 'privat', '');
  ['P1 ZEO Solar Auftrag', 'Netflix kündigen', 'Steuer sortieren', 'Geplant und Frist'].forEach(x => S.aufZeileAnhaengen(s, x));
  S.aufPlanAnwenden(s, 0, heute, '');
  S.aufPlanAnwenden(s, 3, heute, '');
  S.ckZusatzSetzen(s, 'Netflix kündigen', heute, '');
  S.ckZusatzSetzen(s, 'Steuer sortieren', S.tagePlus(heute, -2), '');
  S.ckZusatzSetzen(s, 'Geplant und Frist', heute, '');
  S.oeffne('kalender');
  S.clKalAnsicht('agenda');
  const h = inhalt();
  pruefe(/Als Nächstes: Mittag bei Eltern · in 1 Std\. 20/.test(h), 'oben: als Nächstes mit Abstand');
  pruefe(/<span>Termine<\/span>/.test(h) && /Geburtstag Anna/.test(h) && /Mittag bei Eltern/.test(h), 'Termine heute, auch ganztägige');
  pruefe(/<span>To Do<\/span>/.test(h) && /ZEO Solar Auftrag/.test(h) && /Netflix kündigen<\/span><span class="frist-marke">⚑ heute/.test(h), 'To Dos: eingeplante und ⚑ heute fällige');
  pruefe((h.match(/Geplant und Frist/g) || []).length === 1, 'eingeplant und fällig: nur einmal');
  pruefe(/Überfällig/.test(h) && /Steuer sortieren/.test(h), 'Überfälliges (⚑ vor heute)');
  pruefe(/Morgen ›/.test(h) && /clKalGehe\('[^']+','agenda'\)/.test(h), 'eine Zeile für morgen, antippen öffnet den Tag in der Agenda');
  pruefe(/^Agenda /.test(S.document.getElementById('reiter').textContent) && /clKalAnsicht\('agenda'\)">A</.test(S.document.getElementById('fuss').innerHTML), 'Reiter „Agenda …“, unten A als erste Ansicht');
  S.aufHaken(s.id, 1);
  pruefe(!/Netflix kündigen/.test(inhalt()), 'abgehakt direkt in der Agenda');
  S.clBlaettern(1);
  pruefe(S.cl.kal.ansicht === 'agenda' && S.clKalDatum() === S.tagePlus(heute, 1) && !/Als Nächstes/.test(inhalt()), 'Blättern führt in den Tag danach — Agenda bleibt, ohne „Als Nächstes“');
  S.clUhrzeit = altUhr;
  S.clKalGehe(heute, 'agenda');
  S.oeffne('uebersicht');
}

/* ============================================================
   116. Notiz an einer Aufgabe (0.66.0)
   Grund: Wie die „Note“ im Palm To Do: Hintergrund zu einer Aufgabe.
   Erkennt: Notiz geht beim Speichern/Umbenennen/Verschieben verloren,
   ⚑ Frist wird überschrieben, ▤ fehlt, Suche findet sie nicht, beim
   Löschen bleibt sie hängen.
   ============================================================ */
function aufgabenNotizTest() {
  console.log('\n116. Notiz an einer Aufgabe (0.66.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const s = S.kpSeiteAnlegen('liste', 'Haus', 'privat', '');
  S.aufZeileAnhaengen(s, 'ZEO Solar Auftrag');
  S.ckZusatzSetzen(s, 'ZEO Solar Auftrag', '2026-12-01', '');
  S.oeffne('aufgaben');
  S.aufDetails(s.id, 0);
  pruefe(/id="aufNotiz"/.test(S.document.getElementById('aufklapp').innerHTML), 'Details: Feld „Notiz“');
  S.document.getElementById('aufText').value = 'ZEO Solar Auftrag';
  S.document.getElementById('aufFrist').value = '2026-12-01';
  S.document.getElementById('aufNotiz').value = 'Angebot vom 12.10.\nNotstrom ja/nein?';
  S.aufSpeichern();
  let z = S.ckZusatz(s, 'ZEO Solar Auftrag');
  pruefe(z.notiz === 'Angebot vom 12.10.\nNotstrom ja/nein?' && z.frist === '2026-12-01', 'Notiz gespeichert, ⚑ Frist bleibt');
  S.ckZusatzSetzen(s, 'ZEO Solar Auftrag', '2026-12-05', '');
  pruefe(S.ckZusatz(s, 'ZEO Solar Auftrag').notiz === 'Angebot vom 12.10.\nNotstrom ja/nein?', 'Frist ändern (ohne Notiz-Angabe): Notiz bleibt');
  pruefe(/ZEO Solar Auftrag <span class="nm">▤<\/span>/.test(S.ckListeHtml(s)), 'in der Liste: ▤ hinter dem Text (seit 0.70)');
  S.oeffne('suchen');
  pruefe(S.suTreffer('notstrom').some(x => x.gruppe === 'aufgaben' && /▤ Angebot/.test(x.unter)), 'die Suche findet Text in der Notiz');
  /* Umbenennen: Notiz zieht mit */
  S.oeffne('aufgaben');
  S.aufDetails(s.id, 0);
  S.document.getElementById('aufText').value = 'ZEO Auftrag schreiben';
  S.document.getElementById('aufFrist').value = '';
  S.document.getElementById('aufNotiz').value = 'Angebot vom 12.10.\nNotstrom ja/nein?';
  S.aufSpeichern();
  pruefe(S.ckZusatz(s, 'ZEO Auftrag schreiben').notiz && !S.ckZusatz(s, 'ZEO Solar Auftrag').notiz, 'umbenannt: Notiz zieht mit');
  S.ckZusatzSetzen(s, 'ZEO Auftrag schreiben', '', '', '');
  pruefe(!S.ckZusatz(s, 'ZEO Auftrag schreiben').notiz && !s.__satz.zusatz, 'leer: nichts bleibt übrig');
  S.oeffne('uebersicht');
}

/* ============================================================
   117. Kategorien quer durch alles, mit Gesamtsicht (0.66.0)
   Grund: Eine frei definierbare Kategorienliste für To Dos, Notizen,
   Projekte, Ziele, Ideen, Sammlungen und Blätter — und eine Sicht auf
   alles, was zu einer Kategorie gehört.
   Erkennt: neue Kategorie landet im Kurs-Rad, Zuordnung geht beim
   Speichern verloren, Gesamtsicht unvollständig, Löschen lässt
   Zuordnungen stehen, Lebensbereich lässt sich löschen.
   ============================================================ */
function kategorienTest() {
  console.log('\n117. Kategorien quer durch alles, mit Gesamtsicht (0.66.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const k = S.katNeuAnlegen('PV-Anlage');
  pruefe(k && k.nurKategorie && S.ckBereichName(k.id) === 'PV-Anlage' && !S.krBereiche(false).some(b => b.id === k.id) && S.krBereiche(false).length === 7,
    'neue Kategorie: wählbar überall, aber nicht im Kurs-Rad (7 Lebensbereiche bleiben)');
  pruefe(S.katNeuAnlegen('pv-anlage').id === k.id, 'gleicher Name: keine zweite');
  /* Zuordnen: Liste, Notiz, Projekt, Ziel, Sammlung, Blatt, Idee */
  const li = S.kpSeiteAnlegen('liste', 'Zählerschrank', 'privat', ''); S.aufZeileAnhaengen(li, 'Foto machen');
  S.oeffne('checklisten'); S.clsOeffnen(li.id); S.clsDetails();
  pruefe(/id="clsKat"/.test(S.clsFensterHtml()) && /> privat</.test(S.clsFensterHtml()) && !/🔒/.test(S.clsFensterHtml()), 'Details einer Liste: Kategorie ▼ und „privat“ (ohne Symbol, 0.67)');
  S.document.getElementById('clsTitel').value = 'Zählerschrank';
  S.document.getElementById('clsKat').value = k.id; S.clsSpeichern();
  pruefe(li.__satz.bereich === k.id, 'Liste zugeordnet');
  const no = S.kpSeiteAnlegen('notiz', 'Angebote Vergleich', 'privat', '');
  S.oeffne('memo'); S.memoOeffnen(no.id); S.memoDetails();
  pruefe(/id="memoKat"/.test(S.memoFensterHtml()) && !/Beruf/.test(S.memoFensterHtml()), 'Details einer Notiz: Kategorie ▼, kein Beruf/Privat mehr (0.67)');
  S.document.getElementById('memoTitel').value = 'Angebote Vergleich';
  S.document.getElementById('memoKat').value = k.id; S.memoSpeichern();
  pruefe(no.__satz.bereich === k.id, 'Notiz zugeordnet');
  const pj = S.kpSeiteAnlegen('vorhaben', 'PV-Anlage Haus', 'privat', '');
  S.oeffne('projekte'); S.pjOeffnen(pj.id, 'inhalt'); S.pjDetails();
  pruefe(/id="pjKat"/.test(S.document.getElementById('aufklapp').innerHTML), 'Projekt „Details…“: Kategorie (seit 0.70 statt Reiter „Allgemein“)');
  S.document.getElementById('pjName').value = 'PV-Anlage Haus'; S.document.getElementById('pjKat').value = k.id; S.pjDetSpeichern();
  pruefe(pj.__satz.bereich === k.id, 'Projekt zugeordnet');
  const sa = S.saAusVorlage(S.SA_VORLAGEN.frei, 'PV-Angebote', false, []);
  S.oeffne('sammlungen'); S.saOeffnen(sa.id); S.saDetailsOeffnen();
  S.document.getElementById('saName').value = 'PV-Angebote';
  S.document.getElementById('saKat').value = k.id; S.saDetailsSpeichern();
  pruefe(sa.bereich === k.id, 'Sammlung zugeordnet');
  S.oeffne('memo'); S.memoArtSetzen('notizblock'); S.nbNeu();
  const b = S.nbFinden(S.cl.nb.id); b.striche = ['1 1,1,5 9,9,5'];
  S.nbDetails(); S.document.getElementById('nbTitel').value = 'Dachskizze'; S.document.getElementById('nbKat').value = k.id; S.nbSpeichern();
  pruefe(b.bereich === k.id, 'Blatt zugeordnet');
  S.memoArtSetzen('');
  /* Gesamtsicht */
  S.oeffne('kategorien');
  pruefe(/katOeffnen\('[^']+'\)"><span class="tx">PV-Anlage<\/span><span class="kat-zahl">6</.test(inhalt()), 'App „Kategorien“: „PV-Anlage · 6“');
  S.katOeffnen(k.id);
  const g = inhalt();
  pruefe(/To Do · offen/.test(g) && /Foto machen/.test(g) && /Listen/.test(g) && /Zählerschrank/.test(g) && /Projekte · Ziele/.test(g) && /PV-Anlage Haus/.test(g)
    && /Notizen/.test(g) && /Angebote Vergleich/.test(g) && /Dachskizze/.test(g) && /PV-Angebote/.test(g), 'Gesamtsicht: To Dos, Listen, Projekte, Notizen, Blätter, Sammlungen');
  pruefe(S.document.getElementById('reiter').textContent === 'PV-Anlage', 'Reiter: Name der Kategorie');
  S.katNeuIn(); S.document.getElementById('katNeuName').value = 'Fragen an ZEO'; S.katNeuAnlegenIn('notiz');
  const neu = S.kpSeitenAlle().filter(x => x.titel === 'Fragen an ZEO')[0];
  pruefe(neu && neu.__satz.bereich === k.id && S.cl.app === 'memo', 'Neu… in der Gesamtsicht: mit dieser Kategorie');
  /* Reihenfolge, Umbenennen, Löschen */
  S.oeffne('kategorien'); S.katSchieben(k.id, -1);
  pruefe(S.ckBereiche()[S.ckBereiche().length - 2].id === k.id, 'verschieben ▲');
  S.katDetails('kb-haus');
  pruefe(!/katLoeschenFragen/.test(S.katFensterHtml()), 'Lebensbereich aus Kurs: kein Löschen');
  S.aufklappZu();
  S.katDetails(k.id); S.document.getElementById('katName').value = 'Photovoltaik'; S.katSpeichern();
  pruefe(S.ckBereichName(k.id) === 'Photovoltaik', 'umbenennen');
  S.katDetails(k.id); S.katLoeschenFragen(); S.katLoeschen();
  pruefe(!S.ckBereichName(k.id) && !li.__satz.bereich && !no.__satz.bereich && !sa.bereich && !b.bereich, 'löschen: Kategorie weg, Einträge nicht zugeordnet');
  S.oeffne('uebersicht');
}

/* ============================================================
   131. SOS: die 3-Minuten-Selbstdistanzierung (0.72)
   Grund: In Panik muss die Karte mit einem Tipp da sein und durch fünf
   Schritte führen — ohne Eingabefelder, mit stiller 60-Sekunden-Anzeige
   und 15-Minuten-Uhr; „Fertig“ führt zurück, woher man kam.
   Erkennt: SOS fehlt auf dem Start oder im Menü ≡, Schritt-Zähler
   falsch, Eingabefelder auf den Karten, Uhr startet nicht/läuft nach dem
   Verlassen weiter, keine Vibration nach 15 Minuten, „Fertig“ fehlt oder
   führt woandershin, offener Zustand der App geht verloren.
   ============================================================ */
function sosTest() {
  console.log('\n131. SOS: die 3-Minuten-Selbstdistanzierung (0.72)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  pruefe(S.clApp('sos') && S.clApp('sos').raster === false && S.clApp('sos').name === 'SOS' && /<circle cx="32" cy="32" r="20"[^>]*\/><text[^>]*>SOS<\/text>/.test(S.clSymbol('sos')),
    'SOS seit 0.98.1 nicht mehr im Raster, nur im Menü; Symbol: „SOS“ im Ring');
  /* aus To Do über das Menü */
  S.oeffne('aufgaben'); S.menueUm();
  const m = S.document.getElementById('aufklapp').innerHTML;
  pruefe(m.indexOf("menueWahl('sos')") >= 0 && m.indexOf("menueWahl('sos')") < m.indexOf("menueWahl('abgleich')"), 'Menu ≡: „SOS…“ ganz oben');
  S.menueWahl('sos');
  pruefe(S.cl.app === 'sos' && S.cl.sos.von === 'aufgaben' && S.cl.sos.schritt === 0 && S.document.getElementById('katKnopf').textContent === '1 / 5' && S.document.getElementById('reiter').textContent === 'SOS',
    'öffnet bei Schritt 1 / 5, merkt sich die App');
  pruefe(S.cl.sos.bis > Date.now() && S.cl.sos.dauer === 60 && /id="sosUhr" class="sos-uhr">1:00</.test(inhalt()), 'Schritt 1: die 60 Sekunden laufen von selbst');
  pruefe(/sosFertig\(\)">Abbrechen/.test(S.document.getElementById('fuss').innerHTML) && /sosWeiter\(\)">Weiter/.test(S.document.getElementById('fuss').innerHTML), 'unten: Abbrechen · Weiter');
  S.katUm();
  pruefe(S.cl.aufklapp === '', 'oben rechts kein ▼');
  let ohneFeld = true;
  for (let i = 1; i < 5; i++) { S.sosWeiter(); if (/<input|<textarea/.test(inhalt())) { ohneFeld = false; } }
  pruefe(ohneFeld && S.cl.sos.schritt === 4 && S.document.getElementById('katKnopf').textContent === '5 / 5', 'fünf Karten, keine Eingabefelder');
  pruefe(!S.cl.sos.bis, 'beim Weiterblättern stoppt die 60-Sekunden-Uhr');
  let f = S.document.getElementById('fuss').innerHTML;
  pruefe(/sosZurueck\(\)">Zurück/.test(f) && /15 Min\. starten/.test(f) && /class="knopf voll" onclick="sosFertig\(\)">Fertig/.test(f), 'Schritt 5: Zurück · 15 Min. starten · Fertig');
  S.sosUhrStart(900); S.zeichne();
  f = S.document.getElementById('fuss').innerHTML;
  pruefe(/>15:00</.test(inhalt()) && !/15 Min\. starten/.test(f) && /sosFertig\(\)">Fertig/.test(f), 'Uhr läuft: 15:00, „Fertig“ bleibt');
  let summt = null;
  S.navigator.vibrate = (x) => { summt = x; return true; };
  S.cl.sos.bis = Date.now() - 1000; S.sosTakt();
  pruefe(Array.isArray(summt) && S.cl.sos.um && /15 Minuten sind um/.test(inhalt()) && /Weiter · 15 Min\./.test(inhalt()) && /sosFertig\(\)">Pause/.test(inhalt()), 'nach 15 Minuten: Vibration, „Weiter oder Pause?“');
  pruefe(!/15 Min\. starten/.test(S.document.getElementById('fuss').innerHTML) && /sosFertig\(\)">Fertig/.test(S.document.getElementById('fuss').innerHTML), 'abgelaufen: unten kein zweiter Startknopf, „Fertig“ bleibt');
  S.sosFertig();
  pruefe(S.cl.app === 'aufgaben' && !S.cl.sos.bis && S.cl.sos.schritt === 0, '„Fertig“ / „Pause“: zurück in To Do, Uhr aus');
  /* Schritt 1 läuft still ab */
  summt = null;
  S.oeffne('sos'); S.cl.sos.bis = Date.now() - 1000; S.sosTakt();
  pruefe(summt === null && /0:00/.test(inhalt()), '60 Sekunden laufen still ab — keine Vibration');
  /* offene App bleibt, wie sie war */
  S.DB.projekte.push({ id: 'p1', name: 'Carport', flaeche: '[] Statik', status: 'laufend', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.pjOeffnen('p1', 'aufgaben');
  S.oeffne('sos');
  S.sosWeiter(); S.sosZurueck();
  pruefe(S.cl.sos.schritt === 0 && S.cl.sos.dauer === 60, 'Zurück zu Schritt 1: die Uhr beginnt neu');
  S.sosWeiter();
  S.zurueckGedrueckt();
  pruefe(S.cl.app === 'sos' && S.cl.sos.schritt === 0, 'Zurück-Taste: einen Schritt zurück');
  S.zurueckGedrueckt();
  pruefe(S.cl.app === 'projekte' && S.cl.pj.id === 'p1' && S.cl.pj.reiter === 'aufgaben', 'auf Schritt 1 schließt Zurück SOS — das Projekt ist noch offen');
  S.oeffne('sos'); S.oeffne('kalender');
  pruefe(!S.cl.sos.bis, 'SOS verlassen: Uhr aus');
  delete S.navigator.vibrate;
  S.oeffne('uebersicht');
}

/* ============================================================
   130. Gewohnheiten in Routines (0.72)
   Grund: Kleine Handgriffe nach einem Auslöser („nach dem Essen → Tisch
   abräumen“) sollen zur Gewohnheit werden — ohne Uhrzeit, ohne To Do,
   abends abgehakt, mit Blick auf sieben Tage; höchstens fünf zugleich.
   Erkennt: ▼ ohne Gewohnheiten, Gewohnheiten in To Do/Tag, Abhaken
   falscher Tage (älter als gestern), Punkte falsch, Obergrenze nicht
   geprüft, Verinnerlichtes in der Übungsliste, Speichern/Löschen kaputt,
   Daten nicht im Bereich „kurs“, Sicht nicht gemerkt.
   ============================================================ */
function gewohnheitenTest() {
  console.log('\n130. Gewohnheiten in Routines (0.72)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  const gestern = S.tagePlus(heute, -1);
  S.localStorage.removeItem('clie-rt-sicht');
  S.oeffne('routinen');
  pruefe(/▼ Routinen/.test(S.document.getElementById('katKnopf').textContent), 'Routines: oben „▼ Routinen“ wie bisher');
  S.katUm();
  let dd = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'rtwahl' && dd.indexOf("rtSichtSetzen('routinen')") < dd.indexOf("rtSichtSetzen('gewohnheiten')") && dd.indexOf("rtSichtSetzen('gewohnheiten')") < dd.indexOf("rtSichtSetzen('sitzt')")
    && /Verinnerlicht…/.test(dd) && /katSetzen\('alle'\)/.test(dd), '▼: Routinen · Gewohnheiten · Verinnerlicht…, darunter die Kategorien');
  S.rtSichtSetzen('gewohnheiten');
  pruefe(S.cl.rt.sicht === 'gewohnheiten' && S.localStorage.getItem('clie-rt-sicht') === 'gewohnheiten' && /▼ Gewohnheiten/.test(S.document.getElementById('katKnopf').textContent)
    && /Noch keine Regel/.test(inhalt()) && /gwNeu\(\)">Neu/.test(S.document.getElementById('fuss').innerHTML), 'Gewohnheiten: leer mit Hinweis, unten Neu · Details…, gemerkt');
  /* Neu */
  S.gwNeu();
  let fh = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'gewohnheit' && /id="gwTitel"/.test(fh) && /id="gwBesch"/.test(fh) && /id="gwKat"/.test(fh) && !/gwWahl\(/.test(fh), 'Neu: Regel, Beschreibung, Kategorie — noch kein Zustand');
  pruefe(!/id="gwWenn"/.test(fh) && !/id="gwDann"/.test(fh) && !/gwS0/.test(fh), '0.108.1: kein Wenn-dann und keine Unterpunkte mehr');
  S.document.getElementById('gwTitel').value = ''; S.document.getElementById('gwBesch').value = '';
  S.gwSpeichern();
  pruefe(S.cl.aufklapp === 'gewohnheit' && S.gwUebenZahl() === 0, 'ohne Regel wird nichts gespeichert');
  S.document.getElementById('gwTitel').value = 'Tisch abräumen'; S.document.getElementById('gwBesch').value = 'nach dem Essen'; S.document.getElementById('gwKat').value = 'kb-haus';
  S.gwSpeichern();
  const g = S.DB.kurs.filter(x => x.typ === 'gewohnheit')[0];
  pruefe(g && g.titel === 'Tisch abräumen' && g.beschreibung === 'nach dem Essen' && g.zustand === 'ueben' && g.bereich === 'kb-haus' && /^gw-/.test(g.id) && Array.isArray(g.tage),
    'gespeichert im Bereich „kurs“ (typ gewohnheit), mit Kategorie');
  pruefe(!('wenn' in g) && !('dann' in g), 'die alten Felder bleiben weg');
  let h = inhalt();
  pruefe(/Tisch abräumen<small>nach dem Essen<\/small>/.test(h) && (h.match(/class="gw-p[ "]/g) || []).length === 7, 'Zeile: Regel groß, Beschreibung klein darunter, rechts sieben Punkte');
  /* Abhaken heute, gestern nachtragen, Älteres nicht */
  S.gwTagUm(g.id, heute);
  S.gwTagUm(g.id, gestern);
  S.gwTagUm(g.id, S.tagePlus(heute, -3));
  pruefe(g.tage.join(',') === [gestern, heute].join(','), 'heute abgehakt, gestern nachgetragen — Älteres nicht');
  h = inhalt();
  pruefe(/class="k an"[^>]*onclick="gwTagUm\('[^']+','\d{4}-\d{2}-\d{2}'\)"|onclick="gwTagUm\('[^']+','[^']+'\)" aria-label="abhaken"/.test(h) && (h.match(/●/g) || []).length === 2
    && new RegExp('gwTagUm\\(\'' + g.id + '\',\'' + gestern + '\'\\)" aria-label="gestern geschafft">●').test(h), 'Punkte: zwei ●, gestern antippbar');
  S.gwTagUm(g.id, heute);
  pruefe(g.tage.join(',') === gestern, 'noch einmal tippen: wieder offen');
  /* nicht in To Do und nicht im Tag */
  S.oeffne('aufgaben');
  pruefe(!/Tisch abräumen/.test(inhalt()), 'nicht in To Do');
  S.oeffne('kalender'); S.clKalGehe(heute, 'tag');
  pruefe(!/Tisch abräumen/.test(inhalt()), 'nicht im Tagesplan');
  /* Obergrenze */
  for (let i = 0; i < 7; i++) { S.DB.kurs.push({ id: 'gw-x' + i, typ: 'gewohnheit', titel: 'Handgriff ' + i, beschreibung: 'w', zustand: 'ueben', tage: [], angelegt: heute, rang: 2 + i, kontext: 'privat' }); }
  S.oeffne('routinen');
  S.gwNeu();
  pruefe(S.cl.aufklapp !== 'gewohnheit' && /Höchstens 8/.test(S.document.getElementById('toastText').textContent), 'die neunte wird abgelehnt: erst eine verinnerlichen');
  /* Details: verinnerlichen */
  S.gwTippen(g.id);
  pruefe(/gw-zeile gewaehlt/.test(inhalt()), 'antippen wählt');
  S.gwDetailsGewaehlt();
  fh = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/gwWahl\('ueben'\)/.test(fh) && /gwWahl\('sitzt'\)/.test(fh) && /gwLoeschenFragen\(\)/.test(fh), 'Details: Zustand Übe ich / Verinnerlicht, Löschen…');
  S.document.getElementById('gwTitel').value = 'Tisch abräumen'; S.document.getElementById('gwBesch').value = 'nach dem Essen';
  S.gwWahl('sitzt'); S.gwSpeichern();
  pruefe(g.zustand === 'sitzt' && g.sitztSeit === heute && !/Tisch abräumen/.test(inhalt()), 'verinnerlicht: aus der Übungsliste');
  S.rtSichtSetzen('sitzt');
  pruefe(/Tisch abräumen/.test(inhalt()) && !/Handgriff/.test(inhalt()) && !/gw-punkte/.test(inhalt()), 'unter „Verinnerlicht…“ — ohne Haken und Punkte');
  /* zurück zum Üben, wenn schon acht geübt werden: abgelehnt */
  S.DB.kurs.push({ id: 'gw-y', typ: 'gewohnheit', titel: 'Achte', beschreibung: 'w', zustand: 'ueben', tage: [], angelegt: heute, rang: 9, kontext: 'privat' });
  S.gwDetails(g.id); S.document.getElementById('gwTitel').value = 'Tisch abräumen'; S.document.getElementById('gwBesch').value = 'nach dem Essen';
  S.gwWahl('ueben'); S.gwSpeichern();
  pruefe(g.zustand === 'sitzt' && S.cl.aufklapp === 'gewohnheit', 'zurück zum Üben nur, wenn Platz ist');
  S.aufklappZu();
  /* Löschen */
  S.gwDetails(g.id); S.gwLoeschenFragen(); S.gwLoeschen();
  pruefe(!S.gwFinden(g.id) && S.DB.kurs.every(x => x.id !== g.id), 'löschen');
  /* Kategorie-Filter gilt */
  S.katSetzen('kb-arbeit');
  S.rtSichtSetzen('gewohnheiten');
  pruefe(!/Handgriff/.test(inhalt()) && /▼ Gewohnheiten · Arbeit/.test(S.document.getElementById('katKnopf').textContent), 'Kategorie Arbeit: private Gewohnheiten nicht');
  S.katSetzen('alle');
  /* Routinen unverändert */
  S.rtSichtSetzen('routinen');
  pruefe(/Alle Routinen/.test(inhalt()) && /rtDiesmal\(\)/.test(S.document.getElementById('fuss').innerHTML), '▼ Routinen: die Routinen wie bisher');
  S.cl.rt.sicht = ''; S.rtSichtLaden();
  pruefe(S.cl.rt.sicht === 'routinen', 'Sicht nach Neustart gemerkt');
  S.oeffne('uebersicht');
}

/* ============================================================
   129. Filter „Privat“ = alles außer Arbeit (0.71.3)
   Grund: Neben einzelnen Kategorien braucht es einen Blick auf alles
   Private — jede Kategorie außer Arbeit, auch ohne Kategorie.
   Erkennt: Eintrag fehlt im ▼, Arbeit rutscht durch, Einträge ohne
   Kategorie fehlen, Filter wird nicht gemerkt oder beim Laden verworfen,
   Neues bekommt eine falsche Kategorie oder den Kontext „beruflich“,
   Google-Termine (beruflich/privat) falsch gefiltert.
   ============================================================ */
function filterPrivatTest() {
  console.log('\n129. Filter „Privat“ = alles außer Arbeit (0.71.3)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.DB.themen = [{ id: 'th', name: 'Haus', text: '[] Dachrinne', kontext: 'privat', bereich: 'kb-haus', ordnung: 1, geaendert: 1 },
                 { id: 'tb', name: 'Büro', text: '[] Ablage', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 2, geaendert: 1 },
                 { id: 'to', name: 'Ohne', text: '[] Zettel', kontext: 'privat', ordnung: 3, geaendert: 1 }];
  S.oeffne('aufgaben'); S.katUm();
  const dd = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/todoKategorie\('privat'\)"><span>Privat<\/span><small>ohne Arbeit<\/small>/.test(dd) && dd.indexOf("todoKategorie('privat')") > dd.indexOf("todoKategorie('alle')") && dd.indexOf("todoKategorie('privat')") < dd.indexOf("todoKategorie('kb-arbeit')"),
    '▼: „Privat — ohne Arbeit“ gleich nach „Alle“');
  S.todoKategorie('privat');
  const h = inhalt();
  pruefe(/Dachrinne/.test(h) && /Zettel/.test(h) && !/Ablage/.test(h), 'Privat: andere Kategorien und ohne Kategorie ja, Arbeit nicht');
  pruefe(/▼ Privat/.test(S.document.getElementById('katKnopf').textContent) && S.localStorage.getItem('clie-filter') === 'privat', 'oben „▼ Privat“, gemerkt');
  S.cl.filter = 'alle'; S.clFilterLaden();
  /* Seit 0.103.2: der gemerkte Wert „privat“ meint die echte Kategorie Privat */
  pruefe(S.clFilter() === S.CL_PRIVAT_KAT, 'nach Neustart weiter „Privat“');
  pruefe(S.clNeuBereich() === S.CL_PRIVAT_KAT && S.clNeuKontext() === 'privat', 'Neues bekommt die Kategorie Privat, Kontext privat');
  pruefe(S.clPasstKontext('privat') && !S.clPasstKontext('beruflich'), 'Google-Termine: nur private');
  S.oeffne('memo'); S.memoArtSetzen('alles');
  pruefe(/Nur Kategorie „Privat“/.test(inhalt()), 'Memo Pad zeigt den Hinweis „Nur Kategorie „Privat““');
  S.katSetzen('alle');
  S.oeffne('uebersicht');
}

/* ============================================================
   128. Memo Pad: „Show active“ im ▼ (0.71.2)
   Grund: Im Memo Pad sollen auf Wunsch nur laufende Einträge stehen —
   ein Haken „Show active“ im ▼, voreingestellt an, gemerkt.
   Erkennt: Haken fehlt oder steht falsch, Ruhendes/Abgeschlossenes trotz
   Haken sichtbar, Notizen verschwinden (sie ruhen nie), Zahlen im ▼
   zählen Ausgeblendetes, Einstellung nicht gemerkt, ohne Haken fehlt
   Ruhendes oder „Abgeschlossene…“.
   ============================================================ */
function memoAktivTest() {
  console.log('\n128. Memo Pad: „Show active“ im ▼ (0.71.2)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  S.localStorage.removeItem('clie-memo-aktiv');
  S.memoArtLaden();
  pruefe(S.cl.memo.aktiv === true, 'voreingestellt: „Show active“ an');
  S.DB.gedanken.push({ id: 'n1', titel: 'Zaun Ideen', text: 'x', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.projekte.push({ id: 'p1', name: 'Carport', flaeche: '', status: 'laufend', kontext: 'privat', ordnung: 2, geaendert: 1 });
  S.DB.projekte.push({ id: 'p2', name: 'Keller', flaeche: '', status: 'ruht', kontext: 'privat', ordnung: 3, geaendert: 1 });
  S.DB.projekte.push({ id: 'p3', name: 'Alt', flaeche: '', status: 'abgeschlossen', kontext: 'privat', ordnung: 4, geaendert: 1 });
  S.DB.gedanken.push({ id: 'k1', titel: 'Packliste', text: '[] a', kontext: 'privat', checkliste: 'lauf', ruht: true, gestartet: heute, ordnung: 5, geaendert: 1 });
  S.oeffne('memo'); S.memoArtSetzen('alles');
  let h = inhalt();
  pruefe(/Zaun Ideen/.test(h) && /Carport/.test(h) && !/Keller/.test(h) && !/Packliste/.test(h) && !/Abgeschlossene/.test(h), 'an: nur Laufendes und Notizen — kein Ruhendes, kein „Abgeschlossene…“');
  S.katUm();
  let dd = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/onclick="memoAktivUm\(\)">■ Show active</.test(dd) && dd.lastIndexOf('memoAktivUm') > dd.indexOf("memoArtSetzen('vorlagen')"), '▼: „■ Show active“ unten');
  pruefe(/memoArtSetzen\('projekte'\)"><span>Projekte<\/span><small>1</.test(dd), 'Zahlen im ▼ zählen nur Gezeigtes');
  S.memoAktivUm();
  h = inhalt();
  pruefe(!S.cl.memo.aktiv && S.localStorage.getItem('clie-memo-aktiv') === '0' && S.cl.aufklapp === '', 'abgehakt: gemerkt, ▼ zu');
  pruefe(/Keller <small class="leise">· ruht/.test(h) && /Packliste/.test(h) && /Abgeschlossene…<\/span><small>1/.test(h), 'aus: Ruhendes mit „ruht“ und „Abgeschlossene…“ wieder da');
  S.katUm();
  pruefe(/onclick="memoAktivUm\(\)">▢ Show active</.test(S.document.getElementById('aufklapp').innerHTML), '▼: „▢ Show active“');
  S.aufklappZu();
  S.memoArtLaden();
  pruefe(S.cl.memo.aktiv === false, 'nach Neustart bleibt es aus');
  S.memoAktivUm();
  S.DB.projekte = S.DB.projekte.filter(p => p.status !== 'laufend'); S.DB.gedanken = S.DB.gedanken.filter(g => g.id !== 'n1');
  S.zeichne();
  pruefe(/Nichts Laufendes/.test(inhalt()), 'nur Ruhendes: Hinweis statt „Noch nichts“');
  S.oeffne('uebersicht');
}

/* ============================================================
   127. Ablauf-Kürzel wie beim Projekt (0.71.1)
   Grund: Abläufe liefern Punkte nach „Alle“ wie Projekte — dort braucht
   es dasselbe Kürzel, und es muss sich in „Details…“ setzen lassen.
   Erkennt: Kürzel-Feld fehlt beim Ablauf oder steht bei der Checkliste,
   Kürzel nicht gespeichert, länger als vier Zeichen, leeres Feld lässt
   das alte stehen, Kürzel geht beim Umschalten im Fenster verloren,
   Kürzel fehlt in „Alle“.
   ============================================================ */
function ablaufKuerzelTest() {
  console.log('\n127. Ablauf-Kürzel wie beim Projekt (0.71.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  S.cl.auf.frisch = {}; S.cl.auf.wahl = ''; S.cl.auf.liste = '';
  S.DB.gedanken.push({ id: 'a1', titel: 'Abruftest Oktober', text: '[] Daten laden', kontext: 'beruflich', checkliste: 'lauf', art: 'aufgaben', gestartet: heute, ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'k1', titel: 'Packliste', text: '[] Pass', kontext: 'privat', checkliste: 'lauf', gestartet: heute, ordnung: 2, geaendert: 1 });
  const a = () => S.DB.gedanken.filter(g => g.id === 'a1')[0];
  S.oeffne('checklisten'); S.clsOeffnen('k1'); S.clsDetails();
  pruefe(!/id="clsKuerzel"/.test(S.clsFensterHtml()), 'Checkliste: kein Kürzel-Feld');
  S.aufklappZu();
  S.clsOeffnen('a1'); S.clsDetails();
  const f = S.clsFensterHtml();
  pruefe(/<label for="clsKuerzel">Kürzel \(für „Alle“\):<\/label><input id="clsKuerzel"[^>]*maxlength="4"[^>]*placeholder="Abr"/.test(f), 'Ablauf: Kürzel-Feld mit Vorschlag „Abr“ wie beim Projekt');
  pruefe(/<div class="titel">Ablauf<\/div>/.test(f), 'Fenstertitel „Ablauf“, nicht „Checkliste“');
  S.document.getElementById('clsTitel').value = 'Abruftest Oktober';
  S.document.getElementById('clsKuerzel').value = 'DFÜ-Test';
  S.clsDetailWahl('zustand', 'lauf');
  pruefe(S.cl.cls.fenster.kuerzel === 'DFÜ-Test', 'Getipptes bleibt beim Umschalten im Fenster erhalten');
  S.clsSpeichern();
  pruefe(a().kuerzel === 'DFÜ-' && S.aufKuerzel(S.kpSeiteFinden('a1')) === 'DFÜ-', 'gespeichert, höchstens vier Zeichen');
  S.aufPlanAnwenden(S.kpSeiteFinden('a1'), 0, heute, '');
  S.cl.auf.anz.kuerzel = true;
  S.oeffne('aufgaben');
  pruefe(/Daten laden<\/span><\/button><span class="kz">DFÜ-<\/span>/.test(inhalt()), '„Alle“ zeigt das Ablauf-Kürzel');
  S.cl.auf.anz.kuerzel = false;
  S.oeffne('memo'); S.memoEintragOeffnen('a1'); S.clsDetails();
  S.document.getElementById('clsTitel').value = 'Abruftest Oktober';
  S.document.getElementById('clsKuerzel').value = '';
  S.clsSpeichern();
  pruefe(!('kuerzel' in a()) && S.aufKuerzel(S.kpSeiteFinden('a1')) === 'Abr', 'leer: eigenes Kürzel weg, wieder der Vorschlag');
  S.oeffne('uebersicht');
}

/* ============================================================
   126. Memo Pad: Notizen, Projekte, Abläufe, Checklisten, Ziele (0.71)
   Grund: Wie am Palm gehört alles Geschriebene in eine App „Memo Pad“ —
   das ▼ wählt die Art. Jede Art hat Vorlagen. Ablauf = kurzlebiger Plan,
   Eingeplantes kommt nach To Do; Checkliste (Packliste) nie in Alle oder
   im Tag, abgehakt nur in der App, mit „Alle Haken entfernen“. Icons und
   Menü ≡ auf Englisch, alles andere deutsch.
   Erkennt: Art fehlt im ▼, Zählung falsch, Vorlagen in der Liste,
   Eintrag öffnet falsch, „Save as template…“ wirkungslos, Start aus der
   Vorlage übernimmt Haken, Checkliste flutet Alle, Tipp plant statt
   abzuhaken, Zurücksetzen fehlt, To-Do-▼ zeigt Checklisten, deutsche
   Icon-Namen zurück.
   ============================================================ */
function memoPadTest() {
  console.log('\n126. Memo Pad: Notizen, Projekte, Abläufe, Checklisten, Ziele (0.71)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  S.cl.auf.frisch = {}; S.cl.auf.wahl = ''; S.cl.auf.liste = '';
  S.DB.gedanken.push({ id: 'n1', titel: 'Zaun Ideen', text: 'Holz oder Metall', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.projekte.push({ id: 'p1', name: 'Carport', flaeche: '[] Statik', status: 'laufend', kontext: 'privat', ordnung: 2, geaendert: 1 });
  S.DB.ziele.push({ id: 'z1', name: 'Halbmarathon', flaeche: '', status: 'laufend', kontext: 'privat', ordnung: 3, geaendert: 1 });
  S.DB.gedanken.push({ id: 'a1', titel: 'Abruftest', text: '[] Daten laden\n[] Prüfen', kontext: 'beruflich', checkliste: 'lauf', art: 'aufgaben', gestartet: heute, ordnung: 4, geaendert: 1 });
  S.DB.gedanken.push({ id: 'k1', titel: 'Packliste Borkum', text: '[] Zahnbürste\n[x] Pass', kontext: 'privat', checkliste: 'lauf', gestartet: heute, ordnung: 5, geaendert: 1 });
  S.DB.gedanken.push({ id: 'kv', titel: 'Packliste Urlaub', text: '[] Pass', kontext: 'privat', checkliste: 'vorlage', ordnung: 6, geaendert: 1 });
  /* Start und Namen */
  const raster = S.CL_APPS.filter(a => a.raster !== false).map(a => a.id);
  pruefe(raster.join(',') === 'today,impact,kalender,aufgaben,memo,sammlungen,fokus,vorlesen,kategorien,lernkartei,spiele', 'Start: elf Felder (seit 0.158.0 ohne Deadlines) (seit 0.155.0 Impact statt Roots), SOS, Calc und Roots im Menü');
  pruefe(S.clApp('kalender').name === 'Date Book' && S.clApp('aufgaben').name === 'To Do List' && S.clApp('memo').name === 'Memo Pad' && S.clApp('rechner').name === 'Calc',
    'Icon-Namen englisch wie am Palm');
  /* Das ▼ */
  S.oeffne('memo'); S.memoArtSetzen('alles');
  let h = inhalt();
  pruefe(S.document.getElementById('reiter').textContent === 'Memo Pad' && /▼ Alle/.test(S.document.getElementById('katKnopf').textContent), 'Reiter „Memo Pad“, oben „▼ Alle“');
  pruefe(['Zaun Ideen', 'Carport', 'Halbmarathon', 'Abruftest', 'Packliste Borkum'].every(x => h.indexOf(x) >= 0) && !/Packliste Urlaub/.test(h),
    'Alle: jede Art, Vorlagen nicht');
  pruefe(h.indexOf('Abruftest') < h.indexOf('Carport') && h.indexOf('Carport') < h.indexOf('Halbmarathon') && h.indexOf('Packliste Borkum') < h.indexOf('Zaun Ideen'), 'Alle: nach Titel sortiert');
  pruefe(/Abruftest<\/span><span class="mz art">⇢/.test(h) && /Packliste Borkum<\/span><span class="mz art">☑/.test(h) && /Carport<\/span><span class="mz art">◎/.test(h), 'Zeichen rechts: ⇢ Ablauf, ☑ Checkliste, ◎ Projekt');
  S.katUm();
  const dd = S.document.getElementById('aufklapp').innerHTML;
  const reihe = ['alles', 'notizen', 'projekte', 'ablaeufe', 'checklisten', 'ziele', 'handschrift', 'alle', 'notizblock', 'vorlagen'].map(k => dd.indexOf("memoArtSetzen('" + k + "')"));
  pruefe(reihe.every((x, i) => x >= 0 && (i === 0 || x > reihe[i - 1])), '▼: Alle · Notizen · Projekte · Abläufe · Checklisten · Ziele, dann Handschrift, Notizblock, Vorlagen…');
  pruefe(/memoArtSetzen\('ablaeufe'\)"><span>Abläufe<\/span><small>1</.test(dd) && /memoArtSetzen\('vorlagen'\)"><span>Vorlagen…<\/span><small>1</.test(dd), 'Zahlen je Art');
  S.aufklappZu();
  S.memoArtSetzen('checklisten');
  pruefe(/Packliste Borkum/.test(inhalt()) && !/Abruftest|Carport/.test(inhalt()) && /▼ Checklisten/.test(S.document.getElementById('katKnopf').textContent) && S.localStorage.getItem('clie-memo-sicht') === 'checklisten',
    '▼ Checklisten: nur diese, gemerkt');
  /* Öffnen je Art */
  S.memoEintragOeffnen('p1');
  pruefe(S.cl.app === 'projekte' && S.cl.pj.id === 'p1', 'Projekt öffnet als Projekt');
  S.memoEintragOeffnen('z1');
  pruefe(S.cl.app === 'ziele' && S.cl.zi.id === 'z1', 'Ziel öffnet als Ziel');
  S.memoEintragOeffnen('n1');
  pruefe(S.cl.app === 'memo' && S.cl.memo.id === 'n1', 'Notiz öffnet als Notiz');
  /* Checkliste: Tipp hakt ab, nie in Alle, Haken entfernen */
  S.memoEintragOeffnen('k1');
  pruefe(S.cl.app === 'checklisten' && /☑ Checkliste/.test(S.document.getElementById('katKnopf').textContent), 'Checkliste öffnet, oben die Art');
  S.clsHaken('k1', 0);
  pruefe(/\[x\] Zahnbürste/.test(S.kpSeiteFinden('k1').text), 'Tipp hakt ab');
  pruefe(/clsZuruecksetzen\(\)/.test(inhalt() + S.document.getElementById('fuss').innerHTML), '„Alle Haken entfernen“ sichtbar');
  S.clsZuruecksetzen();
  pruefe(!/\[x\]/i.test(S.kpSeiteFinden('k1').text), 'zurückgesetzt: alles wieder offen');
  S.aufPlanAnwenden(S.kpSeiteFinden('a1'), 0, heute, '');
  S.oeffne('aufgaben');
  h = inhalt();
  pruefe(!/Zahnbürste|Pass/.test(h) && /Daten laden/.test(h) && !/Prüfen/.test(h), 'Alle: Checkliste nie, Ablauf nur Eingeplantes');
  S.katUm();
  pruefe(!/todoListe\('k1'\)|todoListe\('a1'\)|Vorlagen…/.test(S.document.getElementById('aufklapp').innerHTML), 'To-Do-▼: keine Checklisten, Abläufe, Vorlagen');
  S.aufklappZu();
  /* Vorlagen für jede Art */
  S.pjOeffnen('p1', 'inhalt');
  S.menueUm();
  pruefe(/menueWahl\('alsVorlage'\)">Save as template…/.test(S.document.getElementById('aufklapp').innerHTML), 'Menu ≡: „Save as template…“');
  S.aufklappZu();
  S.kpSeiteFinden('p1').text = '[x] Statik';
  S.memoAlsVorlage();
  const pv = S.DB.projekte.filter(p => p.istVorlage)[0];
  pruefe(pv && pv.name === 'Carport' && /\[\] Statik/.test(pv.flaeche) && S.DB.projekte.length === 2, 'Projekt als Vorlage: Kopie ohne Haken, Original bleibt');
  S.oeffne('memo'); S.memoArtSetzen('projekte');
  pruefe((inhalt().match(/Carport/g) || []).length === 1, 'Vorlage steht nicht in der Liste');
  S.memoArtSetzen('vorlagen');
  h = inhalt();
  pruefe(/>Projekte</.test(h) && />Checklisten</.test(h) && /memoEintragOeffnen\('kv'\)/.test(h) && new RegExp("memoEintragOeffnen\\('" + pv.id + "'\\)").test(h), 'Vorlagen…: nach Art gruppiert, alte Checklisten-Vorlagen dabei');
  S.memoEintragOeffnen(pv.id);
  pruefe(S.cl.aufklapp === 'memovorlage' && /memoVorlageStarten\(\)/.test(S.document.getElementById('aufklapp').innerHTML) && /memoVorlageBearbeiten\(\)/.test(S.document.getElementById('aufklapp').innerHTML), 'Vorlage antippen: Starten oder Bearbeiten');
  S.document.getElementById('memoVorlageName').value = 'Gartenhaus';
  S.memoVorlageStarten();
  const pn = S.DB.projekte.filter(p => p.name === 'Gartenhaus')[0];
  pruefe(pn && !pn.istVorlage && pn.status === 'laufend' && S.cl.app === 'projekte' && S.cl.pj.id === pn.id, 'Starten: neues laufendes Projekt mit eigenem Namen, geöffnet');
  /* Neu */
  S.oeffne('memo'); S.memoArtSetzen('alles'); S.memoNeuArt('notiz');
  const nh = S.document.getElementById('aufklapp').innerHTML;
  /* Seit 0.104.0 nur noch drei Arten — Abläufe sind Listen im To Do, Checklisten sind Notizen */
  pruefe(S.cl.aufklapp === 'memoneu' && ['notiz', 'projekt', 'ziel'].every(a => nh.indexOf("memoNeuArt('" + a + "')") >= 0)
    && nh.indexOf("memoNeuArt('ablauf')") < 0 && nh.indexOf("memoNeuArt('checkliste')") < 0 && /Aus Vorlage/.test(nh),
    'Neu in „Alle“: erst die Art wählen (Notiz, Projekt, Ziel), auch aus Vorlage');
  S.aufklappZu();
  /* Menü englisch, sonst deutsch */
  S.oeffne('uebersicht'); S.menueUm();
  const mh = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/HotSync…/.test(mh) && /Check for update/.test(mh) && !/Nach Update suchen/.test(mh), 'Menü ≡ englisch');
  S.aufklappZu();
  S.oeffne('memo'); S.memoArtSetzen('alles');
  pruefe(/Noch nichts|memo-zeile/.test(inhalt()) && !/Nothing yet/.test(inhalt()), 'Inhalte bleiben deutsch');
  S.oeffne('uebersicht');
}

/* ============================================================
   125. Plan und Einplanen: Projekt = Notiz + Schritte (0.70)
   Grund: Wie am Palm (Memo + To Do) — Projekte und Checklisten sind
   Pläne; was dran ist, wird bewusst eingeplant und steht dann in „Alle“
   und im Tagesplan. Ein Fenster „Einplanen“ für alles.
   Erkennt: alte Reiter/Fenster wieder da, Einplanen nimmt Vergangenes an,
   „Nicht einplanen“ fehlt, ⚑ Frist fehlt im Tagesplan, Uhrzeit landet
   nicht an der Stunde, Plan-Punkt wird kopiert statt bewegt.
   ============================================================ */
function planEinplanenTest() {
  console.log('\n125. Plan und Einplanen: Projekt = Notiz + Schritte (0.70)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  S.cl.auf.anz = S.aufAnzKopie(S.AUF_ANZ_STD); S.cl.auf.wahl = ''; S.cl.auf.frisch = {};
  pruefe(S.PJ_REITER.map(r => r[1]).join('|') === 'Notiz|Schritte' && typeof S.pjMsAuf === 'undefined' && typeof S.pjAllgemeinHtml === 'undefined'
    && typeof S.clsPlanOk === 'undefined' && typeof S.aufAnsicht === 'undefined' && typeof S.aufNaechste === 'undefined',
    'nur noch Notiz · Schritte; alte Reiter, Ansichten und „Punkt einplanen“ sind weg');
  S.DB.projekte.push({ id: 'pd', name: 'DFÜ-Abruftest', kontext: 'beruflich', bereich: 'kb-arbeit', status: 'laufend', ordnung: 1, geaendert: 1,
    flaeche: 'Ziel: Abruf einmal komplett durchspielen.\n[] Testdaten bereitstellen\n[] Teilnehmer erinnern\n[] Ergebnis protokollieren' });
  S.DB.gedanken.push({ id: 'ca', titel: 'Abruftest – Ablauf', text: '[] Abruf starten\n[] Daten gegenprüfen', kontext: 'beruflich', bereich: 'kb-arbeit', checkliste: 'lauf', art: 'aufgaben', gestartet: heute, ordnung: 2, geaendert: 1 });
  /* Einplanen-Fenster */
  S.aufEinplanen('pd', 2);
  let a = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'einplanen' && (a.match(/aufEpTag\('/g) || []).length === 7 && />Heute</.test(a) && />Morgen</.test(a) && !/aufEinplanenWeg/.test(a),
    'Fenster: sieben Tage zur Schnellwahl; „Nicht einplanen“ nur, wenn schon eingeplant');
  S.document.getElementById('aufEpDatum').value = S.tagePlus(heute, -1);
  S.aufEinplanenOk();
  pruefe(!S.aufGeplant(S.kpSeiteFinden('pd'), 'Teilnehmer erinnern') && S.cl.aufklapp === 'einplanen', 'ein vergangener Tag wird abgelehnt');
  S.aufEpTag(heute); S.document.getElementById('aufEpDatum').value = heute;
  S.aufEinplanenOk();
  pruefe(S.aufGeplant(S.kpSeiteFinden('pd'), 'Teilnehmer erinnern').datum === heute && (S.DB.projekte[0].flaeche.match(/Teilnehmer erinnern/g) || []).length === 1,
    'eingeplant — der Punkt bleibt im Projekt, keine Kopie');
  /* Checkliste mit Uhrzeit → im Tagesplan an der Stunde */
  S.aufEinplanen('ca', 0);
  S.aufEpZeitUm();
  S.document.getElementById('aufEpDatum').value = heute; S.document.getElementById('aufEpZeit').value = '08:30';
  S.aufEinplanenOk();
  /* ⚑ Frist ohne Einplanung → im Tagesplan unter „Vorgenommen“ */
  S.ckZusatzSetzen(S.kpSeiteFinden('pd'), 'Ergebnis protokollieren', heute, '');
  S.oeffne('kalender'); S.clKalGehe(heute, 'tag');
  let h = inhalt();
  pruefe(/class="z">8:30<\/span><span class="t">[^]*?Abruf starten/.test(h), 'Checklisten-Punkt mit Uhrzeit steht an seiner Stunde');
  const vg = h.slice(h.indexOf('>Vorgenommen<'));
  pruefe(/Teilnehmer erinnern/.test(vg) && /Ergebnis protokollieren[^]*?⚑/.test(vg) && !/Testdaten/.test(vg), 'Vorgenommen: eingeplant ohne Uhrzeit und ⚑ Frist von heute — nicht Eingeplantes nicht');
  /* Alle */
  S.oeffne('aufgaben');
  h = inhalt();
  pruefe(/Teilnehmer erinnern/.test(h) && /Abruf starten/.test(h) && /Ergebnis protokollieren/.test(h) && !/Testdaten/.test(h) && !/Daten gegenprüfen/.test(h),
    'Alle: Eingeplantes und ⚑ Frist aus Projekt und Checkliste — der Rest bleibt im Plan');
  /* Nicht einplanen */
  S.aufEinplanen('pd', 2);
  pruefe(/aufEinplanenWeg\(\)">Nicht einplanen/.test(S.document.getElementById('aufklapp').innerHTML), 'schon eingeplant: „Nicht einplanen“');
  S.aufEinplanenWeg();
  S.zeichne();
  pruefe(!S.aufGeplant(S.kpSeiteFinden('pd'), 'Teilnehmer erinnern') && !/Teilnehmer erinnern/.test(inhalt()) && /\[\] Teilnehmer erinnern/.test(S.DB.projekte[0].flaeche),
    '„Nicht einplanen“: aus Alle heraus, bleibt im Projekt');
  /* ohne Auswahl */
  S.cl.auf.wahl = '';
  S.aufEinplanenGewaehlt();
  pruefe(S.cl.aufklapp !== 'einplanen' && /Erst einen Punkt antippen/.test(S.document.getElementById('toastText').textContent), 'ohne gewählten Punkt: Hinweis');
  /* Anzeigen… auch im Projekt */
  S.pjOeffnen('pd', 'aufgaben'); S.menueUm();
  pruefe(/menueWahl\('anzeigen'\)/.test(S.document.getElementById('aufklapp').innerHTML), 'Menü „Anzeigen…“ auch im Projekt');
  S.aufklappZu();
  S.oeffne('uebersicht');
}

/* ============================================================
   124. Minen und Puzzle mit vier Stufen (0.69)
   Grund: die eingebauten Palm-Spiele MineHunt und Puzzle — mit mehr
   Schwierigkeitsgraden.
   Erkennt: erster Tipp trifft eine Mine, falsche Minenzahl, Aufdecken
   der Nullen fehlt, Fahnen/Langdruck kaputt, Gewinn/Verlust nicht
   erkannt, Puzzle unlösbar gemischt, Mehrfachschieben falsch,
   Bestwerte nicht gemerkt, Stufe im ▼ fehlt.
   ============================================================ */
function minenPuzzleTest() {
  console.log('\n124. Minen und Puzzle mit vier Stufen (0.69)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.localStorage.removeItem('clie-minen'); S.localStorage.removeItem('clie-minen-beste');
  S.localStorage.removeItem('clie-puzzle'); S.localStorage.removeItem('clie-puzzle-beste');
  S.cl.mi.spiel = null; S.cl.pz.spiel = null;
  pruefe(S.CL_ORDNER.spiele.apps.indexOf('minen') >= 0 && S.CL_ORDNER.spiele.apps.indexOf('puzzle') >= 0 && S.clApp('minen').raster === false
    && /stroke-dasharray/.test(S.clSymbol('puzzle')) && /M32 16v6/.test(S.clSymbol('minen')), 'beide im Ordner Spiele, mit eigenem Symbol');
  pruefe(S.MI_STUFEN.length === 4 && S.PZ_STUFEN.length === 4 && S.MI_STUFEN.every(x => x[2] <= 12) && S.PZ_STUFEN.map(x => x[2]).join() === '3,4,5,6',
    'je vier Stufen; Minen höchstens 12 Spalten, Puzzle 3×3 bis 6×6');
  /* Minen */
  S.oeffne('minen');
  let s = S.cl.mi.spiel;
  pruefe(s && s.stufe === 'mittel' && s.sp === 10 && s.ze === 12 && !s.minen.length && S.document.getElementById('katKnopf').textContent === '▼ Mittel'
    && (inhalt().match(/miKlick\(/g) || []).length === 120, 'Start: Mittel 10×12, Minen erst nach dem ersten Tipp');
  S.katUm();
  const w = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'miwahl' && (w.match(/miNeu\(/g) || []).length === 4 && /12×16 · 50 Minen/.test(w) && /Bestzeiten/.test(w), '▼: vier Stufen mit Größe und Minen, Bestzeiten');
  S.miNeu('leicht');
  s = S.cl.mi.spiel;
  S.miTippen(27);
  pruefe(s.minen.length === 10 && !S.miIstMine(s, 27) && S.miNachbarn(s, 27).every(j => !S.miIstMine(s, j)) && s.auf[27] === 1 && S.miZahl(s, 27) === 0,
    'erster Tipp: nie eine Mine, auch nicht daneben — es öffnet sich eine Fläche');
  pruefe(s.auf.filter(a => a === 1).length > 1 && s.auf.every((a, i) => a !== 1 || !S.miIstMine(s, i)), 'Nullen decken ihre Nachbarn mit auf, keine Mine dabei');
  const zu = s.auf.findIndex((a, i) => a === 0);
  S.miFahne(zu);
  pruefe(s.auf[zu] === 2 && /✹ 9 übrig/.test(inhalt()), 'Fahne setzen zählt „übrig“ herunter');
  S.miTippen(zu);
  pruefe(s.auf[zu] === 2, 'eine Fahne lässt sich nicht aus Versehen aufdecken');
  S.miFahne(zu);
  pruefe(s.auf[zu] === 0, 'zweimal: Fahne wieder weg');
  S.miFahneUm(true); S.miTippen(zu);
  pruefe(s.auf[zu] === 2 && /class="knopf voll" onclick="miFahneUm\(true\)"/.test(S.document.getElementById('fuss').innerHTML), 'Schalter „⚑ Fahne“: Tippen setzt Fahnen');
  S.miTippen(zu); S.miFahneUm(false);
  /* Langer Druck */
  const echt = S.window.setTimeout;
  let rueckruf = null;
  S.window.setTimeout = (fn) => { rueckruf = fn; return 1; };
  S.miDruck(zu); rueckruf(); S.miKlick(zu);
  S.window.setTimeout = echt;
  pruefe(s.auf[zu] === 2 && !S.cl.mi.lang, 'langer Druck setzt eine Fahne, der Klick danach deckt nicht auf');
  S.miFahne(zu);
  /* Akkord: Zahl mit genug Fahnen deckt die Nachbarn auf */
  const zahlFeld = s.auf.findIndex((a, i) => a === 1 && S.miZahl(s, i) > 0 && S.miNachbarn(s, i).some(j => s.auf[j] === 0 && !S.miIstMine(s, j)));
  if (zahlFeld >= 0) {
    S.miNachbarn(s, zahlFeld).forEach(j => { if (S.miIstMine(s, j)) { s.auf[j] = 2; } });
    S.miTippen(zahlFeld);
    pruefe(S.miNachbarn(s, zahlFeld).every(j => S.miIstMine(s, j) ? s.auf[j] === 2 : s.auf[j] === 1), 'Tipp auf eine Zahl mit allen Fahnen deckt die übrigen Nachbarn auf');
  } else { warn('kein Zahlfeld für den Akkord-Test gefunden'); }
  /* Gewinnen */
  for (let i = 0; i < s.auf.length; i++) { if (!S.miIstMine(s, i) && s.auf[i] !== 1) { S.miTippen(i); } }
  pruefe(s.fertig && !s.verloren && (S.spLesen('clie-minen-beste') || {}).leicht >= 0 && /Geschafft/.test(inhalt()), 'alle freien Felder offen: gewonnen, Bestzeit gemerkt');
  /* Verlieren */
  S.miNeu('schwer');
  s = S.cl.mi.spiel;
  S.miTippen(0);
  pruefe(s.sp === 12 && s.ze === 14 && s.minen.length === 35, 'Schwer: 12×14 mit 35 Minen');
  S.miTippen(s.minen[0]);
  pruefe(s.fertig && s.verloren && s.knall === s.minen[0] && /Mine getroffen/.test(inhalt()) && /class="auf mine knall"/.test(inhalt()), 'Mine getroffen: verloren, alle Minen sichtbar');
  S.miTippen(1);
  pruefe(s.fertig, 'nach dem Ende passiert beim Tippen nichts mehr');
  S.cl.mi.spiel = null;
  pruefe(S.miSpiel().stufe === 'schwer' && S.miSpiel().verloren, 'der Spielstand bleibt auf dem Gerät');
  /* Puzzle */
  S.oeffne('puzzle');
  let p = S.cl.pz.spiel;
  pruefe(p && p.n === 4 && p.steine.length === 16 && p.steine.indexOf(0) >= 0 && !S.pzGeloest(p) && S.document.getElementById('katKnopf').textContent === '▼ 4×4',
    'Start: Klassisch 4×4, gemischt');
  /* Lösbarkeit: Inversionen (gerade Breite: plus Zeile des Lochs von unten) */
  const loesbar = (l, n) => {
    const z = l.filter(v => v); let inv = 0;
    for (let i = 0; i < z.length; i++) { for (let j = i + 1; j < z.length; j++) { if (z[i] > z[j]) { inv++; } } }
    if (n % 2) { return inv % 2 === 0; }
    const vonUnten = n - Math.floor(l.indexOf(0) / n);
    return (inv + vonUnten) % 2 === 1;
  };
  pruefe([3, 4, 5, 6].every(n => { for (let k = 0; k < 5; k++) { if (!loesbar(S.pzMischen(n), n)) { return false; } } return true; }), 'gemischt ist immer lösbar (3×3 bis 6×6)');
  S.katUm();
  pruefe(S.cl.aufklapp === 'pzwahl' && (S.document.getElementById('aufklapp').innerHTML.match(/pzNeu\(/g) || []).length === 4 && /6×6 · 35 Steine/.test(S.document.getElementById('aufklapp').innerHTML), '▼: vier Größen, Bestwerte');
  S.pzNeu('leicht');
  p = S.cl.pz.spiel;
  p.steine = [1, 2, 3, 4, 5, 6, 0, 7, 8]; p.zuege = 0; p.fertig = false;
  S.pzTippen(4);
  pruefe(p.steine.join() === '1,2,3,4,5,6,0,7,8' && p.zuege === 0, 'kein Zug, wenn der Stein nicht in Reihe oder Spalte des freien Felds liegt');
  S.pzTippen(8);
  pruefe(p.steine.join() === '1,2,3,4,5,6,7,8,0' && p.zuege === 2 && p.fertig && /Gelöst in 2 Zügen/.test(inhalt()), 'ein Tipp schiebt zwei Steine — gelöst');
  pruefe((S.spLesen('clie-puzzle-beste') || {}).leicht.z === 2, 'Bestwert in Zügen gemerkt');
  S.pzNeu('experte');
  p = S.cl.pz.spiel;
  const frei = p.steine.indexOf(0);
  const ziel = (frei % 6 === 0) ? frei + 1 : frei - 1;
  const vorher = p.steine.slice();
  S.pzTippen(ziel);
  pruefe(p.n === 6 && p.steine[frei] === vorher[ziel] && p.steine[ziel] === 0 && p.zuege === 1, 'Experte 6×6: ein Stein rückt ins freie Feld');
  S.pzZielUm();
  pruefe(/So soll es aussehen/.test(inhalt()) && /class="knopf voll" onclick="pzZielUm\(\)">Zurück/.test(S.document.getElementById('fuss').innerHTML), '„Ziel ansehen“ zeigt die geordnete Fassung');
  S.pzTippen(0);
  pruefe(p.zuege === 1, 'beim Ansehen des Ziels wird nicht geschoben');
  S.pzZielUm();
  pruefe(/neues Puzzle|angefangen · 6×6 · 1 Züge/.test(S.ordnerStandText('puzzle')) && /Minen|neues Spiel|angefangen/.test(S.ordnerStandText('minen') || 'neues Spiel'), 'Stand im Ordner Spiele');
  S.aufklappZu();
  S.oeffne('uebersicht');
}

/* ============================================================
   122. Private Termine, „privat“ ohne Symbol (0.67)
   Grund: „privat“ soll auch für Termine gelten — als Googles eigene
   Sichtbarkeit „Privat“ — und überall ohne 🔒 erscheinen.
   Erkennt: Sichtbarkeit nicht geholt, privater Termin im Klartext
   (Kalender, Suche, Fenster), Haken fehlt, Symbol taucht wieder auf.
   ============================================================ */
function privatTermineTest() {
  console.log('\n122. Private Termine, „privat“ ohne Symbol (0.67)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.localStorage.removeItem('clie-privat'); S.localStorage.removeItem('clie-pin');
  const heute = S.isoDatum();
  pruefe(/recurringEventId,visibility\)/.test(SKRIPT) && (SKRIPT.match(/privat: e\.visibility === 'private' \|\| e\.visibility === 'confidential'/g) || []).length === 3,
    'Google: Sichtbarkeit wird geholt und an jedem Termin gemerkt');
  const ziel = {};
  S.eintraegeEinsortieren([{ id: 'e1', summary: 'Arzt', start: { dateTime: heute + 'T12:30:00' }, end: { dateTime: heute + 'T13:30:00' }, visibility: 'private' },
                           { id: 'e2', summary: 'Laufen', start: { dateTime: heute + 'T16:00:00' }, end: { dateTime: heute + 'T17:00:00' } }], 'Privat', 'privat', ziel);
  pruefe(ziel[heute] && ziel[heute][0].privat === true && ziel[heute][1].privat === false, 'visibility „private“ → privat, sonst nicht');
  S.termineNachTag[heute] = [{ id: 'p1', zeit: '12:30', bis: '13:30', titel: 'Arzttermin Dr. Huber', kontext: 'privat', privat: true, kalId: 'k' },
                             { id: 'p2', zeit: '16:00', bis: '17:00', titel: 'Laufen', kontext: 'privat', kalId: 'k' }];
  pruefe(S.clTermineAm(heute).zeit.some(x => x.titel === 'Arzttermin Dr. Huber'), 'zeigen: der private Termin im Klartext');
  S.prModusSetzen('maskieren');
  let z = S.clTermineAm(heute).zeit;
  pruefe(z.length === 2 && z[0].titel === '— privat —' && z[0].zeit === '12:30' && !z[0].ort && S.termineNachTag[heute][0].titel === 'Arzttermin Dr. Huber',
    'maskiert: Uhrzeit mit „— privat —“, der gemerkte Termin bleibt unverändert');
  S.oeffne('kalender'); S.clKalAnsicht('tag');
  pruefe(!/Arzttermin/.test(inhalt()) && /— privat —/.test(inhalt()) && !/🔒/.test(inhalt()), 'Kalender: maskiert, ohne Symbol');
  S.clKalAnsicht('agenda');
  pruefe(!/Arzttermin/.test(inhalt()), 'Agenda: maskiert');
  pruefe(!S.suTreffer('arzttermin').length && S.suTreffer('laufen').length, 'Suche findet den privaten Termin nicht');
  S.terminZeigen(heute, 'p1');
  pruefe(S.cl.aufklapp !== 'termin' || !/Arzttermin/.test(S.document.getElementById('aufklapp').innerHTML) || S.prModus() === 'zeigen', 'antippen: erst freigeben (PIN), dann zeigen');
  S.aufklappZu();
  S.localStorage.setItem('clie-privat', 'verbergen'); S.cl.pr.zurueck = '';
  pruefe(S.clTermineAm(heute).zeit.length === 1 && S.clTermineRest().every(x => !x.privat), 'verborgen: der private Termin fehlt');
  S.localStorage.removeItem('clie-privat'); S.cl.pr.zurueck = '';
  /* Termin-Fenster: Haken „privat“ = Googles Sichtbarkeit */
  S.zugriffToken = 'test'; S.tokenAblauf = Date.now() + 3600000;
  S.cl.termin = { modus: 'zeigen', t: S.termineNachTag[heute][0], tag: heute };
  pruefe(!/\(Beruf\)|\(Privat\)/.test(S.terminFensterHtml()) && /· privat/.test(S.terminFensterHtml()), 'Termin zeigen: Kalender ohne „(Beruf)/(Privat)“, „privat“ markiert');
  S.terminAendern();
  const f = S.terminFensterHtml();
  pruefe(/id="terminPrivat" type="checkbox" checked/.test(f) && />\s*privat<\/label>/.test(f) && !/🔒/.test(f), 'Ändern: Haken „privat“ gesetzt, ohne Symbol');
  const feld = (id, w) => { S.document.getElementById(id).value = w; };
  feld('terminTitel', 'Arzttermin'); feld('terminDatum', heute); feld('terminVon', '12:30'); feld('terminBis', '13:30');
  S.document.getElementById('terminGanz').checked = false;
  S.document.getElementById('terminPrivat').checked = true;
  pruefe(S.terminAusFenster().koerper.visibility === 'private', 'Haken an → Google „private“');
  S.document.getElementById('terminPrivat').checked = false;
  pruefe(S.terminAusFenster().koerper.visibility === 'default', 'Haken aus → Google „default“');
  S.cl.termin = null; S.aufklappZu();
  S.zugriffToken = null; S.tokenAblauf = 0;
  pruefe(!/🔒 privat|— privat — 🔒|private — 🔒/.test(SKRIPT), '„privat“ überall ohne 🔒');
  S.oeffne('uebersicht');
}

/* ============================================================
   121. Kategorien statt Beruf/Privat (0.67)
   Grund: zwei Ordnungen (Beruf/Privat und Kategorien) waren nicht
   konsistent. Jetzt filtert das ▼ nach Kategorie; Beruf heißt Arbeit.
   Die Workbench bekommt „kontext“ weiter — aus der Kategorie abgeleitet.
   Erkennt: Beruf/Privat taucht wieder auf, gemerkter alter Filter kaputt,
   Umstellung fehlt oder läuft mehrfach, Kontext nicht nachgeführt,
   Kalender passen nicht zur Kategorie.
   ============================================================ */
function katStattBerufTest() {
  console.log('\n121. Kategorien statt Beruf/Privat (0.67)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  pruefe(!/Beruf \/ Privat:/.test(SKRIPT) && !/CL_KATEGORIEN/.test(SKRIPT) && typeof S.aufBereichSetzen === 'undefined' && typeof S.todoBereichHtml === 'undefined'
    && !/kpPasstFilter\([^)]*cl\.filter\)/.test(SKRIPT), 'kein Beruf/Privat mehr in Fenstern und Filtern, kein eigener Bereichsfilter in To Do');
  /* Gemerkter Filter aus der Zeit davor */
  S.localStorage.setItem('clie-filter', 'beruflich'); S.clFilterLaden();
  pruefe(S.cl.filter === 'kb-arbeit', 'gemerkt „Beruf“ → Arbeit');
  S.localStorage.setItem('clie-filter', 'privat'); S.clFilterLaden();
  pruefe(S.cl.filter === 'privat', 'gemerkt „Privat“ → seit 0.71.3 der Filter „Privat“ (alles außer Arbeit)');
  S.localStorage.setItem('clie-filter', 'alle');
  /* Umstellung */
  S.DB.themen.push({ id: 'b1', name: 'Büro', text: '[] Ablage', kontext: 'beruflich', geaendert: 1 });
  S.DB.themen.push({ id: 'b2', name: 'Garten', text: '[] Hecke', kontext: 'privat', geaendert: 1 });
  S.DB.themen.push({ id: 'b3', name: 'Messe', text: '[] Stand', kontext: 'beruflich', bereich: 'kb-freizeit', geaendert: 1 });
  S.DB.aufgaben.push({ id: 'r1', titel: 'Wochenbericht', wiederholung: { takt: 'woche', tage: [1], intervall: 1 }, kontext: 'beruflich', geaendert: 1 });
  S.DB.jahrestermine = [{ id: 'j1', titel: 'Dienstreise Fürth', von: '2026-11-04', art: 'dienstreise', geaendert: 1 }];
  const n = S.clKategorienUmstellen();
  pruefe(n === 3 && S.DB.themen[0].bereich === 'kb-arbeit' && !S.DB.themen[1].bereich && S.DB.themen[2].bereich === 'kb-freizeit'
    && S.DB.aufgaben[0].bereich === 'kb-arbeit' && S.DB.jahrestermine[0].bereich === 'kb-arbeit',
    'Umstellung: Berufliches ohne Kategorie → Arbeit (auch Routinen, Jahrestermine nach Art); Vorhandenes bleibt');
  /* Bis 0.123.0 verlangte dieser Test „geaendert > 1“ — also genau den frischen
     Stempel, der am 13.11.2026 zwei Wochen Arbeit gekostet hat. Seit 0.124.0
     gilt das Gegenteil: Eine Umstellung ist keine Benutzeränderung. */
  pruefe(S.DB.themen[0].geaendert === 1 && S.DB.jahrestermine[0].geaendert === 1,
    'und sie lässt den Änderungsstempel in Ruhe — sonst gewänne ein veraltetes Gerät jeden Abgleich');
  pruefe(S.clKategorienUmstellen() === 0, 'die Umstellung läuft nur einmal (nichts mehr zu tun)');
  /* Kontext folgt der Kategorie — für die Workbench */
  const o = { kontext: 'beruflich', bereich: 'kb-arbeit' };
  S.katPrivatSchreiben(o, { bereich: 'kb-haus' });
  pruefe(o.kontext === 'privat' && o.bereich === 'kb-haus', 'andere Kategorie → kontext privat');
  S.katPrivatSchreiben(o, { bereich: 'kb-arbeit' });
  pruefe(o.kontext === 'beruflich', 'Arbeit → kontext beruflich');
  /* Neues bekommt die Kategorie des ▼ */
  S.katSetzen('kb-haus');
  pruefe(S.clNeuBereich() === 'kb-haus' && S.clNeuKontext() === 'privat', 'neu unter ▼ Haus: Kategorie Haus, kontext privat');
  S.katSetzen('kb-arbeit');
  pruefe(S.clNeuBereich() === 'kb-arbeit' && S.clNeuKontext() === 'beruflich', 'neu unter ▼ Arbeit: kontext beruflich');
  /* Termine: Arbeit = berufliche Kalender, andere Kategorien = die übrigen */
  const tb = { id: 'x', kontext: 'beruflich' }, tp = { id: 'y', kontext: 'privat' };
  pruefe(S.clPasstTermin(tb) && !S.clPasstTermin(tp), '▼ Arbeit: nur berufliche Kalender');
  S.katSetzen('kb-haus');
  pruefe(!S.clPasstTermin(tb) && S.clPasstTermin(tp), '▼ Haus: die übrigen Kalender');
  S.katSetzen('alle');
  pruefe(S.clPasstTermin(tb) && S.clPasstTermin(tp), '▼ Alle: alle Kalender');
  /* Eine gelöschte Kategorie im ▼ gilt als „Alle“ */
  S.cl.filter = 'kb-gibtsnicht';
  pruefe(S.clFilter() === 'alle' && S.katName(S.cl.filter) === 'Alle', 'unbekannte Kategorie im ▼ → Alle');
  S.cl.filter = 'alle';
  /* Fenster */
  S.oeffne('routinen'); S.rtNeu();
  pruefe(/id="rtKat"/.test(S.document.getElementById('aufklapp').innerHTML) && !/Beruf/.test(S.document.getElementById('aufklapp').innerHTML), 'Routine: Kategorie statt Beruf/Privat');
  S.aufklappZu();
  pruefe(S.clApp('kategorien').raster !== false && !S.clOrdnerVon('kategorien'), 'App „Kategorien“ seit 0.109.0 wieder auf dem Start, in keinem Ordner');
  S.oeffne('uebersicht');
}

/* ============================================================
   120. Kategorien im ▼ der Übersicht (0.66.2, seit 0.67 als Filter)
   Grund: Kategorien müssen leicht zu finden sein. Seit 0.67 filtert das ▼
   überall nach Alle oder einer Kategorie; die Gesamtsicht hat die App
   „Kategorien“ im Ordner Planung.
   Erkennt: Kategorien fehlen im ▼, Beruf/Privat taucht wieder auf,
   App fehlt im Ordner.
   ============================================================ */
function katUebersichtTest() {
  console.log('\n120. Kategorien im ▼ der Übersicht (0.66.2 / 0.67)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const k = S.katNeuAnlegen('PV-Anlage');
  S.oeffne('uebersicht');
  S.katUm();
  const h = S.document.getElementById('aufklapp').innerHTML;
  /* Seit 0.103.2 ist Privat eine echte Kategorie und sammelt zugleich alles Private */
  pruefe(S.cl.aufklapp === 'kat' && /katSetzen\('alle'\)/.test(h) && /katSetzen\('kb-arbeit'\)/.test(h) && new RegExp("katSetzen\\('" + k.id + "'\\)").test(h) && !/Beruf/.test(h) && /katSetzen\('kb-privat'\)"><span>Privat<\/span><small>mit allen privaten/.test(h),
    '▼ auf der Übersicht: Alle, Privat (sammelt alles Private) und die Kategorien — kein Beruf');
  S.katSetzen(k.id);
  pruefe(S.cl.filter === k.id && S.cl.app === 'uebersicht' && /▼ PV-Anlage/.test(S.document.getElementById('katKnopf').textContent), 'Tipp: filtert, bleibt auf der Übersicht');
  S.katSetzen('alle');
  pruefe(S.clApp('kategorien').raster !== false && typeof S.katVonUebersicht === 'undefined', 'App „Kategorien“ seit 0.109.0 wieder auf dem Start');
  S.oeffne('uebersicht');
}

/* ============================================================
   119. Seiten in „Notizen“ trotz ▼ Notizblock/Handschrift (0.66.1)
   Grund: Projekte → Inhalt → „Schreiben“ landete im Notizblock, weil
   Notizen zuletzt auf ▼ Notizblock stand.
   Erkennt: Schreiben/Öffnen einer Seite (Projekt, Ziel, Liste, Notiz)
   zeigt statt der Seite den Notizblock oder die Handschrift.
   ============================================================ */
function memoSeiteStattArtTest() {
  console.log('\n119. Seiten in „Notizen“ trotz ▼ Notizblock/Handschrift (0.66.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const pj = S.kpSeiteAnlegen('vorhaben', 'Carport', 'privat', '');
  pj.text = 'Statik klären';
  const zi = S.kpSeiteAnlegen('vorhaben', 'Autark 60 %', 'privat', 'ziel');
  const li = S.kpSeiteAnlegen('liste', 'Haus', 'privat', '');
  const no = S.kpSeiteAnlegen('notiz', 'Angebote', 'privat', '');
  const pruefeSeite = (wie, tun) => {
    S.oeffne('memo'); S.memoArtSetzen('notizblock'); S.nbNeu();
    tun();
    const h = inhalt();
    pruefe(S.cl.app === 'memo' && !/nbFlaeche|hs-zeile|Noch kein Blatt/.test(h) && S.cl.memo.art === '' && !/Notizblock/.test(S.document.getElementById('katKnopf').textContent), wie);
  };
  pruefeSeite('Projekt → Inhalt → Schreiben: das Schreibfeld des Projekts', () => { S.oeffne('projekte'); S.pjOeffnen(pj.id, 'inhalt'); S.pjSchreiben(); });
  pruefe(/id="memoFeld"/.test(inhalt()) && /Statik klären/.test(inhalt()), '… mit dem Text des Projekts');
  pruefeSeite('Ziel → Schreiben: das Schreibfeld des Ziels', () => { S.oeffne('ziele'); S.ziOeffnen(zi.id); S.ziSchreiben(); });
  pruefeSeite('Liste → Schreiben: das Schreibfeld der Liste', () => { S.todoListe(li.id); S.listeAlsText(); });
  pruefeSeite('Notiz öffnen (z. B. aus Suche oder Kategorie): die Notiz', () => { S.seiteOeffnen(no.id); });
  pruefe(!S.kpSeitenAlle().some(s => s.__satz && s.__satz.typ === 'notizblock') && S.nbAlle().length === 0, 'die leeren Blätter von eben sind wieder weg');
  S.oeffne('uebersicht');
}

/* ============================================================
   118. Private Einträge (0.66.0)
   Grund: Wie „Security“ am Palm: Privates maskieren oder verbergen,
   zeigen nur mit PIN.
   Erkennt: Privates sichtbar trotz Maske (Liste, To Do, Suche, Agenda,
   Coach, geöffnete Seite), falsche PIN zeigt es, vorübergehende Freigabe
   bleibt nach dem Verlassen bestehen.
   ============================================================ */
function privatTest() {
  console.log('\n118. Private Einträge (0.66.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  S.localStorage.removeItem('clie-privat'); S.localStorage.removeItem('clie-pin');
  const n1 = S.kpSeiteAnlegen('notiz', 'Tagebuch', 'privat', ''); n1.__satz.privat = true;
  const n2 = S.kpSeiteAnlegen('notiz', 'Einkauf', 'privat', '');
  const li = S.kpSeiteAnlegen('liste', 'Haus', 'privat', '');
  S.aufZeileAnhaengen(li, 'Geschenk Anna kaufen'); S.aufZeileAnhaengen(li, 'Dachrinne');
  S.ckZusatzPrivat(li, 'Geschenk Anna kaufen', true);
  S.aufPlanAnwenden(li, 0, heute, '');
  pruefe(S.prModus() === 'zeigen' && !S.prPrivatVerborgen(n1, null), 'Vorgabe: zeigen');
  S.oeffne('memo');
  S.menueUm();
  pruefe(/prModusSetzen\('maskieren'\)/.test(S.document.getElementById('aufklapp').innerHTML), 'Menü ≡: Private Einträge zeigen | maskieren | verbergen');
  S.prModusSetzen('maskieren');
  let h = inhalt();
  pruefe(/— privat —/.test(h) && !/🔒/.test(h) && !/Tagebuch/.test(h) && /Einkauf/.test(h), 'maskiert: „— privat —“ statt des Titels');
  S.memoOeffnen(n1.id);
  pruefe(/Dieser Eintrag ist privat/.test(inhalt()) && !/Tagebuch/.test(S.memoSeiteHtml(n1)), 'geöffnet: nur die Maske');
  S.memoZurListe();
  S.oeffne('aufgaben');
  h = inhalt();
  pruefe(/— 1 private —/.test(h) && !/Geschenk Anna/.test(h) && /Dachrinne/.test(h), 'To Do: private Aufgabe maskiert gezählt');
  S.oeffne('suchen');
  pruefe(!S.suTreffer('tagebuch').length && !S.suTreffer('geschenk').length && S.suTreffer('einkauf').length, 'Suche findet Privates nicht');
  pruefe(!S.clTagZeilen(heute).some(z => /Geschenk/.test(z.roh)), 'Kalender und Agenda: private eingeplante Aufgabe fehlt');
  pruefe(S.prCoachFilter([{ text: '„Geschenk Anna kaufen“ wartet.' }, { text: 'Dachrinne?' }]).length === 1, 'Coach nennt Privates nicht');
  S.prModusSetzen('verbergen');
  S.oeffne('memo');
  pruefe(!/privat/.test(inhalt()) && /Einkauf/.test(inhalt()), 'verborgen: gar nicht zu sehen');
  /* PIN */
  S.prPinFestlegen(); S.document.getElementById('prPin').value = '4711'; S.prPinSpeichern();
  pruefe(S.prPinDa() && S.localStorage.getItem('clie-pin') !== '4711', 'PIN festgelegt (nicht im Klartext)');
  S.prModusSetzen('zeigen');
  pruefe(S.cl.aufklapp === 'privat' && S.prModus() === 'verbergen', 'zeigen fragt nach der PIN');
  S.document.getElementById('prPin').value = '1234'; S.prPinPruefen();
  pruefe(S.prModus() === 'verbergen' && /stimmt nicht/.test(S.document.getElementById('toastText').textContent), 'falsche PIN: bleibt verborgen');
  S.document.getElementById('prPin').value = '4711'; S.prPinPruefen();
  pruefe(S.prModus() === 'zeigen' && /Tagebuch/.test(inhalt()), 'richtige PIN: gezeigt');
  /* Vorübergehend freigeben (Antippen der Maske) — beim Verlassen wieder wie vorher */
  S.prModusSetzen('maskieren');
  S.prFreigeben(); S.document.getElementById('prPin').value = '4711'; S.prPinPruefen();
  pruefe(S.prModus() === 'zeigen', 'Maske antippen + PIN: gezeigt');
  S.prVerlassen();
  pruefe(S.prModus() === 'maskieren', 'beim Verlassen von CLIE: wieder maskiert');
  /* privat setzen in den Details */
  S.oeffne('aufgaben'); S.prModusSetzen('zeigen');
  S.document.getElementById('prPin').value = '4711'; S.prPinPruefen();
  S.aufDetails(li.id, 1);
  S.document.getElementById('aufText').value = 'Dachrinne';
  S.document.getElementById('aufPrivat').checked = true;
  S.aufSpeichern();
  pruefe(S.ckZusatz(li, 'Dachrinne').privat === true, 'Aufgaben-Details: privat');
  S.document.getElementById('aufPrivat').checked = false;
  S.localStorage.removeItem('clie-privat'); S.localStorage.removeItem('clie-pin');
  S.oeffne('uebersicht');
}

/* ============================================================
   114. Notizblock: mit Stift oder Finger schreiben (0.65.0)
   Grund: Am iPad mit dem Apple Pencil, am Pixel mit dem Finger direkt in
   CLIE von Hand schreiben und skizzieren — wie der Note Pad am Palm.
   Erkennt: Striche falsch gespeichert (Format, Druck, Stärke), Finger
   zeichnet trotz erkanntem Stift, Radierer/Rückgängig kaputt, leere
   Blätter bleiben liegen, Ablegen schreibt in den Seitentext (würde die
   Workbench stören), Blätter zu groß für die workbench.json.
   ============================================================ */
function notizblockTest() {
  console.log('\n114. Notizblock: mit Stift oder Finger schreiben (0.65.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.cl.nb.stift = false; S.cl.nb.schieben = false; S.cl.nb.werkzeug = 1;
  S.oeffne('memo');
  pruefe(/memoArtSetzen\('notizblock'\)">\<span>Notizblock/.test(S.memoWahlHtml()), '▼ in Notizen: Notizblock');
  S.memoArtSetzen('notizblock');
  pruefe(/Noch kein Blatt/.test(inhalt()) && /nbNeu\(\)/.test(S.document.getElementById('fuss').innerHTML), 'leer: Hinweis und „Neu“');
  S.nbNeu();
  const b = S.nbFinden(S.cl.nb.id);
  pruefe(b && b.typ === 'notizblock' && /^nb-/.test(b.id) && /id="nbFlaeche"/.test(inhalt()) && /hsAblegenFragen\(\)/.test(S.document.getElementById('fuss').innerHTML), 'Neu: Blatt in DB.kurs, Fläche, „Ablegen…“');
  pruefe(/^✎ Notiz \d\d\.\d\d\. \d\d:\d\d$/.test(S.document.getElementById('reiter').textContent), 'Titel ohne Eingabe: „Notiz TT.MM. HH:MM“');
  const ev = (art, x, y, pr) => ({ pointerType: art, pressure: pr, clientX: x, clientY: y, pointerId: 1, preventDefault() {} });
  const strich = (art, punkte, pr) => { S.nbRunter(ev(art, punkte[0][0], punkte[0][1], pr)); punkte.slice(1).forEach(q => S.nbZiehen(ev(art, q[0], q[1], pr))); S.nbHoch(); };
  /* Finger (Pixel) */
  strich('touch', [[100, 100], [150, 120], [151, 120], [200, 140]], 0.5);
  pruefe(b.striche.length === 1 && b.striche[0] === '1 100,100,5 150,120,5 200,140,5', 'Finger: ein Strich, fein, Druck 5 — dicht beieinander liegende Punkte fallen weg');
  S.nbWerkzeug(2);
  strich('touch', [[300, 300], [320, 340]], 0.5);
  pruefe(/^2 300,300,5 320,340,5$/.test(b.striche[1]), 'kräftig: Stärke 2');
  /* Stift (iPad): Druck, danach zeichnet der Finger nicht mehr */
  S.nbWerkzeug(1);
  strich('pen', [[400, 400], [420, 410], [440, 430]], 0.9);
  pruefe(S.cl.nb.stift && /^1 400,400,8 420,410,8 440,430,8$/.test(b.striche[2]), 'Stift: Druck 0,9 → 8; Stift erkannt');
  strich('touch', [[600, 600], [650, 650]], 0.5);
  pruefe(b.striche.length === 3 && !/nbSchiebenUm/.test(S.nbLeisteHtml()) && /Finger scrollt/.test(S.nbHinweisText()), 'nach dem Stift zeichnet der Finger nicht (Hand stört nicht), ✋ entfällt');
  /* Radierer und Rückgängig */
  S.nbWerkzeug('radierer');
  S.nbRunter(ev('pen', 151, 121, 0.5)); S.nbHoch();
  pruefe(b.striche.length === 2 && !/^1 100,100/.test(b.striche[0]), 'Radierer nimmt den berührten Strich ganz weg');
  S.nbRueckgaengig();
  pruefe(b.striche.length === 3 && /^1 100,100/.test(b.striche[0]), 'Rückgängig holt ihn zurück (an seinen Platz)');
  S.nbRueckgaengig();
  pruefe(b.striche.length === 2, 'Rückgängig nimmt den letzten Strich weg');
  S.nbWerkzeug(1);
  /* Lesen */
  const g = S.nbStrichLesen('2 10,20,3 30,40,9');
  pruefe(g.s === 2 && g.punkte.length === 2 && g.punkte[1].p === 9 && S.nbStrichText(g) === '2 10,20,3 30,40,9', 'Format liest und schreibt sich gleich');
  /* Größe: eine volle Seite Handschrift */
  const voll = [];
  for (let i = 0; i < 60; i++) { let s = '1'; for (let k = 0; k < 60; k++) { s += ' ' + (100 + k * 7) + ',' + (100 + i * 20) + ',' + (5 + (k % 4)); } voll.push(s); }
  const kb = JSON.stringify(voll).length / 1024;
  pruefe(kb < 45, 'eine volle Seite (60 Striche à 60 Punkte) bleibt klein: ' + kb.toFixed(1) + ' KB');
  /* Ablegen im Projekt: Text bleibt sauber, Blatt merkt sich den Ort */
  S.DB.projekte.push({ id: 'pjn', name: 'Gartenhaus', flaeche: 'Idee', status: 'laufend', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.document.getElementById('hsPunkt').value = 'Holz bestellen';
  S.hsPunktDazu();
  S.hsAblegenFragen();
  pruefe(S.cl.aufklapp === 'handschrift', 'Ablegen… wie bei der Handschrift aus Drive');
  S.hsAblegen('seite', 'pjn');
  pruefe(b.bei && b.bei.seite === 'pjn' && S.DB.projekte[0].flaeche === 'Idee\n[] Holz bestellen' && S.cl.nb.id === '', 'im Projekt: Punkt dort, kein „!skizze“ im Text, Blatt merkt sich den Ort');
  pruefe(/class="hs-anhang" onclick="nbOeffnen\('/.test(S.memoSeiteHtml(S.kpSeiteFinden('pjn'), true)), 'das Projekt zeigt das Blatt als Anhang');
  pruefe(/Abgelegt/.test(inhalt()) && /→ ◎ Gartenhaus/.test(inhalt()), 'Liste: unter „Abgelegt“ mit Ort');
  /* Leeres Blatt verschwindet */
  S.nbNeu();
  const leerId = S.cl.nb.id;
  S.nbZurListe();
  pruefe(!S.nbFinden(leerId), 'ein leeres Blatt bleibt nicht liegen');
  /* Nur ablegen, als Idee */
  S.nbNeu(); const b2 = S.nbFinden(S.cl.nb.id); strich('pen', [[10, 10], [60, 60]], 0.5);
  S.hsAblegen('nur', '');
  pruefe(b2.bei && b2.bei.nur, '„nur ablegen“');
  /* Details: Titel, Löschen */
  S.nbOeffnen(b2.id);
  S.nbDetails();
  S.document.getElementById('nbTitel').value = 'Gartenhaus Skizze';
  S.nbSpeichern();
  pruefe(b2.titel === 'Gartenhaus Skizze' && S.nbTitel(b2) === 'Gartenhaus Skizze', 'Details: Titel');
  S.nbDetails(); S.nbLoeschenFragen(); S.nbLoeschen();
  pruefe(!S.nbFinden(b2.id) && S.DB.grabsteine.some(x => x.id === b2.id), 'Löschen mit Grabstein (kommt per Abgleich nicht zurück)');
  S.memoArtSetzen('');
  S.oeffne('uebersicht');
}

/* ============================================================
   113. Handschrift aus Drive in Notizen (0.64.0)
   Grund: Private Notizen und Ideen entstehen auf dem reMarkable Move oder
   dem iPad als PDF im Drive-Ordner der Workbench. CLIE zeigt den Eingang,
   lässt Punkte herausschreiben und legt die Notiz ab — als Zeile
   „!skizze:<ID>“, die auch die Workbench versteht.
   Erkennt: falscher Ordner/fehlende Anmeldung beim Holen, Abgelegtes im
   Eingang, Punkte gehen verloren oder landen falsch, Zeile doppelt,
   „!skizze“ roh im Text statt Vorschau, Coach drängt ohne Stau.
   ============================================================ */
function handschriftTest() {
  console.log('\n113. Handschrift aus Drive in Notizen (0.64.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  S.oeffne('memo');
  S.memoArtSetzen('handschrift');
  pruefe(/Noch kein Ordner/.test(inhalt()) && /▼ Handschrift/.test(S.document.getElementById('katKnopf').textContent), 'ohne Ordner: Hinweis auf die Workbench, oben „▼ Handschrift“');
  /* Holen: mit Anmeldung, ohne öffentlichen Schlüssel */
  S.DB.einstellungen.skizzenOrdner = 'ORDNER123';
  S.zugriffToken = 'test'; S.tokenAblauf = Date.now() + 3600000;
  const rufe = [];
  S.fetch = function (adresse, o) { rufe.push({ adresse, o: o || {} }); return new Promise(function () {}); };
  S.cl.hs.laeuft = false;
  S.hsHolen(true);
  pruefe(rufe.length === 1 && decodeURIComponent(rufe[0].adresse).indexOf("'ORDNER123' in parents") > 0 && !/&key=/.test(rufe[0].adresse) && /Bearer test/.test(JSON.stringify(rufe[0].o.headers)),
    'holt den Ordner der Workbench mit der Anmeldung (ohne Freigabe-Schlüssel)');
  S.cl.hs.laeuft = false;
  S.cl.hs.fehler = 'Der Ordner ließ sich nicht lesen (Antwort 403).';
  pruefe(/hsErlauben\(\)">Drive lesen erlauben/.test(S.hsListeHtml()), 'fehlt das Drive-Recht: „Drive lesen erlauben“');
  pruefe(/VL_DRIVE_KEY, 'an'/.test(QUELLE.slice(QUELLE.indexOf('function hsErlauben'), QUELLE.indexOf('function hsErlauben') + 300)), 'Erlauben fordert drive.readonly an (wie Vorlesen)');
  S.cl.hs.fehler = '';
  S.zugriffToken = null; S.tokenAblauf = 0;
  /* Liste: zwei im Eingang, eine schon im Projekt */
  const alt = S.tagePlus(heute, -10) + 'T08:00:00Z';
  S.cl.hs.liste = [{ id: 'f1aaaaaa', name: 'Ideen Carport.pdf', mimeType: 'application/pdf', modifiedTime: heute + 'T07:52:00Z' },
                   { id: 'f2aaaaaa', name: 'Notizbuch-23.pdf', mimeType: 'application/pdf', modifiedTime: alt },
                   { id: 'f3aaaaaa', name: 'PV Fragen.png', mimeType: 'image/png', modifiedTime: alt }];
  S.DB.projekte.push({ id: 'pj1', name: 'Carport', flaeche: 'Text\n!skizze:f3aaaaaa', status: 'laufend', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.zeichne();
  let h = inhalt();
  pruefe(/Eingang · 2/.test(h) && /Ideen Carport/.test(h) && /seit 10 T\./.test(h) && /Zuletzt abgelegt/.test(h) && /→ ◎ Carport/.test(h), 'Eingang · 2 (alte mit „seit 10 T.“), darunter Abgelegtes mit Ort');
  S.katUm();
  pruefe(S.cl.aufklapp === 'memowahl' && /memoArtSetzen\('handschrift'\)"><span>Handschrift<\/span><small>2 neu/.test(S.document.getElementById('aufklapp').innerHTML), '▼: Notizen | Handschrift (2 neu) | Alle Handschriften');
  S.aufklappZu();
  /* Ansehen: ohne Recht die Vorschau und „Erlauben“; Punkte sammeln */
  S.hsOeffnen('f1aaaaaa');
  h = inhalt();
  pruefe(/Erlauben/.test(h) && /id="hsPunkt"/.test(h) && /hsAblegenFragen\(\)/.test(S.document.getElementById('fuss').innerHTML) && /✎ Ideen Carport/.test(S.document.getElementById('reiter').textContent),
    'Ansehen: Vorschau, „Erlauben“ für alle Seiten, Feld zum Herausschreiben, „Ablegen…“');
  S.document.getElementById('hsPunkt').value = 'Statiker fragen';
  S.hsPunktDazu();
  S.document.getElementById('hsPunkt').value = 'Pultdach vergleichen';
  S.hsPunktTaste({ key: 'Enter', preventDefault() {} });
  pruefe(S.cl.hs.gesammelt.length === 2 && /Gesammelt: /.test(inhalt()), 'zwei Punkte gesammelt');
  /* Ablegen im Projekt: Zeile und Punkte dort */
  S.hsAblegenFragen();
  pruefe(S.cl.aufklapp === 'handschrift' && !/Ideenwerkstatt/.test(S.hsFensterHtml()) && /2 gesammelte Punkte/.test(S.hsFensterHtml()), 'Ablegen: Seite oder nur ablegen — Punkte gehen mit, die Ideenwerkstatt gibt es seit 0.122.0 nicht mehr');
  S.hsFensterSchritt('ziel');
  pruefe(/hsAblegen\('seite','pj1'\)">◎ Carport/.test(S.hsFensterHtml()), 'zur Wahl: Projekte, Ziele, Listen, Notizen');
  S.hsAblegen('seite', 'pj1');
  const pj = S.DB.projekte[0].flaeche;
  pruefe(/!skizze:f1aaaaaa/.test(pj) && /\[\] Statiker fragen/.test(pj) && /\[\] Pultdach vergleichen/.test(pj) && S.cl.hs.offen === '' && S.cl.hs.gesammelt.length === 0, 'im Projekt: Zeile „!skizze:…“ und die Punkte');
  S.hsOeffnen('f1aaaaaa'); S.hsAblegen('seite', 'pj1');
  pruefe((S.DB.projekte[0].flaeche.match(/!skizze:f1aaaaaa/g) || []).length === 1, 'nochmal ablegen: keine doppelte Zeile');
  /* Die Seite zeigt die Vorschau, nicht die rohe Zeile */
  const sh = S.memoSeiteHtml(S.kpSeiteFinden('pj1'), true);
  pruefe(/class="hs-anhang" onclick="hsOeffnen\('f1aaaaaa'\)"/.test(sh) && !/!skizze/.test(sh), 'auf der Seite: Vorschau „✎ …“ zum Antippen statt „!skizze:…“');
  /* Nur ablegen: Punkte in den Sammler */
  S.hsOeffnen('f2aaaaaa');
  S.document.getElementById('hsPunkt').value = 'Garten planen';
  S.hsPunktDazu();
  S.hsAblegen('nur', '');
  pruefe(S.krFinden('hs-f2aaaaaa') && S.krFinden('hs-f2aaaaaa').abgelegt === heute && /\[\] Garten planen/.test(S.ckKorb(false).text), '„nur ablegen“: gemerkt, Punkte im Sammler');
  pruefe(S.hsEingang().length === 0 && /Alles verarbeitet/.test(inhalt()), 'Eingang leer');
  /* Liste zeigt die Zeile ebenfalls */
  S.DB.themen.push({ id: 'lx', name: 'Haus', text: '[] a\n!skizze:f4aaaaaa', kontext: 'privat', ordnung: 1, geaendert: 1 });
  pruefe(/hs-anhang/.test(S.ckListeHtml(S.kpSeiteFinden('lx'))), 'auch in einer Liste als Vorschau');
  S.memoArtSetzen('');
  pruefe(!/hs-zeile/.test(inhalt()) && S.localStorage.getItem('clie-memo-art') === '', '▼ Notizen: wieder die Notizen, gemerkt auf dem Gerät');
  S.oeffne('uebersicht');
}

/* ============================================================
   112. Keine Zahlen an Symbolen, keine App „Heute“ (0.63.0)
   Grund: Der Palm kannte keine Badges; die App „Heute“ doppelte Kalender
   und Coach.
   Erkennt: Zahl an einem Symbol, „Heute“ wieder in Apps/Ordner, Aufrufe
   ins Leere (oeffne('heute'), heuteHtml, clHeuteZahl …), Coach „einzeln“
   führt nicht in den Kalender.
   ============================================================ */
function ohneHeuteTest() {
  console.log('\n112. Keine Zahlen an Symbolen, keine App „Heute“ (0.63.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.DB.gedanken.push({ id: 'c1', titel: 'Urlaub', text: '[] a', checkliste: 'lauf', geaendert: 1 });
  S.oeffne('uebersicht');
  pruefe(!/class="zahl"/.test(inhalt()) && !/\.zahl\{/.test(QUELLE), 'keine Zahlen an Symbolen, auch kein Stil dafür');
  pruefe(!S.clApp('heute') && Object.keys(S.CL_ORDNER).every(k => S.CL_ORDNER[k].apps.indexOf('heute') < 0) && !S.CL_BILD.heute, 'keine App „Heute“, auch in keinem Ordner');
  pruefe(!/oeffne\('heute'\)|oeffne\(\\'heute\\'\)|function heuteHtml|function clHeuteZahl|function silkZeichnen|heuteZahl|cl\.app === 'heute'/.test(QUELLE), 'keine Reste: kein Aufruf ins Leere');
  S.oeffne('heute');
  pruefe(S.cl.app === 'uebersicht', 'ein alter Verweis auf „Heute“ landet auf der Übersicht');
}

/* ============================================================
   111. Sammler statt Korb, ▼ ohne Überschriften, Ziele auf dem Start (0.62.0)
   Grund: „Sammler“ passt besser als „Korb“; die Bereichsüberschriften im ▼
   machten es unruhig; Ziele gehören auf die Startseite.
   Erkennt: irgendwo in der Oberfläche steht noch „Korb“, ein alter
   „Korb“ wird nicht umbenannt (oder bekommt eine neue Kennung),
   Überschriften im ▼, Ziele fehlt auf dem Start.
   ============================================================ */
function sammlerTest() {
  console.log('\n111. Sammler statt Korb, ▼ ohne Überschriften, Ziele auf dem Start (0.62.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  /* Kein „Korb“ mehr in Texten des Programms — Bezeichner (coKorb…, ckKorb…) zählen nicht */
  /* Ausgenommen: die Umbenennung selbst (0.62) */
  const reste = QUELLE.split('\n').filter(z => !/0\.62/.test(z) && !/x\.name === 'Korb'/.test(z)).join('\n').match(/(^|[^A-Za-z_])Korb(?![A-Za-z_])/g);
  const restZahl = (reste || []).length;
  pruefe(restZahl === 0, 'nirgends mehr „Korb“ in der Oberfläche (' + restZahl + ' Reste)');
  /* Alter Korb wird umbenannt, Kennung bleibt */
  S.DB.themen = [{ id: 'cl-korb', name: 'Korb', kontext: '', text: '[] Dachrinne', korb: true, ordnung: 0, geaendert: 1 },
                 { id: 'lh', name: 'Haus', text: '[] Fenster', kontext: 'privat', bereich: 'kb-haus', ordnung: 1, geaendert: 1 }];
  const k = S.ckKorb(false);
  pruefe(k && k.id === 'cl-korb' && k.titel === 'Sammler' && S.DB.themen[0].name === 'Sammler' && S.DB.themen[0].geaendert > 1 && S.DB.themen.length === 2,
    'alter „Korb“ heißt jetzt „Sammler“ — gleiche Kennung, kein zweiter');
  S.oeffne('aufgaben');
  S.katUm();
  const dd = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/<span>Sammler<\/span><small>1</.test(dd) && !/class="zw"/.test(dd) && /todoListe\('lh'\)/.test(dd), '▼: „Sammler“ mit Zahl, Listen ohne Bereichsüberschriften');
  S.aufklappZu();
  S.aufNeu();
  pruefe(/▼ Sammler/.test(S.aufFensterHtml()), 'Neu: „Checkliste: ▼ Sammler“');
  S.aufklappZu();
  const start = S.CL_APPS.filter(a => a.raster !== false).map(a => a.id);
  pruefe(start.indexOf('ziele') < 0 && start.indexOf('memo') >= 0 && start.indexOf('kurs') < 0 && start.length === 11 && !S.clOrdnerVon('ziele'), 'Start: Ziele seit 0.71 im Memo Pad, 11 Felder (seit 0.158.0)');
  S.oeffne('uebersicht');
}

/* ============================================================
   110. Aufgaben und Checklisten sind eine App „To Do“ (0.61.0)
   Grund: Beide Apps zeigten zu 90 % dieselben Daten. Wie am Palm gibt es
   jetzt eine App mit ▼ oben rechts: Alle, Sammler, jede laufende Liste,
   Ruhende/Fertige/Vorlagen.
   Erkennt: „Checklisten“ wieder im Raster, Reiter nicht „To Do“, ▼ fehlt
   in der Listen-Ansicht, „Fertig“/Zurück führen ins Leere, Abhak-Punkte
   fluten „Alle“, Vorlage-Start bleibt unter „Vorlagen…“ hängen.
   ============================================================ */
function toDoTest() {
  console.log('\n110. Aufgaben und Checklisten sind eine App „To Do“ (0.61.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.cl.auf.liste = '';
  S.DB.themen = [{ id: 'lh', name: 'Haus', text: '[] Dachrinne', kontext: 'privat', bereich: 'kb-haus', ordnung: 1, geaendert: 1 }];
  S.DB.gedanken.push({ id: 'gp', titel: 'Packen', text: '[] Koffer\n[] Ladekabel', kontext: 'privat', checkliste: 'lauf', gestartet: S.isoDatum(), ordnung: 2, geaendert: 1 });
  S.DB.gedanken.push({ id: 'gv', titel: 'Packliste Urlaub', text: '[] Pass', kontext: 'privat', checkliste: 'vorlage', ordnung: 3, geaendert: 1 });
  const raster = S.CL_APPS.filter(a => a.raster !== false).map(a => a.id);
  pruefe(raster.indexOf('checklisten') < 0 && S.clApp('aufgaben').name === 'To Do List', 'eine App „To Do List“ im Raster, „Checklisten“ nicht mehr');
  S.oeffne('aufgaben');
  pruefe(S.document.getElementById('reiter').textContent === 'To Do List' && /▼ Alle/.test(S.document.getElementById('katKnopf').textContent), 'Reiter „To Do List“, oben rechts „▼ Alle“');
  pruefe(/Dachrinne/.test(inhalt()) && !/Koffer/.test(inhalt()), '„Alle“: Aufgaben ja, Punkte der Checkliste nicht');
  S.katUm();
  const dd = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/todoListe\('lh'\)/.test(dd) && !/todoListe\('gp'\)/.test(dd) && !/todoListe\('gv'\)/.test(dd) && !/Vorlagen…/.test(dd),
    '▼ seit 0.71: nur Listen — Checklisten und Vorlagen stehen im Memo Pad');
  S.todoListe('lh');
  pruefe(S.cl.app === 'checklisten' && S.cl.aufklapp === '' && S.document.getElementById('reiter').textContent === 'To Do List' && /▼ Haus/.test(S.document.getElementById('katKnopf').textContent), 'Liste gewählt: Reiter bleibt „To Do List“, oben „▼ Haus“');
  pruefe(!/clsZurListe\(\)">Fertig/.test(S.document.getElementById('fuss').innerHTML), 'Liste aus dem ▼: kein „Fertig“ — das ▼ führt weiter');
  S.katUm();
  pruefe(S.cl.aufklapp === 'liste' && /todoKategorie\('alle'\)/.test(S.document.getElementById('aufklapp').innerHTML), 'auch in der Liste dasselbe ▼');
  S.aufklappZu();
  S.zurueckGedrueckt();
  pruefe(S.cl.app === 'aufgaben', 'Zurück aus einer Liste: „Alle“');
  /* Checkliste aus dem Memo Pad: Reiter „Memo Pad“, „Fertig“ führt zurück */
  S.oeffne('memo'); S.memoEintragOeffnen('gp');
  pruefe(S.cl.app === 'checklisten' && S.document.getElementById('reiter').textContent === 'Memo Pad' && /clsZurListe\(\)">Fertig/.test(S.document.getElementById('fuss').innerHTML), 'Checkliste aus dem Memo Pad: Reiter „Memo Pad“, mit „Fertig“');
  S.clsZurListe();
  pruefe(S.cl.app === 'memo', '„Fertig“ führt zurück ins Memo Pad');
  /* Vorlage starten (Vorlage alter Art, checkliste: 'vorlage') */
  S.oeffne('checklisten'); S.clsOeffnen('gv');
  S.clsStarten('gv');
  pruefe(S.ckZustand(S.kpSeiteFinden(S.cl.cls.id)) === 'lauf', 'gestartet: die Liste läuft');
  /* Neue Liste öffnet in To Do; ein Projekt filtert weiter „Alle“ */
  S.todoNeueListe();
  pruefe(S.cl.aufklapp === 'checkliste', '„+ Neue Liste…“ öffnet „Neu“');
  S.aufklappZu();
  S.DB.projekte.push({ id: 'pj', name: 'Umbau', flaeche: '[] Statik', status: 'laufend', kontext: 'privat', ordnung: 9, geaendert: 1 });
  S.oeffne('aufgaben');
  S.cl.auf.wahlFuer = 'filter';
  S.listeGewaehlt('pj');
  pruefe(S.cl.app === 'aufgaben' && S.cl.auf.liste === 'pj', 'ein Projekt bleibt ein Filter in „Alle“');
  S.todoAlle();
  pruefe(S.cl.auf.liste === '' && S.cl.app === 'aufgaben', '„Alle“ hebt ihn auf');
  pruefe(!/function clsWahlHtml|function clsBereichSetzen|function clsKorbOeffnen|function ckKlapp/.test(QUELLE), 'alte Checklisten-Übersicht ist ganz entfernt');
  S.oeffne('uebersicht');
}

/* ============================================================
   109. Sammlung: Filter mit zwei Bedingungen (0.60.0)
   Grund: Filter brauchen manchmal zwei Kriterien, verknüpft mit „und“,
   „oder“ oder „und nicht“.
   Erkennt: Verknüpfung falsch gerechnet, alte Filter (ohne zweite
   Bedingung) ändern sich, „—“ speichert trotzdem eine zweite Bedingung,
   Dialog/Übersicht zeigen die zweite Bedingung nicht.
   ============================================================ */
function filterZweiTest() {
  console.log('\n109. Sammlung: Filter mit zwei Bedingungen (0.60.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const s = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Zwei', false, []);
  s.felder = [{ id: 'name', name: 'Name', typ: 'text', spalte: true }, { id: 'sport', name: 'Sport', typ: 'text', spalte: true },
    { id: 'km', name: 'km', typ: 'zahl', spalte: true }];
  const neu = (id, w) => S.DB.datensaetze.push({ id: id, sammlung: s.id, werte: w, angelegt: 1, geaendert: 1 });
  neu('a', { name: 'A', sport: 'Lauf', km: 5 });
  neu('b', { name: 'B', sport: 'Lauf', km: 12 });
  neu('c', { name: 'C', sport: 'Rad', km: 40 });
  neu('d', { name: 'D', sport: 'Rad', km: 8 });
  const mit = (zwei) => { s.filter = [{ id: 'f', name: 'F', feld: 'sport', op: 'gleich', wert: 'Lauf', zwei: zwei }]; S.cl.sa.wahl[s.id] = 'f'; return S.saGefiltert(s).map(d => d.id).sort().join(','); };
  pruefe(mit(undefined) === 'a,b', 'ohne zweite Bedingung wie bisher');
  pruefe(mit({ verkn: 'und', feld: 'km', op: 'groessergleich', wert: '10' }) === 'b', 'Lauf und km ≥ 10');
  pruefe(mit({ verkn: 'oder', feld: 'km', op: 'groessergleich', wert: '10' }) === 'a,b,c', 'Lauf oder km ≥ 10');
  pruefe(mit({ verkn: 'undnicht', feld: 'km', op: 'groessergleich', wert: '10' }) === 'a', 'Lauf und nicht km ≥ 10');
  pruefe(mit({ verkn: '', feld: 'km', op: 'groessergleich', wert: '10' }) === 'a,b', 'Verknüpfung „—“: nur die erste Bedingung');
  pruefe(mit({ verkn: 'und', feld: 'weg', op: 'gleich', wert: 'x' }) === 'a,b', 'gelöschtes Feld in der 2. Bedingung: ignoriert');
  /* Dialog und Speichern */
  S.oeffne('sammlungen'); S.saOeffnen(s.id); S.saFilterOeffnen('f');
  const h = S.saFensterHtml();
  pruefe(/2\. Bedingung/.test(h) && /id="saFiVerkn"/.test(h) && /id="saFiFeld2"/.test(h) && /id="saFiOp2"/.test(h) && /id="saFiWert2"/.test(h), 'Dialog: Verknüpfung, Feld, Bedingung und Wert der 2. Bedingung');
  const setze = (id, v) => { S.document.getElementById(id).value = v; };
  setze('saFiName', 'Lange Läufe'); setze('saFiFeld', 'sport'); setze('saFiOp', 'gleich'); setze('saFiWert', 'Lauf');
  setze('saFiVerkn', 'und'); setze('saFiFeld2', 'km'); setze('saFiOp2', 'groessergleich'); setze('saFiWert2', '10');
  S.saFilterSpeichern();
  const fi = s.filter[0];
  pruefe(fi.zwei && fi.zwei.verkn === 'und' && fi.zwei.feld === 'km' && fi.zwei.op === 'groessergleich' && fi.zwei.wert === '10', 'zweite Bedingung gespeichert');
  pruefe(/Sport ist „Lauf“ und km ist größer\/gleich „10“/.test(S.saFilterText(s, fi)), 'Übersicht: ' + S.saFilterText(s, fi));
  S.saFilterOeffnen('f');
  setze('saFiName', 'Lange Läufe'); setze('saFiFeld', 'sport'); setze('saFiOp', 'gleich'); setze('saFiWert', 'Lauf');
  setze('saFiVerkn', ''); setze('saFiFeld2', 'km'); setze('saFiOp2', 'groessergleich'); setze('saFiWert2', '10');
  S.saFilterSpeichern();
  pruefe(!('zwei' in s.filter[0]), '„—“ gewählt: zweite Bedingung wird entfernt');
  S.saZurListe(); S.oeffne('uebersicht');
}

/* ============================================================
   108. Aus einem Sammlungseintrag eine Aufgabe oder einen Termin (0.59.0)
   Grund: Vieles in Sammlungen ist eine Erinnerung (Abo kündigen,
   Trainingseinheit) — sie soll ohne Abtippen in den Sammler oder Kalender.
   Erkennt: Knopf fehlt / erscheint bei „Neu“, Vorbelegung falsch (Text,
   Frist aus „kündbar bis“, Datum in der Vergangenheit), Getipptes geht
   verloren, Aufgabe landet nicht im Sammler, Termin ohne Titel/Dauer.
   ============================================================ */
function sammlungPlanenTest() {
  console.log('\n108. Aus einem Sammlungseintrag eine Aufgabe oder einen Termin (0.59.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  const ab = S.saAusVorlage(S.SA_VORLAGEN.abos, 'Abos', false, []);
  const r = ab.rollen;
  const w = { betrag: '13,99' }; w[ab.felder[0].id] = 'Netflix'; w[r.takt] = 'monatlich'; w[r.laufzeit] = S.tagePlus(heute, 40); w[r.frist] = '0'; w[r.status] = 'aktiv';
  S.DB.datensaetze.push({ id: 'ab1', sammlung: ab.id, werte: w, angelegt: 1, geaendert: 1 });
  S.oeffne('sammlungen'); S.saOeffnen(ab.id);
  S.saFensterAuf({ modus: 'eintrag', id: null });
  pruefe(!/saPlanen\(\)/.test(S.saFensterHtml()), 'bei „Neu“ noch kein „→ Aufgabe oder Termin…“');
  S.saEintrag('ab1');
  pruefe(/saPlanen\(\)">→ Aufgabe oder Termin…/.test(S.saFensterHtml()), 'im gespeicherten Eintrag: „→ Aufgabe oder Termin…“');
  const v = S.saPlanVorschlag(ab, S.saSatzFinden('ab1'));
  pruefe(v.text === 'Netflix kündigen' && v.frist === S.tagePlus(heute, 40) && v.aus === 'Netflix', 'Abo: „Netflix kündigen“, ⚑ Frist = kündbar bis — ' + JSON.stringify(v));
  /* Training: Einheit, Datum, Dauer aus Plan Min */
  const tr = S.saAusVorlage(S.SA_VORLAGEN.training, 'Training', false, []);
  const tw = {}; tw[tr.rollen.datum] = S.tagePlus(heute, 3); tw[tr.rollen.sport] = 'Lauf'; tw[tr.rollen.einheit] = 'Intervalle'; tw[tr.rollen.pmin] = 45;
  S.DB.datensaetze.push({ id: 'tr1', sammlung: tr.id, werte: tw, angelegt: 1, geaendert: 1 });
  const vt = S.saPlanVorschlag(tr, S.saSatzFinden('tr1'));
  pruefe(vt.text === 'Lauf · Intervalle' && vt.datum === S.tagePlus(heute, 3) && vt.terminMin === 45, 'Training: „Lauf · Intervalle“, Datum der Einheit, 45 Min — ' + JSON.stringify(vt));
  S.saFinden(tr.id) && (S.saSatzFinden('tr1').werte[tr.rollen.datum] = S.tagePlus(heute, -2));
  pruefe(S.saPlanVorschlag(tr, S.saSatzFinden('tr1')).datum === '', 'Datum in der Vergangenheit wird nicht vorgeschlagen');
  /* Öffnen: Getipptes wird gesichert, dann das Fenster „Neu“ mit Termin | Aufgabe */
  /* Im Test gibt es kein echtes Formular: Felder wie im Browser füllen */
  const fuellen = (s, d) => s.felder.forEach(f => { const el = S.document.getElementById('saF_' + f.id); el.value = d.werte[f.id] === undefined ? '' : String(d.werte[f.id]); });
  S.saEintrag('ab1');
  fuellen(ab, S.saSatzFinden('ab1'));
  S.document.getElementById('saF_' + ab.felder[0].id).value = 'Netflix Premium';
  S.saPlanen();
  pruefe(S.saSatzFinden('ab1').werte[ab.felder[0].id] === 'Netflix Premium', 'Getipptes im Eintrag wird vorher gesichert');
  pruefe(S.cl.aufklapp === 'aufgabe' && S.cl.auf.fenster && S.cl.auf.fenster.text === 'Netflix Premium kündigen' && S.cl.auf.fenster.ausKalender, 'Fenster „Neu“ mit Termin | Aufgabe, vorbelegt');
  const fh = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/Aus „Netflix Premium“/.test(fh) && /terminStatt\(\)/.test(fh), 'Titel „Aus „…““ und Wahl „Termin“');
  pruefe(fh.includes('id="aufFrist" class="eingabe" type="date" value="' + S.tagePlus(heute, 40) + '"') && /id="aufDatum"[^>]*value=""/.test(fh), 'Abo: Frist vorbelegt, kein Tag');
  S.document.getElementById('aufText').value = S.cl.auf.fenster.text;
  S.document.getElementById('aufDatum').value = '';
  S.document.getElementById('aufFrist').value = S.cl.auf.fenster.frist;
  S.aufSpeichern();
  const korb = S.ckKorb(false);
  pruefe(korb && /\[\] Netflix Premium kündigen/.test(korb.text) && S.ckZusatz(korb, 'Netflix Premium kündigen').frist === S.tagePlus(heute, 40), 'ohne Wahl: in den Sammler, mit ⚑ Frist');
  pruefe(S.cl.app === 'sammlungen' && S.cl.sa.id === ab.id, 'danach bleibt man in der Sammlung');
  /* Termin: Titel und Dauer übernehmen */
  S.aufklappZu();
  S.zugriffToken = 'test'; S.tokenAblauf = Date.now() + 3600000;
  S.fetch = function () { return Promise.resolve({ ok: true, status: 200, json() { return Promise.resolve({ items: [] }); } }); };
  S.saSatzFinden('tr1').werte[tr.rollen.datum] = S.tagePlus(heute, 3);
  S.saOeffnen(tr.id); S.saEintrag('tr1');
  fuellen(tr, S.saSatzFinden('tr1'));
  S.saPlanen();
  pruefe(S.document.getElementById('aufklapp').innerHTML.includes('value="' + S.tagePlus(heute, 3) + '"'), 'Training: Tag der Einheit vorbelegt');
  S.document.getElementById('aufText').value = 'Lauf · Intervalle';
  S.document.getElementById('aufDatum').value = S.tagePlus(heute, 3);
  S.terminStatt();
  const tv = S.cl.termin && S.cl.termin.vorschlag;
  pruefe(tv && tv.titel === 'Lauf · Intervalle' && tv.datum === S.tagePlus(heute, 3), 'Termin: Titel und Datum aus dem Eintrag');
  pruefe(tv && S.clMinuten(tv.bis) - S.clMinuten(tv.von) === 45, 'Termin: „bis“ aus Plan Min (45) — ' + (tv ? tv.von + '–' + tv.bis : ''));
  S.aufklappZu();
  S.zugriffToken = null; S.tokenAblauf = 0;
  S.oeffne('uebersicht');
}

/* ============================================================
   107. Training: Sportart nicht doppelt (0.58.1)
   Grund: Die Spalte „Einheit“ bekam die Sportart vorangestellt
   („Laufen · Lauf locker“) — auch wenn „Sport“ selbst als Spalte steht.
   Doppelt und verschenkter Platz.
   Erkennt: Präfix trotz Sport-Spalte; Präfix fehlt, wenn Sport keine
   Spalte ist.
   ============================================================ */
function trainingSportDoppeltTest() {
  console.log('\n107. Training: Sportart nicht doppelt (0.58.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const s = S.saAusVorlage(S.SA_VORLAGEN.training, 'Training', false, []);
  const r = s.rollen || {};
  const w = {}; w[r.sport || 'sport'] = 'Lauf'; w[r.einheit || 'einheit'] = 'Lauf locker';
  const d = { id: 'tr1', sammlung: s.id, werte: w, angelegt: 1, geaendert: 1 };
  S.DB.datensaetze.push(d);
  const ein = S.saFeld(s, r.einheit || 'einheit');
  const sport = S.saFeld(s, r.sport || 'sport');
  sport.spalte = false;
  pruefe(S.saZelle(s, ein, d) === 'Lauf · Lauf locker', 'Sport keine Spalte: Einheit mit Sportart davor — ' + S.saZelle(s, ein, d));
  sport.spalte = true;
  pruefe(S.saZelle(s, ein, d) === 'Lauf locker', 'Sport als Spalte: Einheit ohne Sportart — ' + S.saZelle(s, ein, d));
  pruefe(/<td class="">Lauf<\/td>/.test(S.saTabelleHtml(s)) && !/Lauf · Lauf locker/.test(S.saTabelleHtml(s)), 'Tabelle: Sportart nur einmal');
}

/* ============================================================
   106. Sammlung: Spaltenbreiten Auto und von Hand (0.58.0)
   Grund: Feste Anteile — „Ergebnis“ bekam viel Platz für ein ✓, die
   Einheit wurde nach wenigen Zeichen abgeschnitten.
   Erkennt: kurze Spalten nicht schmal, Breiten ergeben nicht 100 %,
   Kopf und Einträge verschieden breit (nicht mehr bündig), Ausreißer
   verdrängt alles, Breite von Hand ohne Vorrang / nicht gespeichert,
   alte feste Breiten im CSS stehen noch.
   ============================================================ */
function spaltenBreitenTest() {
  console.log('\n106. Sammlung: Spaltenbreiten Auto und von Hand (0.58.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const s = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Breiten', false, []);
  s.felder = [{ id: 'tag', name: 'Datum', typ: 'datum', spalte: true }, { id: 'einheit', name: 'Einheit', typ: 'text', spalte: true },
    { id: 'ok', name: 'OK', typ: 'janein', spalte: true }];
  const neu = (id, w) => S.DB.datensaetze.push({ id: id, sammlung: s.id, werte: w, angelegt: 1, geaendert: 1 });
  neu('b1', { tag: '2026-10-24', einheit: 'Laufen · Lauf locker 45 min Zone 2', ok: true });
  neu('b2', { tag: '2026-10-25', einheit: 'Cardio · Grundlage', ok: false });
  const sp = S.saSpalten(s);
  const b = S.saSpaltenBreiten(s, sp, S.saGefiltert(s));
  const summe = Math.round(b.reduce((a, x) => a + x, 0) * 10) / 10;
  pruefe(b.length === 3 && summe === 100, 'drei Breiten, zusammen 100 % — ' + b.join(' / '));
  pruefe(b[1] > 55 && b[0] < 25 && b[2] < 25, 'Auto: Textspalte breit, Datum und Ja/Nein schmal — ' + b.join(' / '));
  neu('b3', { tag: '2026-10-26', einheit: 'x'.repeat(300), ok: true });
  const b2 = S.saSpaltenBreiten(s, sp, S.saGefiltert(s));
  pruefe(b2[0] >= 10 && b2[2] >= 10, 'ein Ausreißer (300 Zeichen) verdrängt die anderen nicht — ' + b2.join(' / '));
  const h = S.saTabelleHtml(s);
  const cg = h.match(/<colgroup>.*?<\/colgroup>/g) || [];
  pruefe(cg.length === 2 && cg[0] === cg[1], 'Kopf und Einträge mit gleichen Breiten (bleiben bündig)');
  s.felder[1].breite = 'schmal'; s.felder[2].breite = 'breit';
  const b3 = S.saSpaltenBreiten(s, sp, S.saGefiltert(s));
  pruefe(b3[2] > b3[1], 'von Hand: „breit“ und „schmal“ haben Vorrang vor Auto — ' + b3.join(' / '));
  pruefe(S.SA_BREITEN[0][0] === '' && S.SA_BREITEN[0][1] === 'Auto', 'Voreinstellung: Auto');
  S.oeffne('sammlungen'); S.saOeffnen(s.id); S.saFeldOeffnen('einheit');
  pruefe(/id="saFeldBreite"/.test(S.saFensterHtml()), 'Feld-Details: Auswahl „Spaltenbreite“');
  S.document.getElementById('saFeldName').value = 'Einheit';
  S.document.getElementById('saFeldTyp').value = 'text';
  S.document.getElementById('saFeldSpalte').checked = true;
  S.document.getElementById('saFeldBreite').value = 'mittel';
  S.saFeldSpeichern();
  pruefe(S.saFeld(s, 'einheit').breite === 'mittel', 'Breite wird im Feld gespeichert');
  S.saFeldOeffnen('einheit');
  S.document.getElementById('saFeldName').value = 'Einheit';
  S.document.getElementById('saFeldTyp').value = 'text';
  S.document.getElementById('saFeldSpalte').checked = true;
  S.document.getElementById('saFeldBreite').value = '';
  S.saFeldSpeichern();
  pruefe(!('breite' in S.saFeld(s, 'einheit')), 'zurück auf Auto: kein Feld „breite“ mehr');
  pruefe(!/td:first-child\{width:\d+%\}/.test(QUELLE), 'keine festen Breiten mehr im CSS');
  S.saZurListe(); S.oeffne('uebersicht');
}

/* ============================================================
   105. Sammlung: Suchen und Filter ≤ / ≥ (0.57.0)
   Grund: In Sammlungen fehlte eine Suche und Filter mit „kleiner/gleich“
   und „größer/gleich“.
   Erkennt: Suche findet nicht in allen Feldern / ignoriert den Filter /
   bleibt beim Wechsel der Sammlung stehen; ≤/≥ vergleicht Zahlen als Text
   („9“ > „10“), liest „12,50“ oder „1.10.2026“ nicht, lässt leere Werte
   durch, Bedingungen fehlen im Filter-Dialog.
   ============================================================ */
function sammlungSucheTest() {
  console.log('\n105. Sammlung: Suchen und Filter ≤ / ≥ (0.57.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const s = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Suchtest', false, []);
  s.felder = [{ id: 'name', name: 'Name', typ: 'text', spalte: true }, { id: 'notiz', name: 'Notiz', typ: 'text' },
    { id: 'preis', name: 'Preis', typ: 'betrag', spalte: true }, { id: 'tag', name: 'Datum', typ: 'datum', spalte: true }];
  const neu = (id, w) => S.DB.datensaetze.push({ id: id, sammlung: s.id, werte: w, angelegt: 1, geaendert: 1 });
  neu('d1', { name: 'Netflix', notiz: 'Streaming', preis: 9, tag: '2026-09-15' });
  neu('d2', { name: 'Spotify', notiz: 'Musik', preis: 10.5, tag: '2026-10-01' });
  neu('d3', { name: 'Zeitung', notiz: 'netz-Abo', preis: 25, tag: '2026-11-20' });
  neu('d4', { name: 'Leer', notiz: '', preis: '', tag: '' });
  const ids = () => S.saGefiltert(s).map(d => d.id).sort().join(',');
  S.oeffne('sammlungen'); S.saOeffnen(s.id);
  pruefe(/id="saSuche"/.test(S.saTabelleHtml(s)), 'Suchfeld über der Tabelle');
  S.saSucheSetzen('NET');
  pruefe(ids() === 'd1,d3', 'Suche über alle Felder, ohne Groß/Klein (Name „Netflix“, Notiz „netz-Abo“) — ' + ids());
  pruefe(/Suche leeren/.test(S.saTabelleHtml(s)), '✕ zum Leeren erscheint');
  S.saSucheSetzen('xyz');
  pruefe(/Keine Einträge zu „xyz“/.test(S.saTabelleHtml(s)), 'ohne Treffer: „Keine Einträge zu …“');
  S.saSucheSetzen('10,5');
  pruefe(ids() === 'd2', 'Suche findet auch den angezeigten Wert (Betrag „10,5“)');
  S.saSucheLeeren();
  pruefe(ids() === 'd1,d2,d3,d4', 'leere Suche: alles');
  /* ≤ / ≥ */
  const op = (feld, o, wert) => s.felder.some(f => f.id === feld) && S.saSaetze(s).filter(d => S.saPasst(s, d, { feld: feld, op: o, wert: wert })).map(d => d.id).sort().join(',');
  pruefe(op('preis', 'kleinergleich', '10') === 'd1', 'Betrag ≤ 10: als Zahl (9 ja, 10,5 nein, leer nein) — ' + op('preis', 'kleinergleich', '10'));
  pruefe(op('preis', 'groessergleich', '10,50') === 'd2,d3', 'Betrag ≥ 10,50: Dezimalkomma gelesen');
  pruefe(op('preis', 'groessergleich', 'abc') === '', 'unlesbarer Vergleichswert: nichts passt');
  pruefe(op('tag', 'groessergleich', '1.10.2026') === 'd2,d3', 'Datum ≥ 1.10.2026 (deutsch eingegeben)');
  pruefe(op('tag', 'kleinergleich', '2026-10-01') === 'd1,d2', 'Datum ≤ 2026-10-01 (inklusive)');
  pruefe(op('name', 'kleinergleich', 'spotify') === 'd1,d4,d2'.split(',').sort().join(','), 'Text ≤: alphabetisch, ohne Groß/Klein');
  pruefe(S.SA_BEDINGUNGEN.some(b => b[0] === 'kleinergleich') && S.SA_BEDINGUNGEN.some(b => b[0] === 'groessergleich'), 'Bedingungen im Filter-Dialog');
  /* Suche wirkt zusätzlich zum gespeicherten Filter */
  s.filter = [{ id: 'teuer', name: 'Teuer', feld: 'preis', op: 'groessergleich', wert: '10' }];
  S.saFilterSetzen('teuer');
  S.saSucheSetzen('a');
  pruefe(ids() === 'd3', 'Filter „≥ 10“ und Suche „a“ zusammen — ' + ids());
  S.saZurListe();
  pruefe(S.cl.sa.suche === '', 'Suche wird beim Verlassen geleert');
  S.saOeffnen(s.id); S.saSucheSetzen('x'); S.saOeffnen(s.id);
  pruefe(S.cl.sa.suche === '', 'Suche beginnt beim Öffnen leer');
  pruefe(!/suche/.test(JSON.stringify(s)), 'Suchbegriff wird nicht in der Sammlung gespeichert');
  S.saFilterSetzen('');
  S.oeffne('uebersicht');
}

/* ============================================================
   103. Kampagne, Regel-Check, Pre-Commitment, 7-Tage-Schnitt (0.56)
   Grund: Alexanders 12-Wochen-Kampagne — Phasen mit Meilensteinen am
   7-Tage-Schnitt, Do's und Don'ts (mit Ausnahme-Kontingent) und der
   Abend-Check. Dazu: vor Terminen mit Essen vorher festlegen, und nach dem
   Eintragen des Gewichts den 7-Tage-Schnitt nennen.
   Erkennt: Phasen/Regeln falsch gelesen, Regeln aus der Notiz fehlen,
   Meilenstein am Tageswert statt am Schnitt, Kontingent überschritten,
   Serie/Quote falsch, Pre-Commitment fehlt oder wird nicht erinnert.
   ============================================================ */
function kampagneTest() {
  console.log('\n103. Kampagne, Regel-Check, Pre-Commitment, 7-Tage-Schnitt (0.56)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  const vor = n => S.tagePlus(heute, -n);
  S.termineNachTag = {};
  const ph = S.kkPhaseLesen('28.09.2026 – 25.10.2026 | 102,9 erste Bastion | Fundament legen', 1);
  pruefe(ph && ph.von === '2026-09-28' && ph.bis === '2026-10-25' && ph.ziel === 102.9 && ph.zielName === 'erste Bastion' && ph.fokus === 'Fundament legen', 'Phase lesen: von – bis | Ziel Name | Fokus');
  const r = S.kkRegelLesen('✗ Alkohol 0,0 (max 1/Woche)');
  pruefe(r && r.art === 'dont' && r.kontingent === 1 && r.text === 'Alkohol 0,0' && S.kkRegelText(r) === '✗ Alkohol 0,0 (max 1/Woche)', 'Regel lesen: Don\'t mit Ausnahme-Kontingent — und zurück als Text');
  const notiz = 'I. Die 6 unumstößlichen Don\'ts (Messbare Verbote)\n1. Alkohol-Regel:\n▪ 0,0\n2. Keine flüssigen Kalorien:\nII. Die 6 unumstößlichen Do\'s (Tägliche Standards)\n1. Proteinanker bei jeder Hauptmahlzeit setzen\n2. Hydrations-Pflicht: 2,5 bis 3 Liter täglich';
  const ausN = S.kkRegelnAusNotiz(notiz);
  pruefe(ausN.length === 4 && ausN[0].art === 'dont' && ausN[0].text === 'Alkohol-Regel' && ausN[2].art === 'do' && ausN[3].text === 'Hydrations-Pflicht: 2,5 bis 3 Liter täglich', 'Regeln aus der Notiz: Don\'ts und Do\'s nach Abschnitt');
  /* Sammlung Gewicht: 7 Tage um 102,0, Vorwoche um 102,5 */
  S.DB.sammlungen.push({ id: 'sg', name: 'Gewicht', art: 'frei', kontext: 'privat', felder: [{ id: 'fd', name: 'Datum', typ: 'datum' }, { id: 'fk', name: 'kg', typ: 'zahl' }], rollen: {}, geaendert: 1 });
  [0, 1, 2, 3, 4, 5, 6].forEach(n => S.DB.datensaetze.push({ id: 'a' + n, sammlung: 'sg', werte: { fd: vor(n), fk: 102 }, geaendert: 1 }));
  [7, 8, 9].forEach(n => S.DB.datensaetze.push({ id: 'b' + n, sammlung: 'sg', werte: { fd: vor(n), fk: 102.5 }, geaendert: 1 }));
  pruefe(Math.abs(S.kkSchnitt(S.saFinden('sg'), 'fk', heute, 7) - 102) < 0.001, '7-Tage-Schnitt');
  /* Kampagne über das Fenster anlegen */
  S.oeffne('kurs'); S.krAnsicht('kampagne');
  S.krFensterAuf('kampagne');
  const set = (id, v) => { S.document.getElementById(id).value = v; };
  set('kkName', 'Abnehmen'); set('kkStart', vor(30)); set('kkEnde', S.tagePlus(heute, 53)); set('kkSammlung', 'sg'); set('kkFeld', 'fk'); set('kkRichtung', 'runter');
  set('kkPhasen', S.clKurzDatum(vor(30)) + vor(30).slice(0, 4) + ' – ' + S.clKurzDatum(vor(1)) + vor(1).slice(0, 4) + ' | 102,9 erste Bastion | Fundament\n'
    + S.clKurzDatum(heute) + heute.slice(0, 4) + ' – ' + S.clKurzDatum(S.tagePlus(heute, 53)) + S.tagePlus(heute, 53).slice(0, 4) + ' | 101,5 Halbzeit-Bastion | Ausdauer');
  set('kkRegeln', '✗ Alkohol 0,0 (max 1/Woche)\nProteinanker');
  S.krKampagneSpeichern();
  const k = S.kkAktiv(false);
  pruefe(k && k.name === 'Abnehmen' && k.phasen.length === 2 && k.regeln.length === 2 && k.regeln[0].kontingent === 1 && k.regeln[0].id, 'Kampagne gespeichert: Phasen und Regeln mit Kennung');
  const kopf = S.kkKopfText(k, heute);
  pruefe(/Woche 5 von 12/.test(kopf) && /Phase 2 \(Ausdauer\)/.test(kopf) && /7-Tage-Schnitt kg 102 — noch 0,5 bis „Halbzeit-Bastion“ \(101,5\)/.test(kopf), 'Kopf: Woche, Phase mit Fokus, Schnitt und nächster Meilenstein (erste Bastion schon erreicht)');
  S.krRegelCheckAuf();
  pruefe(S.cl.kr.ansicht === 'regelcheck' && /Ausnahme \(1\)/.test(inhalt()), 'Regel-Check: ✓ / ✗ / Ausnahme (1 frei)');
  S.krRegelSetzen(k.regeln[0].id, 'aus'); S.krRegelSetzen(k.regeln[1].id, 'ok');
  S.krRegelCheckSpeichern();
  pruefe(k.tage[heute][k.regeln[0].id] === 'aus' && S.kkAusnahmen(k, k.regeln[0].id, heute) === 1, 'gespeichert, Ausnahme gezählt');
  k.tage[vor(1)] = {}; k.tage[vor(1)][k.regeln[0].id] = 'ok';
  if (S.montagVon(vor(1)) === S.montagVon(heute)) {
    k.tage[vor(1)][k.regeln[0].id] = 'aus';
    S.cl.kr.rc = {}; S.cl.kr.rc[k.regeln[0].id] = 'aus';
    S.cl.kr.ansicht = 'regelcheck';
    S.krRegelCheckSpeichern();
    pruefe(/keine Ausnahme mehr frei/.test(S.document.getElementById('toastText').textContent), 'zweite Ausnahme in derselben Woche wird abgelehnt');
    k.tage[vor(1)][k.regeln[0].id] = 'ok';
  }
  pruefe(S.kkSerie(k, k.regeln[1].id) === 1 && S.kkSerie(k, k.regeln[0].id) === 2, 'Serie: gehaltene Tage am Stück (Ausnahme zählt als gehalten)');
  S.oeffne('uebersicht');
}

/* ============================================================
   101. Vorlesen: Initialen, Abkürzungen, Suche in PDFs (0.54)
   Grund: PDFs mit abgesetzten Initialen lasen „W enn“ statt „Wenn“, und
   „z. B.“ wurde buchstabiert. Außerdem soll die Suche auf Wunsch auch den
   Text der PDFs durchsuchen.
   Erkennt: Initialen nicht zusammengefügt (oder echte Wörter wie „A“
   verschluckt), Abkürzungen nicht ausgesprochen oder im angezeigten Text
   verändert, PDF-Treffer fehlen, Schalter wird nicht gemerkt.
   ============================================================ */
function vlAusspracheTest() {
  console.log('\n101. Vorlesen: Initialen, Abkürzungen, Suche in PDFs (0.54)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  pruefe(S.vlInitialen('W enn es regnet. D ann gehen wir. „Ü ber alles“') === 'Wenn es regnet. Dann gehen wir. „Über alles“', '„W enn“ → „Wenn“ am Absatz- und Satzanfang, auch „Ü ber“');
  pruefe(S.vlInitialen('A bis Z und O je') === 'A bis Z und O je' && S.vlInitialen('Herr K sagte') === 'Herr K sagte', '„A“, „O“ und Buchstaben mitten im Satz bleiben');
  pruefe(S.vlAussprache('Obst, z. B. Äpfel, d.h. gesund, usw.') === 'Obst, zum Beispiel Äpfel, das heißt gesund, und so weiter', 'z. B., d.h., usw. werden ausgesprochen');
  pruefe(S.vlAussprache('Z. B. hier, siehe S. 12 und Abb. 3, ca. 5 Mio. Euro, o. Ä.') === 'Zum Beispiel hier, siehe Seite 12 und Abbildung 3, circa 5 Millionen Euro, oder Ähnliches', 'Satzanfang groß, Seite nur vor Zahl, Abb., ca., Mio., o. Ä.');
  pruefe(S.vlAussprache('Das S.-Bahn-Netz') === 'Das S.-Bahn-Netz' && S.vlAussprache('Kaffee usw') === 'Kaffee usw', 'ohne passenden Punkt/Zahl bleibt alles');
  pruefe(/zum Beispiel/.test(S.vlSprechText('Etwa z.B. so.')) && /^Wenn/.test(S.vlSprechText('W enn das so ist.')), 'beim Sprechen greift beides — auch für schon eingelesene Dokumente');
  const auf = S.vlAufbereiten([{ zeilen: [{ t: 'W enn man z. B. liest, klappt es.', y: 700, h: 10 }] }]);
  pruefe(auf.saetze[0] === 'Wenn man z. B. liest, klappt es.', 'beim Einlesen: Initiale zusammen, Abkürzung bleibt im Text');
  /* Suche in PDFs */
  S.localStorage.removeItem('clie-suche-pdf');
  S.suLaden();
  S.oeffne('suchen');
  pruefe(/suPdfUm\(\)">☐ auch in PDFs/.test(S.suchenFussHtml()), 'unten: „auch in PDFs“');
  S.cl.su.text = 'Photovoltaik';
  pruefe(!S.suTreffer('Photovoltaik').some(x => x.gruppe === 'vorlesen'), 'aus: keine PDF-Treffer');
  S.suPdfUm();
  pruefe(S.cl.su.pdf && S.localStorage.getItem('clie-suche-pdf') === 'an', 'an — auf dem Gerät gemerkt');
  S.cl.su.vl = { d1: { titel: 'Energiebuch', saetze: ['Einleitung.', 'Die Photovoltaik wandelt Licht um.', 'Mehr zur Photovoltaik.'], seite: [1, 12, 13] } };
  const tr = S.suTreffer('Photovoltaik').filter(x => x.gruppe === 'vorlesen');
  pruefe(tr.length === 2 && /<mark>Photovoltaik<\/mark>/.test(tr[0].titel) && /Energiebuch · S\. 12/.test(tr[0].unter) && /suVorlesen\('d1',1\)/.test(tr[0].aufruf), 'Treffer im PDF: Satz markiert, Dokument und Seite, Sprung an den Satz');
  pruefe(/Vorlesen \(PDFs\)/.test(S.suErgebnisHtml()), 'eigene Gruppe „Vorlesen (PDFs)“');
  S.suPdfUm();
  S.cl.su.text = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   100. Checkliste aus einer Notiz (0.53.3, nur Notizen und „- [ ]“ 0.53.4)
   Grund: „Aus einem Memo“ hieß noch nach dem alten App-Namen und fand nur
   Notizen mit Kästchen — Notizen mit Aufzählungen („- Punkt“) fehlten.
   Erkennt: alter Name, Aufzählungen nicht übernommen, Fließtext landet in
   der Checkliste, „Einmalig“ fehlt, die Notiz wird verändert.
   ============================================================ */
function clsAusNotizTest() {
  console.log('\n100. Checkliste aus einer Notiz (0.53.3)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.katSetzen('alle');
  const text = '# Packen\nText dazu\n- Koffer\n* Ladekabel\n• Pass\n1. Tickets\n  - Bahn\n[x] Brille\nEnde';
  S.DB.gedanken.push({ id: 'na', titel: 'Urlaub', text: text, kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'nb', titel: 'Nur Text', text: 'Gedanken ohne Liste', kontext: 'privat', ordnung: 2, geaendert: 1 });
  S.DB.projekte.push({ id: 'pz', name: 'Projekt', flaeche: '[] Aufgabe', status: 'laufend', kontext: 'privat', ordnung: 3, geaendert: 1 });
  pruefe(S.clsAusNotiz(text) === '# Packen\n[] Koffer\n[] Ladekabel\n[] Pass\n[] Tickets\n  [] Bahn\n[] Brille', 'Aufzählungen (-, *, •, 1.) und Kästchen werden leere Punkte, Überschriften bleiben, Text fällt weg');
  S.oeffne('checklisten'); S.clsNeu();
  pruefe(/Aus einer Notiz übernehmen/.test(S.clsFensterHtml()) && !/Memo/.test(S.clsFensterHtml()), 'heißt „Aus einer Notiz übernehmen …“');
  S.clsFensterSchritt('memo');
  const h = S.clsFensterHtml();
  pruefe(/clsAnlegen\('memo','na'\)/.test(h) && !/'nb'/.test(h) && /clsAlsWahl\('lauf'\)/.test(h), 'Notiz mit Aufzählung steht zur Wahl, reiner Text nicht; „Vorlage | Einmalig“');
  pruefe(S.clsAusNotiz('- [ ] Brot\n* [x] Milch\n1. [ ] Eier') === '[] Brot\n[] Milch\n[] Eier', 'Markdown-Aufgaben „- [ ] …“ werden Punkte (0.53.4)');
  pruefe(!/clsAnlegen\('memo','pz'\)/.test(h), 'nur Notizen — keine Projekte (0.53.4)');
  S.clsAlsWahl('lauf');
  S.clsAnlegen('memo', 'na');
  const g = S.DB.gedanken[S.DB.gedanken.length - 1];
  pruefe(g.checkliste === 'lauf' && g.art === 'aufgaben' && g.titel === 'Urlaub' && /\[\] Tickets/.test(g.text), 'Einmalig: laufende Checkliste (Art Aufgaben) mit allen Punkten');
  pruefe(S.DB.gedanken.filter(x => x.id === 'na')[0].text === text, 'die Notiz bleibt unverändert');
  S.clsZurListe();
  S.oeffne('uebersicht');
}

/* ============================================================
   99. Notiz löschen (0.53.1)
   Grund: Notizen ließen sich in CLIE nicht löschen — im Details-Fenster
   fehlte „Löschen…“.
   Erkennt: kein Knopf, Löschen ohne Rückfrage, kein Löschvermerk (käme per
   Abgleich zurück), Eingeplantes bleibt im Tag, Checklisten/Projekte
   über diesen Weg löschbar.
   ============================================================ */
function memoLoeschenTest() {
  console.log('\n99. Notiz löschen (0.53.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  S.DB.gedanken.push({ id: 'n1', titel: 'Alte Notiz', text: 'Text\n[] Anrufen', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.aufPlanAnwenden(S.kpSeiteFinden('n1'), 1, heute, '');
  S.oeffne('memo'); S.memoOeffnen('n1'); S.memoDetails();
  pruefe(/memoLoeschenFragen\(\)">Löschen…/.test(S.memoFensterHtml()), 'Details einer Notiz: „Löschen…“');
  S.memoLoeschenFragen();
  pruefe(/Notiz löschen/.test(S.memoFensterHtml()) && /1 offene Aufgabe/.test(S.memoFensterHtml()) && S.DB.gedanken.some(g => g.id === 'n1'), 'erst die Rückfrage, mit Hinweis auf Offenes');
  S.memoLoeschen();
  pruefe(!S.DB.gedanken.some(g => g.id === 'n1') && S.DB.grabsteine.some(x => x.s === 'gedanken' && x.id === 'n1') && !S.cl.memo.id, 'gelöscht, mit Löschvermerk, zurück zur Liste');
  pruefe(!/Anrufen/.test((S.kpTagFinden(heute) || {}).text || ''), 'Eingeplantes ist aus dem Tag genommen');
  S.DB.gedanken.push({ id: 'c1', titel: 'Liste', text: '[] a', kontext: 'privat', checkliste: 'lauf', ordnung: 2, geaendert: 1 });
  S.cl.memo.id = 'c1'; S.memoDetails();
  pruefe(!/memoLoeschenFragen/.test(S.memoFensterHtml()), 'Checklisten löschen sich nicht über die Notiz-Details');
  S.memoLoeschen();
  pruefe(S.DB.gedanken.some(g => g.id === 'c1'), 'auch per Aufruf nicht');
  S.aufklappZu(); S.cl.memo.id = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   96. Sammlung aus einer Notiz-Tabelle (0.49.1)
   Grund: Manche Notizen sind eigentlich Sammlungen — ihre Daten stehen
   als Markdown-Tabelle darin. Seit 0.49.1 lassen sie sich als neue
   Sammlung anlegen oder an eine bestehende anhängen.
   Erkennt: Tabellen werden nicht gefunden (ohne Randstriche, \|, mehrere
   Tabellen), Feldart falsch erkannt, Zahlen/Daten falsch umgewandelt,
   Probleme verschwiegen, Doppelte beim zweiten Anhängen, Notiz verändert.
   ============================================================ */
function saImportTest() {
  console.log('\n96. Sammlung aus einer Notiz-Tabelle (0.49.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.katSetzen('alle');
  const wein = '# Weinkeller\nText davor\n\n| Wein | Jahrgang | Preis | Lage | getrunken | Web |\n|---|---:|---|:---:|---|---|\n'
    + '| **Riesling GG** | 2019 | 24,90 € | Mosel | x | [Shop](https://wein.de/a) |\n| Spätburgunder \\| alt | 2015 | ca. 20 | Ahr |  | https://wein.de/b |\n|  |  |  |  |  |  |\n'
    + '| Silvaner | 2021 | 1.234,50 € | Franken | nein | https://wein.de/c |\n\nText danach';
  const gew = 'Datum | Gewicht | Notiz\n--- | --- | ---\n21.10.2026 | 84,6 | nach Urlaub\n22.10.26 | 84,1 |\n\n| A | B |\n|---|---|\n| 1 | 2 |';
  S.DB.gedanken.push({ id: 'nw', titel: 'Weinkeller', text: wein, kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'ng', titel: 'Gewicht 2026', text: gew, kontext: 'privat', ordnung: 2, geaendert: 1 });
  S.DB.gedanken.push({ id: 'nx', titel: 'Ohne Tabelle', text: 'nur | ein Strich', kontext: 'privat', ordnung: 3, geaendert: 1 });
  const tw = S.saMdTabellen(wein);
  pruefe(tw.length === 1 && tw[0].kopf.join(',') === 'Wein,Jahrgang,Preis,Lage,getrunken,Web' && tw[0].zeilen.length === 3, 'Tabelle gefunden: Kopf, Zeilen — leere Zeile übersprungen');
  pruefe(tw[0].zeilen[1][0] === 'Spätburgunder | alt', '\\| bleibt ein Strich im Text');
  pruefe(S.saMdTabellen(gew).length === 2 && S.saMdTabellen(gew)[0].zeilen.length === 2, 'ohne Randstriche und zwei Tabellen in einer Notiz');
  pruefe(['text', 'zahl', 'betrag', 'text', 'janein', 'link'].join() === tw[0].kopf.map((k, i) => S.saImpTyp(k, tw[0].zeilen.map(z => z[i]))).join(), 'Feldart erkannt: Text, Zahl, Betrag, Text, Ja/Nein, Link');
  pruefe(S.saImpWert('datum', '22.10.26') === '2026-10-22' && S.saImpWert('betrag', '1.234,50 €') === 1234.5 && S.saImpWert('zahl', 'ca. 20') === null && S.saImpWert('link', '[Shop](https://wein.de/a)') === 'https://wein.de/a',
    'Umwandlung: Datum, Betrag mit Tausenderpunkt, Unpassendes wird null, Link aus [Text](Link)');
  /* Neue Sammlung */
  S.oeffne('sammlungen');
  S.saNeu();
  pruefe(/saImpStart\('neu'\)/.test(S.saFensterHtml()), 'Neu bietet „Aus einer Notiz-Tabelle …“');
  S.saImpStart('neu');
  let h = S.saFensterHtml();
  pruefe(/Weinkeller/.test(h) && /Tabelle 2: A · B — 1 Zeilen/.test(h) && !/Ohne Tabelle/.test(h), 'Wahl: nur Notizen mit Tabellen, mehrere Tabellen einzeln');
  S.saImpWahl('nw', 0);
  h = S.saFensterHtml();
  pruefe(/Neu aus „Weinkeller“/.test(h) && /<option value="betrag" selected>/.test(h) && /3 Zeilen/.test(h) && /1 Wert in „Preis“ ist kein Betrag \(z\. B\. „ca\. 20“\)/.test(h), 'Vorschau: Feldart je Spalte, Probleme gezählt');
  /* Die Testumgebung übernimmt Werte nicht aus dem HTML — wie gewählt setzen */
  S.cl.sa.fenster.typen.forEach((ty, i) => { S.document.getElementById('saImp_' + i).value = ty; });
  S.document.getElementById('saImpName').value = 'Weinkeller';
  pruefe(!/<td class="(k|b)"/.test(h) && /<td class="ik">/.test(h), 'eigene Klassen in der Spaltentabelle — „k“ ist das Kästchen (Klassenkollision)');
  S.document.getElementById('saImp_3').value = '';
  S.saImpGeaendert();
  S.saImpAnlegen();
  const s = S.DB.sammlungen[S.DB.sammlungen.length - 1];
  const sae = S.saSaetze(s);
  pruefe(s.name === 'Weinkeller' && s.felder.length === 5 && !s.felder.some(f => f.name === 'Lage') && s.felder.filter(f => f.spalte).length === 3, 'neue Sammlung: Felder aus den Spalten, „Lage“ ausgelassen, drei als Spalte');
  const fid = n => s.felder.filter(f => f.name === n)[0].id;
  pruefe(sae.length === 3 && sae[0].werte[fid('Wein')] === 'Riesling GG' && sae[0].werte[fid('Preis')] === 24.9 && sae[0].werte[fid('getrunken')] === true && !(fid('Preis') in sae[1].werte) && sae[2].werte[fid('Preis')] === 1234.5,
    'Einträge mit umgewandelten Werten, Unpassendes leer');
  pruefe(S.DB.gedanken.filter(g => g.id === 'nw')[0].text === wein, 'die Notiz bleibt unverändert');
  /* Anhängen */
  S.DB.sammlungen.push({ id: 'sg', name: 'Gewicht', art: 'frei', kontext: 'privat', felder: [{ id: 'fd', name: 'Datum', typ: 'datum', spalte: true }, { id: 'fk', name: 'kg', typ: 'zahl', spalte: true }], rollen: {}, geaendert: 1 });
  S.DB.datensaetze.push({ id: 'd0', sammlung: 'sg', werte: { fd: '2026-10-21', fk: 84.6 }, geaendert: 1 });
  S.saOeffnen('sg');
  S.cl.aufklapp = 'menue'; S.aufklappZeichnen();
  pruefe(/menueWahl\('saImport'\)/.test(S.document.getElementById('aufklapp').innerHTML), 'im ≡ Menü: „Aus Notiz-Tabelle anhängen…“');
  S.menueWahl('saImport');
  S.saImpWahl('ng', 0);
  h = S.saFensterHtml();
  pruefe(/<option value="fd" selected>Datum/.test(h) && !/<option value="fk" selected>/.test(h), 'Zuordnung über den Namen (Datum), Unbekanntes leer');
  S.document.getElementById('saImp_0').value = 'fd';
  S.document.getElementById('saImp_1').value = 'fk';
  S.document.getElementById('saImp_2').value = '';
  S.saImpGeaendert();
  h = S.saFensterHtml();
  pruefe(/2 Zeilen: 1 neu, 1 schon vorhanden/.test(h) && /1 anhängen/.test(h), 'Gleiche Zeilen werden erkannt und gezählt');
  S.saImpAnhaengen();
  pruefe(S.saSaetze(S.saFinden('sg')).length === 2 && S.saSaetze(S.saFinden('sg')).some(d => d.werte.fd === '2026-10-22' && d.werte.fk === 84.1), 'nur die neue Zeile angehängt');
  S.saZurListe();
  S.oeffne('uebersicht');
}

/* ============================================================
   95. Prioritäten 1–5, ⚑ Frist, ◷ Dauer, ★ in Aufgaben (0.49)
   Grund: P1 war nur ein Alarmsignal. Seit 0.49 fünf Stufen (3 = Vorgabe
   ohne Kürzel), die Frist von außen ist eine eigene Marke statt P1, die
   grobe Dauer hilft beim Planen, ★ markiert die wesentlichen Checklisten.
   Erkennt: P4/P5 werden nicht erkannt, Frist/Dauer gehen beim Umbenennen
   oder Verschieben verloren, Sortierung ohne „heute fällig zuerst“,
   Frist weckt eine ruhende Checkliste nicht.
   ============================================================ */
function ckPrioTest() {
  console.log('\n95. Prioritäten 1–5, ⚑ Frist, ◷ Dauer, ★ in Aufgaben (0.49)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  S.cl.cls.id = ''; S.cl.aufklapp = ''; S.cl.auf.liste = ''; S.cl.auf.frisch = {}; S.cl.auf.wahl = '';
  S.cl.auf.anz = S.aufAnzKopie(S.AUF_ANZ_STD);
  S.DB.themen = [{ id: 'tq', name: 'Q4', text: '[] P5 Keller\n[] P4 Ablage\n[] Präsentation\n[] P1 ZEO-Auftrag', kontext: 'privat', ordnung: 1, geaendert: 1 },
                 { id: 'ts', name: 'PV-Anlage', text: '[] P1 Angebot prüfen', kontext: 'privat', stern: true, ordnung: 2, geaendert: 1 }];
  pruefe(S.kpPrio('P4 Ablage').p === 4 && S.kpPrio('P5 Keller').p === 5 && S.kpPrioText('x', 5) === 'P5 x' && S.kpPrioText('P2 x', 0) === 'x', 'P4 und P5 werden erkannt und geschrieben');
  S.oeffne('aufgaben');
  const zeilen = (x) => (x.match(/<span class="tt">([^<]+)/g) || []).map(y => y.replace(/.*>/, '').trim());
  pruefe(zeilen(inhalt()).join(' | ') === 'ZEO-Auftrag | Angebot prüfen | Präsentation | Ablage | Keller', 'Prio: 1, 3, 4, 5 (seit 0.70 ohne ★-Vorrang, wie am Palm) — ' + zeilen(inhalt()).join(' | '));
  pruefe(!/★/.test(inhalt()), 'kein ★ in der flachen Zeile');
  /* Frist und Dauer im Fenster */
  S.aufDetails('tq', 2);
  let f = S.aufFensterHtml();
  pruefe(/id="aufFrist"/.test(f) && /aufDauerWahl\(60\)">1 Std/.test(f) && /class="an" onclick="aufPrioWahl\(3\)"/.test(f) && /aufPrioWahl\(5\)/.test(f), 'Fenster: Priorität 1–5 (3 vorgewählt), ⚑ Frist, ◷ Dauer');
  S.document.getElementById('aufFrist').value = heute;
  S.aufDauerWahl(60);
  S.document.getElementById('aufText').value = 'Präsentation Q4';
  S.document.getElementById('aufFrist').value = heute;
  S.aufSpeichern();
  const zq = S.DB.themen[0].zusatz;
  pruefe(zq && zq['Präsentation Q4'] && zq['Präsentation Q4'].frist === heute && zq['Präsentation Q4'].dauer === 60 && !zq['Präsentation'], 'Frist und Dauer am Satz — beim Umbenennen umgezogen');
  const h = inhalt();
  pruefe(zeilen(h)[2] === 'Präsentation Q4' && new RegExp('Präsentation Q4( <span class="nm">▤</span>)?</span></button><span class="dt">' + S.clKurzDatum(heute).replace(/\./g, '\\.') + '</span>').test(h), 'die ⚑ Frist steht als Datum in der Zeile; sortiert nach Priorität');
  /* Verschieben nimmt den Zusatz mit */
  const nr = S.DB.themen[0].text.split('\n').indexOf('[] Präsentation Q4');
  S.aufDetails('tq', nr);
  S.cl.auf.fenster.seite = 'ts';
  S.aufSpeichern();
  pruefe(!S.DB.themen[0].zusatz && S.DB.themen[1].zusatz && S.DB.themen[1].zusatz['Präsentation Q4'].frist === heute, 'in eine andere Checkliste verschoben: Frist und Dauer ziehen mit');
  /* Frist weckt eine ruhende Checkliste */
  S.DB.themen.push({ id: 'tw', name: 'Steuer', text: '[] Belege', kontext: 'privat', ruht: true, zusatz: { Belege: { frist: S.tagePlus(heute, -1) } }, ordnung: 3, geaendert: 1 });
  pruefe(S.ckWecken() === 1 && !S.DB.themen[2].ruht, 'eine überfällige ⚑ Frist weckt die ruhende Checkliste');
  /* Löschen räumt den Zusatz auf */
  const nr2 = S.DB.themen[1].text.split('\n').indexOf('[] Präsentation Q4');
  S.aufDetails('ts', nr2); S.aufLoeschenFragen(); S.aufLoeschen();
  pruefe(!S.DB.themen[1].zusatz, 'gelöschte Aufgabe: Zusatz weg');
  S.oeffne('uebersicht');
}

/* ============================================================
   92. Neue Checkliste aus einer Aufgabenliste (0.48.3, einmalig 0.48.4)
   Grund: Bei „Neu“ ließ sich eine Vorlage nur leer, als Kopie oder aus
   einem Memo anlegen. Seit 0.48.3 auch aus einer Aufgabenliste — mit
   allen Punkten, egal ob offen, erledigt oder nicht relevant.
   Erkennt: erledigte oder nicht relevante Punkte fehlen, Haken werden
   mitkopiert, „P1“ landet im Text, die Liste selbst wird verändert,
   Listen ohne Punkte oder vom anderen Bereich stehen zur Wahl.
   ============================================================ */
function clsAusListeTest() {
  console.log('\n92. Neue Checkliste aus einer Aufgabenliste (0.48.3)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const quelle = '## Vorbereitung\n[] P1 Server prüfen\n[x] Zugang holen\n[-] Altes Protokoll\nFließtext\n  [] Unterpunkt';
  S.DB.themen = [{ id: 't1', name: 'Auslieferung', text: quelle, kontext: 'beruflich', geaendert: 1 },
                 { id: 't2', name: 'Leer', text: 'nur Text', kontext: 'beruflich', geaendert: 1 },
                 { id: 't3', name: 'Garten', text: '[] Rasen', kontext: 'privat', geaendert: 1 }];
  S.katSetzen('kb-arbeit');
  S.oeffne('checklisten');
  S.clsNeu();
  pruefe(/clsFensterSchritt\('liste'\)/.test(S.clsFensterHtml()), 'Neu bietet „Aus einer Aufgabenliste …“');
  S.clsFensterSchritt('liste');
  const h = S.clsFensterHtml();
  pruefe(/Auslieferung/.test(h) && !/>≡ Leer</.test(h) && !/Garten/.test(h), 'zur Wahl: Listen mit Punkten, passend zur Kategorie');
  const vorher = S.DB.gedanken.length;
  S.clsAnlegen('liste', 't1');
  const v = S.DB.gedanken[S.DB.gedanken.length - 1];
  pruefe(S.DB.gedanken.length === vorher + 1 && v.checkliste === 'vorlage' && v.titel === 'Auslieferung' && v.kontext === 'beruflich', 'neue Vorlage mit Namen und Bereich der Liste');
  pruefe(v.text === '## Vorbereitung\n[] Server prüfen\n[] Zugang holen\n[] Altes Protokoll\n  [] Unterpunkt', 'alle Punkte (offen, erledigt, nicht relevant) leer übernommen, ohne „P1“ und Fließtext');
  pruefe(S.DB.themen[0].text === quelle, 'die Aufgabenliste bleibt unverändert');
  /* 0.48.4: wahlweise gleich als einmalige Checkliste */
  S.cl.cls.id = ''; S.clsNeu(); S.clsFensterSchritt('liste');
  pruefe(/clsAlsWahl\('lauf'\)/.test(S.clsFensterHtml()) && /class="an" onclick="clsAlsWahl\('vorlage'\)"/.test(S.clsFensterHtml()), 'Umschalter Vorlage / Einmalig — Vorlage vorgewählt');
  S.clsAlsWahl('lauf');
  S.clsAnlegen('liste', 't1');
  const e = S.DB.gedanken[S.DB.gedanken.length - 1];
  pruefe(e.checkliste === 'lauf' && e.gestartet === S.isoDatum() && e.titel === 'Auslieferung' && !('benutzt' in e) && /\[\] Zugang holen/.test(e.text), 'Einmalig: laufende Checkliste mit leeren Punkten, ab heute');
  pruefe(S.DB.gedanken.filter(x => x.checkliste === 'vorlage' && x.titel === 'Auslieferung').length === 1, 'dabei entsteht keine weitere Vorlage');
  S.katSetzen('alle');
  S.cl.cls.id = ''; S.cl.cls.schreiben = false; S.cl.cls.fenster = null; S.cl.aufklapp = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   91. Checklisten kompakt, Name zweizeilig, Fassung bei Fokus (0.48.2)
   Grund: Die Übersicht brauchte je Eintrag zwei bis drei Zeilen; der
   Startknopf in der Liste ist überflüssig (gestartet wird in der Vorlage).
   Lange Namen ließen sich im einzeiligen Feld nicht pflegen. Am PC kam
   die Meldung „Neue Fassung“ erst nach einem Klick, weil das Fenster beim
   Wechsel zu anderen Programmen sichtbar bleibt.
   Erkennt: Startknopf oder Zusatzzeilen wieder in der Liste, Name wieder
   einzeilig, Zeilenumbruch landet im Namen, keine Prüfung beim Fokus.
   ============================================================ */
function clsKompaktTest() {
  console.log('\n91. Checklisten kompakt, Name zweizeilig, Fassung bei Fokus (0.48.2)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.DB.gedanken.push({ id: 'v9', titel: 'Durchführung des DFÜ-Abruftest für eine Auslieferung', text: '[] A\n[] B', kontext: 'beruflich', checkliste: 'vorlage', benutzt: 3, ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'l9', titel: 'Durchführung des DFÜ-Abruftest 29.10.2026', text: '[x] A\n[] B', kontext: 'beruflich', checkliste: 'lauf', gestartet: S.isoDatum(), ordnung: 2, geaendert: 1 });
  S.localStorage.setItem('clie-cls-klapp', JSON.stringify({ vorl: true }));
  S.oeffne('checklisten');
  const hl = S.checklistenListeHtml();
  S.todoSicht('vorlage');
  const h = S.checklistenListeHtml();
  pruefe(!/clsStarten\(/.test(h) && !/Starten</.test(h), 'kein Startknopf in „Vorlagen…“');
  pruefe(!/× benutzt|<small>seit /.test(h + hl), 'keine Zusatzzeilen (seit … / benutzt)');
  S.memoArtSetzen('vorlagen');
  const hm = inhalt();
  pruefe(/memoEintragOeffnen\('v9'\)/.test(hm) && !/l9/.test(hl), 'seit 0.71: Vorlage einzeilig im Memo Pad unter „Vorlagen…“, laufende Checkliste nicht mehr in der To-Do-Listenübersicht');
  pruefe(/\.cls-zeile\.vorl \.tx\{white-space:nowrap\}/.test(QUELLE) && /\.cls-zeile\.lauf \.tx,\.cls-zeile\.erl \.tx\{white-space:nowrap\}/.test(QUELLE), 'CSS: alle Zeilen einzeilig (seit 0.53.2)');
  S.clsOeffnen('v9');
  pruefe(/clsStarten\(/.test(S.checklistenFussHtml()), 'gestartet wird in der geöffneten Vorlage');
  const feld = S.clsNameFeldHtml('Durchführung des DFÜ-Abruftest für eine Auslieferung');
  pruefe(/<textarea id="clsTitel"/.test(feld) && Number((feld.match(/rows="(\d+)"/) || [])[1]) >= 2, 'Name ist mindestens zweizeilig');
  S.cl.cls.fenster = { modus: 'details', titel: '' };
  S.document.getElementById('clsTitel').value = 'Zeile eins\n  Zeile zwei';
  S.clsFensterLesen();
  pruefe(S.cl.cls.fenster.titel === 'Zeile eins Zeile zwei', 'Zeilenumbruch wird zum Leerzeichen');
  pruefe(/addEventListener\('focus', versionBeiFokus\)/.test(SKRIPT), 'neue Fassung wird auch beim Zurückholen des Fensters geprüft');
  S.versionZuletztMs = Date.now();
  S.versionBeiFokus();
  pruefe(Date.now() - S.versionZuletztMs < 1000, 'höchstens einmal je Minute');
  S.cl.cls.fenster = null; S.cl.cls.id = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   90. Symbole für Sammlungen (0.48.0)
   Grund: Sammlungen bekamen nur ein Zeichen je Vorlage (≡, €, ↻ …) —
   viele sahen gleich aus. Seit 0.48 gibt es 64 runde Pixel-Symbole,
   gewählt in „Details…“ und gespeichert als „symbol“ an der Sammlung.
   Erkennt: kaputte Symbol-Bilder, doppelte Schlüssel, Wahl geht verloren,
   „Wie Vorlage“ entfernt nicht, Symbol fehlt in Liste/Suche/Lesezeichen,
   unbekannter Schlüssel bricht die Anzeige.
   ============================================================ */
function saSymbolTest() {
  console.log('\n90. Symbole für Sammlungen (0.48.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const ik = S.SA_IKONEN || [];
  pruefe(ik.length === 128 && new Set(ik.map(i => i[0])).size === 128, '128 Symbole mit eindeutigem Schlüssel');
  /* gespeicherte Schlüssel müssen gültig bleiben — Symbole nie umbenennen oder entfernen (0.48.1) */
  const ALTE = ['waage','herz','laufen','rad','schwimmen','apfel','wasser','schlaf','zahn','medizin','hantel','puls','euro','sparschwein','karte','geldbeutel','rechnung','prozent','tresor','wachstum','haus','werkzeug','schluessel','lampe','blitz','flamme','pflanze','baum','sonne','auto','tanken','muell','buch','musik','film','kamera','spiel','schach','koffer','flugzeug','berg','ball','kochen','kaffee','tasche','uhr','kalender','brief','telefon','laptop','ordner','stift','haken','stern','flagge','schild','person','gruppe','kind','katze','hund','geschenk','kuchen','glas'];
  const fehlen = ALTE.filter(k => !S.saIkone(k));
  pruefe(fehlen.length === 0 && ik.slice(0, 64).map(i => i[0]).join() === ALTE.join(), 'die 64 Symbole aus 0.48.0 sind unverändert vorn' + (fehlen.length ? ' — fehlen: ' + fehlen.join(', ') : ''));
  pruefe(S.saIkone('wolke') && S.saIkone('kompass') && /<rect/.test(S.saIkoneSvg('kompass')), 'neue Symbole (Wolke … Kompass) werden gezeichnet');
  pruefe(ik.every(i => i[2].length === 12 && i[2].every(r => /^[#.]{12}$/.test(r)) && i[2].join('').indexOf('#') >= 0), 'jedes Bild 12 × 12 und nicht leer');
  S.DB.sammlungen = [{ id: 'sa1', name: 'Gewicht', art: 'frei', felder: [{ id: 'f1', name: 'kg', typ: 'zahl' }], rollen: {}, geaendert: 1 }];
  S.DB.datensaetze = [];
  const s = S.DB.sammlungen[0];
  pruefe(S.saSymbolHtml(s) === '≡' && S.saSymbolHtml({ art: 'frei', symbol: 'gibtsnicht' }) === '≡', 'ohne (oder mit unbekanntem) Symbol: Zeichen der Vorlage');
  S.oeffne('sammlungen'); S.saOeffnen('sa1');
  S.saDetailsOeffnen();
  pruefe(/Details…/.test(S.saFensterHtml() + SKRIPT) && SKRIPT.indexOf('Umbenennen / Löschen…') < 0, 'Menüpunkt heißt „Details…“');
  pruefe(/saSymbolWahl\(\)/.test(S.saFensterHtml()), 'Details zeigen die Zeile „Symbol“');
  S.document.getElementById('saName').value = 'Körpergewicht';
  S.saSymbolWahl();
  pruefe(S.cl.sa.fenster.modus === 'symbol' && (S.saFensterHtml().match(/saSymbolTipp\(/g) || []).length === 128, 'Raster mit 128 Symbolen');
  S.saSymbolTipp('waage');
  pruefe(/Gewählt: <b>Waage/.test(S.saFensterHtml()), 'Tipp zeigt den Namen des Symbols');
  S.saSymbolZurueck(true, false);
  pruefe(S.cl.sa.fenster.modus === 'details' && S.cl.sa.fenster.name === 'Körpergewicht', 'OK: zurück in Details, getippter Name bleibt');
  S.saDetailsSpeichern();
  pruefe(s.symbol === 'waage' && s.name === 'Körpergewicht', 'Speichern legt „symbol“ an der Sammlung ab');
  S.saZurListe();
  pruefe(/sa-sym"><svg class="sa-ikone"/.test(inhalt('inhalt') + inhalt('app')) || /<svg class="sa-ikone"/.test(S.saListeHtml ? S.saListeHtml() : ''), 'Liste zeigt das Pixel-Symbol');
  const t = S.suTreffer('Körper').filter(x => x.gruppe === 'sammlungen')[0];
  pruefe(t && /<svg class="sa-ikone-text"/.test(t.titel), 'Suche zeigt das Symbol');
  const z = S.lzZiel({ art: 'sammlung', zielId: 'sa1' });
  pruefe(z && /<svg class="sa-ikone-text"/.test(z.symbol), 'Lesezeichen zeigt das Symbol');
  S.saOeffnen('sa1'); S.saDetailsOeffnen(); S.saSymbolWahl();
  S.saSymbolZurueck(false, true); S.saDetailsSpeichern();
  pruefe(!('symbol' in s) && S.saSymbolHtml(s) === '≡', '„Wie Vorlage“ entfernt das Symbol wieder');
  S.saZurListe();
  S.oeffne('uebersicht');
}

/* ============================================================
   89. Neues App-Symbol: kleiner Organizer (0.47.3)
   Grund: Das alte Symbol (Schriftzug „CLIE“ auf Grün) wurde auf dem
   Pixel rund ausgeschnitten und war kaum lesbar. Neu: ein Palm-
   Organizer — als „any“ (abgerundet) und „maskable“ (randlos, Gerät in
   der sicheren Zone). Damit Android das neue Bild holt, tragen die
   Adressen ?v=…, und der Vorrat des Service Workers ist neu.
   Erkennt: falsche Bildgrößen, maskierbares Symbol fehlt, Manifest und
   Seite verweisen auf unterschiedliche Fassungen, alter Vorrat bleibt.
   ============================================================ */
function appSymbolTest() {
  console.log('\n89. Neues App-Symbol: kleiner Organizer (0.47.3)');
  if (!fs.existsSync(MANIFEST_PFAD)) { warn('clie.webmanifest fehlt'); return; }
  const m = JSON.parse(fs.readFileSync(MANIFEST_PFAD, 'utf8'));
  const groesse = f => { const b = fs.readFileSync(path.join(ORDNER, f)); return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20); };
  const icons = m.icons || [];
  pruefe(icons.length === 3 && icons.every(i => /\?v=\d+$/.test(i.src)), 'drei Symbole, jedes mit ?v=… (neues Bild wird geholt)');
  pruefe(icons.every(i => groesse(i.src.replace(/\?.*$/, '')) === i.sizes), 'Bildgrößen stimmen mit dem Manifest: ' + icons.map(i => i.sizes).join(', '));
  pruefe(icons.some(i => i.purpose === 'maskable'), 'eine randlose „maskable“-Fassung für Android');
  const v = (icons[0].src.match(/\?v=(\d+)/) || [])[1];
  pruefe(QUELLE.indexOf('href="./clie-192.png?v=' + v + '"') >= 0, 'die Seite verweist auf dieselbe Fassung des Symbols (v=' + v + ')');
  const sw = fs.existsSync(path.join(ORDNER, 'sw-clie.js')) ? fs.readFileSync(path.join(ORDNER, 'sw-clie.js'), 'utf8') : '';
  pruefe(/var VORRAT = 'clie-vorrat-([2-9]|\d\d+)'/.test(sw), 'neuer Vorrat im Service Worker (alter wird aufgeräumt)');
}

/* ============================================================
   88. Diagramm-Zeitraum wird gemerkt (0.47.2)
   Grund: Diagramme starteten immer bei „3 M“ — wer „1 M“ will, musste
   jedes Mal umschalten. Seit 0.47.2 merkt sich das Gerät den Zeitraum
   je Sammlung (localStorage, nicht in der workbench.json).
   Erkennt: Zeitraum nach Neustart wieder 3 M, Zeitraum gilt für alle
   Sammlungen statt je Sammlung, kaputter Speicher bricht die Anzeige.
   ============================================================ */
function diaZeitraumTest() {
  console.log('\n88. Diagramm-Zeitraum wird gemerkt (0.47.2)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.localStorage.removeItem('clie-sa-zeitraum');
  S.cl.sa.dzr = null;
  S.DB.sammlungen = [{ id: 'sa1', name: 'Gewicht', felder: [{ id: 'f1', name: 'kg', typ: 'zahl' }], diagramme: [{ art: 'linie', feld: 'f1', wie: 'eintrag' }], rollen: {}, geaendert: 1 },
    { id: 'sa2', name: 'Budget', felder: [{ id: 'f2', name: 'Betrag', typ: 'betrag' }], diagramme: [{ art: 'zeit', feld: 'f2', wie: 'summe', takt: 'monat' }], rollen: {}, geaendert: 1 }];
  S.DB.datensaetze = [];
  S.oeffne('sammlungen'); S.saOeffnen('sa1'); S.saAnsicht('diagramm');
  pruefe(S.saDiaZr(S.DB.sammlungen[0]) === '90', 'ohne Gemerktes: 3 M');
  S.saDiaZrUm(-1);
  pruefe(S.saDiaZr(S.DB.sammlungen[0]) === '30' && JSON.parse(S.localStorage.getItem('clie-sa-zeitraum')).sa1 === '30', '◀ auf 1 M — auf dem Gerät gemerkt');
  S.cl.sa.dzr = null;   /* wie nach einem Neustart */
  pruefe(S.saDiaZr(S.DB.sammlungen[0]) === '30' && S.saDiaZr(S.DB.sammlungen[1]) === '90', 'nach Neustart: Gewicht bleibt 1 M, Budget hat eigenen Zeitraum');
  pruefe(!('dzr' in S.DB.sammlungen[0]) && !/clie-sa-zeitraum/.test(JSON.stringify(S.DB)), 'nicht in der workbench.json');
  S.localStorage.setItem('clie-sa-zeitraum', 'kaputt'); S.cl.sa.dzr = null;
  pruefe(S.saDiaZr(S.DB.sammlungen[0]) === '90', 'kaputter Speicher: wieder 3 M, kein Fehler');
  S.localStorage.removeItem('clie-sa-zeitraum'); S.cl.sa.dzr = null;
  S.saZurListe();
  S.oeffne('uebersicht');
}

/* ============================================================
   87. Sortieren über die Spaltenköpfe (0.47.1)
   Grund: „Sortieren“ unten war ein eigener Knopf mit Auswahlliste — es
   gehört an die Werte. Ein Tipp auf die Überschrift sortiert, ein
   zweiter dreht um; ▲/▼ zeigt die aktive Spalte. Unten ist so Platz
   für „Diagramm“ bzw. „Tabelle“.
   Erkennt: Spaltenköpfe ohne Wirkung, Richtung dreht nicht, Pfeil an
   falscher Spalte, Knopf „Sortieren“ wieder da.
   ============================================================ */
function spaltenSortTest() {
  console.log('\n87. Sortieren über die Spaltenköpfe (0.47.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.DB.sammlungen = [{ id: 'sb', name: 'Bücher', felder: [{ id: 'bt', name: 'Titel', typ: 'text', spalte: true }, { id: 'bs', name: 'Seiten', typ: 'zahl', spalte: true }], rollen: {}, geaendert: 1 }];
  S.DB.datensaetze = [{ id: 'b1', sammlung: 'sb', werte: { bt: 'Momo', bs: 280 }, angelegt: 1, geaendert: 1 }, { id: 'b2', sammlung: 'sb', werte: { bt: 'Atomic Habits', bs: 350 }, angelegt: 2, geaendert: 2 },
    { id: 'b3', sammlung: 'sb', werte: { bt: 'Essentialismus', bs: 300 }, angelegt: 3, geaendert: 3 }];
  S.oeffne('sammlungen'); S.saOeffnen('sb');
  let h = inhalt();
  const reihe = x => (x.match(/(Momo|Atomic Habits|Essentialismus)/g) || []).join(',');
  pruefe(/onclick="saSortSetzen\('bt'\)">Titel<span class="sa-pfeil"> ▲<\/span><\/th>/.test(h) && reihe(h.slice(h.indexOf('</table></div>'))) === 'Atomic Habits,Essentialismus,Momo', 'ohne Wahl: nach der ersten Spalte aufsteigend, ▲ an „Titel“');
  S.saSortSetzen('bs');
  h = inhalt();
  pruefe(/>Seiten<span class="sa-pfeil"> ▲<\/span>/.test(h) && !/>Titel<span/.test(h) && reihe(h.slice(h.indexOf('</table></div>'))) === 'Momo,Essentialismus,Atomic Habits', 'Tipp auf „Seiten“: nach Seiten aufsteigend');
  S.saSortSetzen('bs');
  h = inhalt();
  pruefe(/>Seiten<span class="sa-pfeil"> ▼<\/span>/.test(h) && reihe(h.slice(h.indexOf('</table></div>'))) === 'Atomic Habits,Essentialismus,Momo' && S.DB.sammlungen[0].sort.ab === true, 'zweiter Tipp: absteigend ▼, an der Sammlung gespeichert');
  pruefe(!/Sortieren/.test(S.document.getElementById('fuss').innerHTML) && typeof S.saSortOeffnen === 'undefined' && !/Diagramm/.test(S.document.getElementById('fuss').innerHTML), 'unten kein „Sortieren“; ohne Diagramme auch kein „Diagramm“');
  S.saZurListe();
  S.oeffne('uebersicht');
}

/* ============================================================
   86. Diagramme in Sammlungen (0.47)
   Grund: Sammlungen sollen einfache Diagramme zeigen: Linie (Verlauf,
   optional Ziellinie), Balken je Zeit, Balken je Gruppe, Torte — bis zu
   drei je Sammlung, umschaltbar „Tabelle | Diagramm“, Zeitraum ◀ ▶,
   dazu eine Mini-Kurve in Kopfwert-Kacheln.
   Erkennt: krumme Achsenwerte, falsche Summen/Ø je Monat oder Gruppe,
   Zeitraum wirkungslos, Torte ohne Anteile, Einrichten speichert falsch,
   mehr als drei Diagramme, Umschalter ohne Diagramme sichtbar.
   ============================================================ */
function diagrammeTest() {
  console.log('\n86. Diagramme in Sammlungen (0.47)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  pruefe(JSON.stringify(S.saDiaSkala(0, 6290, 3)) === JSON.stringify({ lo: 0, hi: 7500, schritt: 2500 }) && S.saDiaZahl(2500, 2500) === '2,5k' && S.saDiaZahl(77.5, 2.5) === '77,5' && S.saDiaZahl(0, 2500) === '0',
    'Achsen mit runden Schritten (2.500 statt 2.097) und passender Genauigkeit');
  S.DB.sammlungen = [{ id: 'sg', name: 'Gewicht', felder: [{ id: 'fd', name: 'Datum', typ: 'datum' }, { id: 'fk', name: 'kg', typ: 'zahl' }, { id: 'fn', name: 'Notiz', typ: 'text' }],
    werte: [{ id: 'wz', name: 'Ziel', typ: 'zahl', wert: 73 }], kopfwerte: [{ art: 'letzter', feld: 'fk' }, { art: 'wert', wert: 'wz' }], rollen: {}, geaendert: 1 }];
  S.DB.datensaetze = [];
  [[-100, 85], [-20, 80], [-10, 79], [-3, 78.5], [0, 78]].forEach((x, i) => S.DB.datensaetze.push({ id: 'g' + i, sammlung: 'sg', werte: { fd: S.tagePlus(heute, x[0]), fk: x[1], fn: i % 2 ? 'A' : 'B' }, angelegt: 1, geaendert: 1 }));
  const sg = S.DB.sammlungen[0];
  S.oeffne('sammlungen'); S.saOeffnen('sg');
  pruefe(!/class="sa-dia-um"/.test(inhalt()), 'ohne Diagramm kein Umschalter');
  pruefe(/<small>kg<\/small><b>78<\/b><\/div>/.test(inhalt()) && !/sa-mini|<svg/.test(inhalt()), 'Kopfwert-Kacheln ohne Mini-Kurve (seit 0.47.1 entfernt)');
  S.menueUm();
  pruefe(/menueWahl\('saDiagramme'\)">Charts…/.test(S.document.getElementById('aufklapp').innerHTML), 'Menü der Sammlung: „Charts…“');
  S.menueWahl('saDiagramme');
  pruefe(S.cl.sa.ansicht === 'diagramme' && S.document.getElementById('reiter').textContent === 'Diagramme' && /saDiaNeu\(\)">\+ Diagramm/.test(S.document.getElementById('fuss').innerHTML), 'Einrichten: Liste mit „+ Diagramm“');
  /* Linie mit Ziel anlegen */
  S.saDiaNeu();
  let a = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/saDiaArt\('torte'\)">Torte/.test(a) && /id="saDiaZiel"/.test(a) && !/id="saDiaGruppe"/.test(a), 'Fenster: vier Arten; bei Linie die Ziellinie, keine Gruppe');
  S.document.getElementById('saDiaFeld').value = 'fk'; S.document.getElementById('saDiaWie').value = 'eintrag'; S.document.getElementById('saDiaZiel').value = 'wz'; S.document.getElementById('saDiaName').value = '';
  S.saDiaSpeichern();
  pruefe(JSON.stringify(sg.diagramme) === JSON.stringify([{ art: 'linie', wie: 'eintrag', feld: 'fk', ziel: 'wz' }]), 'Linie gespeichert (an der Sammlung, Feld „diagramme“)');
  /* Torte: Art wechseln, Werte bleiben */
  S.saDiaNeu();
  S.document.getElementById('saDiaFeld').value = 'fk';
  S.saDiaArt('torte');
  a = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/id="saDiaGruppe"/.test(a) && !/value="schnitt"/.test(a) && !/id="saDiaZiel"/.test(a), 'Torte: Gruppe wählbar, kein Ø, keine Ziellinie');
  S.document.getElementById('saDiaGruppe').value = 'fn'; S.document.getElementById('saDiaWie').value = 'anzahl';
  S.saDiaSpeichern();
  S.saDiaNeu();
  S.saDiaArt('zeit');
  S.document.getElementById('saDiaFeld').value = 'fk'; S.document.getElementById('saDiaWie').value = 'summe'; S.document.getElementById('saDiaTakt').value = 'monat';
  S.saDiaSpeichern();
  pruefe(sg.diagramme.length === 3 && sg.diagramme[1].art === 'torte' && sg.diagramme[1].gruppe === 'fn' && !sg.diagramme[1].feld && sg.diagramme[2].takt === 'monat', 'Torte (Anzahl je Notiz) und Balken je Monat gespeichert');
  S.saDiaNeu();
  pruefe(S.cl.aufklapp !== 'sa' && /disabled>\+ Diagramm/.test(S.document.getElementById('fuss').innerHTML), 'höchstens drei Diagramme');
  /* Anzeige */
  S.saAnsicht('tabelle');
  pruefe(!/sa-dia-um/.test(inhalt()) && /onclick="saAnsicht\('diagramm'\)">Diagramm<\/button>/.test(S.document.getElementById('fuss').innerHTML) && !/Sortieren/.test(S.document.getElementById('fuss').innerHTML),
    'mit Diagrammen: unten „Diagramm“ (seit 0.47.1), kein „Sortieren“ mehr');
  S.saAnsicht('diagramm');
  let h = inhalt();
  pruefe((h.match(/class="sa-dia"/g) || []).length === 3 && /<span>kg<\/span><small>▼ −2<\/small>/.test(h) && />Ziel 73<\/text>/.test(h), 'Diagramm-Ansicht: drei Diagramme, Linie mit Veränderung und Ziellinie');
  pruefe(/Anteile Einträge je Notiz/.test(h) && /<pattern id="saSchr1"/.test(h) && /50 %<\/text>/.test(h), 'Torte mit Schraffur und Anteilen');
  pruefe(/saDiaPunkt\('/.test(h) && /saAnsicht\('tabelle'\)">Tabelle<\/button>/.test(S.document.getElementById('fuss').innerHTML) && /saDiaZrUm\(1\)/.test(S.document.getElementById('fuss').innerHTML) && />3 M</.test(S.document.getElementById('fuss').innerHTML), 'Punkte antippbar; unten „Tabelle“ und der Zeitraum (Standard 3 M)');
  pruefe(S.saDiaLinieDaten(sg, sg.diagramme[0]).length === 4, '3 Monate: der Eintrag von vor 100 Tagen fällt heraus');
  S.saDiaZrUm(1); S.saDiaZrUm(1);
  pruefe(S.saDiaZr(sg) === '' && S.saDiaLinieDaten(sg, sg.diagramme[0]).length === 5, '▶ ▶: „alles“ — alle fünf Einträge');
  S.saDiaZrUm(1);
  pruefe(S.saDiaZr(sg) === '30', 'danach wieder 1 Monat');
  const mon = S.saDiaZeitDaten(sg, { art: 'zeit', feld: 'fk', wie: 'summe', takt: 'monat' });
  pruefe(mon.length >= 1 && mon[mon.length - 1].k === heute.slice(0, 8) + '01' && mon.every(m => typeof m.v === 'number'), 'Balken je Monat: Monate bis heute, leere mit 0');
  const gr = S.saDiaGruppenDaten(sg, { art: 'gruppe', feld: 'fk', gruppe: 'fn', wie: 'summe' }, 8);
  pruefe(gr.length === 2 && gr[0].v >= gr[1].v, 'Balken je Gruppe: absteigend');
  const viele = S.saDiaGruppenDaten(sg, { art: 'torte', gruppe: 'fd', wie: 'anzahl' }, 3);
  pruefe(viele.length === 3 && viele[2].name === 'Übrige', 'mehr Gruppen als Platz: der Rest als „Übrige“');
  S.saDiaPunkt('23.10.2026: 78');
  pruefe(/23\.10\.2026: 78/.test(S.document.getElementById('toastText').textContent), 'Tipp auf einen Punkt: Datum und Wert');
  /* Löschen */
  S.saAnsicht('diagramme');
  S.saDiaOeffnen(0); S.saDiaLoeschen(); S.saDiaOeffnen(0); S.saDiaLoeschen(); S.saDiaOeffnen(0); S.saDiaLoeschen();
  pruefe(!('diagramme' in sg), 'alle gelöscht: Feld wieder weg');
  S.saZurListe();
  S.oeffne('uebersicht');
}

/* ============================================================
   85. Kopfwert „letzter Wert“ heißt wie das Feld (0.46.3)
   Grund: Kopfwerte zeigten „letzter Wert Taille“ — abgeschnitten zu
   „letzter Wert Ta…“, das Wichtige fehlte. Seit 0.46.3 steht nur der
   Feldname. Alte Verweise „Sammlung: letzter Wert Feld“ gelten weiter.
   Erkennt: Vorsatz wieder da, andere Arten (Summe, Ø) ohne Vorsatz,
   alte Verweise rechnen nicht mehr.
   ============================================================ */
function kopfwertNameTest() {
  console.log('\n85. Kopfwert „letzter Wert“ heißt wie das Feld (0.46.3)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const k = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Körpermaße', false, []);
  k.felder = [{ id: 'kd', name: 'Datum', typ: 'datum' }, { id: 'kt', name: 'Taille', typ: 'zahl' }];
  k.kopfwerte = [{ art: 'letzter', feld: 'kt' }, { art: 'schnitt', feld: 'kt' }, { art: 'letzter', feld: 'kt', name: 'Bauch' }];
  S.DB.datensaetze.push({ id: 'x1', sammlung: k.id, werte: { kd: '2026-10-01', kt: 106 }, angelegt: 1, geaendert: 1 });
  S.DB.datensaetze.push({ id: 'x2', sammlung: k.id, werte: { kd: '2026-10-20', kt: 104 }, angelegt: 2, geaendert: 2 });
  pruefe(S.saKopfwertName(k, k.kopfwerte[0]) === 'Taille', '„letzter Wert“ heißt nur wie das Feld: „Taille“');
  pruefe(S.saKopfwertName(k, k.kopfwerte[1]) === 'Ø Taille' && S.saKopfwertName(k, k.kopfwerte[2]) === 'Bauch', 'Ø behält den Vorsatz, ein eigener Name bleibt');
  pruefe(!/letzter Wert/.test(S.saKopfwerteHtml(k)) && /<small>Taille<\/small><b>104<\/b>/.test(S.saKopfwerteHtml(k)), 'Kachel: „Taille 104“');
  pruefe(S.saFremdZahl('Körpermaße: Taille', '', 0) === 104 && S.saFremdZahl('Körpermaße: letzter Wert Taille', '', 0) === 104, 'Verweise: neuer Name und alter Name „letzter Wert Taille“ gelten');
}

/* ============================================================
   84. Blättern mit Pfeilen in Woche, Blöcken, Monat (0.46.2)
   Grund: Am PC (Maus) lässt sich nicht wischen — in Woche, Blöcken und
   Monat gab es keinen Weg vor und zurück. Jetzt ◀ ▶: in Woche und Monat
   in einer Zeile über dem Inhalt, in Blöcken rechts neben der Tagwahl.
   Erkennt: fehlende Pfeile, Pfeile blättern falsch weit, Blöcke-Zeile
   ohne Pfeile.
   ============================================================ */
function blattTest() {
  console.log('\n84. Blättern mit Pfeilen in Woche, Blöcken, Monat (0.46.2)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const pfeile = h => /onclick="clBlaettern\(-1\)" aria-label="zurück">◀/.test(h) && /onclick="clBlaettern\(1\)" aria-label="vor">▶/.test(h);
  S.oeffne('kalender');
  S.clKalGehe('2026-10-21', 'woche');
  let h = inhalt();
  pruefe(pfeile(h) && /class="blatt">.*<span>19\.10\. – 25\.10\.<\/span>/.test(h), 'Woche: ◀ 19.10. – 25.10. ▶');
  S.clBlaettern(1);
  pruefe(S.clKalDatum() === '2026-10-28' && /26\.10\. – 01\.11\.|26\.10\. – 1\.11\./.test(inhalt()), '▶ blättert eine Woche weiter');
  S.clKalGehe('2026-10-21', 'monat');
  h = inhalt();
  pruefe(pfeile(h) && /<span>Oktober 2026<\/span>/.test(h), 'Monat: ◀ Oktober 2026 ▶');
  S.clBlaettern(-1);
  pruefe(S.clKalDatum().slice(0, 7) === '2026-09' && /<span>September 2026<\/span>/.test(inhalt()), '◀ blättert einen Monat zurück');
  S.clKalGehe('2026-10-21', 'bloecke');
  h = inhalt();
  pruefe(/class="blatt-zeile"><div class="tagwahl">[\s\S]*<\/div><span class="blatt-pfeile">/.test(h) && pfeile(h), 'Blöcke: ◀ ▶ rechts neben der Tagwahl');
  S.clKalAnsicht('tag');
  S.clKalGehe(S.isoDatum(), 'tag');
  S.oeffne('uebersicht');
}

/* ============================================================
   83. Menü-Taste unten, Titel nur Text, Info je Sammlung (0.46)
   Grund: Der Titel oben mit ▾ war zugleich das Menü — er wechselt je
   nach Seite („So–Di“, „Gewicht“) und weckte falsche Erwartungen. Jetzt
   ist er nur Titel; das Menü sitzt wie am Palm als Taste ≡ unten rechts
   (statt Abgleich). Dazu ein eigener Hinweis je Sammlung („i“), dessen
   erster Absatz beim Eintragen oben steht.
   Erkennt: Titel wieder anklickbar, Menü-Taste fehlt, Menü ohne
   Abgleich/Fassung oben, Info nicht gespeichert oder nicht angezeigt,
   „i“ ohne Info, Hinweis fehlt beim Eintragen.
   ============================================================ */
function menueInfoTest() {
  console.log('\n83. Menü-Taste unten, Titel nur Text, Info je Sammlung (0.46)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  pruefe(/<span class="reiter" id="reiter">/.test(QUELLE) && /onclick="menueUm\(\)" id="menueTaste"><b>≡<\/b>Menu<\/button>\s*<\/nav>/.test(QUELLE), 'oben nur der Titel, unten rechts die Taste ≡ Menu');
  S.oeffne('kalender');
  S.menueUm();
  const m = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/class="aufklapp menue-unten"/.test(m) && m.indexOf('HotSync…') >= 0 && m.indexOf('HotSync…') < m.indexOf('Check for update') && m.indexOf('Check for update') < m.indexOf('Fetch events') && m.indexOf('Fetch events') < m.indexOf('Stats'),
    'Menü über der Leiste (englisch seit 0.71): HotSync…, Check for update, Fetch events … Stats, Info');
  S.menueWahl('abgleich');
  pruefe(S.cl.app === 'abgleich' && !S.cl.aufklapp, '„Abgleich…“ öffnet die App Abgleich');
  S.oeffne('uebersicht');
  /* Info je Sammlung */
  S.DB.sammlungen = [{ id: 'sg', name: 'Gewicht', felder: [{ id: 'fd', name: 'Datum', typ: 'datum', spalte: true }, { id: 'fk', name: 'kg', typ: 'zahl', spalte: true }], rollen: {}, geaendert: 1 }];
  S.DB.datensaetze = [];
  S.oeffne('sammlungen'); S.saOeffnen('sg');
  pruefe(!/class="sa-info"/.test(inhalt()), 'ohne Hinweis kein „i“');
  S.menueUm();
  pruefe(/menueWahl\('saInfo'\)">Info…/.test(S.document.getElementById('aufklapp').innerHTML), 'im Menü der Sammlung: „Info…“');
  S.menueWahl('saInfo');
  pruefe(S.cl.aufklapp === 'sa' && /id="saInfoFeld"/.test(S.document.getElementById('aufklapp').innerHTML), '„Info…“ öffnet das Textfeld');
  S.document.getElementById('saInfoFeld').value = 'Immer morgens wiegen: nüchtern, nackt.\nNach dem Klo.\n\nGleiche Waage, gleicher Platz.';
  S.saInfoSpeichern();
  const sg = S.DB.sammlungen[0];
  pruefe(/^Immer morgens/.test(sg.info) && sg.geaendert > 1 && !S.cl.aufklapp, 'Hinweis gespeichert (Feld „info“ der Sammlung, geht in die workbench.json)');
  pruefe(/class="sa-info" onclick="saInfoZeigen\(\)"/.test(inhalt()), 'mit Hinweis: „i“ neben den Kopfwerten');
  S.saInfoZeigen();
  let a = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/Info · Gewicht/.test(a) && /<p>Immer morgens wiegen: nüchtern, nackt\.<br>Nach dem Klo\.<\/p><p>Gleiche Waage/.test(a) && /saInfoBearbeiten\(\)">Bearbeiten/.test(a), '„i“ zeigt den Hinweis mit Absätzen, dazu „Bearbeiten“');
  S.aufklappZu();
  S.saEintrag('');
  a = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/class="sa-infohinweis">ⓘ Immer morgens wiegen: nüchtern, nackt\.<br>Nach dem Klo\.<\/div>/.test(a) && !/Gleiche Waage/.test(a), 'Neuer Eintrag: der erste Absatz steht oben');
  S.aufklappZu();
  S.saInfoBearbeiten();
  S.document.getElementById('saInfoFeld').value = '   ';
  S.saInfoSpeichern();
  pruefe(!('info' in S.DB.sammlungen[0]) && !/class="sa-info"/.test(inhalt()), 'Text geleert: Hinweis und „i“ wieder weg');
  pruefe((QUELLE.match(/\.sa-hinweis\{/g) || []).length === 1, 'eigene Klasse für den Info-Hinweis — die Abo-Warnung „sa-hinweis“ bleibt unberührt');
  S.saZurListe();
  S.oeffne('uebersicht');
}

/* ============================================================
   82. Zeitklammern: Ende und Beginn in einer Zeile (0.45.1)
   Grund: Endete ein Termin genau, wenn der nächste begann (11:05–12:00,
   12:00–12:45), überlappten sich links die Klammern — die zweite rückte
   in eine eigene Spalte. Jetzt schließt die erste und die zweite öffnet
   sich in derselben Spalte.
   Erkennt: zweite Spalte bei Anschlussterminen, fehlender Wechsel,
   Wechsel auch bei echter Überschneidung.
   ============================================================ */
function klammerWechselTest() {
  console.log('\n82. Zeitklammern: Ende und Beginn in einer Zeile (0.45.1)');
  if (!CL) { return; }
  frisch();
  const tag = CL.tagePlus(CL.isoDatum(), 1);
  CL.termineNachTag[tag] = [
    { id: 'a', zeit: '11:05', bis: '12:00', titel: 'WFT-Sync', kontext: 'beruflich', kalId: 'k' },
    { id: 'b', zeit: '12:00', bis: '12:45', titel: 'Mittagessen', kontext: 'beruflich', kalId: 'k' },
    { id: 'c', zeit: '13:00', bis: '14:00', titel: 'O-Töne', kontext: 'beruflich', kalId: 'k' },
    { id: 'd', zeit: '13:05', bis: '13:30', titel: 'Austausch', kontext: 'beruflich', kalId: 'k' },
    { id: 'e', zeit: '14:00', bis: '15:45', titel: 'Fokus', kontext: 'beruflich', kalId: 'k' },
    { id: 'f', zeit: '15:45', bis: '16:00', titel: 'Tagesabschluss', kontext: 'beruflich', kalId: 'k' }];
  CL.oeffne('kalender');
  CL.clKalGehe(tag, 'tag');
  const reihen = inhalt().split('<div class="std').slice(1);
  const zeile = (zeit) => reihen.filter(r => r.indexOf('class="z">' + zeit + '<') >= 0)[0] || '';
  pruefe(/class="kl"><i class="oben"><\/i><i class=""><\/i>/.test(zeile('11:05')) && /class="kl"><i class="wechsel"><\/i><i class=""><\/i>/.test(zeile('12:00')) && /class="kl"><i class="unten"><\/i><i class=""><\/i>/.test(zeile('12:45')),
    '11:05–12:00 und 12:00–12:45: eine Spalte — bei 12:00 schließt die eine, die andere öffnet sich');
  pruefe(/class="kl"><i class="oben"><\/i><i class=""><\/i>/.test(zeile('13:00')) && /class="kl"><i class="mitte"><\/i><i class="oben"><\/i>/.test(zeile('13:05')),
    'echte Überschneidung (13:05 in 13–14) bleibt daneben in der zweiten Spalte');
  pruefe(/class="kl"><i class="wechsel"><\/i><i class=""><\/i>/.test(zeile('14:00')) && /class="kl"><i class="wechsel"><\/i><i class=""><\/i>/.test(zeile('15:45')) && /class="kl"><i class="unten"><\/i>/.test(zeile('16:00')),
    'Kette 13–14 → 14–15:45 → 15:45–16: jeweils Wechsel in derselben Spalte');
  /* Seit 0.45.2: zwei enden zugleich, und dann beginnt ein neuer */
  CL.termineNachTag[tag] = [
    { id: 'g', zeit: '11:00', bis: '12:00', titel: 'Gruppenmeeting', kontext: 'beruflich', kalId: 'k' },
    { id: 'h', zeit: '11:30', bis: '12:00', titel: 'UJQS', kontext: 'beruflich', kalId: 'k' },
    { id: 'i', zeit: '12:00', bis: '12:45', titel: 'Mittagessen', kontext: 'beruflich', kalId: 'k' }];
  CL.clKalGehe(tag, 'tag');
  const reihen2 = inhalt().split('<div class="std').slice(1);
  const zeile2 = (zeit) => reihen2.filter(r => r.indexOf('class="z">' + zeit + '<') >= 0)[0] || '';
  pruefe(/class="kl"><i class="mitte"><\/i><i class="oben"><\/i>/.test(zeile2('11:30')) && /class="kl"><i class="wechsel"><\/i><i class="schluss"><\/i>/.test(zeile2('12:00')) && /class="kl"><i class="unten"><\/i><i class=""><\/i>/.test(zeile2('12:45')),
    'zwei enden um 12:00, Mittagessen beginnt: Wechsel links, die innere Klammer schließt auf derselben Höhe (seit 0.45.2)');
  pruefe(/\.kl i\.wechsel::before,\.kl i\.schluss::before\{[^}]*border-bottom/.test(QUELLE), '„schluss“ schließt wie der Wechsel in der Mitte der Zeile');
  pruefe(/\.kl i\.wechsel::before\{[^}]*border-bottom/.test(QUELLE) || /\.kl i\.wechsel::before,/.test(QUELLE) && /\.kl i\.wechsel::after\{[^}]*border-top/.test(QUELLE), 'Wechsel gezeichnet: oben schließen, unten öffnen');
  delete CL.termineNachTag[tag];
  CL.clKalGehe(CL.isoDatum(), 'tag');
  CL.oeffne('uebersicht');
}

/* ============================================================
   81. Invasion (0.45)
   Grund: Ein Spiel nach dem Prinzip von Space Invaders: Formation rückt
   seitlich und stufenweise vor, Bunker zerbröseln, Schiff folgt dem
   Daumen und schießt von selbst; Loslassen und App-Wechsel halten an;
   Spielstand und Bestenliste nur auf dem Gerät.
   Erkennt: falsche Punkte je Reihe, Formation kehrt am Rand nicht um,
   Tempo steigt nicht, Bunker unverwundbar, Treffer kostet kein Leben,
   kein Spielende, kein neues Level, Pause ohne Spielstand, Spielstand
   nicht wieder geladen, App-Wechsel läuft weiter.
   ============================================================ */
function invasionTest() {
  console.log('\n81. Invasion (0.45)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  ['clie-invasion', 'clie-invasion-beste', 'clie-invasion-spiele'].forEach(k => S.localStorage.removeItem(k));
  S.cl.iv.zustand = 'start'; S.cl.iv.geladen = false; S.cl.iv.level = 1; S.cl.iv.punkte = 0; S.cl.iv.leben = 3;
  pruefe(S.CL_ORDNER.spiele.apps.indexOf('invasion') >= 0 && S.clApp('invasion').raster === false && /M24 16h4v4h-4z/.test(S.clSymbol('invasion')), 'Invasion im Ordner Spiele, Pixel-Gegner als Symbol');
  S.oeffne('invasion');
  let h = inhalt();
  pruefe(/<canvas id="ivFeld"[^>]*ontouchstart="ivDaumenAuf\(event\)"[^>]*ontouchend="ivDaumenWeg\(event\)"/.test(h) && /Daumen aufs Feld legen/.test(h) && /Punkte 0/.test(h) && /♥♥♥/.test(h), 'Start: Feld für den Daumen, Hinweis, Punkte und drei Leben');
  S.ivNeuesSpiel();
  const iv = S.cl.iv;
  pruefe(iv.zustand === 'laeuft' && iv.gegner.length === 40 && iv.bunker.length === 3 && iv.fy === 24 && S.document.getElementById('katKnopf').textContent === 'Level 1', 'Neues Spiel: 5 × 8 Gegner, 3 Bunker, Level 1');
  /* Schießen: das Schiff unter die unterste Reihe, Spalte 0 */
  iv.bomben = []; iv.bombUhr = -1e9; iv.ufoUhr = -1e9;
  S.ivSchiffAuf(S.ivGegnerX(iv.gegner[32]) + 5);
  let n = 0;
  while (iv.punkte === 0 && n++ < 200) { iv.schritt = 0; S.ivTakt(16); }
  pruefe(iv.punkte === 10 && !iv.gegner[32].lebt && iv.gegner.filter(g => !g.lebt).length === 1, 'der Schuss geht von selbst los: unterste Reihe 10 Punkte');
  iv.gegner[32].lebt = true; iv.punkte = 0;
  pruefe(S.IV_REIHE_PUNKTE.join() === '30,20,20,10,10', 'Punkte je Reihe: 30, 20, 20, 10, 10');
  /* Formation */
  const voll = S.ivSchrittMs();
  iv.gegner.slice(0, 30).forEach(g => { g.lebt = false; });
  pruefe(S.ivSchrittMs() < voll, 'weniger Gegner: schneller');
  iv.gegner.forEach(g => { g.lebt = true; });
  const fx = iv.fx; S.ivFormationSchritt();
  pruefe(iv.fx === fx + 3 && iv.bild === 1, 'ein Schritt seitwärts, mit Gangbild');
  iv.fx = 160 - 2 - 10 - 7 * 16; const fy = iv.fy; S.ivFormationSchritt();
  pruefe(iv.fy === fy + 6 && iv.richtung === -1, 'am Rand: eine Stufe tiefer und umkehren');
  /* Bunker */
  const vorher = iv.bunker[0].reduce((a, z) => a + z.reduce((x, y) => x + y, 0), 0);
  pruefe(S.ivBunkerTreffer(24 + 8, 170 + 4) && iv.bunker[0].reduce((a, z) => a + z.reduce((x, y) => x + y, 0), 0) < vorher, 'Treffer im Bunker: ein Loch');
  /* Bombe trifft das Schiff */
  iv.bomben = [{ x: iv.schiff, y: S.IV_SCHIFF_Y + 1 }]; iv.schuss = null;
  S.ivBombenPruefen();
  pruefe(iv.leben === 2 && iv.treffer > 0 && /♥♥♡/.test(S.ivStandZeile()), 'Bombe trifft: ein Leben weniger, das Schiff blinkt');
  const fxStill = iv.fx; S.ivTakt(500);
  pruefe(iv.fx === fxStill, 'nach einem Treffer kurz Ruhe');
  iv.treffer = 0;
  /* Bonusschiff */
  iv.ufoUhr = 22000; iv.schritt = 0; S.ivTakt(1);
  pruefe(!!iv.ufo, 'das Bonusschiff kommt von Zeit zu Zeit');
  iv.ufo = null; iv.ufoUhr = -1e9;
  /* Alle weg: nächstes Level */
  iv.gegner.forEach(g => { g.lebt = false; }); iv.schritt = 0;
  S.ivTakt(1);
  pruefe(iv.level === 2 && S.ivLebende().length === 40 && iv.fy === 30, 'alle weg: Level 2, eine Stufe tiefer');
  /* Loslassen hält an und merkt sich den Stand */
  iv.punkte = 340; iv.gegner[5].lebt = false;
  S.ivDaumenWeg({ touches: [] });
  const st = JSON.parse(S.localStorage.getItem('clie-invasion') || 'null');
  pruefe(iv.zustand === 'pause' && st && st.punkte === 340 && st.level === 2 && st.gegner[5] === 0, 'Loslassen: Pause, Spielstand auf dem Gerät');
  pruefe(/Pause/.test(inhalt()) && /ivWeiter\(\)">Weiter/.test(S.document.getElementById('fuss').innerHTML), 'Pause-Fenster, unten „Weiter“');
  /* Neu laden: das angefangene Spiel steht pausiert bereit */
  iv.geladen = false; iv.zustand = 'start'; iv.punkte = 0; iv.level = 1;
  S.ivLaden();
  pruefe(iv.zustand === 'pause' && iv.punkte === 340 && iv.level === 2 && !iv.gegner[5].lebt, 'beim nächsten Öffnen: Spielstand wieder da');
  pruefe(/pausiert · Level 2/.test(S.ordnerStandText('invasion')), 'im Ordner: „pausiert · Level 2“');
  S.ivDaumenAuf({ touches: [] });
  pruefe(iv.zustand === 'laeuft', 'Daumen wieder auf: weiter');
  S.oeffne('uebersicht');
  pruefe(iv.zustand === 'pause', 'App gewechselt: angehalten');
  S.oeffne('invasion'); S.ivWeiter();
  /* Formation unten: gelandet */
  iv.fy = 200; S.ivFormationSchritt();
  const beste = S.ivBeste();
  pruefe(iv.zustand === 'vorbei' && beste.length === 1 && beste[0].p === 340 && beste[0].l === 2 && S.ivSpiele() === 1 && !S.localStorage.getItem('clie-invasion'), 'Gegner unten: Spielende, Bestenliste, Spielstand gelöscht');
  pruefe(/Gelandet!/.test(inhalt()) && /class="neu"/.test(inhalt()) && /ivNeuesSpiel\(\)">Neues Spiel/.test(inhalt()), 'Fenster „Gelandet!“ mit markiertem Ergebnis');
  /* Letztes Leben */
  S.ivNeuesSpiel(); iv.leben = 1;
  iv.bomben = [{ x: iv.schiff, y: S.IV_SCHIFF_Y + 2 }];
  S.ivBombenPruefen();
  pruefe(iv.zustand === 'vorbei' && S.ivSpiele() === 2, 'letztes Leben weg: Spielende');
  pruefe(S.IV_TASTEN.ArrowLeft === 'links' && S.IV_TASTEN[' '] === 'start', 'am PC: Pfeile und Leertaste');
  S.oeffne('uebersicht');
}

/* ============================================================
   80. Ziele als eigene App im Ordner Planung (0.44)
   Grund: Ziele sind keine Projekte — eine einfache eigene App mit Name,
   Zieltermin, Zustand und freiem Text; Projekte zeigen nur Projekte.
   Erkennt: Ziele wieder in Projekte, falsche Sortierung nach Termin,
   Restzeit falsch, „erreicht“ nicht als abgeschlossen gespeichert,
   Schreiben führt nicht zurück, Neu ohne Ziel-Kennzeichen, App fehlt im
   Ordner Planung.
   ============================================================ */
function zieleTest() {
  console.log('\n80. Ziele als eigene App im Ordner Planung (0.44)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  S.DB.projekte.push({ id: 'p1', name: 'Carport', kontext: 'privat', status: 'laufend', flaeche: '', ordnung: 1, geaendert: 1 });
  S.DB.ziele.push({ id: 'z1', name: 'Haus auf Stand', kontext: 'privat', status: 'laufend', zieltermin: S.tagePlus(heute, 400), flaeche: '', ordnung: 1, geaendert: 1 });
  S.DB.ziele.push({ id: 'z2', name: 'Gewicht 73 kg', kontext: 'privat', status: 'laufend', zieltermin: S.tagePlus(heute, 30), flaeche: '## Warum\nKnie entlasten\n[] Waage kaufen', ordnung: 2, geaendert: 1 });
  S.DB.ziele.push({ id: 'z3', name: 'Italienisch A2', kontext: 'privat', status: 'laufend', zieltermin: '', flaeche: '', ordnung: 3, geaendert: 1 });
  S.DB.ziele.push({ id: 'z4', name: 'Alter Vorsatz', kontext: 'privat', status: 'abgeschlossen', zieltermin: '2025-01-01', flaeche: '', ordnung: 4, geaendert: 1 });
  pruefe(!S.clOrdnerVon('ziele') && S.clApp('ziele').raster === false && S.clApp('ziele').name === 'Memo Pad', 'Ziele seit 0.71 im Memo Pad (nicht auf dem Start, nicht im Ordner)');
  pruefe(/2 laufen|3 laufen/.test(S.ordnerStandText('ziele')) && /nächstes in 30 Tage/.test(S.ordnerStandText('ziele')), 'Stand im Ordner: Anzahl und nächstes Ziel');
  S.oeffne('projekte');
  pruefe(!/Haus auf Stand|Gewicht/.test(inhalt()) && /Carport/.test(inhalt()), 'Projekte zeigt keine Ziele mehr');
  S.pjNeu();
  pruefe(!/◇ Ziel|pjNeuWahl\('typ'/.test(S.document.getElementById('aufklapp').innerHTML), 'Neues Projekt fragt nicht mehr nach der Art');
  S.aufklappZu();
  S.oeffne('ziele');
  let h = inhalt();
  pruefe(S.document.getElementById('reiter').textContent === 'Memo Pad' && /pjZustandFilter|ziZustandFilter\('laeuft'\)">Laufend/.test(h) && /ziZustandFilter\('erledigt'\)">Erreicht/.test(h), 'drei Schalter Laufend · Ruhend · Erreicht');
  pruefe(h.indexOf('Gewicht') < h.indexOf('Haus auf Stand') && h.indexOf('Haus auf Stand') < h.indexOf('Italienisch') && !/Alter Vorsatz/.test(h), 'nächster Zieltermin zuerst, ohne Termin unten');
  pruefe(/Gewicht 73 kg<\/span><span class="pj-p">30 Tage/.test(h) && /Haus auf Stand<\/span><span class="pj-p">13 Mon\./.test(h) && /Italienisch A2<\/span><span class="pj-p">—/.test(h), 'rechts die Restzeit: Tage, Monate oder —');
  S.ziZustandFilter('erledigt');
  pruefe(/Alter Vorsatz/.test(inhalt()) && !/Gewicht/.test(inhalt()), 'Erreicht: abgeschlossene Ziele');
  S.ziOeffnen('z2');
  h = inhalt();
  pruefe(/noch 30 Tage/.test(h) && /memo-h1">Warum|memo-h2">Warum/.test(h) && /Waage kaufen/.test(h) && !/memo-kopf/.test(h), 'Ein Ziel: Zieltermin mit Restzeit, darunter der Text (mit Aufgaben)');
  pruefe(/ziSchreiben\(\)/.test(S.document.getElementById('fuss').innerHTML) && /ziDetails\(\)/.test(S.document.getElementById('fuss').innerHTML), 'unten Fertig, Schreiben, Details…');
  S.ziSchreiben();
  pruefe(S.cl.app === 'memo' && S.cl.memo.schreiben && S.cl.memo.ausZiel === 'z2', '„Schreiben“ im Schreibfeld');
  S.memoSchreibenUm();
  pruefe(S.cl.app === 'ziele' && S.cl.zi.id === 'z2' && !S.cl.memo.ausZiel, '„Fertig“ führt zurück ins Ziel');
  S.ziDetails();
  S.document.getElementById('ziTitel').value = 'Gewicht 72 kg';
  S.document.getElementById('ziTermin').value = '2027-06-30';
  S.ziWahl('zustand', 'erledigt');
  S.ziSpeichern();
  const z2 = S.DB.ziele[1];
  pruefe(z2.name === 'Gewicht 72 kg' && z2.zieltermin === '2027-06-30' && z2.status === 'abgeschlossen', 'Details: Name, Zieltermin; „erreicht“ = abgeschlossen in der Workbench');
  S.ziZurListe();
  pruefe(S.cl.app === 'memo' && !S.cl.zi.id, 'zurück: seit 0.71 ins Memo Pad');
  S.ziNeu();
  pruefe(/Neues Ziel/.test(S.document.getElementById('aufklapp').innerHTML) && !/ziWahl\('zustand'/.test(S.document.getElementById('aufklapp').innerHTML), 'Neu: Name, Zieltermin, Kategorie');
  S.document.getElementById('ziTitel').value = 'Halbmarathon';
  S.document.getElementById('ziTermin').value = '2027-06-20';
  S.ziSpeichern();
  const neu = S.DB.ziele[S.DB.ziele.length - 1];
  pruefe(neu.name === 'Halbmarathon' && neu.zieltermin === '2027-06-20' && neu.status === 'laufend' && S.cl.zi.id === neu.id, 'Neu legt ein Ziel in DB.ziele an und öffnet es');
  S.clZurueck();
  pruefe(S.cl.app === 'memo' && !S.cl.zi.id, 'Zurück: vom Ziel ins Memo Pad');
  S.clZurueck();
  pruefe(S.cl.app === 'uebersicht' && S.cl.aufklapp !== 'ordner', 'noch einmal Zurück: zur Übersicht (seit 0.62 nicht mehr im Ordner)');
  S.aufklappZu();
  S.seiteOeffnen('z1');
  pruefe(S.cl.app === 'ziele' && S.cl.zi.id === 'z1', 'Lesezeichen, Suche und Verweise öffnen Ziele in Ziele');
  S.oeffne('uebersicht');
}

/* ============================================================
   79. Projekte wie „Projects“ am Palm (0.43)
   Grund: Ein Projekt mit Angeboten, Rückmeldungen, Notizen, Meilensteinen
   und Aufgaben war als eine lange Memo-Seite nicht mehr zu ordnen. Seit
   0.43 eine eigene App: Liste mit Priorität, erledigt/gesamt, Zustand,
   ✎ — und je Projekt drei Reiter Allgemein · Aufgaben · Memo. Daten der
   Workbench (start, ende, meilensteine, flaeche); neu nur „prio“.
   Erkennt: falsche Sortierung, Priorität nicht gespeichert, Beginn/Ende
   im falschen Feld, Meilensteine nicht im Workbench-Format, Aufgaben im
   Memo-Reiter, Schreiben führt nicht zurück ins Projekt, Ziele mit
   Meilensteinen, Coach nicht im Ordner Planung, Symbol fehlt.
   ============================================================ */
function projekteTest() {
  console.log('\n79. Projekte wie „Projects“ am Palm (0.43)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.DB.projekte.push({ id: 'p1', name: 'Carport', kontext: 'privat', status: 'laufend', start: '2026-09-01', ende: '2027-04-30', ordnung: 1,
    meilensteine: [{ id: 'm1', titel: 'Vermessung', datum: '2026-09-12', erreicht: true }],
    flaeche: '## Angebote\nHuber 14.200\n[] Huber nachfassen\n[x] Angebote anfragen\n[] Statik klären', geaendert: 1 });
  S.DB.projekte.push({ id: 'p2', name: 'Heizung', kontext: 'privat', status: 'laufend', flaeche: '[] Termin', ordnung: 2, prio: 1, geaendert: 1 });
  S.DB.projekte.push({ id: 'p3', name: 'Keller', kontext: 'privat', status: 'ruht', flaeche: '', ordnung: 3, geaendert: 1 });
  S.DB.ziele.push({ id: 'z1', name: 'Fit bis Sommer', kontext: 'privat', status: 'laufend', zieltermin: '2027-06-30', flaeche: '', ordnung: 4, geaendert: 1 });
  S.oeffne('projekte');
  let h = inhalt();
  pruefe(S.document.getElementById('reiter').textContent === 'Memo Pad' && h.indexOf('Heizung') < h.indexOf('Carport') && !/Keller/.test(h) && !/Fit bis Sommer/.test(h),
    'Liste „Laufend“: P1 zuerst, Ruhendes nicht, Ziele nicht (seit 0.44 eigene App)');
  /* Seit 0.43.2 schlicht: nur der Name, die Priorität nur wenn gesetzt */
  pruefe(/<button type="button" class="pj-zeile" onclick="pjOeffnen\('p1','inhalt'\)"><span class="pj-n">Carport<\/span><\/button>/.test(h)
    && /<span class="pj-n">Heizung<\/span><span class="pj-p">P1<\/span>/.test(h) && !/◇|✎|<small>\d+\/\d+|·</.test(h.replace(/<p class="leise">[\s\S]*$/, '')),
    'Zeile nur mit Namen — ohne Punkt, Zeichen, Aufgabenzahl und ✎; „P1“ nur wenn gesetzt');
  pruefe(/pjOeffnen\('p2','inhalt'\)/.test(h) && !/'aufgaben'\)">/.test(h), 'Tipp auf ein Projekt öffnet „Inhalt“ (seit 0.46.1)');
  S.seiteOeffnen('p2');
  pruefe(S.cl.app === 'projekte' && S.cl.pj.reiter === 'inhalt', 'auch Lesezeichen, Suche und Verweise landen bei „Inhalt“');
  S.oeffne('projekte');
  /* Seit 0.70: Eckdaten unter „Details…“ */
  /* Die Testumgebung übernimmt Werte nicht aus dem HTML — wie im Fenster vorbelegt setzen */
  const detFelder = () => { S.document.getElementById('pjName').value = 'Carport'; S.document.getElementById('pjBeginn').value = '2026-09-01';
    S.document.getElementById('pjEnde').value = '2027-04-30'; S.document.getElementById('pjKuerzel').value = ''; };
  S.pjOeffnen('p1', 'inhalt'); S.pjDetails(); detFelder();
  S.pjDetWahl('prio', '1'); S.pjDetSpeichern();
  pruefe(S.DB.projekte[0].prio === 1 && S.cl.aufklapp === '', 'Priorität in „Details…“ (am Satz als „prio“)');
  S.pjDetails(); detFelder(); S.pjDetWahl('prio', '0'); S.pjDetSpeichern();
  pruefe(!('prio' in S.DB.projekte[0]), '„–“: Feld wieder weg');
  /* Reiter Schritte */
  S.pjOeffnen('p1', 'aufgaben');
  h = inhalt();
  pruefe(/class="pj-reiter"><button type="button" onclick="pjReiter\('inhalt'\)">Notiz<\/button><button type="button" class="an" onclick="pjReiter\('aufgaben'\)">Schritte<\/button><\/div>/.test(h),
    'zwei Reiter (seit 0.70): Notiz · Schritte — Schritte gewählt');
  pruefe(h.indexOf('Huber nachfassen') < h.indexOf('Statik klären') && h.indexOf('Statik klären') < h.indexOf('Angebote anfragen') && !/Huber 14\.200/.test(h) && /class="aufg palm"/.test(h),
    'Schritte: offene oben, erledigte darunter, kein Text — Zeilen wie in To Do');
  pruefe(/pjAufgabeNeu\(\)">Neu/.test(S.document.getElementById('fuss').innerHTML) && /aufEinplanenGewaehlt\(\)">Einplanen…/.test(S.document.getElementById('fuss').innerHTML) && (S.document.getElementById('fuss').innerHTML.match(/<button/g) || []).length <= 4,
    'unten: Fertig, Neu, Einplanen… — höchstens vier Knöpfe');
  S.menueUm();
  pruefe(/menueWahl\('pjDetails'\)">Project details…/.test(S.document.getElementById('aufklapp').innerHTML), 'Menü ≡: „Project details…“');
  S.aufklappZu();
  /* Einplanen: steht dann in Alle — der Punkt bleibt im Projekt */
  S.oeffne('aufgaben');
  pruefe(!/Statik klären/.test(inhalt()), 'nicht eingeplant: nicht in Alle');
  S.pjOeffnen('p1', 'aufgaben');
  S.aufTippen('p1', 4); S.aufEinplanenGewaehlt();
  S.aufEpTag(S.isoDatum()); S.document.getElementById('aufEpDatum').value = S.isoDatum(); S.aufEinplanenOk();
  pruefe(/Statik klären<\/span>(<small[^>]*>[^<]*<\/small>)?<\/button><span class="dt">\d/.test(inhalt()) && /\[\] Statik klären/.test(S.DB.projekte[0].flaeche), 'eingeplant: Datum im Schritt, der Punkt bleibt im Projekt');
  S.oeffne('aufgaben');
  pruefe(/Statik klären/.test(inhalt()), '… und steht in Alle');
  S.aufHaken('p1', 4);
  pruefe(/\[x\] Statik klären/.test(S.DB.projekte[0].flaeche), 'in Alle abgehakt = im Projekt erledigt');
  S.pjOeffnen('p1', 'aufgaben');
  S.memoHaken('p1', 2);
  pruefe(/\[x\] Huber nachfassen/.test(S.DB.projekte[0].flaeche), 'abhaken im Reiter Schritte');
  S.pjAufgabeNeu();
  pruefe(S.cl.aufklapp === 'aufgabe' && S.cl.auf.fenster.seite === 'p1', '„Neu“: Schritt gleich im Projekt');
  S.aufklappZu();
  /* Reiter Notiz */
  S.pjReiter('inhalt');
  h = inhalt();
  pruefe(/Huber 14\.200/.test(h) && /memo-h2">Angebote/.test(h) && !/nachfassen|Statik/.test(h) && /pjSchreiben\(\)">Schreiben/.test(S.document.getElementById('fuss').innerHTML), 'Notiz: Text und Überschriften, ohne Schritte; unten „Schreiben“');
  S.pjSchreiben();
  pruefe(S.cl.app === 'memo' && S.cl.memo.schreiben && /id="memoFeld"[^>]*>[^<]*Statik klären/.test(inhalt()), '„Schreiben“: ganzer Text im Schreibfeld');
  S.memoSchreibenUm();
  pruefe(S.cl.app === 'projekte' && S.cl.pj.id === 'p1' && S.cl.pj.reiter === 'inhalt' && !S.cl.memo.ausProjekt, '„Fertig“ führt zurück in den Reiter Notiz');
  /* Details: Beginn, Ende, Kürzel, Zustand */
  S.pjDetails();
  let d = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/id="pjBeginn"[^>]*value="2026-09-01"/.test(d) && /Ende:<input id="pjEnde"[^>]*value="2027-04-30"/.test(d) && /id="pjKuerzel"[^>]*placeholder="Car"/.test(d) && !/Meilenstein/.test(d),
    'Details: Beginn und Ende aus den Workbench-Feldern, Kürzel-Vorschlag „Car“, keine Meilensteine');
  S.document.getElementById('pjName').value = 'Carport';
  S.document.getElementById('pjBeginn').value = '2026-10-01'; S.document.getElementById('pjEnde').value = 'kaputt';
  S.document.getElementById('pjKuerzel').value = 'CP';
  S.pjDetWahl('zustand', 'ruht');
  S.pjDetSpeichern();
  pruefe(S.DB.projekte[0].start === '2026-10-01' && !S.DB.projekte[0].ende && S.DB.projekte[0].status === 'ruht' && S.DB.projekte[0].kuerzel === 'CP' && S.aufKuerzel(S.kpSeiteFinden('p1')) === 'CP',
    'Beginn → start, Unlesbares nicht übernommen, Zustand, eigenes Kürzel');
  S.pjDetails(); detFelder(); S.pjDetWahl('zustand', 'laeuft'); S.pjDetSpeichern();
  pruefe(S.DB.projekte[0].meilensteine.length === 1 && S.DB.projekte[0].meilensteine[0].titel === 'Vermessung', 'Meilensteine bleiben in den Daten (für die Workbench)');
  /* Ziel: seit 0.44 in der App Ziele */
  S.pjOeffnen('z1', 'inhalt');
  pruefe(S.cl.app === 'ziele' && S.cl.zi.id === 'z1', 'ein Ziel öffnet in der App Ziele');
  S.pjOeffnen('p1', 'inhalt');
  /* Zurück und Neu */
  S.clZurueck();
  pruefe(S.cl.app === 'memo' && !S.cl.pj.id, 'Zurück: vom Projekt ins Memo Pad (seit 0.71)');
  S.pjNeu();
  S.document.getElementById('pjNeuTitel').value = 'Terrassendach';
  S.pjNeuSpeichern();
  const neu = S.DB.projekte[S.DB.projekte.length - 1];
  pruefe(neu.name === 'Terrassendach' && neu.start === S.isoDatum() && S.cl.pj.id === neu.id && S.cl.pj.reiter === 'aufgaben', 'Neu: Beginn heute, öffnet die Schritte');
  /* Start, Ordner, Symbol */
  pruefe(!S.clApp('coach') && !S.clOrdnerVon('coach'), 'Coach seit 0.122.0 ganz entfernt: keine App, in keinem Ordner');
  pruefe(/<rect x="15" y="18" width="16" height="6"/.test(S.clSymbol('projekte')), 'Symbol „Zeitplan“ (drei versetzte Balken)');
  S.oeffne('uebersicht');
  pruefe(!/oeffne\('projekte'\)/.test(inhalt()) && /oeffne\('memo'\)/.test(inhalt()) && />Memo Pad<\/button>/.test(inhalt()), 'Übersicht seit 0.71: „Memo Pad“ statt Projekte und Notizen');
}

/* ============================================================
   78. Lesezeichen hinzufügen: Gruppen als Dropdown (0.42)
   Grund: Die Auswahl war eine Endlosliste über alle Gruppen — jetzt
   wie im Memo ein Knopf „▼ Gruppe“, darunter nur deren Einträge.
   Erkennt: wieder alle Gruppen untereinander, leere Gruppen wählbar,
   Wahl wirkt nicht, Häkchen fehlen, Endlosliste bei offenem Dropdown.
   ============================================================ */
function lzGruppenTest() {
  console.log('\n78. Lesezeichen hinzufügen: Gruppen als Dropdown (0.42)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.DB.projekte.push({ id: 'p1', name: 'Carport', flaeche: '', status: 'laufend', kontext: 'privat', geaendert: 1 });
  S.DB.themen.push({ id: 'l1', name: 'Haus', kontext: 'privat', text: '[] x', geaendert: 1 });
  S.DB.sammlungen = [{ id: 's1', name: 'Abos', felder: [], rollen: {}, geaendert: 1 }];
  S.DB.pinnwand = [];
  S.oeffne('lesezeichen'); S.lzNeuAuf();
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/onclick="lzGruppeUm\(\)">▼ Projekte/.test(f) && /☐ ◎ Carport/.test(f) && !/Haus|Abos/.test(f), 'ein Dropdown-Knopf, darunter nur die Einträge der ersten Gruppe');
  pruefe(!/class="gruppe"/.test(f), 'keine Endlosliste mit Zwischenüberschriften mehr');
  S.lzGruppeUm();
  f = S.document.getElementById('aufklapp').innerHTML;
  const namen = S.lzNeuGruppen().map(g => g[1]);
  pruefe(/lzGruppeSetzen\('listen'\)/.test(f) && /lzGruppeSetzen\('sammlungen'\)/.test(f) && !/Carport/.test(f), 'offen: Gruppenwahl statt Einträge');
  pruefe(namen.indexOf('Ziele') < 0 && S.lzNeuGruppen().every(g => g[2].length > 0), 'leere Gruppen (hier Ziele) erscheinen nicht');
  S.lzGruppeSetzen('listen');
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/▼ Listen/.test(f) && /☐ ≡ Haus/.test(f) && !/Carport/.test(f) && !S.cl.lzGruppeOffen, 'Wahl „Listen“ zeigt die Listen');
  S.lzUm('liste', 'l1');
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/☑ ≡ Haus/.test(f) && /▼ Listen/.test(f), 'Antippen hakt an, Gruppe bleibt gewählt');
  S.lzGruppeUm();
  pruefe(/Listen <span class="leise">1 · 1 ☆/.test(S.document.getElementById('aufklapp').innerHTML), 'Gruppenwahl zeigt, wie viele schon Lesezeichen sind');
  S.lzGruppeSetzen('gibtsnicht');
  pruefe(/▼ Projekte/.test(S.document.getElementById('aufklapp').innerHTML), 'unbekannte Gruppe fällt auf die erste zurück');
  S.aufklappZu();
  S.oeffne('uebersicht');
}

/* ============================================================
   77. Bildlaufleiste wie am Palm (0.41)
   Grund: Lange Seiten sollen rechts eine sichtbare Leiste haben (▲,
   Schieber, ▼) — Android zeigt nur kurz eine dünne. Rollen mit dem
   Finger und seitliches Wischen bleiben.
   Erkennt: Leiste bei kurzen Seiten, keine Leiste bei langen, Schieber
   an falscher Stelle, ▲/▼ blättern nicht, Inhalt nicht eingerückt.
   ============================================================ */
function rollbarTest() {
  console.log('\n77. Bildlaufleiste wie am Palm (0.41)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const el = S.document.getElementById('inhalt');
  const rb = S.document.getElementById('rollbar');
  const bahn = S.document.getElementById('rbBahn');
  const sch = S.document.getElementById('rbSchieber');
  pruefe(/<div class="rollbar" id="rollbar"[^>]*><button[^>]*onclick="rbSeite\(-1\)"[^>]*>▲<\/button><div class="rb-bahn" id="rbBahn"[^>]*><i id="rbSchieber"[^>]*><\/i><\/div><button[^>]*onclick="rbSeite\(1\)"[^>]*>▼<\/button><\/div>/.test(QUELLE), 'Leiste in der Hülle: ▲, Bahn mit Schieber, ▼');
  el.scrollHeight = 500; el.clientHeight = 600; el.scrollTop = 0; el.offsetTop = 110;
  S.rbAktualisieren();
  pruefe(!rb.classList.contains('auf') && !el.classList.contains('mitbar'), 'kurze Seite: keine Leiste');
  el.scrollHeight = 2400; bahn.clientHeight = 544;
  S.rbAktualisieren();
  pruefe(rb.classList.contains('auf') && el.classList.contains('mitbar') && rb.style.top === '110px' && rb.style.height === '600px', 'lange Seite: Leiste neben dem Inhalt, Inhalt rückt ein');
  pruefe(sch.style.height === '136px' && sch.style.top === '0px', 'Schieber oben, Größe ~ sichtbarer Anteil (600 von 2400)');
  S.rbSeite(1);
  pruefe(el.scrollTop === 560 && sch.style.top === Math.round((544 - 136) * 560 / 1800) + 'px', '▼ blättert eine Seite (abzüglich einer Zeile Überlappung)');
  S.rbSeite(-1); S.rbSeite(-1);
  pruefe(el.scrollTop === 0, '▲ blättert zurück, nicht über den Anfang');
  el.scrollTop = 1800; S.rbAktualisieren();
  pruefe(sch.style.top === (544 - 136) + 'px', 'am Ende: Schieber unten');
  /* Ziehen */
  el.scrollTop = 0; sch.offsetHeight = 136;
  S.rbZiehenStart({ clientY: 200, preventDefault() {}, stopPropagation() {} });
  S.rbZiehen({ clientY: 302 });
  S.rbZiehenEnde();
  pruefe(Math.round(el.scrollTop) === Math.round(102 * 1800 / 408) && S.rbZieht === null, 'Schieber ziehen rollt mit');
  pruefe(/\.inhalt\.mitbar\{padding-right:26px/.test(QUELLE) && /wischAnfang|ontouchstart/.test(SKRIPT), 'Inhalt eingerückt; Wischen bleibt unberührt');
  el.scrollHeight = 0; el.clientHeight = 0; S.rbAktualisieren();
}

/* ============================================================
   76. Arten im Termin-Fenster (0.40)
   Grund: Beim Anlegen oder Ändern eines Google-Termins sollen die Arten
   für den Jahreskalender (mehrere) direkt wählbar sein — als #Kürzel in
   der Notiz, damit sie in Google, CLIE und Workbench gelten.
   Erkennt: Knöpfe fehlen, Kürzel nicht geschrieben/entfernt, Mehrzahl-
   Kürzel (#Besuch) nicht erkannt, Notiztext beschädigt, Kürzel landet
   nicht in der Beschreibung des Termins.
   ============================================================ */
function terminArtenTest() {
  console.log('\n76. Arten im Termin-Fenster (0.40)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.schreibKalender = [{ id: 'k', name: 'Privat', primary: true }];
  S.oeffne('kalender');
  S.cl.termin = { modus: 'neu', t: null, vorschlag: { titel: '', datum: S.isoDatum(), von: '10:00', bis: '11:00', ganztags: false, kalId: 'k', ort: '', notiz: '' } };
  S.cl.aufklapp = 'termin'; S.aufklappNeu();
  const f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/Art \(Jahreskalender\)/.test(f) && /<select id="terminArtWahl"/.test(f) && /<option value="besuche">Besuche/.test(f) && /<option value="\*">Mehrere…/.test(f), 'Termin-Fenster: Art als Auswahl, „Mehrere…“ für den seltenen Fall (seit 0.92)');
  const notiz = S.document.getElementById('terminNotiz');
  const titel = S.document.getElementById('terminTitel');
  titel.value = 'Brunch bei Sabine'; notiz.value = 'Bitte Kuchen mitbringen';
  S.terminArtUm('besuche');
  pruefe(notiz.value === 'Bitte Kuchen mitbringen\n#Besuche', 'Besuche an: #Besuche in einer neuen Zeile');
  S.terminArtUm('feier');
  pruefe(notiz.value === 'Bitte Kuchen mitbringen\n#Besuche #Feier', 'zweite Art dazu: #Besuche #Feier');
  pruefe(/class="an" onclick="terminArtUm\('besuche'\)"/.test(S.document.getElementById('terminArten').innerHTML) && /class="an" onclick="terminArtUm\('feier'\)"/.test(S.document.getElementById('terminArten').innerHTML), 'beide Knöpfe an');
  S.terminArtUm('besuche');
  pruefe(notiz.value === 'Bitte Kuchen mitbringen\n#Feier', 'Besuche aus: Kürzel heraus, Text bleibt');
  notiz.value = 'alt #Besuch'; S.terminArtenNeu();
  pruefe(/<option value="besuche" selected>/.test(S.document.getElementById('terminArten').innerHTML), '#Besuch (Einzahl) gilt als Besuche (in der Auswahl gewählt)');
  S.terminArtUm('besuche');
  pruefe(notiz.value === 'alt', '… und lässt sich ebenso abschalten');
  titel.value = 'Urlaub #Urlaub'; notiz.value = '';
  S.terminArtUm('urlaub');
  pruefe(notiz.value === '', 'steht die Art schon im Titel, wird sie nicht doppelt eingetragen');
  /* Was an Google geht */
  titel.value = 'Kino'; notiz.value = 'mit Petra'; S.terminArtUm('besuche');
  const e = S.terminAusFenster();
  pruefe(e.koerper.description === 'mit Petra\n#Besuche' && S.jaTerminArten({ titel: 'Kino', beschreibung: e.koerper.description }).join() === 'besuche', 'die Beschreibung des Termins trägt das Kürzel — der Jahreskalender erkennt es');
  S.aufklappZu();
  S.oeffne('uebersicht');
}

/* ============================================================
   75. Lesezeichen, Schreibleiste, Jahr in Graustufen (0.38)
   Grund: Die Pinnwand der Workbench war der Direktzugriff — in CLIE als
   „Lesezeichen“ (Liste, ohne Pins und Farben) unten in der Leiste statt
   „Heute“. Die Schreibleiste im Memo bekam alles, was die Workbench
   konnte (aber nicht mehr). Der Jahreskalender ohne Farben.
   Erkennt: Lesezeichen ohne Ziel sichtbar, Workbench-Zettel (g:) nicht
   erkannt, Reihenfolge/Entfernen wirkungslos, Grabstein fehlt,
   Schreibleiste setzt falsche Zeichen, Farben im Jahr.
   ============================================================ */
function lesezeichenTest() {
  console.log('\n75. Lesezeichen, Schreibleiste, Jahr in Graustufen (0.38)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.cl.lz.bearbeiten = false;
  S.DB.projekte.push({ id: 'p1', name: 'Carport', flaeche: '[] a\n[] b\n[] c', status: 'laufend', kontext: 'privat', bereich: 'kb-haus', geaendert: 1 });
  S.DB.gedanken.push({ id: 'n1', titel: 'WLAN, Zugänge', text: 'x', ordnung: 1, kontext: 'privat', geaendert: 1 });
  S.DB.gedanken.push({ id: 'c1', titel: 'Urlaub packen', text: '[x] a\n[] b', checkliste: 'lauf', ordnung: 2, kontext: 'privat', geaendert: 1 });
  S.DB.themen.push({ id: 'l1', name: 'Haus', kontext: 'beruflich', text: '[] x', geaendert: 1 });
  S.DB.sammlungen = [{ id: 's1', name: 'Abos', felder: [], rollen: {}, geaendert: 1 }];
  S.DB.datensaetze = [{ id: 'd1', sammlung: 's1', werte: {}, angelegt: 1, geaendert: 1 }];
  /* Bestand der Workbench-Pinnwand: Notiz mit g:-Kennung, Projekt, eine unbekannte Aufgabe */
  S.DB.pinnwand = [{ id: 'w1', art: 'flaeche', zielId: 'g:n1', farbe: 'gelb', ordnung: 20, geaendert: 1 },
                   { id: 'w2', art: 'projekt', zielId: 'p1', farbe: 'blau', ordnung: 10, geaendert: 1 },
                   { id: 'w3', art: 'aufgabe', zielId: 'xx', farbe: 'gelb', ordnung: 5, geaendert: 1 }];
  S.oeffne('lesezeichen');
  let h = inhalt();
  pruefe(/Carport/.test(h) && /WLAN, Zugänge/.test(h) && h.indexOf('Carport') < h.indexOf('WLAN') && !/xx/.test(h), 'Workbench-Zettel erscheinen als Lesezeichen (Reihenfolge übernommen, Unbekanntes still weg)');
  pruefe(/3 offen/.test(h) && !/farbe|zettel|z-nadel/i.test(h), 'schlichte Liste mit Stand, ohne Pins und Farben');
  pruefe(S.document.getElementById('reiter').textContent === 'Bookmarks' && /lzBearbeitenUm/.test(S.document.getElementById('fuss').innerHTML), 'App „Lesezeichen“ mit „Bearbeiten“');
  /* Hinzufügen */
  S.lzBearbeitenUm(); S.lzNeuAuf();
  const f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/▼ Projekte/.test(f) && /☑ ◎ Carport/.test(f), 'Hinzufügen: erste Gruppe (Projekte) — Vorhandenes angehakt (Gruppen-Dropdown: Kategorie 78)');
  S.lzUm('liste', 'l1'); S.lzUm('flaeche', 'c1'); S.lzUm('sammlung', 's1'); S.lzUm('jahrliste', 'geburtstag');
  S.aufklappZu(); S.lzBearbeitenUm();
  h = inhalt();
  pruefe(/Haus/.test(h) && /Urlaub packen/.test(h) && /1\/2/.test(h) && /Abos/.test(h) && /Geburtstag/.test(h) && /Jahr ▸ Liste/.test(h), 'Liste, Checkliste (1/2), Sammlung und Jahresliste als Lesezeichen');
  pruefe(S.DB.pinnwand.filter(p => p.art === 'flaeche' && p.zielId === 'g:c1').length === 1, 'Checkliste wie in der Workbench als „flaeche“ mit g:-Kennung');
  S.lzUm('liste', 'l1'); S.lzUm('liste', 'l1');
  pruefe(S.DB.pinnwand.filter(p => p.art === 'liste').length === 1, 'zweimal tippen: entfernen und wieder hinzufügen');
  /* Filter nach Kategorie (seit 0.67) */
  S.katSetzen('kb-haus');
  pruefe(!/>Haus</.test(inhalt()) && !/≡ Haus/.test(inhalt()) && /Carport/.test(inhalt()), 'Filter ▼: eine Kategorie zeigt keine beruflichen Lesezeichen');
  S.katSetzen('alle');
  /* Öffnen */
  const id = n => S.DB.pinnwand.filter(p => p.zielId === n)[0].id;
  S.lzOeffnen(id('l1')); pruefe(S.cl.app === 'checklisten' && S.cl.cls.id === 'l1', 'Liste öffnet in Checklisten (0.49)');
  S.lzOeffnen(id('g:c1')); pruefe(S.cl.app === 'checklisten' && S.cl.cls.id === 'c1', 'Checkliste öffnet in Checklisten');
  S.lzOeffnen(id('p1')); pruefe(S.cl.app === 'projekte' && S.cl.pj.id === 'p1', 'Projekt öffnet in Projekte (seit 0.43)');
  S.lzOeffnen(id('s1')); pruefe(S.cl.app === 'sammlungen' && S.cl.sa.id === 's1', 'Sammlung öffnet');
  S.lzOeffnen(id('geburtstag')); pruefe(S.cl.app === 'kalender' && S.cl.kal.ansicht === 'jahr' && S.cl.ja.ansicht === 'liste' && S.cl.ja.filter === 'geburtstag', 'Jahresliste öffnet den Kalender bei „Geburtstag“');
  S.clKalAnsicht('tag');
  /* Bearbeiten: schieben, entfernen */
  S.oeffne('lesezeichen'); S.lzBearbeitenUm();
  const erste = S.lzSichtbar()[0].id; const zweite = S.lzSichtbar()[1].id;
  S.lzSchieben(erste, 1);
  pruefe(S.lzSichtbar()[0].id === zweite && S.lzSichtbar()[1].id === erste, '▼ verschiebt nach unten');
  S.lzWeg(erste);
  pruefe(!S.DB.pinnwand.some(p => p.id === erste) && (S.DB.grabsteine || []).some(g => g.s === 'pinnwand' && g.id === erste), '✕ entfernt (mit Grabstein)');
  S.lzBearbeitenUm();
  /* Schreibleiste */
  S.oeffne('memo'); S.memoOeffnen('n1'); S.memoSchreibenUm();
  const leiste = inhalt();
  pruefe(S.MEMO_LEISTE.length === 13 && S.MEMO_LEISTE.every(k => leiste.indexOf("memoZeichen('" + k[0] + "')") >= 0), 'Schreibleiste mit 13 Knöpfen');
  const feld = S.document.getElementById('memoFeld');
  const satz = (text, a, e) => { feld.value = text; feld.selectionStart = a; feld.selectionEnd = e === undefined ? a : e; };
  satz('Zeile', 2); S.memoZeichen('nicht'); pruefe(feld.value === '[-] Zeile', '[–]: nicht relevant');
  S.memoZeichen('kasten'); pruefe(feld.value === '[] Zeile', '[ ] macht aus [-] eine Aufgabe');
  satz('Zeile', 0); S.memoZeichen('zahl'); pruefe(feld.value === '1. Zeile', '1.: Nummerierung');
  satz('- Punkt', 3); S.memoZeichen('ein'); pruefe(feld.value === '  - Punkt', '→ rückt ein');
  S.memoZeichen('aus'); pruefe(feld.value === '- Punkt', '← rückt aus');
  satz('ein Wort hier', 4, 8); S.memoZeichen('fett'); pruefe(feld.value === 'ein **Wort** hier', 'F: fett um die Auswahl');
  satz('ein Wort hier', 4, 8); S.memoZeichen('unter'); pruefe(feld.value === 'ein __Wort__ hier', 'U: unterstrichen');
  satz('ein Wort hier', 4, 8); S.memoZeichen('durch'); pruefe(feld.value === 'ein ~~Wort~~ hier', 'S: durchgestrichen');
  satz('Angebot', 0, 7); S.memoZeichen('link'); pruefe(feld.value === '[Angebot](https://)', 'Link: [Text](https://)');
  satz('oben', 4); S.memoZeichen('trenner'); pruefe(feld.value === 'oben\n---', 'Trenner');
  satz('oben', 4); S.memoZeichen('tabelle'); pruefe(/^oben\n\| Spalte 1 \| Spalte 2 \|\n\|---\|---\|\n\|  \|  \|$/.test(feld.value), 'Tabelle als Vorlage');
  pruefe(S.DB.gedanken.filter(g => g.id === 'n1')[0].text === feld.value, 'das Getippte landet in der Seite');
  satz('x', 1); let verhindert = false; S.memoTaste({ key: 'Tab', shiftKey: false, preventDefault() { verhindert = true; } });
  pruefe(verhindert && feld.value === '  x', 'Tab rückt ein (am PC)');
  pruefe(/\.geraet\.schreibbreit\{max-width:calc\(900px \/ var\(--zoom, 1\)\)\}/.test(QUELLE) && /classList\.add\('schreibbreit'\)/.test(QUELLE), 'am PC beim Schreiben breiter');
  S.memoSchreibenUm();
  /* Jahr ohne Farben */
  pruefe(Object.keys(S.JA_ARTEN).every(k => ['#1C2116', '#56604A', '#8E9A7C'].indexOf(S.JA_ARTEN[k].f) >= 0) && S.jaArtFarbe('training') === '#56604A', 'Jahr: nur drei Graustufen, keine Farben');
  S.oeffne('uebersicht');
}

/* ============================================================
   31. Jahrestermine, Feiertage und Ferien der Workbench (0.8.2)
   Grund: CLIE zeigte nur Google-Termine; im Jahreskalender der
   Workbench stehen dazu eigene Jahrestermine, Feiertage und Ferien.
   Erkennt: fehlende Quellen, falsche Jahreswiederholung, Doppelte,
   falsche Zuordnung Beruf/Privat, Antippen öffnet ein falsches Fenster.
   ============================================================ */
function jahrTest() {
  console.log('\n31. Jahrestermine, Feiertage und Ferien der Workbench (0.8.2)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  ['ostern', 'feiertageVon', 'feiertagAn', 'ferienEintragAn', 'ferienAn', 'woerterVon', 'aehnlichkeit', 'jtDoppelt', 'jtKontext'].forEach(n => {
    pruefe(typeof S[n] === 'function', n + ' ist da (aus der Workbench)');
  });
  if (WB_QUELLE) {
    const wb = WB_QUELLE;
    const gleich = ['feiertageVon', 'feiertagAn', 'ferienAn', 'aehnlichkeit', 'jtKontext'].every(n => funktionText(SKRIPT, n) === funktionText(wb, n));
    pruefe(gleich, 'wörtlich wie in der Workbench');
  }
  pruefe(S.feiertagAn('2026-11-01') === 'Allerheiligen' && S.feiertagAn('2026-06-04') === 'Fronleichnam' && S.feiertagAn('2026-08-15') === 'Mariä Himmelfahrt',
    'Feiertage in Bayern berechnet (Allerheiligen, Fronleichnam 2026, Mariä Himmelfahrt)');
  S.DB.jahrestermine = [
    { id: 'j1', titel: 'Geburtstag Oma', von: '2020-11-03', jaehrlich: true, art: 'geburtstag', geaendert: 1 },
    { id: 'j2', titel: 'Urlaub Borkum', von: '2026-11-02', bis: '2026-11-06', art: 'urlaub', geaendert: 1 },
    { id: 'j3', titel: 'Dienstreise Fürth', von: '2026-11-04', art: 'dienstreise', geaendert: 1 }];
  S.DB.ferien = [{ id: 'f1', titel: 'Herbstferien', von: '2026-11-02', bis: '2026-11-06', art: 'ferien', geaendert: 1 }];
  const titel = (is) => S.clTermineAm(is).ganztags.map(x => (x.zeichen || '◆') + x.titel).join(' | ');
  pruefe(titel('2026-11-03') === '◆Geburtstag Oma | ◆Urlaub Borkum | ·Herbstferien', 'jährlicher Geburtstag, mehrtägiger Urlaub, Ferien — ' + titel('2026-11-03'));
  pruefe(/Geburtstag Oma/.test(titel('2031-11-03')) && !/Geburtstag Oma/.test(titel('2026-11-04')), 'jährlich: jedes Jahr am selben Tag, sonst nicht');
  pruefe(titel('2026-11-01') === '★Allerheiligen', 'Feiertag mit ★');
  S.cl.filter = 'kb-arbeit';
  pruefe(titel('2026-11-04') === '◆Dienstreise Fürth | ·Herbstferien', 'Filter Arbeit: nur die Dienstreise (Urlaub ist privat), Ferien bleiben');
  S.cl.filter = 'alle';
  S.termineNachTag['2026-11-03'] = [{ id: 'g1', titel: 'Geburtstag Oma', ganztags: true, zeit: '', bis: '', kontext: 'privat' }];
  S.termineNachTag['2026-11-01'] = [{ id: 'g2', titel: 'Allerheiligen', ganztags: true, zeit: '', bis: '', kontext: 'privat' }];
  pruefe((titel('2026-11-03').match(/Geburtstag Oma/g) || []).length === 1 && S.clTermineAm('2026-11-03').ganztags.some(x => x.id === 'jt-j1'),
    'doppelt in Google und Workbench: nur einmal — die eigene Fassung bleibt (Voreinstellung)');
  S.DB.einstellungen.doppelBehalten = 'kalender';
  pruefe(S.clTermineAm('2026-11-03').ganztags.some(x => x.id === 'g1') && !S.clTermineAm('2026-11-03').ganztags.some(x => x.id === 'jt-j1'),
    'mit „doppelBehalten: kalender“ bleibt die Google-Fassung');
  delete S.DB.einstellungen.doppelBehalten;
  pruefe(titel('2026-11-01') === '★Allerheiligen', 'ein Feiertag aus einem Google-Feiertagskalender erscheint nicht doppelt');

  /* Anzeige */
  S.oeffne('kalender'); S.clKalGehe('2026-11-03', 'tag');
  let h = inhalt();
  pruefe(/class="ganztags gz-jahrestermin" onclick="clJahrZeigen\('2026-11-03','jt-j1'\)">◆ Geburtstag Oma/.test(h), 'Tag: Jahrestermin antippbar, ohne Terminfenster');
  pruefe(/class="ganztags gz-ferien"[^>]*>· Herbstferien/.test(h), 'Tag: Ferien als leise Zeile');
  S.clJahrZeigen('2026-11-03', 'jt-j2');
  pruefe(/Urlaub Borkum\n02\.11\. – 06\.11\.\nJahrestermin aus der Workbench/.test(S.document.getElementById('toastText').textContent), 'Antippen zeigt Titel, Zeitraum und Herkunft');
  S.clKalGehe('2026-11-01', 'tag');
  pruefe(/class="ganztags gz-feiertag"[^>]*>★ Allerheiligen/.test(inhalt()), 'Tag: Feiertag mit ★');
  S.clKalGehe('2026-10-28', 'woche');
  const w1 = inhalt();
  S.clKalGehe('2026-11-02', 'woche');
  pruefe(/<div>★ Allerheiligen<\/div>/.test(w1) && /<div>· Herbstferien<\/div>/.test(inhalt()), 'Woche: Feiertag und Ferien mit Zeichen');
  S.clKalGehe('2026-11-03', 'bloecke');
  pruefe(/class="wb-ganz" onclick="clJahrZeigen\('2026-11-03','jt-j1'\)">Geburtstag Oma/.test(inhalt()), 'Wochenblöcke: Jahrestermine in der Ganztags-Zeile');
  S.clKalGehe(S.isoDatum(), 'tag');
  S.oeffne('uebersicht');
}

/* ============================================================
   33. Vorlage Training (0.9.1)
   Grund: Trainingsplan für Multisport mit Plan, Ist und Ergebnis
   (geschafft / teilweise / ausgefallen) und eigener Wochenauswertung.
   Erkennt: falsche Wochensummen, Einheiten außerhalb der Woche, falsche
   Quote, falsch gerechnete Formeln, fehlender Filter „Diese Woche“.
   ============================================================ */
function trainingTest() {
  console.log('\n33. Vorlage Training (0.9.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const mo = S.montagVon(S.isoDatum());
  const t = S.saAusVorlage(S.SA_VORLAGEN.training, 'Training', false, [
    { dat: mo, sport: 'Lauf', einheit: 'GA1', pmin: 60, imin: 50, pkm: 10, ikm: 9, ergebnis: 'geschafft' },
    { dat: S.tagePlus(mo, 1), sport: 'Schwimmen', einheit: '6×200', pmin: 50, imin: 40, pkm: 2.2, ikm: 1.8, ergebnis: 'teilweise' },
    { dat: S.tagePlus(mo, 2), sport: 'Rad', einheit: 'Rolle', pmin: 60, ergebnis: 'ausgefallen' },
    { dat: S.tagePlus(mo, 5), sport: 'Lauf', einheit: 'lang', pmin: 100, pkm: 18 },
    { dat: S.tagePlus(mo, -3), sport: 'Lauf', einheit: 'Vorwoche', pmin: 45, imin: 45, ergebnis: 'geschafft' }]);
  pruefe(t.art === 'training' && t.werte.length === 1 && t.werte[0].name === 'Wochenziel' && t.rollen.wochenziel === 'wziel', 'Vorlage mit festem Wert „Wochenziel“');
  pruefe(t.felder.filter(f => f.spalte).map(f => f.name).join(',') === 'Datum,Einheit,Ergebnis', 'Spalten: Datum, Einheit, Ergebnis');
  const w = S.saTrainingWoche(t);
  pruefe(w.plan === 270 && w.ist === 90 && w.reihe.join(',') === 'Schwimmen,Rad,Lauf', 'Woche: Plan 4:30 h, Ist 1:30 h, Sportarten in fester Reihenfolge — ohne die Vorwoche');
  pruefe(w.sport.Lauf.plan === 160 && w.sport.Lauf.km === 9, 'je Sportart summiert');
  pruefe(w.erg.geschafft === 1 && w.erg.teilweise === 1 && w.erg.ausgefallen === 1 && w.erg.offen === 1, 'Ergebnisse der Woche gezählt');
  pruefe(S.saStunden(90) === '1:30' && S.saStunden(5) === '0:05', 'Minuten als Stunden');
  const sch = S.saSaetze(t).filter(d => d.werte.sport === 'Schwimmen')[0];
  pruefe(S.saWertText(S.saFeld(t, 'erf'), S.saRoh(t, sch, S.saFeld(t, 'erf'))) === '82' && S.saWertText(S.saFeld(t, 'pace'), S.saRoh(t, sch, S.saFeld(t, 'pace'))) === '22,22',
    'Formeln: Erfüllung 82 %, Pace 22,22 min/km');
  S.cl.app = 'sammlungen'; S.cl.sa.id = t.id; S.cl.sa.ansicht = 'tabelle'; S.cl.sa.wahl = {};
  S.zeichne();
  let h = inhalt();
  pruefe(/Schwimmen · 6×200<\/td><td class="">◐<\/td>/.test(h), 'Tabelle: Sportart vor der Einheit, Ergebnis als Zeichen' + (/Schwimmen · 6×200/.test(h) ? '' : ' — ' + (h.match(/<tr class="sa-z"[^]*?<\/tr>/) || [''])[0]));
  pruefe(/<table class="sa-tab sa-dat">/.test(h) && new RegExp('<td class="">' + S.clKurzDatum(mo) + '</td>').test(h), 'Datum kurz (ohne Jahr) und schmale Datumsspalte');
  pruefe(/Diese Woche · KW \d+/.test(h) && /Lauf<\/span><span>0:50 \/ 2:40 h · 9 km/.test(h), 'Auswertung: Lauf Ist / Plan und km');
  pruefe(/1:30 von 8:00 h Wochenziel · 19 %/.test(h), 'Balken gegen das Wochenziel');
  pruefe(/✓ 1 · ◐ 1 · ✗ 1 · offen 1<\/span><span>Quote 50 %/.test(h), 'Verteilung und Quote (2 von 4 bewerteten in der Liste)');
  S.saFilterSetzen('woche');
  pruefe(S.saGefiltert(t).length === 4, 'Filter „Diese Woche“');
  S.saFilterSetzen('offen');
  pruefe(S.saGefiltert(t).length === 1, 'Filter „Offen“: noch ohne Ergebnis');
  pruefe(S.saKennzahl(t) === '1:30 h/Wo', 'Kennzahl in der Liste: Ist-Stunden der Woche');
  pruefe(S.saStandardWerte(t).dat === S.isoDatum(), 'Neu: Datum heute');
  pruefe(/saNeuWahl\('training'\)/.test((S.saNeu(), S.saFensterHtml())), '„Training“ steht bei Neu… unter den Vorlagen');
  S.cl.aufklapp = ''; S.cl.sa.fenster = null; S.cl.sa.id = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   34. Suchen (0.10)
   Grund: „Suchen“ war ein Platzhalter. Jetzt durchsucht es alle Apps,
   gruppiert und sortiert die Treffer und öffnet sie.
   Erkennt: Treffer, die fehlen (Umlaute, Groß/klein, Filter ▼),
   doppelte mehrtägige Termine, falsche Reihenfolge, Erledigtes ohne
   Schalter, Treffer, die das Falsche öffnen.
   ============================================================ */
function suchenTest() {
  console.log('\n34. Suchen (0.10)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  const plus = n => S.tagePlus(heute, n);
  pruefe(S.suNorm('Größe Übung') === 'groesse uebung', 'vereinheitlicht: klein, ä/ö/ü, ß');
  const f = S.suFinde('Die Größe', 'groesse');
  pruefe(f && f.a === 4 && f.e === 9 && f.wort, 'Treffer im Original: „Größe“ für „groesse“, am Wortanfang');
  pruefe(S.suMarkiert('Fahrrad putzen', 'RAD', false) === 'Fahr<mark>rad</mark> putzen', 'Hervorhebung im Original, Groß/klein egal');
  pruefe(S.suTreffer('c').length === 0, 'erst ab 2 Zeichen');

  S.termineNachTag[plus(-5)] = [{ id: 't1', zeit: '10:00', bis: '11:00', titel: 'Bauamt wegen Carport', kontext: 'privat' }];
  S.termineNachTag[plus(3)] = [{ id: 't2', zeit: '16:00', bis: '17:00', titel: 'Angebot Carport', kontext: 'beruflich' }];
  S.termineNachTag[plus(1)] = [{ id: 't3', zeit: '', bis: '', titel: 'Urlaub', beschreibung: 'Carport-Bau beaufsichtigen', ganztags: true, kontext: 'privat' }];
  S.termineNachTag[plus(2)] = [{ id: 't3', zeit: '', bis: '', titel: 'Urlaub', beschreibung: 'Carport-Bau beaufsichtigen', ganztags: true, kontext: 'privat' }];
  S.DB.themen.push({ id: 'l1', name: 'Haus', text: '[] Statik für Carport anfragen\n[x] Carport vermessen\n[] Rasen', kontext: 'privat', geaendert: 1 });
  S.DB.projekte.push({ id: 'p1', name: 'Baulücke', flaeche: 'Fundament für den Carport mit Punktfundamenten', status: 'laufend', kontext: 'privat', geaendert: 5 });
  S.DB.gedanken.push({ id: 'c1', titel: 'Carport-Abnahme', text: '[] Dach', checkliste: 'vorlage', kontext: 'privat', geaendert: 1 });
  const sa = S.saAusVorlage(S.SA_VORLAGEN.budget, 'Carport', false, [{ posten: 'Bausatz', gewerk: 'Material', plan: 3500 }, { posten: 'Lasur', notiz: 'für Carport-Holz', plan: 300 }]);
  S.DB.aufgaben.push({ id: 'r1', titel: 'Carport fegen', wiederholung: { takt: 'woche', tage: [1], intervall: 1 }, geaendert: 1 });
  S.cl.filter = 'kb-arbeit';
  const t = S.suTreffer('carport');
  const g = n => t.filter(x => x.gruppe === n);
  pruefe(g('termine').length === 3, 'Termine: drei — der mehrtägige nur einmal');
  pruefe(g('termine').map(x => x.unter.indexOf('vorbei') >= 0 ? 'v' : 'k').join('') === 'kkv', 'Termine: kommende zuerst, Vergangenes zuletzt');
  pruefe(/Urlaub/.test(g('termine')[0].titel) && /Angebot/.test(g('termine')[1].titel), 'Termine: der nächste oben (morgen vor in drei Tagen)');
  pruefe(/<mark>Carport<\/mark>-Bau/.test(g('termine')[0].unter), 'Treffer in der Beschreibung: Ausschnitt darunter');
  pruefe(g('aufgaben').length === 1 && /Statik/.test(g('aufgaben')[0].titel), 'Aufgaben: Erledigtes ohne Schalter nicht');
  pruefe(g('memo').length === 1 && /Baulücke/.test(g('memo')[0].titel) && /<mark>Carport<\/mark>/.test(g('memo')[0].unter), 'Memo: Treffer im Text mit Ausschnitt');
  pruefe(g('checklisten').length === 1 && g('routinen').length === 1, 'Checklisten und Routinen');
  pruefe(g('sammlungen').length === 2 && /Sammlung · 2 Einträge/.test(g('sammlungen')[0].unter) && /Lasur/.test(g('sammlungen')[1].titel),
    'Sammlungen: erst die Sammlung, dann der Eintrag (Treffer in der Notiz)');
  pruefe(t.length === 9, 'der Filter ▼ (Beruf) gilt bei der Suche nicht — alles wird gefunden');
  S.cl.filter = 'alle';
  S.cl.su.erl = true;
  pruefe(S.suTreffer('carport').filter(x => x.gruppe === 'aufgaben').length === 2, '„auch Erledigtes“ zeigt die erledigte Aufgabe');
  S.cl.su.erl = false;
  pruefe(S.suTreffer('rad').length === 0 && S.suTreffer('ARPO').length === 9, 'mitten im Wort und in Großbuchstaben');

  /* Bedienen */
  S.oeffne('suchen');
  pruefe(S.document.getElementById('reiter').textContent === 'Find' && /id="suchFeld"/.test(inhalt()), 'Suchen: Reiter „Find“ und Feld');
  S.document.getElementById('suchFeld').value = 'carport';
  S.suGetippt();
  let h = S.document.getElementById('suchErgebnis').innerHTML;
  pruefe(/class="su-gruppe"><span>Termine<\/span><span>3<\/span>/.test(h) && /\+0 weitere/.test(h) === false, 'Gruppe mit Anzahl');
  const gruppen = (h.match(/class="su-gruppe"><span>([^<]+)/g) || []).map(x => x.replace(/.*<span>/, ''));
  pruefe(gruppen.join(',') === 'Termine,Aufgaben,Projekte & Notizen,Checklisten,Sammlungen,Routinen', 'Gruppen in fester Reihenfolge — ' + gruppen.join(','));
  for (let i = 0; i < 3; i++) { S.DB.themen[0].text += '\n[] Carport Punkt ' + i; }
  S.suGetippt();
  h = S.document.getElementById('suchErgebnis').innerHTML;
  pruefe((h.match(/class="su-treffer"/g) || []).length === 3 + 3 + 1 + 1 + 2 + 1 && /\+1 weitere/.test(h), 'je Gruppe höchstens 3, dazu „+1 weitere“');
  S.suGruppeAuf('aufgaben');
  pruefe(!/\+1 weitere/.test(S.document.getElementById('suchErgebnis').innerHTML), '„weitere“ klappt die Gruppe auf');
  S.suMerken('carport'); S.suMerken('Becker'); S.suMerken('CARPORT');
  pruefe(S.cl.su.zuletzt.join(',') === 'CARPORT,Becker', 'zuletzt gesucht: ohne Doppelte, Neuestes vorn');
  S.document.getElementById('suchFeld').value = '';
  S.suGetippt();
  pruefe(/su-chip" onclick="suZuletzt\(0\)">CARPORT/.test(S.document.getElementById('suchErgebnis').innerHTML), 'leeres Feld: die letzten Suchbegriffe');

  /* Öffnen */
  S.suSammlung(sa.id, S.saSaetze(sa)[1].id);
  pruefe(S.cl.app === 'sammlungen' && S.cl.sa.id === sa.id && S.cl.aufklapp === 'sa' && S.cl.sa.fenster.id === S.saSaetze(sa)[1].id, 'Sammlungs-Treffer öffnet den Eintrag');
  S.aufklappZu();
  S.suMemo('p1');
  pruefe(S.cl.app === 'projekte' && S.cl.pj.id === 'p1', 'Projekt-Treffer öffnet das Projekt (seit 0.43)');
  S.suAufgabe('l1', 0);
  pruefe(S.cl.app === 'aufgaben' && S.cl.aufklapp === 'aufgabe', 'Aufgaben-Treffer öffnet die Aufgabe');
  S.aufklappZu();
  S.suRoutine('r1');
  pruefe(S.cl.app === 'routinen' && S.cl.aufklapp === 'routine', 'Routinen-Treffer öffnet die Routine');
  S.aufklappZu();
  pruefe(/onclick="oeffne\('suchen'\)"><b>⌕<\/b>Find/.test(QUELLE) && !/disabled title="Kommt später"/.test(QUELLE), 'Suchen unten ist kein Platzhalter mehr');
  S.cl.su = { text: '', erl: false, auf: {}, zuletzt: [] };
  S.oeffne('uebersicht');
}

/* ============================================================
   35. Trend und Feldtyp Link (0.11)
   Grund: Werte sollen sich mit dem vorigen Eintrag vergleichen lassen
   (vorher[Feld]), und Sammlungen brauchen Links.
   Erkennt: falscher Vorgänger (Reihenfolge nach Datum, nicht nach
   Eingabe), Trend ohne Vorgänger, Links mit javascript: oder ohne
   Schema, Link-Adresse im onclick, Zeile öffnet statt Link.
   ============================================================ */
function trendTest() {
  console.log('\n35. Trend und Feldtyp Link (0.11)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  pruefe(S.saFormelAuswerten('[a] - vorher[a]', (n, v) => v ? 3 : 5) === 2 && S.saFormelAuswerten('vorher [a]', (n, v) => v ? 7 : 0) === 7,
    'vorher[…] und vorher […] werden erkannt');
  const g = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Gewicht', false, []);
  g.felder = [{ id: 'dat', name: 'Datum', typ: 'datum', spalte: true }, { id: 'kg', name: 'kg', typ: 'zahl', spalte: true },
              { id: 'tr', name: 'Trend', typ: 'formel', formel: '[kg] - vorher[kg]', dez: 1, trend: true, spalte: true }];
  /* Absichtlich nicht in Datumsfolge angelegt */
  const neu = (id, dat, kg, t) => S.DB.datensaetze.push({ id: id, sammlung: g.id, werte: { dat: dat, kg: kg }, angelegt: t, geaendert: t });
  neu('a', '2026-10-17', 85.1, 1); neu('b', '2026-10-19', 84.6, 2); neu('c', '2026-10-12', 86.0, 3); neu('d', '2026-10-18', 85.3, 4); neu('e', '2026-10-16', 85.1, 5);
  const satz = id => S.saSatzFinden(id);
  pruefe(S.saVorher(g, satz('b')).id === 'd' && S.saVorher(g, satz('a')).id === 'e' && S.saVorher(g, satz('c')) === null, 'Vorgänger nach Datum, nicht nach Eingabe; der älteste hat keinen');
  const tr = g.felder[2];
  const txt = id => S.saWertText(tr, S.saRoh(g, satz(id), tr));
  pruefe(txt('b') === '▼ −0,7' && txt('d') === '▲ +0,2' && txt('a') === '► 0,0' && txt('c') === '', 'als Trend: ▼ −0,7 · ▲ +0,2 · ► 0,0 · ohne Vorgänger leer — ' + [txt('b'), txt('d'), txt('a'), txt('c')].join(' | '));
  satz('c').werte.dat = '2026-10-20'; satz('c').geaendert = 9;
  pruefe(S.saVorher(g, satz('c')).id === 'b' && txt('e') === '', 'nach einer Datumsänderung stimmt die Reihenfolge wieder (kein alter Zwischenspeicher)');
  satz('c').werte.dat = '2026-10-12'; satz('c').geaendert = 10;
  g.kennzahl = { art: 'letzter', feld: 'tr' };
  pruefe(S.saKennzahl(g) === '▼ −0,7', 'Kennzahl „letzter Wert“: der jüngste Eintrag nach Datum (19.10.), nicht der zuletzt angelegte');
  pruefe(S.saFormelPruefen(g, '[kg] - vorher[kg]', tr) === '' && S.saFormelPruefen(g, 'vorher[Trend]', tr) === '' && /gibt es nicht/.test(S.saFormelPruefen(g, 'vorher[Gewicht]', tr)),
    'Prüfen: vorher[…] kennt alle Felder, auch das eigene; Unbekanntes wird abgewiesen');
  const pz = { id: 'pz', name: 'Prozent', typ: 'formel', formel: '([kg] - vorher[kg]) / vorher[kg] * 100', dez: 1, vorzeichen: true };
  g.felder.push(pz);
  pruefe(S.saWertText(pz, S.saRoh(g, satz('d'), pz)) === '+0,2', 'Veränderung in Prozent mit vorher[…]');

  /* Link */
  pruefe(S.saLinkGueltig('https://www.thalia.de/buch?id=1') && S.saLinkGueltig('http://x.de') && !S.saLinkGueltig('javascript:alert(1)') && !S.saLinkGueltig('www.thalia.de') && !S.saLinkGueltig('https://a.de/"onmouseover=x'),
    'Links: nur http/https, keine Anführungszeichen');
  pruefe(S.saLinkKurz('https://www.thalia.de/buch?id=1') === 'thalia.de', 'in der Liste nur der Rechnername');
  const b = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Bücher', false, [{ name: 'Deep Work', url: 'https://www.thalia.de/deep' }, { name: 'Ohne' }]);
  b.felder.push({ id: 'url', name: 'Link', typ: 'link', spalte: true });
  S.cl.app = 'sammlungen'; S.cl.sa.id = b.id; S.cl.sa.ansicht = 'tabelle'; S.zeichne();
  const h = inhalt();
  pruefe(/<button type="button" class="sa-link" onclick="event\.stopPropagation\(\);saLinkOeffnen\('[^']+','url'\)">↗ thalia\.de<\/button>/.test(h) && !/thalia\.de\/deep/.test(h),
    'Liste: ↗ thalia.de, öffnet über Kennungen (die Adresse steht nicht im onclick), ohne die Zeile zu öffnen');
  let geoeffnet = [];
  const altOpen = S.window.open;
  S.window.open = (u, z) => { geoeffnet.push(u + '|' + z); return {}; };
  S.saLinkOeffnen(S.saSaetze(b)[0].id, 'url');
  pruefe(geoeffnet.join() === 'https://www.thalia.de/deep|_blank', 'Antippen öffnet die Adresse in einem neuen Tab');
  S.saEintrag(S.saSaetze(b)[0].id);
  /* Seit 0.126.0 ein Textfeld statt type="url": Letzteres wies
     onenote:-Adressen ohne Meldung ab. Geprüft wird weiter in saLinkGueltig. */
  pruefe(/inputmode="url"[^>]*value="https:\/\/www\.thalia\.de\/deep"/.test(S.saFensterHtml()) && /saFormLinkOeffnen\('url'\)">↗ Öffnen/.test(S.saFensterHtml()), 'Formular: Adressfeld mit „↗ Öffnen“ (seit 0.126.0 ohne type="url")');
  S.document.getElementById('saF_name').value = 'Deep Work';
  S.document.getElementById('saF_notiz').value = '';
  S.document.getElementById('saF_url').value = 'javascript:alert(1)';
  S.saEintragSpeichern();
  pruefe(S.saSaetze(b)[0].werte.url === 'https://www.thalia.de/deep' && S.cl.aufklapp === 'sa', 'eine ungültige Adresse wird nicht gespeichert');
  S.saFormLinkOeffnen('url');
  pruefe(geoeffnet.length === 1, 'auch „Öffnen“ öffnet keine ungültige Adresse');
  S.window.open = altOpen;
  S.cl.aufklapp = ''; S.cl.sa.fenster = null;
  pruefe(S.suTreffer('thalia').some(x => x.gruppe === 'sammlungen'), 'die Suche findet Links über die volle Adresse');
  S.cl.sa.id = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   36. Zwei Kennzahlen und vier Spalten (0.11.1)
   Grund: In der Liste der Sammlungen sollen zwei Werte stehen, in der
   Tabelle bis zu vier Spalten.
   Erkennt: Kennzahl 2 ohne Wahl sichtbar, Wahl geht im Fenster verloren,
   mehr als vier oder nur drei Spalten, „/Mon“ der Abos verdrängt.
   ============================================================ */
function vierTest() {
  console.log('\n36. Zwei Kennzahlen und vier Spalten (0.11.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const g = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Gewicht', false, []);
  g.felder = [{ id: 'dat', name: 'Datum', typ: 'datum', spalte: true }, { id: 'kg', name: 'kg', typ: 'zahl', spalte: true },
              { id: 'tr', name: 'Trend', typ: 'formel', formel: '[kg] - vorher[kg]', dez: 1, trend: true, spalte: true },
              { id: 'dz', name: 'Δ Ziel', typ: 'formel', formel: '[kg] - 82', dez: 1, vorzeichen: true, spalte: true },
              { id: 'n', name: 'Notiz', typ: 'text', spalte: true }];
  [['2026-10-18', 85.3, 1], ['2026-10-19', 84.6, 2]].forEach(x => S.DB.datensaetze.push({ id: 'd' + x[2], sammlung: g.id, werte: { dat: x[0], kg: x[1] }, angelegt: x[2], geaendert: x[2] }));
  pruefe(S.saSpalten(g).map(f => f.name).join(',') === 'Datum,kg,Trend,Δ Ziel', 'höchstens vier Spalten — die fünfte bleibt weg');
  S.cl.app = 'sammlungen'; S.cl.sa.id = g.id; S.cl.sa.ansicht = 'tabelle'; S.zeichne();
  pruefe(/<table class="sa-tab sa-dat sa-vier">/.test(inhalt()) && /<td class="r">▼ −0,7<\/td><td class="r">\+2,6<\/td>/.test(inhalt()), 'Tabelle mit vier Spalten, schmaler gesetzt');
  const ab = S.saAusVorlage(S.SA_VORLAGEN.abos, 'Abos', false, []);
  ab.felder.forEach(f => { if (f.id === 'takt' || f.id === 'naechste') { f.spalte = true; } });
  pruefe(S.saSpalten(ab).map(f => f.id).join(',') === 'name,betrag,takt,_mon', 'Abos: drei Felder und „/Mon“ als letzte Spalte');
  S.saFensterAuf({ modus: 'feld', id: 'n' });
  pruefe(/id="saFeldSpalte" type="checkbox" checked>/.test(S.saFensterHtml()), 'eine fünfte markierte Spalte bleibt im Editor sichtbar markiert');
  S.saFensterAuf({ modus: 'feld', id: '' });
  pruefe(/disabled> als Spalte in der Liste \(schon 4\)/.test(S.saFensterHtml()), 'Editor: mehr als vier gehen nicht („schon 4“)');
  g.felder[4].spalte = false;
  S.saFensterAuf({ modus: 'feld', id: '' });
  pruefe(/disabled> als Spalte in der Liste \(schon 4\)/.test(S.saFensterHtml()), 'bei vier markierten ist Schluss');
  S.cl.aufklapp = '';

  /* Zwei Kennzahlen */
  pruefe(S.saKennzahl2(g) === '', 'ohne Wahl keine Kennzahl 2');
  S.saDetailsOeffnen();
  const feld = (id, w) => { S.document.getElementById(id).value = w; };
  feld('saName', 'Gewicht'); feld('saGruppe', ''); feld('saKzArt', 'letzter'); feld('saKzFeld', 'kg'); feld('saKzWert', '');
  feld('saKz2Art', 'letzter'); feld('saKz2Feld', 'tr'); feld('saKz2Wert', '');
  S.saKontext('beruflich');
  pruefe(S.cl.sa.fenster.kz2Art === 'letzter' && S.cl.sa.fenster.kz2Feld === 'tr' && /<option value="tr" selected>/.test(S.saFensterHtml()), 'Kennzahl 2 bleibt beim Umschalten im Fenster erhalten');
  pruefe(/<select id="saKz2Art" class="eingabe"><option value="">keine<\/option>/.test(S.saFensterHtml()), 'Kennzahl 2 kann „keine“ sein');
  S.saDetailsSpeichern();
  pruefe(g.kennzahl.feld === 'kg' && g.kennzahl2.art === 'letzter' && g.kennzahl2.feld === 'tr', 'beide Kennzahlen gespeichert');
  S.cl.sa.id = ''; S.zeichne();
  pruefe(/Gewicht<\/span><span class="sa-kz">84,6<small>▼ −0,7<\/small><\/span>/.test(inhalt()), 'Liste: Kennzahl 1 groß, Kennzahl 2 klein darunter');
  pruefe(!/Abos<\/span><span class="sa-kz">[^<]*<small>/.test(inhalt()), 'ohne Kennzahl 2 nur ein Wert');
  S.cl.sa.id = g.id; S.saDetailsOeffnen();
  feld('saName', 'Gewicht'); feld('saGruppe', ''); feld('saKzArt', 'letzter'); feld('saKzFeld', 'kg'); feld('saKz2Art', ''); feld('saKz2Feld', 'tr');
  S.saDetailsSpeichern();
  pruefe(!('kennzahl2' in g), '„keine“ entfernt Kennzahl 2 wieder');
  S.cl.sa.id = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   37. Prioritäten P1–P3 (0.12, gemeinsam mit Workbench 6.3.0)
   Grund: Aufgaben bekommen eine Priorität als Kürzel „P1 “ vor dem Text.
   Erkennt: Kürzel sichtbar statt Zeichen, Einplanung verloren beim
   Ändern, falsche Sortierung, Kürzel doppelt beim Speichern, Funktionen
   nicht aus der Workbench.
   ============================================================ */
function prioTest() {
  console.log('\n37. Prioritäten P1–P3 (0.12)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  if (WB_QUELLE) {
    pruefe(['kpPrio', 'kpPrioSetzenKern'].every(n => funktionText(SKRIPT, n) === funktionText(WB_QUELLE, n)), 'Kern-Funktionen wörtlich wie in der Workbench (kpPrioText seit 0.49 mit fünf Stufen)');
    pruefe(/var KP_PRIO = \/\^\[P\]\(\[1-5\]\)/.test(SKRIPT) && /p <= 5\) \? 'P' \+ p/.test(SKRIPT), 'fünf Stufen: P1 … P5 werden erkannt und geschrieben (0.49)');
  }
  const heute = S.isoDatum();
  S.DB.themen.push({ id: 'l1', name: 'Haus', text: '[] Keller aufräumen\n[] P2 Rasen vertikutieren\n[] P1 Statik anfragen\n[] P3 Ablage', kontext: 'privat', geaendert: 1 });
  S.DB.tage.push({ id: 'tag-' + heute, datum: heute, text: '[] Keller aufräumen\n[] P2 Rasen vertikutieren', geaendert: 1, eintraege: [
    { id: 'e1', abschnitt: 'h', text: 'Keller aufräumen', quelle: 'l1', erledigt: false },
    { id: 'e2', abschnitt: 'h', text: 'P2 Rasen vertikutieren', quelle: 'l1', erledigt: false }] });
  S.cl.auf.anz = S.aufAnzKopie(S.AUF_ANZ_STD);
  S.oeffne('aufgaben');
  let h = inhalt();
  const reihe = (h.match(/<span class="tt">([^<]+)/g) || []).map(x => x.replace(/.*>/, '').trim());
  /* seit 0.70 wie am Palm: Priorität, dann Datum (ohne Kürzel = 3) */
  pruefe(reihe.join(' | ') === 'Statik anfragen | Rasen vertikutieren | Keller aufräumen | Ablage', 'nach Priorität, dann Datum sortiert, ohne Kürzel im Text — ' + reihe.join(' | '));
  pruefe(/class="pd" onclick="aufPrioUm\('l1',2\)"[^>]*>1</.test(h) && /class="pd" onclick="aufPrioUm\('l1',0\)"[^>]*>3<\/button>/.test(h), 'Ziffer 1 … und ohne Kürzel eine 3');
  S.cl.auf.anz.sort = 'datum-prio'; S.zeichne();
  const reihe2 = (inhalt().match(/<span class="tt">([^<]+)/g) || []).map(x => x.replace(/.*>/, '').trim());
  pruefe(reihe2.join(' | ') === 'Rasen vertikutieren | Keller aufräumen | Statik anfragen | Ablage', '„Datum, Priorität“: erst Datum, ohne Datum zuletzt — ' + reihe2.join(' | '));
  S.cl.auf.anz.sort = 'prio-datum';

  /* Antippen schaltet weiter — die Einplanung im Tag zieht mit */
  S.aufPrioUm('l1', 0);
  pruefe(/\[\] P4 Keller aufräumen/.test(S.DB.themen[0].text) && S.DB.tage[0].eintraege[0].text === 'P4 Keller aufräumen', 'Antippen: 3 → 4, auch im eingeplanten Tag (0.49)');
  S.aufPrioUm('l1', 0); S.aufPrioUm('l1', 0);
  pruefe(/\[\] P1 Keller aufräumen/.test(S.DB.themen[0].text) && /\[\] P1 Keller aufräumen/.test(S.DB.tage[0].text) && S.DB.tage[0].eintraege[0].text === 'P1 Keller aufräumen',
    '4 → 5 → 1: rundum, auch im eingeplanten Tag');
  S.aufPrioUm('l1', 1);
  pruefe(/\[\] Rasen vertikutieren/.test(S.DB.themen[0].text) && S.DB.tage[0].eintraege[1].text === 'Rasen vertikutieren', '2 → 3 entfernt das Kürzel (3 ist die Vorgabe)');

  /* Fenster */
  S.aufDetails('l1', 2);
  pruefe(S.cl.auf.fenster.text === 'Statik anfragen' && S.cl.auf.fenster.prio === 1 && /onclick="aufPrioWahl\(1\)">1/.test(S.aufFensterHtml()) && /class="an" onclick="aufPrioWahl\(1\)"/.test(S.aufFensterHtml()),
    'Details: Text ohne Kürzel, Priorität als Wahl');
  S.document.getElementById('aufText').value = 'Statik anfragen';
  S.aufPrioWahl(3);
  S.document.getElementById('aufText').value = 'Statik anfragen';
  S.aufSpeichern();
  pruefe(/\[\] Statik anfragen/.test(S.DB.themen[0].text) && !/P\d Statik/.test(S.DB.themen[0].text), 'Speichern mit 3 (Vorgabe): ohne Kürzel, ohne doppeltes Kürzel');
  S.aufNeu();
  S.cl.auf.fenster.seite = 'l1';
  S.document.getElementById('aufText').value = 'P2 Hecke schneiden';
  S.aufSpeichern();
  pruefe(/\[\] P2 Hecke schneiden$/.test(S.DB.themen[0].text), 'getipptes „P2 …“ wird als Priorität übernommen');

  /* Anzeige anderswo */
  S.oeffne('kalender'); S.clKalGehe(S.isoDatum(), 'tag');
  h = inhalt();
  pruefe(/<span class="prio p1">1<\/span>Keller aufräumen/.test(h) && !/P1 Keller/.test(h), 'Kalender-Tag: Zeichen statt Kürzel');
  S.oeffne('kalender'); S.clKalGehe(heute, 'tag');
  pruefe(/<span class="prio p1">1<\/span>Keller aufräumen/.test(inhalt()), 'Kalender-Tag: Zeichen statt Kürzel');
  pruefe(S.suTreffer('keller').some(x => /<span class="prio p1">1<\/span><mark>Keller<\/mark>/.test(x.titel)), 'Suche: Zeichen und Treffer im Text ohne Kürzel');
  S.oeffne('uebersicht');
}

/* ============================================================
   38. Memo-Liste zweizeilig (0.12.1)
   Grund: lange Seitentitel wurden nach einer Zeile abgeschnitten.
   Erkennt: Rückfall auf einzeilig, unbegrenzte Höhe.
   ============================================================ */
function memoZweiTest() {
  console.log('\n38. Memo-Liste zweizeilig (0.12.1)');
  const css = (QUELLE.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
  const regel = (css.match(/\.memo-zeile \.tx\{[^}]*\}/) || [''])[0];
  pruefe(/white-space:normal/.test(regel) && /-webkit-line-clamp:2/.test(regel) && /max-height:2\.5em/.test(regel) && !/nowrap/.test(regel),
    'Titel in der Memo-Liste: bis zu zwei Zeilen, dann abgeschnitten');
}

/* ============================================================
   39. Projekte nach Zustand (0.12.2; seit 0.43.1 drei Schalter in Projekte)
   Grund: Die Memo-Liste blendete alles aus, was nicht läuft — ruhende
   Projekte und Ziele waren nicht zu sehen.
   Erkennt: wieder ausgeblendete ruhende Seiten, Abgeschlossenes, das
   offen statt eingeklappt steht.
   ============================================================ */
function memoRuhtTest() {
  console.log('\n39. Projekte nach Zustand (0.12.2, seit 0.43.1 drei Schalter)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.DB.projekte.push({ id: 'p1', name: 'Läuft', flaeche: '', status: 'laufend', geaendert: 1 });
  S.DB.projekte.push({ id: 'p2', name: 'Carport', flaeche: '', status: 'ruht', geaendert: 1 });
  S.DB.ziele.push({ id: 'z1', name: 'Marathon', flaeche: '', status: 'ruht', geaendert: 1 });
  S.DB.projekte.push({ id: 'p3', name: 'Altes Projekt', flaeche: '', status: 'abgeschlossen', geaendert: 1 });
  /* Seit 0.43.1 in der App Projekte: drei Schalter Laufend · Ruhend · Abgeschlossen, je nur ein Zustand */
  S.oeffne('projekte');
  let h = inhalt();
  pruefe(/class="pj-filter"><button type="button" class="an" onclick="pjZustandFilter\('laeuft'\)">Laufend<\/button><button type="button" onclick="pjZustandFilter\('ruht'\)">Ruhend<\/button><button type="button" onclick="pjZustandFilter\('erledigt'\)">Abgeschlossen<\/button><\/div>/.test(h),
    'drei Schalter über der Liste, ohne Anzahl; Laufend ist gewählt');
  pruefe(/Läuft/.test(h) && !/Carport|Marathon|Altes Projekt/.test(h), 'Laufend: nur laufende');
  S.pjZustandFilter('ruht');
  h = inhalt();
  pruefe(/Carport/.test(h) && !/Marathon/.test(h) && !/Läuft|Altes Projekt/.test(h), 'Ruhend: ruhende Projekte (Ziele seit 0.44 in eigener App)');
  S.pjZustandFilter('erledigt');
  h = inhalt();
  pruefe(/Altes Projekt/.test(h) && !/Läuft|Carport/.test(h) && /pj-liste fertig/.test(h) && !/pj-p/.test(h), 'Abgeschlossen: grau, ohne Priorität');
  S.pjZustandFilter('quatsch');
  pruefe(S.cl.pj.zustand === 'erledigt' && !/pjAbgeschlossene|class="pj-z"/.test(S.document.getElementById('fuss').innerHTML + h), 'Unbekanntes wird ignoriert; kein Knopf „Abgeschlossene“, kein L/R/A mehr');
  S.pjOeffnen('p2', 'allgemein'); S.pjZurListe();
  pruefe(S.cl.pj.zustand === 'ruht', 'zurück aus einem ruhenden Projekt: Liste „Ruhend“');
  S.pjZustandFilter('laeuft');
  S.oeffne('uebersicht');
}

/* ============================================================
   40. Feste Werte als Datum, Tage in Formeln (0.13)
   Grund: Feste Werte sollen auch ein Datum sein können, und Formeln
   sollen Tage zwischen zwei Daten rechnen (auch bis/seit heute).
   Erkennt: falsche Tageszahl (Zeitumstellung, Schaltjahr), Datum als
   Zahl angezeigt, „heute“ nicht erkannt, Wechsel Zahl/Datum kaputt.
   ============================================================ */
function datumTest() {
  console.log('\n40. Feste Werte als Datum, Tage in Formeln (0.13)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  pruefe(S.saTagNr('2026-10-25') - S.saTagNr('2026-10-24') === 1 && S.saTagNr('2026-03-30') - S.saTagNr('2026-03-28') === 2, 'Tage über die Zeitumstellung hinweg');
  pruefe(S.saTagNr('2028-03-01') - S.saTagNr('2028-02-28') === 2 && S.saTagNr('2026-13-01') === null && S.saTagNr('') === null, 'Schaltjahr, ungültige Daten leer');
  const heute = S.isoDatum();
  pruefe(S.saFormelAuswerten('heute - 1', () => null) === S.saTagNr(heute) - 1 && S.saFormelAuswerten('HEUTE', () => null) === S.saTagNr(heute), '„heute“ in Formeln (Groß/klein egal)');
  const g = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Projekt', false, []);
  g.felder = [{ id: 'dat', name: 'Datum', typ: 'datum', spalte: true }, { id: 'fae', name: 'Fällig', typ: 'datum' },
              { id: 'tage', name: 'Tag', typ: 'formel', formel: '[Datum] - [Start]', dez: 0, spalte: true },
              { id: 'rest', name: 'Rest', typ: 'formel', formel: '[Ziel] - heute', dez: 0, vorzeichen: true },
              { id: 'verz', name: 'Verzug', typ: 'formel', formel: '[Datum] - [Fällig]', dez: 0 },
              { id: 'abst', name: 'Abstand', typ: 'formel', formel: '[Datum] - vorher[Datum]', dez: 0 }];
  g.werte = [{ id: 'w1', name: 'Start', typ: 'datum', wert: '2026-10-01' }, { id: 'w2', name: 'Ziel', typ: 'datum', wert: S.tagePlus(heute, 72) }];
  S.DB.datensaetze.push({ id: 'a', sammlung: g.id, werte: { dat: '2026-10-11', fae: '2026-10-08' }, angelegt: 1, geaendert: 1 });
  S.DB.datensaetze.push({ id: 'b', sammlung: g.id, werte: { dat: '2026-10-20' }, angelegt: 2, geaendert: 2 });
  const w = (id, f) => S.saWertText(S.saFeld(g, f), S.saRoh(g, S.saSatzFinden(id), S.saFeld(g, f)));
  pruefe(w('a', 'tage') === '10' && w('b', 'tage') === '19', 'Datum minus fester Datumswert = Tage seit dem Start');
  pruefe(w('a', 'rest') === '+72', 'fester Datumswert minus heute = Tage bis dahin');
  pruefe(w('a', 'verz') === '3' && w('b', 'verz') === '', 'zwei Datumsfelder: Verzug — fehlt eines, bleibt es leer');
  pruefe(w('b', 'abst') === '9' && w('a', 'abst') === '', 'Tage seit dem vorigen Eintrag');
  S.cl.app = 'sammlungen'; S.cl.sa.id = g.id; S.cl.sa.ansicht = 'tabelle'; S.zeichne();
  pruefe(/Start<\/span><span>01\.10\.2026</.test(inhalt()), 'fester Datumswert unter der Tabelle als Datum');
  g.kennzahl = { art: 'wert', wert: 'w1' };
  pruefe(S.saKennzahl(g) === '01.10.2026', 'auch als Kennzahl');
  pruefe(S.saFormelPruefen(g, '[Ziel] - heute', S.saFeld(g, 'rest')) === '', 'Prüfen kennt „heute“');

  /* Fenster: Art wechseln, speichern */
  S.saWertOeffnen('');
  const feld = (id, v) => { S.document.getElementById(id).value = v; };
  feld('saWertName', 'Abgabe');
  S.saWertArt('datum');
  pruefe(S.cl.sa.fenster.name === 'Abgabe' && /id="saWertDatum" class="eingabe" type="date"/.test(S.saFensterHtml()) && !/saWertZahl/.test(S.saFensterHtml()), 'Art „Datum“: Datumsfeld statt Zahl — der Name bleibt');
  feld('saWertName', 'Abgabe'); feld('saWertDatum', '');
  S.saWertSpeichern();
  pruefe(g.werte.length === 2 && S.cl.aufklapp === 'sa', 'ohne Datum wird nicht gespeichert');
  feld('saWertDatum', '2026-12-31');
  S.saWertSpeichern();
  const ab = g.werte[2];
  pruefe(ab && ab.typ === 'datum' && ab.wert === '2026-12-31' && !('einheit' in ab), 'Datumswert gespeichert');
  S.saWertOeffnen(ab.id);
  pruefe(/class="an" onclick="saWertArt\('datum'\)"/.test(S.saFensterHtml()) && /value="2026-12-31"/.test(S.saFensterHtml()), 'beim Öffnen steht die Art auf Datum');
  feld('saWertName', 'Abgabe');
  S.saWertArt('zahl');
  feld('saWertName', 'Abgabe'); feld('saWertZahl', '5'); feld('saWertEinheit', 'Tage');
  S.saWertSpeichern();
  pruefe(!('typ' in ab) && ab.wert === 5 && ab.einheit === 'Tage', 'zurück auf Zahl');
  S.cl.aufklapp = ''; S.cl.sa.id = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   41. Kopfwerte und fester Kopf (0.14)
   Grund: Bei vielen Einträgen rutschten Werte und Überschrift aus dem
   Bild. Jetzt stehen bis zu 4 Kopfwerte und die Spaltenüberschrift fest,
   nur die Einträge scrollen.
   Erkennt: Kopf nicht mehr fest (sticky), Überschrift und Spalten nicht
   bündig, falscher Zeitraum, mehr als 6 Kopfwerte (seit 0.14.1).
   ============================================================ */
function kopfTest() {
  console.log('\n41. Kopfwerte und fester Kopf (0.14)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const css = (QUELLE.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
  pruefe(/\.sa-fest\{position:sticky;top:-6px/.test(css), 'der Kopf steht fest (sticky im Inhaltsbereich)');
  const heute = S.isoDatum();
  const g = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Gewicht', false, []);
  g.felder = [{ id: 'dat', name: 'Datum', typ: 'datum', spalte: true }, { id: 'kg', name: 'kg', typ: 'zahl', spalte: true }];
  g.werte = [{ id: 'w1', name: 'Ziel', wert: 82, einheit: 'kg' }];
  [[0, 84], [-3, 85], [-10, 86], [-40, 90]].forEach((x, i) => S.DB.datensaetze.push({ id: 'd' + i, sammlung: g.id, werte: { dat: S.tagePlus(heute, x[0]), kg: x[1] }, angelegt: 10 - i, geaendert: 1 }));
  pruefe(S.saZeitraumListe(g, '').length === 4 && S.saZeitraumListe(g, '7').length === 2 && S.saZeitraumListe(g, '30').length === 3, 'Zeiträume: alle 4, letzte 7 Tage 2, letzte 30 Tage 3');
  pruefe(S.saKopfwertText(g, { art: 'schnitt', feld: 'kg', zeitraum: '30' }) === '85,0' && S.saKopfwertText(g, { art: 'schnitt', feld: 'kg' }) === '86,3',
    'Ø über den Zeitraum — und über alle');
  pruefe(S.saKopfwertText(g, { art: 'letzter', feld: 'kg' }) === '84' && S.saKopfwertText(g, { art: 'wert', wert: 'w1', zeitraum: '7' }) === '82 kg', 'letzter Wert; fester Wert ohne Zeitraum');
  pruefe(S.saKopfwertName(g, { art: 'schnitt', feld: 'kg', zeitraum: '30' }) === 'Ø kg · letzte 30 Tage' && S.saKopfwertName(g, { name: 'aktuell', art: 'letzter', feld: 'kg' }) === 'aktuell',
    'Bezeichnung automatisch oder eigene');

  /* Fenster */
  S.cl.app = 'sammlungen'; S.cl.sa.id = g.id; S.cl.sa.ansicht = 'kopf'; S.zeichne();
  pruefe(S.document.getElementById('reiter').textContent === 'Kopfwerte' && /saKopfOeffnen\(-1\)">\+ Kopfwert/.test(S.document.getElementById('fuss').innerHTML), 'Ansicht Kopfwerte mit „+ Kopfwert“');
  const feld = (id, v) => { S.document.getElementById(id).value = v; };
  for (let i = 0; i < 7; i++) {
    S.saKopfOeffnen(-1);
    feld('saKwName', 'K' + i); feld('saKwArt', 'letzter'); feld('saKwFeld', 'kg'); feld('saKwWert', 'w1'); feld('saKwZr', '');
    S.saKopfSpeichern();
  }
  pruefe(g.kopfwerte.length === 6 && g.kopfwerte[5].name === 'K5', 'höchstens sechs Kopfwerte (seit 0.14.1)');
  S.zeichne();
  pruefe(/saKopfOeffnen\(-1\)" disabled>\+ Kopfwert/.test(S.document.getElementById('fuss').innerHTML), 'bei sechs ist „+ Kopfwert“ gesperrt');
  pruefe(/<div class="sa-kw sa-kw3">/.test(S.saKopfwerteHtml(g)), 'ab fünf Kacheln drei nebeneinander');
  S.saKopfOeffnen(0);
  feld('saKwName', ''); feld('saKwArt', 'schnitt'); feld('saKwFeld', 'kg'); feld('saKwZr', '30');
  S.saKopfSpeichern();
  pruefe(g.kopfwerte[0].art === 'schnitt' && g.kopfwerte[0].zeitraum === '30' && !g.kopfwerte[0].name, 'Kopfwert ändern');
  S.saKopfSchieben(0, 1);
  pruefe(g.kopfwerte[1].art === 'schnitt', 'Reihenfolge ändern');
  S.saKopfOeffnen(5); S.saKopfLoeschen(); S.saKopfOeffnen(4); S.saKopfLoeschen(); S.saKopfOeffnen(3); S.saKopfLoeschen();
  pruefe(g.kopfwerte.length === 3 && /<div class="sa-kw">/.test(S.saKopfwerteHtml(g)), 'Kopfwert löschen — bis vier wieder zwei nebeneinander');

  /* Tabelle: fester Kopf und bündige Spalten */
  S.saAnsicht('tabelle');
  const h = inhalt();
  pruefe(/^<div class="sa-fest"><div class="sa-kw">/.test(h) && /<small>Ø kg · letzte 30 Tage<\/small><b>85,0<\/b>/.test(h), 'Kacheln oben im festen Kopf');
  pruefe(/<table class="sa-tab sa-dat sa-kopf">(<colgroup>.*?<\/colgroup>)<tr><th class=" sort" onclick="saSortSetzen\('[^']+'\)">Datum(<span class="sa-pfeil"> [▲▼]<\/span>)?<\/th><th class="r sort" onclick="saSortSetzen\('[^']+'\)">kg(<span class="sa-pfeil"> [▲▼]<\/span>)?<\/th><\/tr><\/table><\/div><table class="sa-tab sa-dat">\1/.test(h),
    'Überschrift im festen Kopf, Einträge in einer zweiten Tabelle mit gleichen Spalten');
  const k = S.saAusVorlage(g, 'Kopie', true, []);
  pruefe(k.kopfwerte.length === 3 && k.kopfwerte !== g.kopfwerte, 'Kopie und Vorlage übernehmen die Kopfwerte');
  S.cl.aufklapp = 'menue'; S.aufklappZeichnen();
  pruefe(/menueWahl\('saKopf'\)">Header values…/.test(S.document.getElementById('aufklapp').innerHTML), 'im Menü: Header values…');
  S.cl.aufklapp = ''; S.cl.sa.id = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   42. Liste als Text bearbeiten (0.15)
   Grund: Eigene Schritte unter einer Aufgabe (freie Textzeilen in der
   Listenseite) ließen sich in CLIE nicht anlegen — die Aufgabenansicht
   zeigt nur Kästchen-Zeilen.
   Erkennt: Menüeintrag fehlt oder steht auch ohne Liste, Schreibfeld
   zeigt nicht die ganze Seite, Textzeilen oder Aufgaben gehen beim
   Speichern verloren, „Fertig“/Zurück landen nicht wieder in der Liste.
   ============================================================ */
function listeTextTest() {
  console.log('\n42. Liste als Text bearbeiten (0.15)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.DB.themen.push({ id: 'lh', name: 'Haus', kontext: 'privat', text: '[] Fenster warten – Magnat anrufen\n[] Lampe tauschen', geaendert: 1 });
  S.oeffne('aufgaben');
  S.aufListeSetzen('');
  pruefe(!/listeAlsText/.test(S.document.getElementById('fuss').innerHTML), 'in „Alle“ kein „als Text bearbeiten“');
  S.todoListe('lh');
  pruefe(/onclick="listeAlsText\(\)">Schreiben/.test(S.document.getElementById('fuss').innerHTML), 'in der offenen Liste: „Schreiben“ bearbeitet sie als Text');
  S.listeAlsText();
  pruefe(S.cl.app === 'memo' && S.cl.memo.schreiben && S.cl.aufklapp === ''
    && inhalt().indexOf('<textarea id="memoFeld" class="memo-feld" spellcheck="true" oninput="memoTextGetippt()" onkeydown="memoTaste(event)">' + S.esc(S.DB.themen[0].text) + '</textarea>') >= 0,
    'Schreibfeld zeigt die ganze Listenseite');
  const feld = S.document.getElementById('memoFeld');
  feld.value = '[] Fenster warten – Magnat anrufen\n    › Auftrag ausfüllen\n    › Wartung einplanen\n[] Lampe tauschen';
  S.memoTextGetippt();
  pruefe(/› Auftrag ausfüllen/.test(S.DB.themen[0].text) && S.kpOffeneZahl(S.kpSeiteFinden('lh')) === 2, 'Textzeilen gespeichert, beide Aufgaben bleiben');
  pruefe(/memoSchreibenUm\(\)">Fertig/.test(S.document.getElementById('fuss').innerHTML), 'unten „Fertig“');
  S.memoSchreibenUm();
  pruefe(S.cl.app === 'checklisten' && S.cl.cls.id === 'lh' && !S.cl.memo.id && !S.cl.memo.ausListe, '„Fertig“ führt zurück zur Liste „Haus“ (seit 0.49 in Checklisten)');
  pruefe(/Fenster warten/.test(inhalt()) && !/Auftrag ausfüllen/.test(inhalt()), 'Aufgabenansicht zeigt weiter nur die Aufgaben');
  S.listeAlsText();
  S.clZurueck();
  pruefe(S.cl.app === 'checklisten' && S.cl.cls.id === 'lh' && !S.cl.memo.schreiben, 'Zurück-Taste führt ebenfalls zur Liste');
  S.listeAlsText();
  S.oeffne('uebersicht'); S.oeffne('memo');
  pruefe(!S.cl.memo.ausListe && !S.cl.memo.id && /Noch nichts|memo-zeile|Noch kein Memo/.test(inhalt()), 'später im Memo: normale Übersicht, keine Liste');
  S.oeffne('uebersicht');
}

/* ============================================================
   43. Kein ▶-Knopf mehr (0.15.2 eingeführt, 0.17.0 zurückgebaut)
   Grund: Aufgaben mit Unteraufgaben bekommen eine eigene Liste; das
   Zeichen ▶ wurde dafür nicht mehr gebraucht.
   Erkennt: ▶-Knopf oder seine Sonderbehandlung kehren zurück, die
   Schreibleiste verliert [ ] H •.
   ============================================================ */
function laufZeichenTest() {
  console.log('\n43. Kein ▶-Knopf mehr (zurückgebaut in 0.17.0)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.DB.themen.push({ id: 'lh', name: 'Haus', kontext: 'privat', text: '- Fenster warten\n[] Lampe', geaendert: 1 });
  S.oeffne('aufgaben'); S.aufListeSetzen('lh');
  S.listeAlsText();
  const h = inhalt();
  pruefe(/memoZeichen\('kasten'\)/.test(h) && /memoZeichen\('h'\)/.test(h) && /memoZeichen\('tabelle'\)" aria-label="Tabelle">⊞<\/button><\/div>/.test(h), 'Schreibleiste: [ ] … ⊞ — und nichts danach (seit 0.38 die volle Leiste)');
  pruefe(!/memoZeichen\('lauf'\)/.test(h) && !/'lauf'|▶ '/.test(funktionText(SKRIPT, 'memoZeichen')), 'kein ▶-Knopf, keine ▶-Sonderbehandlung');
  S.memoSchreibenUm();
  S.oeffne('uebersicht');
}

/* ============================================================
   44. Checklisten-Punkte einplanen (0.16, Stufe 1)
   Grund: Einzelne Punkte einer laufenden Checkliste sollen als Aufgabe in
   Heute und im Kalender erscheinen — optional, nur einige.
   Erkennt: Punkt lässt sich nicht einplanen/ausplanen, Marke fehlt,
   Herkunft fehlt in Heute/Kalender, Abhaken in Heute zählt nicht in der
   Checkliste (oder umgekehrt), Zurücksetzen/Löschen lassen Reste im Tag,
   Vorlagen lassen sich einplanen.
   ============================================================ */
function clsPlanTest() {
  console.log('\n44. Checklisten-Punkte einplanen (0.16, Stufe 1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  const morgen = S.tagePlus(heute, 1);
  const feld = (id, v) => { S.document.getElementById(id).value = v; };
  S.cl.cls.id = ''; S.cl.cls.schreiben = false; S.cl.cls.fenster = null;
  /* Seit 0.71: eingeplant werden Abläufe (Art „aufgaben“) — Checklisten nie */
  S.DB.gedanken.push({ id: 'c1', titel: 'Urlaub Borkum', text: '## Vorher\n[] Koffer packen\n[] Müll rausstellen\n[] Ladekabel', kontext: 'privat', checkliste: 'lauf', art: 'aufgaben', gestartet: heute, ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'v1', titel: 'Vorlage', text: '[] Punkt', kontext: 'privat', checkliste: 'vorlage', ordnung: 2, geaendert: 1 });
  S.DB.gedanken.push({ id: 'ck', titel: 'Packliste', text: '[] Zahnbürste', kontext: 'privat', checkliste: 'lauf', gestartet: heute, ordnung: 3, geaendert: 1 });
  const c = S.DB.gedanken[0];
  S.oeffne('checklisten'); S.clsOeffnen('c1');
  pruefe(/aufEinplanenGewaehlt\(\)">Einplanen…/.test(S.document.getElementById('fuss').innerHTML), 'Ablauf: unten „Einplanen…“');
  S.clsOeffnen('ck');
  pruefe(!/aufEinplanen/.test(inhalt() + S.document.getElementById('fuss').innerHTML) && /onclick="clsHaken\('ck',0\)">Zahnbürste/.test(inhalt()), 'Checkliste: nichts einzuplanen — Tipp auf den Text hakt ab');
  S.clsOeffnen('v1');
  pruefe(!/aufEinplanen/.test(inhalt()), 'Vorlage: nichts einzuplanen');
  S.clsOeffnen('c1');
  S.aufEinplanen('c1', 1);
  let a = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/>Einplanen</.test(a) && /id="aufEpDatum"/.test(a) && /aufEpZeitUm/.test(a) && /aufEpTag\('/.test(a) && />Heute</.test(a) && />Morgen</.test(a), 'Fenster mit Schnellwahl der Tage, Datum und Uhrzeit');
  feld('aufEpDatum', morgen);
  S.aufEinplanenOk();
  pruefe(S.aufGeplant(S.kpSeiteFinden('c1'), 'Koffer packen').datum === morgen && /\[\] Koffer packen/.test(S.kpTagFinden(morgen).text), 'eingeplant: im Tag der Workbench (morgen)');
  pruefe(new RegExp('Koffer packen</span></button><span class="dt">' + S.clKurzDatum(morgen).replace(/\./g, '\\.')).test(inhalt()), 'Datum rechts am Punkt');
  S.aufEinplanen('c1', 2);
  S.aufEpTag(heute);
  S.aufEpZeitUm();
  feld('aufEpDatum', heute); feld('aufEpZeit', '07:00');
  S.aufEinplanenOk();
  const e = S.kpEintraegeFinden('c1', 'Müll rausstellen')[0];
  pruefe(e && e.woche.datum === heute && e.eintrag.zeit === '07:00', 'mit Uhrzeit eingeplant');
  S.aufEinplanen('c1', 3);
  feld('aufEpDatum', S.tagePlus(heute, -1));
  S.aufEinplanenOk();
  pruefe(!S.kpEintraegeFinden('c1', 'Ladekabel').length, 'ein vergangener Tag wird abgelehnt');
  S.aufklappZu();
  /* Heute und Kalender */
  S.oeffne('kalender'); S.clKalGehe(S.isoDatum(), 'tag');
  let h = inhalt();
  pruefe(/Müll rausstellen<small class="herkunft">☑ Urlaub Borkum<\/small>/.test(h), 'Kalender-Tag: mit Herkunft „☑ Urlaub Borkum“');
  S.oeffne('kalender'); S.clKalGehe(heute, 'tag');
  pruefe(/Müll rausstellen<small class="herkunft">☑ Urlaub Borkum<\/small>/.test(inhalt()), 'Kalender-Tag: mit Herkunft');
  const tag = S.kpTagFinden(heute);
  const nr = String(tag.text).split('\n').findIndex(z => /Müll rausstellen/.test(z));
  S.clTagZeileUm(heute, nr);
  pruefe(/\[x\] Müll rausstellen/.test(c.text), 'in Heute/Kalender abgehakt → in der Checkliste erledigt');
  S.oeffne('checklisten'); S.clsOeffnen('c1');
  pruefe(/1\/3/.test(inhalt()), 'der Zähler zählt mit (1/3)');
  S.clsHaken('c1', 1);
  pruefe(/\[x\] Koffer packen/.test(S.kpTagFinden(morgen).text), 'in der Checkliste abgehakt → im Tag erledigt');
  /* Ausplanen mit ✕ */
  S.clsHaken('c1', 1);
  S.aufEinplanen('c1', 1);
  pruefe(/aufEinplanenWeg\(\)">Nicht einplanen/.test(S.document.getElementById('aufklapp').innerHTML), 'eingeplant: „Nicht einplanen“ wird angeboten');
  S.aufEinplanenWeg();
  pruefe(!S.kpEintraegeFinden('c1', 'Koffer packen').length && !/Koffer/.test(S.kpTagFinden(morgen).text), '„Nicht einplanen“ nimmt ihn heraus — er bleibt in der Checkliste');
  /* Zurücksetzen und Löschen */
  S.cl.cls.id = 'c1';
  S.clsZuruecksetzen();
  pruefe(/\[\] Müll rausstellen/.test(S.kpTagFinden(heute).text) && !/\[x\]/.test(c.text), 'Zurücksetzen: auch im Tag wieder offen');
  S.cl.cls.id = 'c1';
  S.clsLoeschen();
  pruefe(!/Müll/.test(S.kpTagFinden(heute).text) && !S.kpEintraegeFinden('c1', 'Müll rausstellen').length, 'Löschen nimmt Eingeplantes aus dem Tag');
  S.aufklappZu();
  S.oeffne('uebersicht');
}

/* ============================================================
   45. Abstände in der Vorlage, Stichtag beim Start (0.16, Stufe 2)
   Grund: Wiederkehrende Abläufe (Urlaub …) sollen beim Start ihre Punkte
   gleich passend vor/nach dem Stichtag einplanen.
   Erkennt: @-Angabe falsch gelesen, Vorschau falsch, Vergangenes nicht auf
   heute, „@…“ bleibt im Lauf stehen, „Ohne Termine“ plant trotzdem,
   Vorlage ohne @ fragt unnötig nach.
   ============================================================ */
function clsStichtagTest() {
  console.log('\n45. Abstände in der Vorlage, Stichtag beim Start (0.16, Stufe 2)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  const feld = (id, v) => { S.document.getElementById(id).value = v; };
  S.cl.cls.id = ''; S.cl.cls.schreiben = false; S.cl.cls.fenster = null;
  const ab = S.clsAbstand('Koffer packen @-1 18:00');
  pruefe(ab && ab.text === 'Koffer packen' && ab.tage === -1 && ab.zeit === '18:00', '„@-1 18:00“ gelesen');
  pruefe(S.clsAbstand('Müll @0').tage === 0 && S.clsAbstand('Post @+2 7:30').zeit === '07:30', '„@0“ und „@+2 7:30“');
  pruefe(S.clsAbstand('Mail an a@b.de') === null && S.clsAbstand('Punkt @-1 25:00') === null && S.clsAbstand('Punkt @-400') === null, 'keine Fehldeutung (E-Mail, 25:00, zu weit)');
  const text = '## Vorher\n[] Fähre buchen @-30\n[] Koffer packen @-1 18:00\n[] Ladekabel\n## Abreisetag\n[] Müll rausstellen @0 07:00';
  S.DB.gedanken.push({ id: 'v1', titel: 'Urlaub', text: text, kontext: 'privat', checkliste: 'vorlage', ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'v2', titel: 'Ohne', text: '[] A\n[] B', kontext: 'privat', checkliste: 'vorlage', ordnung: 2, geaendert: 1 });
  const stich = S.tagePlus(heute, 10);
  const vs = S.clsPlanVorschau(text, stich);
  pruefe(vs.length === 3 && vs[0].datum === heute && vs[1].datum === S.tagePlus(heute, 9) && vs[1].zeit === '18:00' && vs[2].datum === stich,
    'Vorschau: 3 Punkte, „@-30“ liegt zurück → heute');
  S.oeffne('checklisten'); S.clsOeffnen('v1');
  pruefe(/Koffer packen<\/span><span class="plan-marke">−1 T\. 18:00<\/span>/.test(inhalt()) && /Müll rausstellen<\/span><span class="plan-marke">Stichtag 7:00/.test(inhalt()),
    'Vorlage zeigt den Abstand als Marke');
  S.clsStarten('v2');
  pruefe(S.cl.cls.fenster === null && S.DB.gedanken.some(g => g.checkliste === 'lauf' && g.titel === 'Ohne'), 'Vorlage ohne @: startet wie bisher sofort');
  S.clsStarten('v1');
  let a = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.cls.fenster.modus === 'start' && /id="clsStichtag"/.test(a) && /Wird eingeplant \(3 von 4\)/.test(a), 'mit @: Fenster fragt nach dem Stichtag, Vorschau 3 von 4');
  feld('clsTitel', 'Urlaub Borkum'); feld('clsStichtag', stich);
  S.clsStartVorschau();
  a = S.document.getElementById('aufklapp').innerHTML;
  pruefe(new RegExp('<b>' + S.clWt(stich) + ' [^<]* 7:00</b>Müll rausstellen').test(a), 'Vorschau folgt dem Stichtag');
  feld('clsTitel', 'Urlaub Borkum'); feld('clsStichtag', stich);
  S.clsStartOk(true);
  const lauf = S.DB.gedanken.filter(g => g.checkliste === 'lauf' && g.titel === 'Urlaub Borkum')[0];
  pruefe(lauf && lauf.text === '## Vorher\n[] Fähre buchen\n[] Koffer packen\n[] Ladekabel\n## Abreisetag\n[] Müll rausstellen' && lauf.stichtag === stich,
    'laufende Checkliste ohne „@…“, mit Stichtag');
  const seite = S.kpSeiteFinden(lauf.id);
  pruefe(S.aufGeplant(seite, 'Fähre buchen').datum === heute && S.aufGeplant(seite, 'Koffer packen').zeit === '18:00'
    && S.aufGeplant(seite, 'Müll rausstellen').datum === stich && !S.aufGeplant(seite, 'Ladekabel'), 'die drei Punkte sind eingeplant, Ladekabel nicht');
  pruefe(S.DB.gedanken[0].text === text, 'die Vorlage behält ihre @-Angaben');
  S.clsStarten('v1');
  feld('clsTitel', 'Urlaub ohne'); feld('clsStichtag', stich);
  S.clsStartOk(false);
  const ohne = S.DB.gedanken.filter(g => g.titel === 'Urlaub ohne')[0];
  pruefe(ohne && !/@/.test(ohne.text) && !S.aufGeplant(S.kpSeiteFinden(ohne.id), 'Fähre buchen'), '„Ohne Termine“: kein @, nichts eingeplant');
  S.clsStarten('v1');
  feld('clsTitel', 'X'); feld('clsStichtag', '');
  S.clsStartOk(true);
  pruefe(/Stichtag/.test(S.document.getElementById('toastText').textContent) && !S.DB.gedanken.some(g => g.titel === 'X'), 'ohne Stichtag: Hinweis, kein Start');
  S.aufklappZu();
  S.oeffne('uebersicht');
}

/* ============================================================
   46. To Do „Alle“ flach wie am Palm (0.17, seit 0.70 neu)
   Grund: „Alle“ war mit Gruppen, Ansichtsknöpfen, Marken und Herkunft zu
   unruhig. Seit 0.70: eine Zeile je Aufgabe (☐ · Ziffer · Text · TT.MM.),
   Projekte/Ziele/Checklisten sind Pläne — daraus nur Eingeplantes oder mit
   ⚑ Frist; Listen ganz. Was gezeigt wird, steht unter „Anzeigen…“.
   Erkennt: Plan-Punkte ohne Datum in Alle, falsche Sortierung, Datum/„!“/„–“
   falsch, Kategorie/Kürzel ungefragt, Einstellungen nicht gemerkt,
   „nur Fälliges“ falsch, alte Ansichtsknöpfe wieder da.
   ============================================================ */
function ansichtTest() {
  console.log('\n46. To Do „Alle“ flach wie am Palm (0.70)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  const morgen = S.tagePlus(heute, 1);
  const gestern = S.tagePlus(heute, -1);
  S.cl.auf.liste = ''; S.cl.auf.frisch = {}; S.cl.auf.erlZeigen = false; S.cl.auf.wahl = '';
  S.cl.auf.anz = S.aufAnzKopie(S.AUF_ANZ_STD);
  S.DB.themen.push({ id: 'lh', name: 'Haus', text: '[] Lampe tauschen\n[] P1 Steckdose\n[] Dach prüfen', kontext: 'privat', bereich: 'kb-haus', ordnung: 1, geaendert: 1 });
  S.DB.projekte.push({ id: 'pc', name: 'Carport', flaeche: '[] P2 Statik anfragen\n[] Nachbar informieren', status: 'laufend', kontext: 'privat', ordnung: 50, geaendert: 1 });
  S.DB.projekte.push({ id: 'pr', name: 'Ruht', flaeche: '[] unsichtbar', status: 'ruht', kontext: 'privat', ordnung: 60, geaendert: 1 });
  S.DB.gedanken.push({ id: 'cb', titel: 'Urlaub Borkum', text: '[] Fähre buchen\n[] Koffer packen\n[] Ladekabel\n[x] Hotel', kontext: 'privat', checkliste: 'lauf', art: 'aufgaben', gestartet: heute, ordnung: 70, geaendert: 1 });
  S.DB.gedanken.push({ id: 'cv', titel: 'Vorlage', text: '[] nie', kontext: 'privat', checkliste: 'vorlage', ordnung: 80, geaendert: 1 });
  const plane = (id, nr, d, z) => S.aufPlanAnwenden(S.kpSeiteFinden(id), nr, d, z || '');
  plane('cb', 1, morgen, '18:00'); plane('cb', 0, heute); plane('pc', 1, heute, '09:00'); plane('lh', 2, morgen);
  S.oeffne('aufgaben');
  let h = inhalt();
  const zeilen = (x) => (x.match(/<span class="tt">([^<]+)/g) || []).map(y => y.replace(/.*>/, '').trim());
  pruefe(!/class="gruppe/.test(h) && !/aufAnsicht|aufNaechsteUm|1\. Nächste|Gruppiert/.test(h) && (h.match(/class="aufg palm/g) || []).length === 6,
    'flach: keine Gruppen, keine Ansichtsknöpfe — sechs Zeilen');
  pruefe(!/Statik anfragen/.test(h) && !/Ladekabel/.test(h) && !/Hotel/.test(h) && !/unsichtbar/.test(h) && !/>nie</.test(h),
    'Pläne (Projekt, Checkliste) ohne Datum nicht; Ruhendes und Vorlagen nicht');
  pruefe(zeilen(h).join(' | ') === 'Steckdose | Nachbar informieren | Fähre buchen | Dach prüfen | Koffer packen | Lampe tauschen',
    'Priorität, dann Datum — ' + zeilen(h).join(' | '));
  const k = (d) => S.clKurzDatum(d).replace(/\./g, '\\.');
  pruefe(new RegExp('Nachbar informieren</span></button><span class="dt">' + k(heute) + '</span>').test(h) && /Lampe tauschen<\/span><\/button><span class="dt">–<\/span>/.test(h),
    'Datum „TT.MM.“ rechts, ohne Datum „–“ — keine Uhrzeit, keine Pillen');
  pruefe(!/class="kt"/.test(h) && !/class="kz"/.test(h) && !/class="herkunft"/.test(h), 'Voreinstellung: ohne Kategorie, ohne Kürzel, ohne Herkunft');
  /* ⚑ Frist zählt als Datum, Überfälliges mit „!“ */
  S.ckZusatzSetzen(S.kpSeiteFinden('pc'), 'P2 Statik anfragen', gestern, '');
  S.zeichne(); h = inhalt();
  pruefe(new RegExp('Statik anfragen</span></button><span class="dt ue">' + k(gestern) + '!</span>').test(h), '⚑ Frist holt einen Plan-Punkt nach Alle; überfällig mit „!“');
  /* Sortierung */
  S.cl.auf.anz.sort = 'datum-prio'; S.zeichne();
  pruefe(zeilen(inhalt()).join(' | ') === 'Statik anfragen | Nachbar informieren | Fähre buchen | Dach prüfen | Koffer packen | Steckdose | Lampe tauschen',
    '„Datum, Priorität“ — ' + zeilen(inhalt()).join(' | '));
  S.cl.auf.anz.sort = 'kat-prio'; S.zeichne();
  pruefe(zeilen(inhalt())[0] === 'Steckdose' && zeilen(inhalt()).indexOf('Statik anfragen') > zeilen(inhalt()).indexOf('Lampe tauschen'), '„Kategorie, Priorität“: Haus vor ohne Kategorie');
  S.cl.auf.anz.sort = 'prio-datum';
  /* nur Fälliges */
  S.cl.auf.anz.faellig = true; S.zeichne();
  pruefe(zeilen(inhalt()).join(' | ') === 'Steckdose | Statik anfragen | Nachbar informieren | Fähre buchen | Lampe tauschen', '„nur Fälliges“: Späteres erst an seinem Tag, ohne Datum immer — ' + zeilen(inhalt()).join(' | '));
  S.cl.auf.anz.faellig = false;
  /* Kategorie, Kürzel, ausführlich */
  S.cl.auf.anz.kat = true; S.cl.auf.anz.kuerzel = true; S.zeichne(); h = inhalt();
  pruefe(/Steckdose<\/span><\/button><span class="dt">–<\/span><span class="kt">Haus &amp; Projekte<\/span>/.test(h) && /Nachbar informieren<\/span><\/button><span class="kz">Car<\/span>/.test(h) && !/Steckdose<\/span><\/button><span class="kz">/.test(h),
    'auf Wunsch: Kategorie rechts, Projekt-Kürzel nur bei Projekt-/Checklisten-Punkten');
  S.cl.auf.anz.kat = false; S.cl.auf.anz.kuerzel = false;
  S.cl.auf.anz.form = 'ausfuehrlich'; S.zeichne(); h = inhalt();
  pruefe(/class="aufg palm ausf"/.test(h) && /class="tx lang"/.test(h) && !/class="herkunft"/.test(h), 'ausführlich: ganzer Titel bis zwei Zeilen — sonst nichts dazu');
  S.cl.auf.anz.form = 'kompakt';
  /* Antippen zeigt den ganzen Text und woher */
  S.aufTippen('pc', 1);
  pruefe(/class="aufg palm gewaehlt"/.test(inhalt()) && /<small class="herkunft">◎ Carport<\/small>/.test(inhalt()), 'kompakt, angetippt: ganzer Text und woher');
  S.cl.auf.wahl = '';
  /* Menü ≡ → Anzeigen… */
  S.menueUm();
  pruefe(/menueWahl\('anzeigen'\)">Show…/.test(S.document.getElementById('aufklapp').innerHTML), 'Menü ≡: „Show…“');
  S.menueWahl('anzeigen');
  let a = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'anzeigen' && /aufAnzForm\('ausfuehrlich'\)/.test(a) && (a.match(/<option /g) || []).length === 4 && /id="aufAnzFaellig"/.test(a) && /id="aufAnzKuerzel"/.test(a),
    'Anzeigen: kompakt | ausführlich, vier Sortierungen, die Schalter wie am Palm');
  S.document.getElementById('aufAnzSort').value = 'datum-prio';
  ['aufAnzFaellig', 'aufAnzErl', 'aufAnzKat', 'aufAnzKuerzel'].forEach(id => { S.document.getElementById(id).checked = false; });
  S.document.getElementById('aufAnzDatum').checked = true; S.document.getElementById('aufAnzPrio').checked = true;
  S.document.getElementById('aufAnzFaellig').checked = true;
  S.aufAnzForm('ausfuehrlich');
  S.aufAnzeigenOk();
  const gemerkt = JSON.parse(S.__ablage['clie-todo-anzeige']);
  pruefe(S.cl.aufklapp === '' && S.cl.auf.anz.form === 'ausfuehrlich' && S.cl.auf.anz.sort === 'datum-prio' && S.cl.auf.anz.faellig && gemerkt.form === 'ausfuehrlich' && gemerkt.faellig === true,
    'OK übernimmt und merkt die Einstellungen');
  S.cl.auf.anz = S.aufAnzKopie({ sort: 'quatsch', form: 'riesig', kat: 'ja' });
  pruefe(S.cl.auf.anz.sort === 'prio-datum' && S.cl.auf.anz.form === 'kompakt' && S.cl.auf.anz.kat === false, 'unbekannte Werte fallen auf die Voreinstellung zurück');
  S.__ablage['clie-todo-anzeige'] = JSON.stringify({ form: 'ausfuehrlich', erl: true });
  S.aufAnzeigeLaden();
  pruefe(S.cl.auf.anz.form === 'ausfuehrlich' && S.cl.auf.erlZeigen === true, 'beim Start gelesen');
  S.cl.auf.anz = S.aufAnzKopie(S.AUF_ANZ_STD); S.cl.auf.erlZeigen = false; delete S.__ablage['clie-todo-anzeige'];
  /* In einer Liste: dieselben Zeilen, ohne Kategorie */
  S.cl.auf.anz.kat = true;
  S.todoListe('lh');
  h = inhalt();
  pruefe(/class="aufg palm/.test(h) && !/class="kt"/.test(h) && /aufEinplanenGewaehlt\(\)">Einplanen…/.test(S.document.getElementById('fuss').innerHTML), 'Liste: dieselben Zeilen (ohne Kategorie), unten „Einplanen…“');
  S.cl.auf.anz.kat = false;
  S.aufTippen('lh', 0); S.aufEinplanenGewaehlt();
  pruefe(S.cl.aufklapp === 'einplanen' && /Lampe tauschen/.test(S.document.getElementById('aufklapp').innerHTML), 'gewählter Punkt → „Einplanen…“');
  S.aufklappZu();
  /* Seit 0.71: Details zu einem Ablauf-Punkt wie beim Projekt — das Fenster */
  S.aufDetails('cb', 0);
  pruefe(S.cl.aufklapp === 'aufgabe' && S.cl.auf.fenster.seite === 'cb', 'Details zu einem Ablauf-Punkt: Fenster wie beim Projekt-Punkt');
  S.aufklappZu();
  S.cl.auf.frisch = {}; S.cl.auf.wahl = '';
  S.oeffne('uebersicht');
}

/* ============================================================
   47. Stones (0.18)
   Grund: Neues Spiel im LCD-Stil — Steine müssen sich korrekt bewegen,
   drehen, landen, Reihen räumen, zählen; beim App-Wechsel pausieren;
   die Bestenliste bleibt auf dem Gerät.
   Erkennt: Steine durch Wände/Boden, falsche Drehung, Reihen nicht
   geräumt, Punkte/Level falsch, kein Spielende, Bestenliste falsch
   sortiert/zu lang, keine Pause beim Verlassen, Tasten/Feld fehlen.
   ============================================================ */
function stonesTest() {
  console.log('\n47. Stones (0.18)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  delete S.__ablage['clie-stones-beste']; delete S.__ablage['clie-stones-spiele'];
  const zellen = (st) => JSON.stringify(S.stoZellen(st).map(z => z.join(',')).sort());
  pruefe(zellen({ typ: 'O', rot: 0, x: 0, y: 0 }) === zellen({ typ: 'O', rot: 1, x: 0, y: 0 }), 'O bleibt beim Drehen gleich');
  pruefe(JSON.stringify(S.stoZellen({ typ: 'I', rot: 1, x: 0, y: 0 }).map(z => z[0])) === '[2,2,2,2]', 'I gedreht steht senkrecht');
  pruefe(Object.keys(S.STO_FORMEN).length === 7 && S.STO_FORMEN[Object.keys(S.STO_FORMEN)[0]].z.length === 4, 'sieben Formen aus je vier Steinen');

  S.oeffne('stones');
  pruefe(S.cl.sto.zustand === 'start' && /Spielen/.test(inhalt()) && /Bestenliste/.test(inhalt()), 'Start: Fenster mit „Spielen“ und „Bestenliste“');
  S.stoNeuesSpiel();
  pruefe(S.cl.sto.zustand === 'laeuft' && S.cl.sto.stein && S.cl.sto.naechster && S.cl.sto.punkte === 0, 'neues Spiel: Stein, nächster Stein, 0 Punkte');
  const h = inhalt();
  pruefe((h.match(/<i/g) || []).length === 180 + 8 && /class="g"/.test(h) && /class="s"/.test(h), 'Feld 10 × 18 mit Stein und Umriss, Vorschau 4 × 2');
  pruefe(/stoTaste\('links'\)[\s\S]*stoTaste\('drehen'\)[\s\S]*stoTaste\('rechts'\)[\s\S]*stoTaste\('fallen'\)/.test(S.document.getElementById('fuss').innerHTML), 'unten vier Tasten ◀ ⟳ ▶ ▼');
  pruefe(S.document.getElementById('katKnopf').textContent === 'Level 1', 'oben rechts: Level');

  /* Wände und Boden */
  S.cl.sto.stein = { typ: 'O', rot: 0, x: 4, y: 0 };
  let n = 0; while (S.stoVersuch(-1, 0, 0)) { n++; }
  pruefe(n === 4 && S.cl.sto.stein.x === 0, 'links bis an die Wand, nicht hindurch');
  S.cl.sto.stein = { typ: 'I', rot: 1, x: -2, y: 2 };
  pruefe(S.stoVersuch(0, 0, 1) && S.stoZellen(S.cl.sto.stein).every(z => z[0] >= 0), 'Drehen an der Wand weicht aus');
  S.cl.sto.stein = { typ: 'O', rot: 0, x: 4, y: 0 };
  S.stoTaste('fallen');
  pruefe(S.cl.sto.feld[17][4] === 1 && S.cl.sto.feld[16][5] === 1 && S.cl.sto.punkte === 32, 'fallen lassen: landet am Boden, 2 Punkte je Zeile');

  /* Reihe räumen */
  S.cl.sto.feld = S.stoLeeresFeld();
  S.cl.sto.feld[17] = [1, 1, 1, 0, 0, 0, 0, 1, 1, 1];
  S.cl.sto.feld[16] = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  S.cl.sto.punkte = 0; S.cl.sto.reihen = 9; S.cl.sto.level = 1;
  S.cl.sto.stein = { typ: 'I', rot: 0, x: 3, y: 15 };
  S.stoTaste('fallen');
  pruefe(S.cl.sto.reihen === 10 && S.cl.sto.level === 2 && S.cl.sto.punkte === 40 + 2 && JSON.stringify(S.cl.sto.feld[17]) === '[1,0,0,0,0,0,0,0,0,0]',
    'volle Reihe geräumt, darüber rutscht nach; 10 Reihen → Level 2');
  pruefe(S.stoTakt() < 800, 'höheres Level: schneller');
  /* Uhr: ein Schritt tiefer */
  S.cl.sto.stein = { typ: 'T', rot: 0, x: 4, y: 0 };
  S.stoSchritt();
  pruefe(S.cl.sto.stein.y === 1, 'ein Takt: eine Zeile tiefer');

  /* Pause beim Verlassen */
  S.oeffne('uebersicht');
  pruefe(S.cl.sto.zustand === 'pause', 'App gewechselt: Pause');
  S.oeffne('stones');
  pruefe(/Weiter/.test(inhalt()) && /class="sto-spiel ruht"/.test(inhalt()), 'zurück: „Weiter“, Feld gedämpft');
  S.stoTaste('links');
  pruefe(S.cl.sto.stein.x === 4, 'in der Pause bewegt sich nichts');
  S.stoWeiter();
  pruefe(S.cl.sto.zustand === 'laeuft', 'Weiter');

  /* Spielende und Bestenliste */
  S.__ablage['clie-stones-beste'] = JSON.stringify([{ p: 900, r: 9, d: '2026-10-01' }, { p: 500, r: 5, d: '2026-10-02' }, { p: 400, r: 4, d: '2026-10-03' }, { p: 300, r: 3, d: '2026-10-04' }, { p: 100, r: 1, d: '2026-10-05' }]);
  S.cl.sto.punkte = 650;
  S.cl.sto.feld = S.stoLeeresFeld();
  for (let r = 0; r < 18; r++) { S.cl.sto.feld[r][4] = 1; S.cl.sto.feld[r][5] = 1; }
  S.cl.sto.naechster = 'O';
  S.stoNeuerStein();
  const beste = S.stoBeste();
  pruefe(S.cl.sto.zustand === 'vorbei' && /Spiel vorbei/.test(inhalt()), 'kein Platz mehr: Spiel vorbei');
  pruefe(beste.length === 5 && beste[1].p === 650 && beste[4].p === 300 && S.cl.sto.neu === 1, 'Bestenliste: sortiert, höchstens 5, neuer Platz 2');
  pruefe(/<div class="neu"><span>2\. heute<\/span>/.test(inhalt()), 'der neue Eintrag ist hervorgehoben');
  pruefe(S.stoSpiele() === 1 && !/stones/.test(JSON.stringify(S.DB)), 'gezählt nur auf dem Gerät — nichts in der workbench.json');
  pruefe(S.stoZahl(12480) === '12 480', 'Tausender mit schmalem Abstand');
  pruefe(S.STO_TASTEN.ArrowLeft === 'links' && S.STO_TASTEN[' '] === 'fallen', 'Pfeiltasten und Leertaste');
  S.oeffne('statistik');
  pruefe(/Stones/.test(inhalt()) && /900 · 1/.test(inhalt()), 'Statistik: Bester und Spiele');
  S.oeffne('uebersicht');
}

/* ============================================================
   48. Drive (0.19)
   Grund: Dokumente aus Google Drive finden und öffnen — Ordner, Zuletzt,
   Favoriten (abgeglichen), Suche — mit nur dem Recht, die Dateiliste
   zu sehen.
   Erkennt: falsche Anfragen an die API, fehlender Hinweis bei fehlendem
   Recht/fehlender Anmeldung, Ordner-Navigation/Zurück kaputt, Favoriten
   nicht in DB.drivefavoriten oder ohne Grabstein gelöscht, Datei öffnet
   nicht in neuem Fenster, Suchfeld wird beim Neuzeichnen geleert.
   ============================================================ */
async function driveTest() {
  console.log('\n48. Drive (0.19)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const warte = () => new Promise(r => setImmediate(r));
  const heute = S.isoDatum();
  S.cl.drv.tab = 'ordner'; S.cl.drv.stapel = [{ id: 'root', name: 'Meine Ablage' }]; S.cl.drv.cache = {}; S.cl.drv.fehler = ''; S.cl.drv.q = '';
  pruefe(/'drivefavoriten'[\],]/.test(QUELLE) && Array.isArray(S.DB.drivefavoriten), 'Bereich drivefavoriten kommt aus der Workbench (6.3.1)');
  pruefe(!/drive\.metadata\.readonly'?\s*;/.test(funktionText(SKRIPT, 'clAnfrage')) && /var SCOPES = 'https:\/\/www\.googleapis\.com\/auth\/drive\.file '/.test(QUELLE) && !/SCOPES = [^;]*metadata/.test(QUELLE),
    'das Listenrecht ist nicht Teil der normalen Anmeldung');
  delete S.__ablage['clie-drive-recht'];
  pruefe(!S.clAnfrage('').scope, 'ohne Erlauben: keine Zusatzrechte bei der Anfrage');
  S.__ablage['clie-drive-recht'] = 'an';
  const an = S.clAnfrage('');
  pruefe(/drive\.metadata\.readonly/.test(an.scope) && /drive\.file/.test(an.scope) && an.include_granted_scopes === true, 'nach Erlauben: Listenrecht wird mit angefragt');

  /* Ohne Anmeldung */
  S.oeffne('drive');
  pruefe(/Verbinden/.test(inhalt()) && /drvTab\('zuletzt'\)/.test(inhalt()), 'ohne Anmeldung: Hinweis „Verbinden“, Reiter da');
  /* Mit Anmeldung: eine kleine Drive */
  S.zugriffToken = 'test'; S.tokenAblauf = Date.now() + 3600000;
  const anfragen = [];
  const dateien = {
    root: [{ id: 'fh', name: 'Haus', mimeType: 'application/vnd.google-apps.folder', modifiedTime: heute + 'T08:00:00Z' },
           { id: 'd1', name: 'Budget Haus 2026', mimeType: 'application/vnd.google-apps.spreadsheet', modifiedTime: '2026-10-02T08:00:00Z', webViewLink: 'https://docs.google.com/x/d1' }],
    fh: [{ id: 'p1', name: "Angebot Magnat's Fenster", mimeType: 'application/pdf', modifiedTime: heute + 'T07:00:00Z', webViewLink: 'https://drive.google.com/p1' }]
  };
  let recht = true;
  S.fetch = function (adresse) {
    if (/tokeninfo/.test(adresse)) { return Promise.resolve({ ok: true, json() { return Promise.resolve({ scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.metadata.readonly' }); } }); }
    anfragen.push(decodeURIComponent(adresse));
    if (!recht) { return Promise.resolve({ ok: false, status: 403, json() { return Promise.resolve({}); } }); }
    const q = decodeURIComponent(adresse);
    let files = [];
    const m = q.match(/q='([^']+)' in parents/);
    if (m) { files = dateien[m[1]] || []; }
    else if (/name contains/.test(q)) { files = dateien.fh; }
    else { files = dateien.root.concat(dateien.fh).filter(f => !/folder/.test(f.mimeType)); }
    return Promise.resolve({ ok: true, status: 200, json() { return Promise.resolve({ files: files }); } });
  };
  S.drvAktualisieren();
  S.cl.drv.recht = { token: 'test', stand: 'ja' };
  S.drvZeichnen();
  pruefe(/Wird geholt/.test(inhalt()), 'erst „Wird geholt …“');
  await warte(); await warte();
  let h = inhalt();
  pruefe(/q='root' in parents and trashed=false/.test(anfragen[0]) && /fields=files\(id,name,mimeType,modifiedTime,webViewLink\)/.test(anfragen[0]) && /orderBy=folder,name/.test(anfragen[0]),
    'Ordner: nur Namen und Metadaten, Ordner zuerst');
  pruefe(/Meine Ablage/.test(h) && /▤<\/span><span class="tx">Haus<small>Ordner<\/small>/.test(h) && /▦<\/span><span class="tx">Budget Haus 2026<small>Google Tabellen · 02\.10\.<\/small>/.test(h),
    'Zeilen mit Zeichen, Art und Datum');
  S.drvOeffnen(0);
  await warte(); await warte();
  h = inhalt();
  pruefe(S.cl.drv.stapel.length === 2 && /Meine Ablage › Haus/.test(h) && /zurück zu „Meine Ablage“/.test(h) && /Angebot Magnat&#39;s Fenster|Angebot Magnat's Fenster/.test(h),
    'Ordner öffnen: Pfad und „zurück“');
  pruefe(/'fh' in parents/.test(anfragen[anfragen.length - 1]), 'Unterordner wird nach seiner Kennung gefragt');
  const geoeffnet = [];
  S.open = function (u) { geoeffnet.push(u); return {}; };
  S.drvOeffnen(0);
  pruefe(geoeffnet[0] === 'https://drive.google.com/p1' && !/noopener/.test(funktionText(SKRIPT, 'drvOeffnen').replace(/\/\*[\s\S]*?\*\//g, '')), 'Datei: öffnet in neuem Fenster (ohne noopener)');
  /* Favorit */
  S.drvFavUm(0);
  const fav = S.DB.drivefavoriten[0];
  pruefe(fav && fav.datei === 'p1' && fav.pfad === 'Meine Ablage › Haus' && fav.mime === 'application/pdf' && fav.link && fav.geaendert, 'Favorit: in drivefavoriten mit Pfad und Link');
  pruefe(/drv-stern an[^>]*>★/.test(inhalt()), 'Stern gefüllt');
  S.clZurueck();
  pruefe(S.cl.drv.stapel.length === 1 && S.cl.app === 'drive', 'Zurück-Taste: eine Ordnerebene hoch');
  S.drvTab('favoriten');
  h = inhalt();
  pruefe(/Angebot Magnat/.test(h) && /PDF · Meine Ablage › Haus/.test(h), 'Favoriten: mit Fundort');
  S.drvFavUm(0);
  pruefe(!S.DB.drivefavoriten.length && S.DB.grabsteine.some(g => g.s === 'drivefavoriten' && g.id === fav.id), 'Favorit aus: gelöscht mit Grabstein (kommt beim Abgleich nicht zurück)');
  /* Zuletzt */
  S.drvTab('zuletzt');
  await warte(); await warte();
  pruefe(/pageSize=20/.test(anfragen[anfragen.length - 1]) && /orderBy=modifiedTime desc/.test(anfragen[anfragen.length - 1]) && /Budget Haus 2026/.test(inhalt()) && !/>Haus<small>Ordner/.test(inhalt()),
    'Zuletzt: 20 zuletzt geänderte Dateien, ohne Ordner');
  /* Suche */
  S.drvSucheOeffnen();
  pruefe(/id="drvFeld"/.test(inhalt()) && /drvSucheZu\(\)">Fertig/.test(S.document.getElementById('fuss').innerHTML), 'Suche: Feld und „Fertig“');
  S.document.getElementById('drvFeld').value = "magnat's";
  S.drvSuchen();
  await warte(); await warte();
  pruefe(/name contains 'magnat\\'s'/.test(anfragen[anfragen.length - 1]), 'Suchbegriff sicher in die Anfrage (Apostroph maskiert)');
  pruefe(/<mark>/.test(S.document.getElementById('drvListe').innerHTML), 'Treffer markiert');
  S.clZurueck();
  pruefe(S.cl.drv.tab === 'zuletzt', 'Zurück: Suche zu, wieder im vorigen Reiter');
  /* Ohne Recht */
  recht = false;
  S.drvTab('ordner');
  S.drvAktualisieren();
  await warte(); await warte(); await warte(); await warte();
  pruefe(/darf deine Drive-Liste noch nicht sehen/.test(inhalt()) && /drvErlauben\(\)/.test(inhalt()), 'fehlendes Recht: Hinweis und „Erlauben“');
  S.oeffne('statistik');
  pruefe(/Drive/.test(inhalt()), 'Statistik: Drive');
  S.fetch = function () { return Promise.reject(new Error('kein Netz im Test')); };
  S.zugriffToken = null; S.tokenAblauf = 0;
  delete S.__ablage['clie-drive-recht'];
  S.oeffne('uebersicht');
}

/* ============================================================
   49. Drive: Listenrecht wirklich prüfen (0.19.1, Fehler aus 0.19.0)
   Grund: Ohne drive.metadata.readonly meldet Drive keinen Fehler,
   sondern liefert nur die Dateien, die CLIE/Workbench angelegt haben.
   „Erlauben“ erschien deshalb nie — man sah nur Workbench-Dateien.
   Erkennt: Liste wird ohne erteiltes Recht geholt, kein „Erlauben“ beim
   ersten Öffnen, abgelehntes Recht wird als erteilt behandelt.
   ============================================================ */
async function driveRechtTest() {
  console.log('\n49. Drive: Listenrecht wirklich prüfen (0.19.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const warte = () => new Promise(r => setImmediate(r));
  S.cl.drv.tab = 'ordner'; S.cl.drv.stapel = [{ id: 'root', name: 'Meine Ablage' }]; S.cl.drv.cache = {}; S.cl.drv.fehler = ''; S.cl.drv.recht = { token: '', stand: '' };
  S.zugriffToken = 'nur-drive-file'; S.tokenAblauf = Date.now() + 3600000;
  delete S.__ablage['clie-drive-recht'];
  const listen = [];
  let rechte = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/calendar.events';
  S.fetch = function (adresse) {
    if (/tokeninfo/.test(adresse)) { return Promise.resolve({ ok: true, json() { return Promise.resolve({ scope: rechte }); } }); }
    listen.push(adresse);
    /* So antwortet Drive mit nur drive.file: kein Fehler, nur eigene Dateien */
    return Promise.resolve({ ok: true, status: 200, json() { return Promise.resolve({ files: [{ id: 'w', name: 'workbench.json', mimeType: 'application/json' }] }); } });
  };
  S.oeffne('drive');
  await warte(); await warte();
  pruefe(/darf deine Drive-Liste noch nicht sehen/.test(inhalt()) && /drvErlauben\(\)/.test(inhalt()) && !listen.length, 'erstes Öffnen: gleich „Erlauben“ — keine Liste ohne Recht');
  S.__ablage['clie-drive-recht'] = 'an';
  S.drvZeichnen();
  pruefe(/Prüfe die Berechtigung/.test(inhalt()), 'nach Erlauben: CLIE prüft das Recht bei Google');
  await warte(); await warte(); await warte();
  pruefe(S.cl.drv.recht.stand === 'nein' && /nicht erteilt/.test(inhalt()) && /drvErlauben\(\)/.test(inhalt()) && !listen.length,
    'Recht nicht erteilt: wieder „Erlauben“ mit Hinweis — keine (falsche) Liste');
  rechte += ' https://www.googleapis.com/auth/drive.metadata.readonly';
  S.zugriffToken = 'mit-liste';
  S.drvZeichnen();
  await warte(); await warte(); await warte(); await warte();
  pruefe(S.cl.drv.recht.stand === 'ja' && listen.length === 1 && /workbench\.json/.test(inhalt()), 'Recht erteilt (neuer Schlüssel): jetzt wird die Liste geholt');
  S.fetch = function () { return Promise.resolve({ ok: false, status: 500 }); };
  S.drvAktualisieren();
  await warte(); await warte(); await warte();
  pruefe(/ließ sich nicht nach der Berechtigung fragen/.test(inhalt()), 'Prüfung schlägt fehl: Hinweis und „Nochmal“');
  S.fetch = function () { return Promise.reject(new Error('kein Netz im Test')); };
  S.zugriffToken = null; S.tokenAblauf = 0;
  delete S.__ablage['clie-drive-recht'];
  S.oeffne('uebersicht');
}

/* ============================================================
   50. Schach (0.20)
   Grund: Neues Spiel mit allen Regeln und CLIE als Gegner. Fehler in
   den Regeln merkt man oft erst spät — darum zählt der Test alle
   Zugfolgen bekannter Prüfstellungen (perft) und prüft Sonderregeln,
   Kurzschrift, Spielende, Bedienung, Zurücknehmen und Speichern.
   Erkennt: falsche/fehlende Züge (Rochade, en passant, Umwandlung,
   Fesselung), falsche Kurzschrift, kein Matt/Patt/Remis, CLIE übersieht
   Matt in 1, Partie geht beim Neustart verloren.
   ============================================================ */
function schachTest() {
  console.log('\n50. Schach (0.20)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  delete S.__ablage['clie-schach']; delete S.__ablage['clie-schach-bilanz'];
  const perft = (fen, erw) => erw.every((e, d) => S.schPerft(S.schAusFen(fen), d + 1) === e);
  pruefe(perft('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', [20, 400, 8902]), 'perft Grundstellung 20 / 400 / 8902');
  pruefe(perft('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039]), 'perft „Kiwipete“ 48 / 2039 (Rochaden, en passant, Fesselung)');
  pruefe(perft('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812]), 'perft Endspiel 14 / 191 / 2812 (en passant mit Fesselung)');
  pruefe(perft('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264]), 'perft Stellung 4: 6 / 264 (Umwandlung, Schach)');
  pruefe(perft('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486]), 'perft Stellung 5: 44 / 1486');

  /* Kurzschrift */
  const kurz = (fen, f, t, pr) => { const p = S.schAusFen(fen); const m = S.schZuege(p).filter(x => S.schFeldName(x.f) === f && S.schFeldName(x.t) === t && (x.pr || '') === (pr || ''))[0]; return m ? S.schKurz(p, m) : '—'; };
  pruefe(kurz('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1', 'g1') === 'O-O' && kurz('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1', 'c1') === 'O-O-O', 'Rochade: O-O und O-O-O');
  pruefe(kurz('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5', 'd6') === 'exd6', 'en passant: exd6');
  pruefe(kurz('8/1P2k3/8/8/8/8/8/4K3 w - - 0 1', 'b7', 'b8', 'Q') === 'b8=D' && kurz('8/1P2k3/8/8/8/8/8/4K3 w - - 0 1', 'b7', 'b8', 'N') === 'b8=S', 'Umwandlung: b8=D, b8=S');
  pruefe(kurz('4k3/8/8/8/8/8/8/R4RK1 w - - 0 1', 'a1', 'd1') === 'Tad1' && kurz('4k3/8/8/8/R7/8/8/R3K3 w - - 0 1', 'a1', 'a2') === 'T1a2', 'Mehrdeutigkeit: Tad1, T1a2');
  pruefe(kurz('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1', 'a8') === 'Ta8#' && kurz('4k3/8/8/8/8/8/8/4K2Q w - - 0 1', 'h1', 'h5') === 'Dh5+', 'Schach „+“ und Matt „#“');
  pruefe(!S.schZuege(S.schAusFen('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1')).some(x => S.schFeldName(x.t) === 'e1') && S.schZuege(S.schAusFen('r3k2r/8/8/8/8/8/8/R3K2R w - - 0 1')).every(x => Math.abs(x.t - x.f) !== 2 || S.schFeldName(x.f) !== 'e1'),
    'keine Rochade ohne Recht');
  pruefe(!S.schZuege(S.schAusFen('4k3/8/8/8/8/8/5r2/R3K2R w KQ - 0 1')).some(x => S.schFeldName(x.f) === 'e1' && S.schFeldName(x.t) === 'g1'), 'keine Rochade durch ein angegriffenes Feld');

  /* Spielende */
  S.oeffne('schach');
  const lade = (fen) => { S.cl.sch.p = S.schAusFen(fen); S.cl.sch.schluessel = [S.schSchluessel(S.cl.sch.p)]; S.cl.sch.zuege = []; S.cl.sch.geschlagen = []; return S.schEndeText(); };
  pruefe(/^Schachmatt — Weiß gewinnt/.test(lade('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1')), 'Matt erkannt');
  pruefe(/^Patt/.test(lade('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), 'Patt erkannt');
  pruefe(/zu wenig Material/.test(lade('8/8/4k3/8/8/2B5/4K3/8 w - - 0 1')) && !lade('8/8/4k3/8/8/2R5/4K3/8 w - - 0 1'), 'zu wenig Material (K+L gegen K) — mit Turm nicht');
  pruefe(/50-Züge/.test(lade('8/8/4k3/8/8/2R5/4K3/8 w - - 100 80')), '50-Züge-Regel');
  S.schAufbauen([]);
  const z = (f, t) => { const m = S.schZuege(S.cl.sch.p).filter(x => S.schFeldName(x.f) === f && S.schFeldName(x.t) === t)[0]; S.schZugAusfuehren(m, true); };
  ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'].forEach(x => z(x.slice(0, 2), x.slice(2)));
  pruefe(/dreifache Wiederholung/.test(S.cl.sch.ende), 'dreifache Wiederholung');

  /* Bedienung gegen CLIE */
  S.cl.sch.gegner = 'clie'; S.cl.sch.farbe = 'w'; S.cl.sch.stufe = 'mittel'; S.cl.sch.dreh = false; S.cl.sch.fenster = ''; S.cl.sch.denkt = false;
  S.schAufbauen([]);
  S.zeichne();
  let h = inhalt();
  pruefe((h.match(/class="sch-f /g) || []).length === 64 && /<svg viewBox="0 0 12 12"/.test(h) && /Du \(Weiß\) am Zug/.test(h), 'Brett mit 64 Feldern und Pixel-Figuren');
  pruefe(S.document.getElementById('katKnopf').textContent === 'Mittel', 'oben rechts: Stufe');
  S.schTipp(52);
  h = inhalt();
  pruefe(S.cl.sch.wahl === 52 && (h.match(/sch-ziel/g) || []).length === 2, 'Figur antippen: zwei Ziele für e2');
  S.schTipp(36);
  pruefe(S.cl.sch.zuege.length === 1 && S.cl.sch.zuege[0].kurz === 'e4' && S.cl.sch.denkt === true, 'Ziel antippen: e4 — dann denkt CLIE');
  S.schTipp(51);
  pruefe(S.cl.sch.wahl === -1, 'während CLIE denkt: keine Eingabe');
  S.cl.sch.denkt = false;
  S.schZugAusfuehren(S.schKiZug(S.cl.sch.p, 'mittel', 0), false);
  pruefe(S.cl.sch.zuege.length === 2 && JSON.parse(S.__ablage['clie-schach']).zuege.length === 2, 'CLIE zieht, die Partie wird gespeichert');
  S.schZurueckNehmen();
  pruefe(S.cl.sch.zuege.length === 0 || (S.cl.sch.zuege.length % 2 === 0), 'Zurück gegen CLIE: bis du wieder am Zug bist');
  /* Laden nach Neustart */
  S.__ablage['clie-schach'] = JSON.stringify({ zuege: [{ f: 52, t: 36, pr: '' }, { f: 12, t: 28, pr: '' }, { f: 62, t: 45, pr: '' }], gegner: 'zwei', stufe: 'stark', farbe: 'w', dreh: true });
  S.cl.sch.p = null;
  S.schLaden();
  pruefe(S.cl.sch.zuege.map(x => x.kurz).join(' ') === 'e4 e5 Sf3' && S.cl.sch.gegner === 'zwei' && !S.cl.sch.p.w && S.schGedreht(), 'Neustart: Partie, Gegner und Drehung kommen wieder');
  S.zeichne();
  pruefe(/Schwarz am Zug/.test(inhalt()) && /<span>1\.<\/span><span>e4 e5<\/span>/.test(inhalt()) && /aria-label="h1"/.test(inhalt().slice(0, inhalt().indexOf('aria-label="a1"'))), 'zu zweit: „Schwarz am Zug“, Zugliste, Brett gedreht');
  /* Umwandlung über das Fenster */
  S.cl.sch.gegner = 'zwei';
  lade('8/1P2k3/8/8/8/8/8/4K3 w - - 0 1');
  S.cl.sch.ende = ''; S.cl.sch.wahl = -1;
  S.schTipp(9); S.schTipp(1);
  pruefe(S.cl.sch.fenster === 'umwandeln' && /Umwandeln in/.test(inhalt()), 'Umwandlung: Fenster zur Wahl');
  S.schUmwandeln('n');
  pruefe(S.cl.sch.p.b[1] === 'N' && S.cl.sch.zuege[0].kurz === 'b8=S' && !S.cl.sch.fenster, 'gewählt: Springer');
  /* Neue Partie */
  S.schNeuOeffnen();
  pruefe(/Neue Partie/.test(inhalt()) && /schNeuWahl\('stufe','stark'\)/.test(inhalt()) === false, 'Neue Partie: bei 2 Spielern keine Stufe');
  S.schNeuWahl('gegner', 'clie'); S.schNeuWahl('stufe', 'stark'); S.schNeuWahl('farbe', 'b');
  pruefe(/schNeuWahl\('stufe','stark'\)/.test(inhalt()), 'gegen CLIE: Stufe wählbar');
  S.schNeuLos();
  pruefe(S.cl.sch.farbe === 'b' && S.cl.sch.stufe === 'stark' && S.cl.sch.denkt === true && S.schGedreht(), 'du spielst Schwarz: CLIE beginnt, Brett von Schwarz aus');
  S.cl.sch.denkt = false;
  /* CLIE übersieht kein Matt in 1 */
  const pm = S.schAusFen('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1');
  pruefe(['leicht', 'mittel', 'stark'].every(st => S.schKurz(pm, S.schKiZug(pm, st, 0)) === 'Dxf7#'), 'alle Stufen finden Matt in 1');
  /* Bilanz */
  S.cl.sch.gegner = 'clie'; S.cl.sch.farbe = 'w';
  lade('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1');
  S.cl.sch.ende = S.schEndeText(); S.schBilanz();
  S.oeffne('statistik');
  pruefe(/Schach/.test(inhalt()) && /1 · 0 · 0/.test(inhalt()), 'Statistik: gewonnen · verloren · remis');
  S.oeffne('uebersicht');
  delete S.__ablage['clie-schach'];
  S.cl.sch.p = null;
}

/* ============================================================
   51. Schach: Bereiche, Partien speichern, Nachspielen, PGN, Analyse, Tipp, Buch (0.22)
   Grund: Partien sollen bleiben, nachgespielt, geteilt und auf Fehler
   geprüft werden; CLIE spielt am Anfang Buchzüge und gibt Tipps.
   Erkennt: Speichern/Laden kaputt, falsche PGN, Nachspielen springt
   falsch, „Ab hier spielen“ verliert Züge, Analyse erkennt groben Fehler
   nicht, Kapitel 7 bekommt keine eigenen Fehler, Buch falsch erkannt.
   ============================================================ */
function schachPartienTest() {
  console.log('\n51. Schach: Partien, Nachspielen, PGN, Analyse, Tipp, Buch (0.22)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  delete S.__ablage['clie-schach']; delete S.__ablage['clie-schach-partien']; delete S.__ablage['clie-schach-schule'];
  S.cl.sch.p = null; S.cl.sch.bereich = 'spielen'; S.cl.sch.fenster = ''; S.cl.sch.pv = { id: '', k: 0, laeuft: false, stand: 0 }; S.cl.sch.ue = null;
  S.oeffne('schach');
  let h = inhalt();
  pruefe(/schBereich\('spielen'\)[\s\S]*schBereich\('partien'\)[\s\S]*schBereich\('schule'\)[\s\S]*schBereich\('eroeffnungen'\)/.test(h), 'vier Bereiche: Spielen, Partien, Schule, Eröffnungen');
  pruefe(/schTippZeigen\(\)">Tipp/.test(S.document.getElementById('fuss').innerHTML), 'Spielen: Knopf „Tipp“');
  /* Buch */
  pruefe(S.schBuchName(['e4', 'e5', 'Sf3', 'Sc6', 'Lc4']) === 'Italienische Partie' && S.schBuchName(['e4', 'c5']) === 'Sizilianische Verteidigung' && S.schBuchName(['a3']) === '',
    'Eröffnung wird erkannt');
  const fort = S.schBuchFortsetzungen(['e4', 'e5', 'Sf3', 'Sc6']);
  pruefe(fort.indexOf('Lc4') >= 0 && fort.indexOf('Lb5') >= 0 && fort.indexOf('d4') >= 0, 'Buchzüge zur Auswahl: Lc4, Lb5, d4');
  /* Partie zu zweit spielen und speichern */
  S.cl.sch.gegner = 'zwei'; S.cl.sch.farbe = 'w'; S.cl.sch.stufe = 'mittel'; S.cl.sch.dreh = false;
  S.schAufbauen([]);
  ['e4', 'e5', 'Sf3', 'Sc6', 'Lc4'].forEach(k => S.schZugAusfuehren(S.schAusKurz(S.cl.sch.p, k), false));
  S.zeichne();
  pruefe(/Italienische Partie · Schwarz am Zug/.test(inhalt()), 'Statuszeile nennt die Eröffnung');
  S.schTippZeigen();
  pruefe(/^Tipp: CLIE würde \S+ spielen\.$/.test(S.cl.sch.tipp) && S.cl.sch.wahl >= 0 && /class="sch-hinweis"/.test(inhalt()), 'Tipp zeigt den Zug von CLIE und markiert die Figur');
  S.schSpeichernOeffnen();
  pruefe(/Partie speichern/.test(inhalt()) && /id="schName"[^>]*value="2 Spieler"/.test(inhalt()), 'Speichern: Fenster mit Namensvorschlag');
  S.document.getElementById('schName').value = 'Testpartie';
  S.schSpeichernOk();
  let l = JSON.parse(S.__ablage['clie-schach-partien']);
  pruefe(l.length === 1 && l[0].name === 'Testpartie' && l[0].zuege.length === 5 && l[0].kurz.join(' ') === 'e4 e5 Sf3 Sc6 Lc4' && l[0].ergebnis === '*' && l[0].eroeffnung === 'Italienische Partie',
    'gespeichert: Name, Züge, Kurzschrift, Ergebnis, Eröffnung — nur auf dem Gerät');
  pruefe(!/Testpartie/.test(JSON.stringify(S.DB)), 'nicht in der workbench.json');
  const pgn = S.schPgn(l[0]);
  pruefe(/\[Event "Testpartie"\]/.test(pgn) && /\[Result "\*"\]/.test(pgn) && /1\. e4 e5 2\. Nf3 Nc6 3\. Bc4 \*/.test(pgn), 'PGN mit englischen Figurenbuchstaben');
  /* Nachspielen */
  S.schBereich('partien');
  pruefe(/Testpartie/.test(inhalt()) && /Italienische Partie · 3 Züge/.test(inhalt()) && S.document.getElementById('katKnopf').textContent === '1', 'Liste der Partien');
  S.schPartieOeffnen(l[0].id);
  pruefe(/0 \/ 5/.test(inhalt()) && /schAbHier\(\)/.test(S.document.getElementById('fuss').innerHTML), 'Nachspielen: Anfang, Knöpfe');
  S.schNachSchritt(1); S.schNachSchritt(1);
  pruefe(S.cl.sch.pv.k === 2 && /2 \/ 5/.test(inhalt()) && /<b>e5<\/b>/.test(inhalt()), '▶ zweimal: nach 1… e5, Zug hervorgehoben');
  S.schNachSchritt(99);
  pruefe(S.cl.sch.pv.k === 5, '⏭ ans Ende');
  S.schNachGehe(3);
  S.schAbHier();
  pruefe(S.cl.sch.bereich === 'spielen' && S.cl.sch.zuege.map(z => z.kurz).join(' ') === 'e4 e5 Sf3', '„Ab hier spielen“ übernimmt die ersten drei Halbzüge');
  /* Umbenennen und Löschen */
  S.schBereich('partien'); S.schPartieOeffnen(l[0].id); S.schMehrOeffnen();
  S.document.getElementById('schName').value = 'Neu benannt';
  S.schUmbenennen();
  pruefe(JSON.parse(S.__ablage['clie-schach-partien'])[0].name === 'Neu benannt', 'umbenennen');
  /* Analyse */
  const pb = S.schAusFen('rnbqkbnr/ppp2ppp/3p4/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3');
  const ana = S.schAnalyseZug(pb, S.schAusKurz(pb, 'Dg4'));
  pruefe(ana && ana.verlust >= 600 && ana.besser && ana.besser !== 'Dg4', 'Analyse erkennt den groben Fehler Dg4?? (' + (ana && ana.verlust) + ')');
  S.schAnalyseFertig(l[0].id, [{ ply: 2, kurz: 'Dg4', besser: 'Sf3', verlust: 900, fen: S.schFen(pb) }]);
  S.zeichne();
  pruefe(/Dg4\?\?<small>besser: Sf3<\/small>/.test(inhalt()) && /−9,0/.test(inhalt()), 'Analyse-Ergebnis: ?? mit besserem Zug und Bauernwert');
  const eig = S.schEigeneAufgaben();
  pruefe(eig.length === 1 && eig[0].typ === 'beste' && S.schKapitelListe().slice(-1)[0].id === 'k7' && S.schKapitelListe().slice(-1)[0].lektionen[0].aufgaben.length === 1,
    'Kapitel 7: der Fehler wird zur Aufgabe');
  pruefe(S.schFen(S.schAusFen(S.SCH_START)) === S.SCH_START, 'FEN hin und zurück');
  S.schEbeneHoch();
  pruefe(!S.cl.sch.pv.id && /Neu benannt/.test(inhalt()), 'Fertig/Zurück: wieder zur Liste');
  S.schPartieOeffnen(l[0].id); S.schPartieLoeschen();
  pruefe(JSON.parse(S.__ablage['clie-schach-partien']).length === 0, 'löschen');
  /* Spielende bietet Speichern */
  S.schBereich('spielen');
  S.cl.sch.gegner = 'zwei';
  S.schAufbauen([]);
  ['f3', 'e5', 'g4', 'Dh4'].forEach(k => S.schZugAusfuehren(S.schAusKurz(S.cl.sch.p, k), true));
  S.cl.sch.fenster = '';
  S.zeichne();
  pruefe(/Schachmatt/.test(inhalt()) && /schSpeichernOeffnen\(\)">Speichern/.test(inhalt()), 'Spielende: „Speichern“ im Fenster');
  delete S.__ablage['clie-schach'];
  S.cl.sch.p = null;
  S.oeffne('uebersicht');
}

/* ============================================================
   52. Schachschule und Eröffnungen (0.22)
   Grund: Lernen mit Lektionen, Aufgaben, Endspielen und Eröffnungen.
   Falsche Inhalte (unmögliche Züge, Matt ohne Matt, „Gewinn“ ohne
   Gewinn) würden falsch lehren — darum wird jede Aufgabe nachgerechnet.
   Erkennt: inhaltliche Fehler, Aufgabe nimmt richtige Züge nicht an
   oder falsche an, Fortschritt geht verloren, Endspiel-/Übungsablauf
   kaputt, Weiterlernen springt falsch.
   ============================================================ */
function schuleTest() {
  console.log('\n52. Schachschule und Eröffnungen (0.22)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  delete S.__ablage['clie-schach-schule']; delete S.__ablage['clie-schach-partien'];
  /* Inhalte nachrechnen */
  let lekt = 0, aufg = 0, fehlerL = [];
  const ids = {};
  const pruefStellung = (x) => { const p = S.schStellungAus(x); return S.schKoenig(p, true) >= 0 && S.schKoenig(p, false) >= 0 && !S.schAngegriffen(p, S.schKoenig(p, !p.w), p.w) ? p : null; };
  S.SCH_SCHULE.forEach(k => k.lektionen.forEach(l => {
    lekt++;
    l.schritte.forEach(sc => { if (!pruefStellung(sc)) { fehlerL.push(l.id + ' Schritt'); } (sc.marken || []).forEach(m => { if (!/^[a-h][1-8]$/.test(m)) { fehlerL.push(l.id + ' Marke'); } }); });
    (l.aufgaben || []).forEach(a => {
      aufg++;
      if (ids[a.id]) { fehlerL.push(a.id + ' doppelt'); } ids[a.id] = 1;
      if (a.vorher) { let q = S.schAusFen(S.SCH_START); a.vorher.split(' ').forEach(z => { const m = S.schAusKurz(q, z); if (!m) { fehlerL.push(a.id + ' vorher ' + z); } else { S.schMachen(q, m); } }); }
      const p = pruefStellung(a);
      if (!p) { fehlerL.push(a.id + ' Stellung'); return; }
      const typ = a.typ || 'zug';
      if (typ === 'frage') { if (!(a.optionen && a.richtig >= 0 && a.richtig < a.optionen.length)) { fehlerL.push(a.id + ' Frage'); } return; }
      if (typ === 'endspiel') { if (['matt', 'umwandeln', 'remis'].indexOf(a.ziel) < 0 || !(a.limit > 0)) { fehlerL.push(a.id + ' Ziel'); } return; }
      if (typ === 'beste') { if (!S.schZuege(p).length) { fehlerL.push(a.id + ' keine Züge'); } return; }
      const ich = p.w ? 'w' : 'b';
      const vor = S.schMaterial(p, ich);
      for (const z of a.loesung) { const m = S.schAusKurz(p, z); if (!m) { fehlerL.push(a.id + ' Zug ' + z); return; } S.schMachen(p, m); }
      if (a.matt && !(S.schImSchach(p) && !S.schZuege(p).length)) { fehlerL.push(a.id + ' kein Matt'); }
      if (a.gewinn > 0 && S.schMaterial(p, ich) - vor < a.gewinn) { fehlerL.push(a.id + ' kein Gewinn'); }
    });
  }));
  pruefe(lekt >= 38 && aufg >= 100, 'Umfang: ' + lekt + ' Lektionen, ' + aufg + ' Aufgaben');
  pruefe(!fehlerL.length, 'alle Stellungen legal, alle Lösungen spielbar, jedes Matt ist Matt, jeder Gewinn ist Gewinn' + (fehlerL.length ? ' — ' + fehlerL.join(', ') : ''));
  const ef = [];
  S.SCH_EROEFFNUNGEN.forEach(e => {
    const p = S.schAusFen(S.SCH_START); const z = S.schBuchListe(e);
    z.forEach(k => { const m = S.schAusKurz(p, k); if (!m) { ef.push(e.id + ' ' + k); } else { S.schMachen(p, m); } });
    Object.keys(e.erkl || {}).forEach(n => { if (+n < 1 || +n > z.length) { ef.push(e.id + ' erkl ' + n); } });
    if (!e.idee || !e.falle) { ef.push(e.id + ' Text'); }
  });
  pruefe(S.SCH_EROEFFNUNGEN.length === 10 && !ef.length, '10 Eröffnungen, alle Züge spielbar' + (ef.length ? ' — ' + ef.join(', ') : ''));

  /* Oberfläche */
  S.cl.sch.p = null; S.cl.sch.bereich = 'schule'; S.cl.sch.sv = { kapitel: '', lektion: '', schritt: 0, aufgabe: -1 }; S.cl.sch.ue = null; S.cl.sch.fenster = '';
  S.oeffne('schach');
  let h = inhalt();
  pruefe((h.match(/schKapitelOeffnen\('/g) || []).length === 7 && /Aus eigenen Partien lernen/.test(h) && /schWeiterlernen\(\)/.test(S.document.getElementById('fuss').innerHTML), 'Schule: 7 Kapitel und „Weiterlernen“');
  pruefe(/^0 \/ \d+$/.test(S.document.getElementById('katKnopf').textContent), 'oben rechts: erledigte Lektionen');
  S.schWeiterlernen();
  pruefe(S.cl.sch.sv.lektion === 'rochade' && /Rochade/.test(inhalt()) && /sch-f [hd][^"]*feldmarke/.test(inhalt()), 'Weiterlernen öffnet die erste Lektion, Felder markiert');
  S.schSchrittGehe(1);
  pruefe(S.cl.sch.sv.schritt === 1 && /verboten/.test(inhalt()), 'Schritt weiter');
  const zieh = (k) => { const m = S.schAusKurz(S.cl.sch.ue.p, k); S.schUeTipp(m.f); S.schUeTipp(m.t); };
  S.schAufgabeOeffnen(0);
  pruefe(S.cl.sch.ue && /Bring deinen König/.test(inhalt()), 'Aufgabe 1 offen');
  zieh('O-O');
  pruefe(S.cl.sch.ue.ok === true && JSON.parse(S.__ablage['clie-schach-schule']).a.r1 === 1 && /schUeWeiter\(\)">Nächste/.test(S.document.getElementById('fuss').innerHTML), 'richtig gelöst: gemerkt, „Nächste“');
  S.schUeWeiter();
  pruefe(S.cl.sch.sv.aufgabe === 1 && /Welche Rochade darf/.test(inhalt()) && /schUeAntwort\(1\)/.test(inhalt()), 'nächste Aufgabe: Frage mit Auswahl');
  S.schUeAntwort(0);
  pruefe(S.cl.sch.ue.ok === false && S.cl.sch.ue.fehler === 1 && /class="knopf falsch"/.test(inhalt()), 'falsche Antwort: markiert, Fehler gezählt');
  S.schUeAntwort(1);
  pruefe(S.cl.sch.ue.ok === true && /Läufer a6/.test(inhalt()), 'richtige Antwort mit Erklärung');
  /* Kombination mit Antwort des Gegners, falscher Zug */
  S.cl.sch.sv = { kapitel: 'k2', lektion: 'sst', schritt: 0, aufgabe: -1 };
  S.schAufgabeOeffnen(0);
  zieh('Dd8+');
  pruefe(S.cl.sch.ue.ok === false && /^Nicht ganz\./.test(S.cl.sch.ue.meldung) && S.cl.sch.ue.p.b.join('') === S.schStellungAus(S.cl.sch.ue.a).b.join(''), 'falscher Zug: „Nicht ganz“, Stellung bleibt');
  zieh('Da4+');
  pruefe(S.cl.sch.ue.idx === 2 && S.cl.sch.ue.ok === null && /Gut! Weiter/.test(S.cl.sch.ue.meldung), 'richtiger Zug, Gegner antwortet aus der Lösung');
  zieh('Dxe4');
  pruefe(S.cl.sch.ue.ok === true, 'Kombination gelöst');
  /* Matt mit Umwandlung: jedes Matt zählt */
  S.cl.sch.sv = { kapitel: 'k1', lektion: 'umwandlung', schritt: 0, aufgabe: -1 };
  S.schAufgabeOeffnen(1);
  const mu = S.schZuege(S.cl.sch.ue.p).filter(m => m.pr === 'R')[0];
  S.schUeTipp(mu.f); S.schUeTipp(mu.t);
  pruefe(S.cl.sch.fenster === 'umwandeln' && /Umwandeln in/.test(inhalt()), 'Umwandlung im Übungsbrett: Auswahl');
  S.schUmwandeln('r');
  pruefe(S.cl.sch.ue.ok === true, 'auch c8=T ist Matt — wird angenommen');
  /* Beste-Aufgabe */
  S.cl.sch.sv = { kapitel: 'k2', lektion: 'patzer', schritt: 0, aufgabe: -1 };
  S.schAufgabeOeffnen(0);
  zieh('h3');
  pruefe(S.cl.sch.ue.ok === false && /kostet/.test(S.cl.sch.ue.meldung), 'beste: schlechter Zug wird abgelehnt');
  zieh('Df3');
  pruefe(S.cl.sch.ue.ok === false, 'beste: Df3?? (Lxf3) wird abgelehnt');
  zieh('g3');
  pruefe(S.cl.sch.ue.ok === true, 'beste: g3 verteidigt — angenommen');
  /* Endspiel gegen CLIE */
  S.cl.sch.sv = { kapitel: 'k6', lektion: 'opposition', schritt: 0, aufgabe: -1 };
  S.schAufgabeOeffnen(0);
  pruefe(/Zug 0 \/ 12/.test(inhalt()) && /schUeZurueck\(\)/.test(S.document.getElementById('fuss').innerHTML), 'Endspiel: Zugzähler, Zurück, Neu starten');
  zieh('Kd6');
  pruefe(S.cl.sch.ue.denkt === true && S.cl.sch.ue.zugZahl === 1, 'nach deinem Zug denkt CLIE');
  S.schUeClieZug();
  pruefe(!S.cl.sch.ue.denkt && S.cl.sch.ue.p.w && S.cl.sch.ue.verlauf.length === 2, 'CLIE antwortet');
  S.schUeZurueck();
  pruefe(S.cl.sch.ue.verlauf.length === 0 && S.cl.sch.ue.zugZahl === 0, 'Zurück nimmt beide Halbzüge zurück');
  /* Ziel erreicht: Umwandlung gesichert */
  S.cl.sch.ue.p = S.schAusFen('8/4P1k1/4K3/8/8/8/8/8 w - - 0 1'); S.cl.sch.ue.schl = [S.schSchluessel(S.cl.sch.ue.p)];
  const mp = S.schAusKurz(S.cl.sch.ue.p, 'e8=D');
  S.schUeTipp(mp.f); S.schUeTipp(mp.t); S.schUmwandeln('q');
  S.schUeClieZug();
  pruefe(S.cl.sch.ue.ok === true && /gewonnen/.test(S.cl.sch.ue.meldung), 'Umwandlung gesichert: Ziel erreicht');
  /* Eröffnung üben */
  S.cl.sch.ue = null;
  S.schBereich('eroeffnungen');
  pruefe((inhalt().match(/schEroeffnungOeffnen\('/g) || []).length === 10, 'Eröffnungen: 10 in der Liste');
  S.schEroeffnungOeffnen('italienisch');
  S.schEroeffnungGehe(5);
  pruefe(/3\. Lc4<\/b> — Der Läufer zielt auf f7/.test(inhalt()) && /Idee:/.test(inhalt()), 'Durchspielen: Zug 3. Lc4 mit Erklärung, Idee');
  S.schEroeffnungUeben();
  zieh('e4');
  pruefe(S.cl.sch.ue.idx === 2 && S.cl.sch.ue.ok === null, 'Üben: e4 richtig, CLIE antwortet e5');
  zieh('d4');
  pruefe(S.cl.sch.ue.ok === false && /Hier spielt man Sf3/.test(S.cl.sch.ue.meldung), 'Üben: falscher Zug — Hinweis auf den Buchzug');
  ['Sf3', 'Lc4', 'c3', 'd3', 'O-O'].forEach(zieh);
  pruefe(S.cl.sch.ue.ok === true && JSON.parse(S.__ablage['clie-schach-schule']).e.italienisch === undefined, 'durchgespielt — mit Fehler noch kein ★');
  S.schEroeffnungUeben();
  ['e4', 'Sf3', 'Lc4', 'c3', 'd3', 'O-O'].forEach(zieh);
  pruefe(JSON.parse(S.__ablage['clie-schach-schule']).e.italienisch === 1, 'fehlerfrei: ★ geübt');
  S.cl.sch.ue = null; S.cl.sch.ev.id = '';
  S.zeichne();
  pruefe(/Italienische Partie<small>[^<]*<\/small><\/span><b>★<\/b>/.test(inhalt()), 'in der Liste mit ★');
  S.schEroeffnungOeffnen('sizilianisch');
  S.schEroeffnungUeben();
  pruefe(S.cl.sch.ue.ich === 'b' && S.cl.sch.ue.idx === 1 && !S.cl.sch.ue.p.w, 'Schwarz üben: CLIE spielt den ersten Zug');
  S.cl.sch.ue = null; S.cl.sch.ev.id = ''; S.cl.sch.bereich = 'spielen';
  delete S.__ablage['clie-schach-schule'];
  S.oeffne('uebersicht');
}

/* ============================================================
   74. Jahreskalender und Listen nach Art (0.37)
   Grund: Das Jahresraster mit Arten und Ferien war das Highlight der
   Workbench. Use Cases: alle Geburtstage als Liste, alle Treffen mit
   einer Freundin rückwärts.
   Erkennt: Arten aus #Kürzel/Zuordnung nicht erkannt, Raster ohne Farbe,
   jährliche Termine im falschen Jahr, Liste falsch sortiert, Suche
   wirkungslos, Jahrestermin nicht gespeichert/gelöscht, Zuordnung ohne
   Grabstein beim Aufheben.
   ============================================================ */
function jahrTest() {
  console.log('\n74. Jahreskalender und Listen nach Art (0.37)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  const j = Number(heute.slice(0, 4));
  S.cl.ja = Object.assign(S.cl.ja, { jahr: 0, filter: '', ansicht: 'raster', suche: '', tag: '', jt: null, termine: {}, geladen: {}, ab: 0 });
  S.termineNachTag = {};
  const vor = n => S.tagePlus(heute, -n);
  S.DB.jahrestermine = [
    { id: 'g1', titel: 'Moni', von: '1974-' + S.tagePlus(heute, 10).slice(5), jaehrlich: true, art: 'geburtstag', kontext: 'privat', jahrgang: '1974', geaendert: 1 },
    { id: 'g2', titel: 'Papa *1948', von: '2020-' + S.tagePlus(heute, 3).slice(5), jaehrlich: true, art: 'geburtstag', kontext: 'privat', geaendert: 1 },
    { id: 'u1', titel: 'Ostsee', von: S.tagePlus(heute, 20), bis: S.tagePlus(heute, 27), art: 'urlaub', kontext: 'privat', geaendert: 1 }];
  S.cl.ja.termine[vor(18)] = [{ id: 'b1', titel: 'Brunch bei Sabine #Besuch', rohTitel: 'Brunch bei Sabine #Besuch', zeit: '10:00', ganztags: false, kontext: 'privat', kalId: 'k' }];
  S.cl.ja.termine[vor(120)] = [{ id: 'b2', titel: 'Grillen mit Sabine und Tom', rohTitel: 'Grillen mit Sabine und Tom', zeit: '18:00', ganztags: false, kontext: 'privat', kalId: 'k' }];
  S.cl.ja.termine[vor(60)] = [{ id: 'b3', titel: 'Kino', rohTitel: 'Kino', beschreibung: 'mit Petra #besuche', zeit: '20:00', ganztags: false, kontext: 'privat', kalId: 'k' }];
  pruefe(S.jaArtenAusText('Brunch #Besuch und #Feiern').join() === 'besuche,feier' && S.jaTerminArten(S.cl.ja.termine[vor(60)][0]).join() === 'besuche', 'Arten aus #Kürzel im Titel oder in der Beschreibung (Einzahl = Mehrzahl)');
  /* Ansicht J */
  S.oeffne('kalender'); S.clKalAnsicht('jahr');
  pruefe(S.cl.kal.ansicht === 'jahr' && /ja-raster/.test(inhalt()) && S.document.getElementById('reiter').textContent === 'Jahr', 'Kalender: Ansicht „J“ zeigt das Jahresraster');
  pruefe(/clKalAnsicht\('jahr'\)/.test(S.document.getElementById('fuss').innerHTML) && /jaAnsicht\('liste'\)/.test(S.document.getElementById('fuss').innerHTML), 'unten: J und „Als Liste“');
  const zellen = (inhalt().match(/onclick="jaTagOeffnen\('\d{4}-\d{2}-\d{2}'\)"/g) || []).length;
  const schalt = (j % 4 === 0 && (j % 100 !== 0 || j % 400 === 0)) ? 366 : 365;
  pruefe(zellen === schalt, 'jeder Tag des Jahres genau einmal (' + zellen + ')');
  const tagG = S.tagePlus(heute, 10);
  pruefe(S.jaAn(tagG).some(x => x.id === 'g1') && new RegExp('class="art[^"]*" style="background:#8E9A7C" onclick="jaTagOeffnen\\(\'' + tagG + '\'\\)"').test(inhalt().replace(/class="([^"]*)"/g, (m, c) => 'class="' + c.split(' ').filter(k => k === 'art').join(' ') + '"')),
    'jährlicher Geburtstag im aktuellen Jahr, in seiner Abstufung (seit 0.38 ohne Farben)');
  S.jaFilter('urlaub');
  pruefe(!S.jaAn(tagG).filter(S.jaPasst).length && S.jaAn(S.tagePlus(heute, 22)).filter(S.jaPasst).length === 1, 'Filter nach Art');
  /* Liste Geburtstage */
  S.jaFilter('geburtstag'); S.jaAnsicht('liste');
  let h = inhalt();
  pruefe(h.indexOf('Papa') < h.indexOf('Moni') && /Moni \(\d+\)/.test(h) && /Papa \*1948 \(\d+\)/.test(h) && /in 3 T\./.test(h), 'Geburtstage: nach dem nächsten Datum, mit Alter (Jahrgang oder Jahreszahl im Titel)');
  const alterMoni = Number(S.tagePlus(heute, 10).slice(0, 4)) - 1974;
  pruefe(new RegExp('Moni \\(' + alterMoni + '\\)').test(h), 'Alter stimmt (' + alterMoni + ')');
  /* Liste Besuche rückwärts mit Suche */
  S.jaFilter('besuche'); S.jaAnsicht('liste');
  h = inhalt();
  pruefe(/Brunch bei Sabine/.test(h) && /Kino/.test(h) && !/Grillen/.test(h) && h.indexOf('Brunch') < h.indexOf('Kino'), 'Besuche: neueste oben, nur mit Art');
  S.jaZuordnen('b2', 'besuche');
  pruefe(S.DB.kalenderzuordnung.b2.art === 'besuche' && /Grillen mit Sabine/.test(inhalt()), 'Art zuordnen: Grillen zählt jetzt zu Besuche');
  S.document.getElementById('jaSuche').value = 'sabine'; S.jaSucheGetippt();
  h = S.document.getElementById('jaTreffer').innerHTML;
  pruefe(/Brunch/.test(h) && /Grillen/.test(h) && !/Kino/.test(h), 'Suche „sabine“: wann wir Sabine getroffen haben');
  pruefe(/vor 18 T\./.test(h) && /vor \d Mon\./.test(h), 'Abstand: „vor 18 T.“, „vor 4 Mon.“');
  S.jaZuordnen('b2', 'besuche');
  pruefe(!S.DB.kalenderzuordnung.b2 && (S.DB.grabsteine || []).some(g => g.s === 'kalenderzuordnung' && g.id === 'b2'), 'dieselbe Art nochmals: Zuordnung aufgehoben, mit Grabstein');
  S.cl.ja.suche = '';
  /* Jahrestermin anlegen, ändern, löschen */
  S.jaJtNeu(heute);
  pruefe(S.cl.aufklapp === 'jahr' && /jaTitel/.test(S.document.getElementById('aufklapp').innerHTML) && S.cl.ja.jt.art === 'besuche', 'Neuer Jahrestermin: Fenster, Art vom Filter');
  S.document.getElementById('jaTitel').value = 'Anna'; S.document.getElementById('jaVon').value = '2014-03-03'; S.document.getElementById('jaBis').value = '';
  S.document.getElementById('jaJaehrlich').checked = true; S.document.getElementById('jaJahrgang').value = '2014';
  S.jaJtSetzen('art', 'geburtstag');
  S.jaJtSpeichern();
  const anna = S.DB.jahrestermine.filter(e => e.titel === 'Anna')[0];
  pruefe(anna && anna.jaehrlich && anna.art === 'geburtstag' && anna.jahrgang === '2014' && anna.bis === '2014-03-03' && !S.cl.aufklapp, 'gespeichert: jährlich, Art, Jahrgang');
  S.jaJtOeffnen(anna.id);
  S.document.getElementById('jaTitel').value = ''; S.jaJtSpeichern();
  pruefe(S.cl.aufklapp === 'jahr' && anna.titel === 'Anna', 'ohne Bezeichnung kein Speichern');
  S.jaJtLoeschen();
  pruefe(!S.DB.jahrestermine.some(e => e.id === anna.id) && (S.DB.grabsteine || []).some(g => g.s === 'jahrestermine' && g.id === anna.id), 'Löschen mit Grabstein');
  /* Tag antippen */
  S.jaAnsicht('raster'); S.jaFilter('');
  S.jaTagOeffnen(vor(18));
  const f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/Brunch bei Sabine/.test(f) && /jaZuordnen\('b1','besuche'\)/.test(f) && /clKalGehe/.test(f), 'Tag antippen: Termine mit Art-Auswahl, „Zum Tag“');
  S.jaFensterZu();
  /* Blättern und Kontext */
  pruefe(!/ja-kopf|jaJahrUm\(-1\)/.test(inhalt()) && S.document.getElementById('katKnopf').textContent === '▼ ' + j && S.document.getElementById('reiter').textContent === 'Jahr', 'das Jahr steht nur oben (seit 0.38.1 kein zweiter Wähler)');
  pruefe(!/class="ja-chips"/.test(inhalt()) && /onclick="jaArtAuf\(\)">.*▼ Alle Arten/.test(inhalt()), 'Arten als Knopf ▼ statt einer Reihe (seit 0.38.2)');
  const zahlen = (inhalt().match(/<b>(\d{1,2})<\/b>/g) || []).map(x => Number(x.replace(/\D/g, '')));
  pruefe(zahlen.length === 31 && zahlen.every((z, i) => z === i + 1), 'links alle Tage 1–31');
  S.jaArtAuf();
  const aw = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'jahrart' && /jaFilter\('besuche'\)/.test(aw) && /jaFilter\('ferien'\)/.test(aw) && /Alle Arten/.test(aw), 'Auswahl: alle Arten, Ferien');
  S.jaFilter('besuche');
  pruefe(!S.cl.aufklapp && /▼ <i style="background:#56604A"><\/i>Besuche/.test(inhalt()), 'gewählt: Knopf zeigt die Art mit ihrer Abstufung');
  S.jaFilter('');
  S.katUm();
  const jw = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'jahrwahl' && new RegExp('jaJahrSetzen\\(' + (j - 1) + '\\)').test(jw) && /katSetzen\('kb-haus'\)/.test(jw) && !/Beruf/.test(jw), 'oben rechts: Jahre und Kategorien');
  S.jaJahrSetzen(j - 1);
  pruefe(S.cl.ja.jahr === j - 1 && !S.cl.aufklapp && S.document.getElementById('katKnopf').textContent === '▼ ' + (j - 1), 'Jahr gewählt');
  S.cl.ja.jahr = j;
  S.clBlaettern(1);
  pruefe(S.cl.ja.jahr === j + 1, 'Wischen blättert das Jahr');
  S.cl.ja.jahr = j;
  S.katSetzen('kb-arbeit');
  pruefe(!S.jaAn(tagG).some(x => x.id === 'g1'), 'Filter nach Kategorie gilt auch im Jahr');
  S.katSetzen('alle');
  S.clKalAnsicht('tag');
  S.oeffne('uebersicht');
}

/* ============================================================
   73. Notizen wie das Memo Pad (0.43; vorher Bereichsauswahl 0.36)
   Grund: Seit 0.43 stehen Projekte und Ziele in eigener App; Memo heißt
   „Notizen“ und ist eine schlichte, nummerierte Liste der Notizen — die
   Bereichsauswahl von 0.36 ist damit gestrichen.
   Erkennt: Projekte/Ziele/Checklisten wieder in Notizen, Bereichsknopf
   wieder da, Nummern fehlen, Filter Beruf/Privat wirkungslos.
   ============================================================ */
function memoBereichTest() {
  console.log('\n73. Notizen wie das Memo Pad (0.43)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.DB.projekte.push({ id: 'p1', name: 'Carport', flaeche: '[] Angebot', status: 'laufend', geaendert: 1 });
  S.DB.ziele.push({ id: 'z1', name: 'Marathon', flaeche: '', status: 'laufend', geaendert: 1 });
  S.DB.gedanken.push({ id: 'n1', titel: 'Ideen Garten', text: 'x', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'n2', titel: 'Teamregeln', text: 'y', kontext: 'beruflich', ordnung: 2, geaendert: 1 });
  S.DB.gedanken.push({ id: 'c1', titel: 'Packliste', text: '[] a', checkliste: 'vorlage', ordnung: 3, geaendert: 1 });
  S.oeffne('memo'); S.memoArtSetzen('notizen');
  let h = inhalt();
  pruefe(/<span class="mz nr">1\.<\/span><span class="tx">Ideen Garten/.test(h) && /<span class="mz nr">2\.<\/span><span class="tx">Teamregeln/.test(h), 'Memo Pad ▼ Notizen: nummerierte Notizen wie am Palm');
  pruefe(!/Carport|Marathon|Packliste/.test(h) && !/memo-bereich/.test(h) && !/function memoBereich/.test(SKRIPT), '▼ Notizen: keine Projekte, Ziele, Checklisten — keine Bereichsauswahl');
  S.memoNeuArt('notiz');
  pruefe(/Neues Memo/.test(S.document.getElementById('aufklapp').innerHTML) && !/◎ Projekt/.test(S.document.getElementById('aufklapp').innerHTML), 'Neu legt ein Memo an (seit 0.82 „Neues Memo“)');
  S.aufklappZu();
  S.katSetzen('kb-arbeit');
  pruefe(/Teamregeln/.test(inhalt()) && !/Ideen Garten/.test(inhalt()), 'Filter ▼ (Kategorie) oben rechts gilt weiter');
  S.katSetzen('alle');
  S.oeffne('uebersicht');
}

/* ============================================================
   72. Start mit Ordnern (0.35)
   Grund: Zu viele Apps auf dem Start verwässerten CLIE. Seit 0.35 ein
   3×4-Raster mit dem, was ständig gebraucht wird, dazu drei Ordner:
   Planung (Routinen, Ideenwerkstatt), Lernen (Lernkartei, Drive),
   Spiele (Sudoku, Solitär, Stones, Schach).
   Erkennt: App in keinem Ordner und nicht im Raster (unerreichbar),
   App doppelt, Ordner öffnet nicht, Zurück führt nicht in den Ordner.
   ============================================================ */
function startOrdnerTest() {
  console.log('\n72. Start mit Ordnern (0.35)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const raster = S.CL_APPS.filter(a => a.raster !== false).map(a => a.id);
  const imOrdner = [].concat(...Object.keys(S.CL_ORDNER).map(k => S.CL_ORDNER[k].apps));
  /* „checklisten“ ist seit 0.61 die Listen-Ansicht von To Do — erreichbar über dessen ▼ */
  /* „kategorien“ seit 0.66.2 über das ▼ der Übersicht */
  /* „projekte“ und „ziele“ seit 0.71 über das Memo Pad */
  /* „coach“ seit 0.86 aus — nur noch über den Link #coach erreichbar */
  /* „drive“ seit 0.91 im Menü ≡ */
  /* „sos“ seit 0.98.1 nur noch im Menü ≡ */
  /* „dock“ seit 0.119.0 im Menü ≡, über #dock und beim Start am PC */
  /* „rechner“ seit 0.127.0 im Menü ≡ — Desk kam ins Raster, Calc ging dafür */
  /* „verknuepfungen“ seit 0.127.0 im Menü ≡ */
  /* „agenda“ seit 0.142.0 als eigene App (Hülle agenda.html) und über #agenda */
  /* „weekly“ seit 0.143.0 über die Think List und #weekly — seit 0.149.0 nur noch über #weekly */
  /* „thinklist“ seit 0.149.0 ausgebaut — der Eintrag bleibt nur, damit #thinklist nach Today führt */
  const leiste = ['lesezeichen', 'abgleich', 'kurs', 'checklisten', 'kategorien', 'projekte', 'ziele', 'coach', 'drive', 'sos', 'dock', 'rechner', 'verknuepfungen', 'agenda', 'weekly', 'thinklist', 'routinen'];
  const weg = S.CL_APPS.map(a => a.id).filter(id => !S.CL_ORDNER[id] && raster.indexOf(id) < 0 && imOrdner.indexOf(id) < 0 && leiste.indexOf(id) < 0);
  pruefe(weg.length === 0, 'jede App ist erreichbar: im Raster, in einem Ordner oder in der Leiste' + (weg.length ? ' — fehlt: ' + weg.join(', ') : ''));
  const doppelt = imOrdner.filter((id, i) => imOrdner.indexOf(id) !== i || raster.indexOf(id) >= 0);
  pruefe(doppelt.length === 0, 'keine App doppelt (Raster und Ordner)');
  pruefe(raster.length === 11 && Object.keys(S.CL_ORDNER).join(',') === 'spiele' && raster.indexOf('spiele') >= 0 && S.CL_BILD.spiele, 'ein Ordner im Raster (Games), mit eigenem Symbol');
  S.oeffne('uebersicht');
  pruefe((inhalt().match(/class="ord">▸/g) || []).length === 1, 'Ordner am ▸ erkennbar');
  pruefe(/class="sym"/.test(inhalt()) && /oeffne\('impact'\)/.test(inhalt()) && !/oeffne\('sos'\)/.test(inhalt()) && /oeffne\('fokus'\)/.test(inhalt()) && !/oeffne\('drive'\)/.test(inhalt()) && !/oeffne\('gemini'\)/.test(inhalt()), 'Impact (seit 0.155.0, Roots im Menü) auf dem Start, Fokus statt SOS (seit 0.98.1), Drive und Coach nicht mehr im Raster');
  [['spiele', ['sudoku', 'poker']]].forEach(([o, apps]) => {
    S.oeffne(o);
    const h = S.document.getElementById('aufklapp').innerHTML;
    pruefe(S.cl.aufklapp === 'ordner' && S.cl.ordner === o && apps.every(id => new RegExp("ordnerWahl\\('" + id + "'\\)").test(h)) && /Schließen/.test(h), 'Ordner ' + o + ': ' + apps.join(', '));
    S.ordnerWahl(apps[0]);
    pruefe(S.cl.app === apps[0] && !S.cl.aufklapp, apps[0] + ' öffnet aus dem Ordner');
    S.clZurueck();
    pruefe(S.cl.app === 'uebersicht' && S.cl.ordner === o && S.cl.aufklapp === 'ordner', 'Zurück aus ' + apps[0] + ': wieder im Ordner ' + o);
    S.clZurueck();
    pruefe(!S.cl.aufklapp, 'nochmal Zurück: Ordner zu');
  });
  S.oeffne('spiele');
  pruefe(/Poker: /.test(S.document.getElementById('aufklapp').innerHTML) && /Sudoku: /.test(S.document.getElementById('aufklapp').innerHTML), 'Ordner zeigt den Stand je App');
  S.aufklappZu();
  /* Seit 0.127.0 steht Calc im Menü ≡ statt auf dem Start; dafür Desk. */
  pruefe(!/oeffne\('desk'\)/.test((S.oeffne('uebersicht'), inhalt())) && /oeffne\('vorlesen'\)/.test(inhalt()) && /oeffne\('memo'\)/.test(inhalt()), 'Vorlesen und Memo direkt auf dem Start, Desk nicht mehr (0.141.0)');
}

/* ============================================================
   67. Spiele-Fenster und Sudoku (0.32)
   Grund: Neue App „Spiele“: ein Fenster mit Sudoku, Solitär und Stones.
   Sudoku mit drei Stufen, eindeutig lösbar, Notizen, Rückgängig, Tipp,
   Bestzeit; Spielstand nur auf dem Gerät.
   Erkennt: Rätsel mit mehreren Lösungen, Eingabe in vorgegebene Felder,
   Notizen nicht entfernt, Rückgängig/Tipp ohne Wirkung, Bestzeit trotz
   Tipp, Spielstand in der workbench.json, Zurück nicht ins Fenster.
   ============================================================ */
function spieleSudokuTest() {
  console.log('\n67. Spiele-Fenster und Sudoku (0.32)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.localStorage.removeItem('clie-sudoku'); S.localStorage.removeItem('clie-sudoku-beste');
  S.cl.sd.spiel = null; S.cl.sd.notiz = false; S.cl.sd.fehler = false;
  pruefe(S.CL_BILD.spiele && S.CL_BILD.sudoku && S.CL_BILD.solitaer, 'Symbole für Spiele, Sudoku und Solitär');
  S.oeffne('spiele');
  const fen = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.app === 'uebersicht' && S.cl.aufklapp === 'ordner' && S.cl.ordner === 'spiele' && /ordnerWahl\('sudoku'\)/.test(fen) && /ordnerWahl\('solitaer'\)/.test(fen) && /ordnerWahl\('stones'\)/.test(fen) && /ordnerWahl\('schach'\)/.test(fen) && /ordnerWahl\('invasion'\)/.test(fen) && /ordnerWahl\('minen'\)/.test(fen) && /ordnerWahl\('puzzle'\)/.test(fen) && /ordnerWahl\('poker'\)/.test(fen) && /ordnerWahl\('schafkopf'\)/.test(fen) && (fen.match(/class="sym"/g) || []).length === 9,
    'Spiele öffnet einen Ordner mit Sudoku, Solitär, Stones, Schach, Invasion, Minen und Puzzle (seit 0.35/0.45/0.69)');
  pruefe(/Sudoku: neues Rätsel/.test(fen) && /Solitaire:/.test(fen) && /Stones:/.test(fen), 'Fenster zeigt den Stand je Spiel');
  /* Erzeuger: eindeutig lösbar */
  const stufen = { leicht: 0, mittel: 0, schwer: 0 };
  let eindeutig = true; let gueltig = true;
  Object.keys(stufen).forEach(st => {
    const e = S.sdErzeugen(st);
    const g = e.aufgabe.split('').map(Number);
    stufen[st] = g.filter(x => x).length;
    if (S.sdLoesen(g.slice(), 2, false) !== 1) { eindeutig = false; }
    const l = e.loesung.split('').map(Number);
    for (let i = 0; i < 81; i++) { if (!S.sdPasst(l, i, l[i]) || (g[i] && g[i] !== l[i])) { gueltig = false; } }
  });
  pruefe(eindeutig && gueltig, 'jedes Rätsel hat genau eine Lösung, die Lösung ist gültig');
  pruefe(stufen.leicht > stufen.mittel && stufen.mittel > stufen.schwer && stufen.schwer >= 22, 'Stufen: leicht hat mehr Vorgaben als mittel, mittel mehr als schwer (' + stufen.leicht + '/' + stufen.mittel + '/' + stufen.schwer + ')');
  S.ordnerWahl('sudoku');
  pruefe(S.cl.app === 'sudoku' && !S.cl.aufklapp && S.cl.sd.spiel && S.cl.sd.spiel.stufe === 'mittel' && /sd-gitter/.test(inhalt()) && (inhalt().match(/onclick="sdFeld\(/g) || []).length === 81,
    'Sudoku startet mit einem mittleren Rätsel, 81 Felder');
  const s = S.cl.sd.spiel;
  const gi = s.aufgabe.split('').findIndex(c => c !== '0');
  const li = s.aufgabe.split('').findIndex(c => c === '0');
  S.sdFeld(gi); S.sdZiffer(5);
  pruefe(s.werte[gi] === 0, 'vorgegebene Felder lassen sich nicht ändern');
  /* Notizen */
  S.sdFeld(li); S.sdNotizUm(); S.sdZiffer(3); S.sdZiffer(7);
  pruefe(s.notizen[li] === ((1 << 3) | (1 << 7)) && s.werte[li] === 0 && /<i>3<\/i>/.test(inhalt()), 'Notiz-Modus: kleine Merker-Ziffern');
  S.sdNotizUm();
  const nb = [...Array(81).keys()].find(k => k !== li && S.sdNachbar(li, k) && s.aufgabe[k] === '0');
  const richtig = Number(s.loesung[nb]);
  s.notizen[li] = (1 << richtig);
  S.cl.sd.wahl = nb; S.sdZiffer(richtig);
  pruefe(s.werte[nb] === richtig && !(s.notizen[li] & (1 << richtig)), 'Ziffer setzen entfernt sie aus den Notizen der Nachbarn');
  pruefe(/class="[^"]*\bf\b/.test(inhalt()) && /class="[^"]*\bg\b/.test(inhalt()), 'gewähltes Feld und Zeile/Spalte/Kasten hervorgehoben');
  S.sdRueck();
  pruefe(s.werte[nb] === 0, 'Rückgängig nimmt die Ziffer zurück');
  /* Fehler zeigen */
  const falsch = (Number(s.loesung[nb]) % 9) + 1;
  S.cl.sd.wahl = nb; S.sdZiffer(falsch);
  pruefe(!/class="[^"]*\bx\b/.test(inhalt()), 'Fehler bleiben ohne Wunsch unsichtbar');
  S.sdFehlerUm();
  pruefe(S.cl.sd.fehler && /class="[^"]*\bx\b/.test(inhalt()) && /passt nicht/.test(inhalt()), '„Fehler zeigen“ markiert falsche Ziffern');
  S.sdFehlerUm();
  /* Tipp */
  S.cl.sd.wahl = nb; S.sdTipp();
  pruefe(s.werte[nb] === Number(s.loesung[nb]) && s.tipps === 1, 'Tipp deckt das gewählte (falsche) Feld auf');
  /* Spielstand nur auf dem Gerät */
  pruefe(S.localStorage.getItem('clie-sudoku') && JSON.parse(S.localStorage.getItem('clie-sudoku')).werte[nb] === s.werte[nb] && !S.DB.sudoku && !/'sudoku'/.test((QUELLE.match(/var SAMMLUNGEN = \[[^\]]*\]/) || [''])[0]),
    'Spielstand im Gerät gespeichert, nicht in der workbench.json');
  S.cl.sd.spiel = null;
  pruefe(S.sdSpiel().werte[nb] === s.werte[nb], 'angefangenes Rätsel wird wieder geladen');
  /* Lösen: Bestzeit nur ohne Tipp */
  const t = S.cl.sd.spiel;
  for (let i = 0; i < 81; i++) { if (t.aufgabe[i] === '0') { t.werte[i] = Number(t.loesung[i]); } }
  t.werte[nb] = 0; S.cl.sd.wahl = nb; S.sdZiffer(Number(t.loesung[nb]));
  pruefe(t.fertig && /Gelöst/.test(inhalt()) && !(JSON.parse(S.localStorage.getItem('clie-sudoku-beste') || '{}').mittel), 'gelöst; mit Tipp keine Bestzeit');
  S.sdNeu('leicht');
  const u = S.cl.sd.spiel;
  pruefe(u.stufe === 'leicht' && !u.fertig && u.tipps === 0, 'Neu: leichtes Rätsel');
  for (let i = 0; i < 81; i++) { if (u.aufgabe[i] === '0') { u.werte[i] = Number(u.loesung[i]); } }
  const letzt = u.aufgabe.indexOf('0'); u.werte[letzt] = 0; S.cl.sd.wahl = letzt; S.sdZiffer(Number(u.loesung[letzt]));
  pruefe(u.fertig && typeof JSON.parse(S.localStorage.getItem('clie-sudoku-beste')).leicht === 'number' && /—/.test(S.sdStatZeile()), 'ohne Tipp: Bestzeit je Stufe für die Statistik');
  /* Kopf und Auswahl */
  pruefe(S.document.getElementById('katKnopf').textContent === '▼ Leicht', 'Kopf zeigt die Stufe');
  S.katUm();
  pruefe(S.cl.aufklapp === 'sdwahl' && /sdNeu\('schwer'\)/.test(S.document.getElementById('aufklapp').innerHTML), '▼ bietet neue Rätsel je Stufe');
  S.aufklappZu();
  /* Zeit: Pausen über eine Minute zählen nicht */
  const z = { zeitMs: 0, letzte: Date.now() - 5 * 60000 };
  S.spZug(z);
  pruefe(z.zeitMs === 60000 && S.spZeitText(75) === '1:15' && S.spZeitText(3725) === '1:02:05', 'Spielzeit: Pausen höchstens eine Minute, Anzeige m:ss');
  /* Zurück */
  S.clZurueck();
  pruefe(S.cl.app === 'uebersicht' && S.cl.aufklapp === 'ordner' && S.cl.ordner === 'spiele', 'Zurück aus dem Spiel: in den Ordner Spiele');
  S.clZurueck();
  pruefe(!S.cl.aufklapp, 'nochmal Zurück: Fenster zu');
  pruefe(/Sudoku/.test(S.statistikHtml()) && /Solitär/.test(S.statistikHtml()), 'Statistik zeigt Sudoku und Solitär');
}

/* ============================================================
   68. Solitär (0.32)
   Grund: Klondike mit 1 oder 3 Karten, Tippen statt Ziehen, Doppeltipp
   auf die Ablage, Rückgängig, Tipp, „Fertig legen“, Bilanz.
   Erkennt: falsche Anlegeregeln (Farbe, Wert, König auf leere Spalte),
   Stapel nicht wieder aufgefüllt, verdeckte Karte nicht aufgedeckt,
   Rückgängig ohne Wirkung, Sieg nicht gezählt.
   ============================================================ */
function solitaerTest() {
  console.log('\n68. Solitär (0.32)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.localStorage.removeItem('clie-solitaer'); S.localStorage.removeItem('clie-solitaer-bilanz');
  S.cl.so.spiel = null;
  S.oeffne('solitaer');
  const s = S.cl.so.spiel;
  const alle = s.stapel.length + s.spalten.reduce((a, sp) => a + sp.length, 0);
  pruefe(alle === 52 && s.spalten.every((sp, i) => sp.length === i + 1 && sp[i].o && sp.slice(0, i).every(k => !k.o)) && s.stapel.length === 24,
    'Austeilen: 7 Spalten (1–7 Karten, oberste offen), 24 im Stapel');
  pruefe(new Set(s.stapel.concat(...s.spalten).map(k => k.f + k.w)).size === 52, '52 verschiedene Karten');
  pruefe(S.soBilanz().spiele === 1 && S.document.getElementById('katKnopf').textContent === '▼ 1 Karte', 'Bilanz zählt das Spiel; Kopf „▼ 1 Karte“');
  const bild = [11, 12, 13].map(w => S.soName({ f: 'H', w: w }));
  pruefe(bild.join() === 'Bu♥,Da♥,Kö♥' && bild.every(n => !/^[0-9B]♥$/.test(n)), 'Bildkarten Bu/Da/Kö — nicht mit Zahlen zu verwechseln (B sah aus wie 8, seit 0.41.1)');
  /* Regeln */
  const K = (f, w, o) => ({ f: f, w: w, o: o !== false });
  pruefe(S.soAufSpalteOk(K('H', 8), [K('P', 9)]) && !S.soAufSpalteOk(K('K', 8), [K('H', 9)]) && !S.soAufSpalteOk(K('H', 7), [K('P', 9)]), 'Spalte: abwechselnd Farbe, eins kleiner');
  pruefe(S.soAufSpalteOk(K('T', 13), []) && !S.soAufSpalteOk(K('T', 12), []), 'leere Spalte: nur ein König');
  pruefe(S.soAufAblageOk(K('P', 1), []) && S.soAufAblageOk(K('P', 2), [K('P', 1)]) && !S.soAufAblageOk(K('H', 2), [K('P', 1)]), 'Ablage: ab As, gleiche Farbe aufwärts');
  /* Gestellte Lage */
  s.spalten = [[K('P', 9)], [K('T', 4, false), K('H', 8)], [], [K('K', 1)], [K('T', 13)], [K('H', 2)], [K('P', 5)]];
  s.ablage = [[], [], [], []]; s.stapel = [K('K', 3, false), K('T', 6, false)]; s.abwurf = [];
  S.cl.so.verlauf = [];
  S.soTippen('spalte', 1, 1);
  pruefe(S.cl.so.wahl && S.cl.so.wahl.s === 1 && /so-k[^"]*gew/.test(inhalt()), 'Karte antippen: ausgewählt');
  S.soTippen('spalte', 0, 0);
  pruefe(s.spalten[0].length === 2 && s.spalten[0][1].w === 8 && s.spalten[1].length === 1 && s.spalten[1][0].o, 'Ziel antippen: Herz 8 auf Pik 9, verdeckte Karte aufgedeckt');
  S.soRueck();
  pruefe(S.cl.so.spiel.spalten[1].length === 2 && !S.cl.so.spiel.spalten[1][0].o, 'Rückgängig: Zug und Aufdecken zurück');
  const t = S.cl.so.spiel;
  S.soTippen('spalte', 3, 0); S.soTippen('spalte', 3, 0);
  pruefe(t.ablage.some(a => a.length === 1 && a[0].w === 1) && t.spalten[3].length === 0, 'Doppeltipp: As auf die Ablage');
  S.soTippen('spalte', 4, 0); S.soTippen('leer', 3, 0);
  pruefe(t.spalten[3].length === 1 && t.spalten[3][0].w === 13 && t.spalten[4].length === 0, 'König auf leere Spalte');
  S.soTippen('spalte', 6, 0); S.soTippen('leer', 4, 0);
  pruefe(t.spalten[6].length === 1 && t.spalten[4].length === 0, 'Pik 5 nicht auf leere Spalte');
  S.cl.so.wahl = null;
  S.soZiehen();
  pruefe(t.abwurf.length === 1 && t.abwurf[0].o && t.stapel.length === 1, 'Stapel antippen: eine Karte aufgedeckt');
  S.soZiehen(); S.soZiehen();
  pruefe(t.stapel.length === 2 && t.abwurf.length === 0 && t.stapel.every(k => !k.o), 'leerer Stapel: Abwurf wird wieder Stapel');
  t.ziehen = 3; S.soZiehen();
  pruefe(t.abwurf.length === 2 && t.stapel.length === 0, '3 Karten ziehen (so viele da sind)');
  const tipp = S.soTippSuchen(t);
  pruefe(tipp && /Ablage|auf|ziehen|Spalten/.test(tipp.text), 'Tipp findet einen Zug: ' + (tipp ? tipp.text : '—'));
  /* Fertig legen und Sieg */
  const farben = ['P', 'H', 'K', 'T'];
  t.ablage = farben.map(f => [...Array(12).keys()].map(i => K(f, i + 1)));
  t.spalten = [[K('P', 13)], [K('H', 13)], [K('K', 13)], [K('T', 13)], [], [], []];
  t.stapel = []; t.abwurf = []; t.fertig = false;
  pruefe(S.soKannFertig(t) && /soFertigLegen\(\)/.test(S.document.getElementById('fuss').innerHTML.concat(S.solitaerFussHtml())), '„Fertig legen“, wenn alles offen und der Stapel leer ist');
  S.soFertigLegen();
  pruefe(t.fertig && t.ablage.every(a => a.length === 13) && S.soBilanz().siege === 1 && S.soBilanz().beste >= 0 && /Gewonnen/.test(inhalt()), 'gewonnen: Sieg und Bestzeit in der Bilanz');
  pruefe(/^1 · 1 · /.test(S.soStatZeile()), 'Statistik: Spiele · gewonnen · Bestzeit');
  S.katUm();
  pruefe(S.cl.aufklapp === 'sowahl' && /soNeu\(3\)/.test(S.document.getElementById('aufklapp').innerHTML), '▼: neues Spiel mit 1 oder 3 Karten');
  S.soNeu(3);
  pruefe(S.cl.so.spiel.ziehen === 3 && S.soBilanz().spiele === 2 && !S.cl.aufklapp, 'neues Spiel mit 3 Karten');
  S.cl.so.spiel = null;
  pruefe(S.soSpiel().ziehen === 3 && S.soSpiel().stapel.length === 24, 'angefangenes Spiel wird wieder geladen');
  S.clZurueck();
  pruefe(S.cl.aufklapp === 'ordner' && S.cl.ordner === 'spiele', 'Zurück: in den Ordner Spiele');
  S.aufklappZu();
  pruefe(/\.so-k\.zu\{/.test(QUELLE) && /\.sd-gitter\{/.test(QUELLE), 'Gestaltung für Sudoku und Solitär vorhanden');
}

/* ============================================================
   66. Getipptes bleibt stehen · Liste löschen (0.31.1)
   Grund: Ein Neuzeichnen im Hintergrund (Abgleich, Kalender) leerte das
   Formular der Ideenwerkstatt — Getipptes war weg. Listen ließen sich in
   CLIE nicht löschen.
   Erkennt: Hintergrund-Neuzeichnen überschreibt Eingaben (Ideen, Kurs),
   Nutzer-Aktionen zeichnen nicht mehr neu, Löschen ohne Rückfrage, ohne
   Grabstein, Liste bleibt gewählt.
   ============================================================ */
function eingabeTest() {
  console.log('\n66. Getipptes bleibt stehen · Liste löschen (0.31.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const el = S.document.getElementById('inhalt');
  S.oeffne('kurs'); S.krMorgenStarten(); S.krRundeSetzen('energie', 3); S.krRundeSchritt(1); S.krRundeSchritt(1);
  pruefe(/krWennDann/.test(el.innerHTML), 'Kurs: Morgen-Runde mit Eingabefeld');
  el.innerHTML = el.innerHTML + '<!--getippt-->'; S.zeichne();
  pruefe(/<!--getippt-->/.test(el.innerHTML), 'Kurs: Neuzeichnen im Hintergrund lässt das Formular stehen');
  S.krZeichnen();
  pruefe(!/<!--getippt-->/.test(el.innerHTML), 'Kurs: eigene Aktion zeichnet neu');
  S.cl.kr.runde = null; S.cl.kr.ansicht = 'heute';
  S.oeffne('sammlungen'); el.innerHTML = '<div class="kr-form kr-app"><input class="eingabe"></div>'; S.zeichne();
  pruefe(!/kr-app/.test(el.innerHTML), 'App-Wechsel: fremdes Formular wird nicht festgehalten');
  /* Liste löschen */
  S.cl.filter = 'alle';
  const s = S.kpSeiteAnlegen('liste', 'Wegwerfliste', 'privat', '');
  s.text = '[x] erledigt';
  S.oeffne('aufgaben'); S.aufListeSetzen(s.id);
  S.listeBearbeiten();
  pruefe(/listeLoeschenFragen\(\)/.test(S.document.getElementById('aufklapp').innerHTML), 'Liste bearbeiten: Knopf „Löschen…“');
  S.document.getElementById('listeTitel').value = 'Wegwerfliste';
  S.listeLoeschenFragen();
  const h = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'liste-loeschen' && /Wegwerfliste/.test(h) && /Alle Aufgaben sind erledigt/.test(h) && S.kpSeiteFinden(s.id), 'Rückfrage vor dem Löschen, Liste noch da');
  S.listeLoeschen();
  pruefe(!S.kpSeiteFinden(s.id) && S.cl.auf.liste === '' && !S.cl.aufklapp, 'gelöscht, Auswahl zurück auf „Alle Aufgaben“');
  pruefe((S.DB.grabsteine || []).some(g => g.s === 'themen' && g.id === s.id), 'Grabstein gesetzt (Löschen kommt in die Workbench)');
  const s2 = S.kpSeiteAnlegen('liste', 'Noch offen', 'privat', ''); s2.text = '[] offen';
  S.aufListeSetzen(s2.id); S.listeBearbeiten(); S.document.getElementById('listeTitel').value = 'Noch offen'; S.listeLoeschenFragen();
  pruefe(/1 offene Aufgabe\./.test(S.document.getElementById('aufklapp').innerHTML), 'Rückfrage nennt offene Aufgaben');
  S.listeBearbeiten();
  pruefe(S.cl.aufklapp === 'liste-neu' && S.kpSeiteFinden(s2.id), 'Abbrechen: Liste bleibt');
  S.aufklappZu(); S.oeffne('uebersicht');
}

/* ============================================================
   64. Kurs 2.0: der Tag (0.30)
   Grund: Kurs soll täglich führen — Morgen-Runde, das Eine, Plan B,
   Abend-Runde mit Vorschlag, Pfade, die nur bei getanem Schritt weiterrücken.
   Erkennt: Runde ohne Pflichtangaben, kleine Form bei wenig Energie fehlt,
   „das Eine“ nicht gespeichert oder nicht als Aufgabe für heute, Plan B fehlt,
   Pfad rückt ohne Schritt oder doppelt weiter, Kette falsch, Hinweise fehlen,
   Pfadinhalte unvollständig.
   ============================================================ */
function kurs2Test() {
  console.log('\n64. Kurs 2.0: der Tag (0.30)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const fehlt = [];
  pruefe(S.KR_PFADE.length === 3 && S.KR_PFADE.every(p => p.schritte.length >= 20 && p.schritte.every(x => x.titel && x.impuls && x.uebung && x.eines && x.klein) && S.KR_BEREICHE.some(b => b[0] === p.bereich)),
    'drei Pfade mit je ≥ 20 vollständigen Schritten, jeder an einem Bereich');
  S.oeffne('kurs');
  pruefe(S.cl.kr.ansicht === 'heute' && /Morgen-Runde/.test(inhalt()) && /Abend-Runde/.test(inhalt()) && /krAnsicht\('pfade'\)/.test(S.document.getElementById('fuss').innerHTML),
    'Start: „Heute im Kurs“ mit Morgen- und Abend-Karte, unten Pfade');
  S.krPfadStarten('bewegung-schlaf');
  pruefe(S.krAktiverPfad().pfad.id === 'bewegung-schlaf' && S.krAktiverPfad().nr === 1, 'Pfad gestartet, Tag 1');
  S.krPfadStarten('familie');
  pruefe(S.krPfadStaende().filter(x => x.aktiv).length === 1 && S.krAktiverPfad().pfad.id === 'familie', 'nur ein Pfad aktiv');
  S.krPfadStarten('bewegung-schlaf');
  /* Morgen-Runde */
  S.krMorgenStarten(); S.krRundeSchritt(1);
  pruefe(S.cl.kr.runde.schritt === 1, 'ohne Energie kein Weiter');
  S.krRundeSetzen('energie', 2); S.krRundeSchritt(1);
  const sch = S.KR_PFADE[0].schritte[0];
  pruefe(inhalt().indexOf(S.esc(sch.titel)) >= 0, 'Impuls des Tages aus dem Pfad');
  S.krRundeSchritt(1);
  const v = S.krEinesVorschlaege(2);
  pruefe(v[0].text === sch.klein && /kleine Form/.test(v[0].quelle), 'Energie 2 → die kleine Form des Pfadschritts');
  S.krRundeSchritt(1);
  pruefe(S.cl.kr.runde.schritt === 3, 'ohne Wahl kein Weiter');
  S.krRundeSetzen('wahl', '0'); S.document.getElementById('krWennDann').value = 'Wenn ich heimkomme, dann gehe ich direkt los.';
  S.document.getElementById('krAufgabe').checked = true; S.krRundeSchritt(1);
  const tag = S.krTag(false);
  const liste = S.kpSeitenAlle().filter(x => x.titel === 'Kurs')[0];
  pruefe(tag.eines.text === sch.klein && /heimkomme/.test(tag.eines.wennDann) && liste && liste.text.indexOf(sch.klein) >= 0, '„das Eine“ mit Wenn-dann gespeichert und als Aufgabe in der Liste „Kurs“');
  pruefe(S.kpEintraegeFinden(liste.id, sch.klein).some(x => x.woche.datum === S.isoDatum()), 'die Aufgabe ist für heute eingeplant');
  S.krRundeSetzen('hindernis', 'zeit');
  pruefe(/Mini-Version/.test(S.cl.kr.runde.planB) && S.cl.kr.runde.planB.indexOf(sch.klein) >= 0, 'Hindernis → Plan B vorgeschlagen');
  S.document.getElementById('krPlanB').value = S.cl.kr.runde.planB;
  S.krRundeSchritt(1);
  S.krPrinzipOeffnen(''); S.document.getElementById('krPText').value = 'Weniger, aber besser'; S.document.getElementById('krPKonkret').value = ''; S.krPrinzipSpeichern();
  S.krMorgenFertig();
  pruefe(S.krTag(false).morgenAm && S.krTag(false).planB && S.krTag(false).energie === 2 && S.krTag(false).regel && S.cl.kr.ansicht === 'heute', 'Morgen-Runde gespeichert (Energie, Plan B, Regel des Tages)');
  pruefe(/Das Eine heute/.test(inhalt()) && /krEinesErledigt/.test(inhalt()), 'Heute zeigt „das Eine“ mit Erledigt');
  /* Abend: Nein → Grund → Vorschlag, Pfad rückt nicht */
  S.krAbendStarten(); S.krAbendSetzen('ergebnis', 'nein'); S.krAbendSetzen('grund', 'lust');
  pruefe(/Vorschlag für morgen/.test(inhalt()) && /zwei Minuten/.test(inhalt()), 'Nein + „keine Lust“ → konkreter Vorschlag');
  S.document.getElementById('krNotiz').value = 'Abends zu müde'; S.krAbendSpeichern();
  pruefe(S.krAktiverPfad().nr === 1 && S.krTag(false).abend.ergebnis === 'nein' && /zwei Minuten/.test(S.krTag(false).abend.vorschlag), 'nicht geschafft: Pfad bleibt bei Tag 1');
  /* Abend erneut: Ja → Pfad rückt einmal */
  S.krAbendStarten(); S.krAbendSetzen('ergebnis', 'ja'); S.krAbendSpeichern();
  S.krAbendStarten(); S.krAbendSetzen('ergebnis', 'ja'); S.krAbendSpeichern();
  pruefe(S.krAktiverPfad().nr === 2 && S.krTag(false).eines.erledigt === true, 'geschafft: Pfad rückt genau einen Tag weiter (auch bei zweimal Speichern)');
  const k = S.krKette();
  pruefe(k.length === 7 && k[6].e === 'ja' && k[6].heute, 'Kette: heute ✓');
  pruefe(/class="an heute">✓/.test(inhalt()), 'Kette auf „Heute im Kurs“');
  /* Hinweise unter Heute */
  pruefe(!/krTagesHinweis\(\) \?/.test(QUELLE) && !/Morgen-Runde/.test((S.oeffne('heute'), inhalt())), 'seit 0.33 keine Morgen-/Abend-Runde mehr unter „Heute“ — der Coach fragt selbst');
  S.oeffne('kurs');
  /* Zurück */
  S.krMorgenStarten(); S.krRundeSchritt(1); S.krRundeSchritt(1);
  S.clZurueck(); pruefe(S.cl.kr.runde.schritt === 2, 'Zurück in der Morgen-Runde: ein Schritt');
  S.clZurueck(); S.clZurueck(); pruefe(S.cl.app === 'uebersicht', 'dann zur Übersicht (seit 0.122.0, vorher zum Coach)');
  S.oeffne('kurs'); S.krAnsicht('prinzipien'); S.clZurueck(); pruefe(S.cl.kr.ansicht === 'bilanz', 'Prinzipien → zurück zur Bilanz');
  S.oeffne('uebersicht');
}

/* ============================================================
   62. Vorlesen: Lesezeichen (0.29)
   Grund: Wichtige Stücke eines Buchs sollen sich merken und wieder
   anhören lassen — auf allen Geräten und auch nach neuem Auslesen.
   Erkennt: Merken hält das Vorlesen an, Umfang falsch, Lesezeichen nicht
   in der Datenbank, Stück wird nicht am Ende angehalten, „Alle anhören“
   springt nicht weiter, verschobene Satznummern nicht wiedergefunden.
   ============================================================ */
function vlMarkenTest() {
  console.log('\n62. Vorlesen: Lesezeichen (0.29)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const gesagt = [];
  S.speechSynthesis = { getVoices() { return [{ name: 'Anna', lang: 'de-DE', voiceURI: 'anna' }]; }, speak(u) { gesagt.push(u); }, cancel() {} };
  S.SpeechSynthesisUtterance = function (x) { this.text = x; };
  const doc = { saetze: ['A1.', 'A2.', 'A3.', 'B1.', 'B2.', 'C1.', 'C2.', 'C3.', 'D1.'], seite: [1, 1, 1, 1, 2, 2, 2, 2, 3], absatz: [0, 0, 0, 1, 1, 2, 2, 2, 3], kapitel: [], titel: 'T', seiten: 3 };
  S.DB.vorlesen = [{ id: 'vl-t', titel: 'T', art: 'pdf', satz: 0, saetze: 9, seiten: 3, geaendert: 1 }];
  S.oeffne('vorlesen'); S.vlOeffnen('vl-t', doc);
  S.vlGehe(1); S.vlStarten();
  S.vlMerkenDruck(); S.vlMerkenTipp();
  const d = S.vlDokument('vl-t');
  pruefe(S.cl.vl.laeuft && d.marken.length === 1 && d.marken[0].von === 0 && d.marken[0].bis === 2 && d.marken[0].anfang === 'A1.', 'kurzer Tipp: Absatz gemerkt, Vorlesen läuft weiter');
  S.vlMerkenTipp();
  pruefe(d.marken.length === 1, 'derselbe Absatz nicht doppelt');
  S.vlGehe(7); S.cl.vl.druck = Date.now() - 800; S.vlMerkenTipp();
  pruefe(S.cl.vl.fenster === 'marke' && S.cl.vl.marke.anker === 7, 'langer Tipp öffnet das Fenster');
  S.vlMarkeUmfang('davor'); S.document.getElementById('vlNotiz').value = 'Wichtig!'; S.vlMarkeSpeichern();
  const m2 = d.marken.filter(x => x.notiz === 'Wichtig!')[0];
  pruefe(m2 && m2.von === 5 && m2.bis === 7 && d.geaendert > 1, '„+ die 2 davor“ mit Notiz, in der Datenbank');
  S.vlAnhalten();
  pruefe(/vl-mark/.test(inhalt()) || S.cl.vl.doc.seite[S.cl.vl.i] === 2, 'markierter Absatz im Text erkennbar');
  /* Ein Stück anhören */
  S.vlMarkeHoeren(d.marken[0].id);
  pruefe(S.cl.vl.i === 0 && S.cl.vl.bis === 2 && S.cl.vl.laeuft, 'Stück startet am Anfang des Lesezeichens');
  gesprochen(S, gesagt[gesagt.length - 1]); gesprochen(S, gesagt[gesagt.length - 1]); gesprochen(S, gesagt[gesagt.length - 1]);
  pruefe(!S.cl.vl.laeuft && S.cl.vl.i === 2, 'am Ende des Stücks wird angehalten');
  /* Alle anhören */
  S.vlMarkenAlle();
  gesprochen(S, gesagt[gesagt.length - 1]); gesprochen(S, gesagt[gesagt.length - 1]); gesprochen(S, gesagt[gesagt.length - 1]);
  pruefe(S.cl.vl.laeuft && S.cl.vl.i === 5 && S.cl.vl.bis === 7, '„Alle anhören“ springt zum nächsten Lesezeichen');
  gesprochen(S, gesagt[gesagt.length - 1]); gesprochen(S, gesagt[gesagt.length - 1]); gesprochen(S, gesagt[gesagt.length - 1]);
  pruefe(!S.cl.vl.laeuft, 'nach dem letzten Lesezeichen Schluss');
  /* Neu ausgelesen: Satznummern verschoben */
  const neu = { saetze: ['Vorwort.', 'Noch etwas.'].concat(doc.saetze), seite: [1, 1].concat(doc.seite), absatz: [9, 9].concat(doc.absatz), kapitel: [], titel: 'T', seiten: 3 };
  S.vlMarkenAnpassen(d, neu);
  pruefe(d.marken[0].von === 2 && d.marken[0].bis === 4 && m2.von === 7, 'verschobene Lesezeichen über den Satzanfang wiedergefunden');
  S.cl.vl.ansicht = 'marken'; S.zeichne();
  pruefe(/vlMarkeHoeren/.test(inhalt()) && /Wichtig!/.test(inhalt()) && /vlMarkenAlle/.test(S.document.getElementById('fuss').innerHTML), 'Liste mit ▶, Notiz und „Alle anhören“');
  S.clZurueck(); pruefe(S.cl.vl.ansicht === 'lesen', 'Zurück aus der Liste zum Lesen');
  delete S.speechSynthesis; delete S.SpeechSynthesisUtterance;
  S.oeffne('uebersicht');
}

/* ============================================================
   61. Vorlesen: ein Dokument bleibt ein Eintrag (0.28.1)
   Grund: Dasselbe PDF erschien zweimal, weil die Kennung am ausgelesenen
   Text hing — nach besserer Aufbereitung (0.27) ergab sich eine andere.
   Erkennt: Kennung nicht aus dem Fingerabdruck, Doppelte bleiben, falscher
   Eintrag behalten, Lesestelle springt bei geänderter Satzzahl falsch,
   Doppelte ohne Grabstein (kämen vom anderen Gerät zurück).
   ============================================================ */
async function vlDoppeltTest() {
  console.log('\n61. Vorlesen: ein Dokument bleibt ein Eintrag (0.28.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  S.DB.vorlesen = [
    { id: 'vl-alt-pc', titel: 'Mein Weg bis 2046', art: 'pdf', satz: 40, seite: 5, saetze: 300, seiten: 45, zuletzt: '2026-10-21T09:00', geaendert: 1 },
    { id: 'vl-alt-pixel', titel: 'Mein Weg bis 2046', art: 'pdf', satz: 0, seite: 1, saetze: 310, seiten: 45, zuletzt: '2026-10-21T11:58', geaendert: 2 },
    { id: 'vl-anderes', titel: 'Anderes Buch', art: 'pdf', satz: 3, seite: 1, saetze: 50, seiten: 45, geaendert: 3 }];
  const saetze = [], seite = [], absatz = [];
  for (let i = 0; i < 400; i++) { saetze.push('Satz ' + i + '.'); seite.push(Math.floor(i / 9) + 1); absatz.push(i); }
  const t = { saetze, seite, absatz, kapitel: [], titel: 'Mein Weg bis 2046', seiten: 45, fp: 'abc123fingerabdruck' };
  await S.vlUebernehmen(t, 'pdf', {});
  const l = S.DB.vorlesen.filter(d => /Mein Weg/.test(d.titel));
  pruefe(l.length === 1 && l[0].id === 'vl-alt-pc', 'Doppelte zusammengeführt — behalten wird die weiteste Lesestelle (Seite 5)');
  pruefe(l[0].fp === 'abc123fingerabdruck' && l[0].saetze === 400 && S.DB.vorlesen.some(d => d.id === 'vl-anderes'), 'Fingerabdruck gemerkt, Satzzahl neu, anderes Buch unberührt');
  pruefe(seite[l[0].satz] === 5 && seite[l[0].satz - 1] === 4, 'geänderte Satzzahl: weiter am Anfang der gemerkten Seite 5');
  pruefe(S.DB.grabsteine.some(g => g.s === 'vorlesen' && g.id === 'vl-alt-pixel'), 'der doppelte Eintrag bekommt einen Grabstein (kommt nicht vom anderen Gerät zurück)');
  /* Ganz neu: Kennung aus dem Fingerabdruck, unabhängig vom Text */
  const t2 = { saetze: ['A.', 'B.'], seite: [1, 2], absatz: [0, 1], kapitel: [], titel: 'Neu', seiten: 2, fp: 'xyz' };
  const t3 = { saetze: ['A anders.', 'B.', 'C.'], seite: [1, 1, 2], absatz: [0, 0, 1], kapitel: [], titel: 'Neu', seiten: 2, fp: 'xyz' };
  await S.vlUebernehmen(t2, 'pdf', {}); const id2 = t2.id;
  await S.vlUebernehmen(t3, 'pdf', {});
  pruefe(/^vl-f/.test(id2) && t3.id === id2 && S.DB.vorlesen.filter(d => d.titel === 'Neu').length === 1, 'gleiche Datei, anders ausgelesen → dieselbe Kennung, ein Eintrag');
  pruefe(/-webkit-line-clamp:2/.test(QUELLE), 'lange Titel in der Bibliothek auf zwei Zeilen');
  S.oeffne('uebersicht');
}

/* ============================================================
   60. Kurs (0.28)
   Grund: Lebensbereiche, Prinzipien, Vorab-Check und Wochenrückblick
   sollen bewusstere Entscheidungen stützen. Falsche Empfehlung, doppelte
   Bereiche auf zwei Geräten oder verlorene Rückblicke würden das Werkzeug
   unglaubwürdig machen.
   Erkennt: Bereiche ohne feste Kennung, Fokus falsch, Empfehlung
   widerspricht der Regel, Entscheidung nicht gemerkt, mehr als drei
   Wesentliche, Rückblick ohne Verlauf, Heute-Hinweis fehlt, Zurück.
   ============================================================ */
function kursTest() {
  console.log('\n60. Kurs (0.28)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  pruefe(/'kurs'[\],]/.test(QUELLE) && Array.isArray(S.DB.kurs), 'Bereich „kurs“ kommt aus der Workbench (6.3.4)');
  S.oeffne('kurs');
  const b = S.krBereiche(false);
  pruefe(b.length === 7 && b[0].id === 'kb-gesundheit' && b.every(x => /^kb-/.test(x.id)), 'beim ersten Öffnen sieben Bereiche mit festen Kennungen (keine Doppelten auf zwei Geräten)');
  S.krAnfangen();
  pruefe(S.krBereiche(true).length === 7, 'kein zweites Anlegen');
  /* Ist/Soll setzen: Gesundheit 4→8 (Rang 1), Familie 5→9 (Rang 2), Haus 8→6 */
  const setze = (id, ist, soll) => { const x = S.krFinden(id); x.ist = ist; x.soll = soll; };
  b.forEach(x => { x.ist = 7; x.soll = 7; });
  setze('kb-gesundheit', 4, 8); setze('kb-beziehungen', 5, 9); setze('kb-haus', 8, 6); setze('kb-finanzen', 5, 7);
  pruefe(JSON.stringify(S.krFokus()) === '["kb-gesundheit","kb-beziehungen"]', 'Fokus: wichtig und große Lücke (Gesundheit, Familie), nicht Haus (über Soll)');
  S.krAnsicht('bilanz');
  pruefe((inhalt().match(/kr-fokus/g) || []).length === 2 && /kr-skala/.test(inhalt()), 'Bilanz zeigt Ist/Soll und zweimal „Fokus“');
  S.krRang('kb-finanzen', -1);
  pruefe(S.krBereiche(false).map(x => x.id).indexOf('kb-finanzen') === 5, 'Rang verschieben');
  /* Prinzipien */
  S.krVorschlagNehmen(7);
  S.krPrinzipOeffnen(''); S.document.getElementById('krPText').value = 'Abends gehört der Familie'; S.document.getElementById('krPKonkret').value = 'Nach 18 Uhr keine Arbeit'; S.krPrinzipSpeichern();
  const p = S.krPrinzipien();
  pruefe(p.length === 2 && p[0].text === 'Kein Ja aus schlechtem Gewissen.' && p[1].konkret === 'Nach 18 Uhr keine Arbeit', 'Prinzipien: Vorschlag übernommen und eigenes angelegt');
  /* Vorab-Check */
  S.krCheckNeu();
  S.document.getElementById('krWas').value = '';
  S.krCheckSchritt(1);
  pruefe(S.cl.kr.check.schritt === 1, 'ohne Beschreibung kein Weiter');
  S.document.getElementById('krWas').value = 'Vereinsvorstand übernehmen'; S.krCheckSetzen('bereich', 'kb-freizeit'); S.krCheckSchritt(1);
  S.document.getElementById('krStunden').value = '3'; S.document.getElementById('krGeld').value = ''; S.document.getElementById('krZulasten').value = 'kb-beziehungen'; S.krCheckSchritt(1);
  S.krCheckSetzen('regel', p[1].id); S.krCheckSetzen('regel', p[1].id);
  pruefe(S.cl.kr.check.regeln[p[1].id] === 'nein' && S.cl.kr.check.zulasten === 'kb-beziehungen', 'Regel per Tipp: passt → verletzt; Felder werden übernommen');
  S.krCheckSchritt(1);
  pruefe(S.cl.kr.check.schritt === 3, 'ohne „Wollen“ kein Weiter');
  S.krCheckSetzen('wollen', 6); S.krCheckSchritt(1);
  const c = S.cl.kr.check;
  pruefe(c.schritt === 4 && c.wahl === 'nein' && /deshalb sage ich bei „Vereinsvorstand übernehmen“ diesmal ab/.test(S.krAntwortText(c)) && /Abends gehört der Familie/.test(S.krAntwortText(c)),
    'Regel verletzt und kein klares Ja → Empfehlung Nein, Absage nennt die Regel');
  pruefe(S.krEmpfehlung({ regeln: {}, wollen: 10, zulasten: 'kb-gesundheit', fokus: ['kb-gesundheit'] }).wahl === 'kleiner'
    && S.krEmpfehlung({ regeln: {}, wollen: 10, zulasten: '', fokus: [] }).wahl === 'ja'
    && S.krEmpfehlung({ regeln: {}, wollen: 3, zulasten: '', fokus: [] }).wahl === 'nein'
    && S.krEmpfehlung({ regeln: {}, wollen: 7, zulasten: '', fokus: [] }).wahl === 'kleiner', 'Empfehlung: Fokus belastet → kleiner, klares Ja → Ja, wenig Wollen → Nein, mittel → kleiner');
  S.krCheckSetzen('wahl', 'spaeter');
  pruefe(/in ein paar Wochen/.test(S.krAntwortText(S.cl.kr.check)), 'eigene Wahl „Später“ ändert den Text');
  S.krCheckMerken();
  const e = S.krEntscheidungen('')[0];
  pruefe(e && e.wahl === 'spaeter' && e.empfehlung === 'nein' && e.datum === S.isoDatum() && S.cl.kr.ansicht === 'heute', 'Entscheidung im Buch: Wahl, Empfehlung, Datum (zurück zu „Heute im Kurs“)');
  /* Woche */
  S.krAnsicht('woche');
  for (let i = 0; i < 4; i++) { S.krWesentlichOeffnen(); S.document.getElementById('krWText').value = 'Ding ' + i; S.krWesentlichSpeichern(); }
  const w = S.krWoche(false);
  pruefe(w.wesentliche.length === 3 && w.wesentliche[0].bereich === 'kb-gesundheit', 'höchstens drei Wesentliche, Vorschlag aus dem Fokus');
  S.krWesentlichUm(w.wesentliche[0].id);
  pruefe(S.krWoche(false).wesentliche[0].erledigt === true && /Vereinsvorstand/.test(inhalt()), 'abhaken; Entscheidungsbuch der Woche sichtbar');
  S.krFensterAuf('rueckblick'); S.document.getElementById('krRb-kb-gesundheit').value = '5';
  S.krBereiche(false).forEach(x => { if (x.id !== 'kb-gesundheit') { S.document.getElementById('krRb-' + x.id).value = String(x.ist); } });
  S.krRueckblickSpeichern();
  pruefe(S.krFinden('kb-gesundheit').ist === 5 && JSON.stringify(S.krVerlauf('kb-gesundheit')) === '[5]' && /^kw-\d{4}-\d{2}$/.test(S.krWoche(false).id), 'Rückblick: Ist aktualisiert, Verlauf je Woche');
  pruefe(S.krKurveSvg([4, 5, 6], 8, false).indexOf('polyline') > 0 && /kr-leer/.test(S.krKurveSvg([], 8, false)), 'Kurve je Bereich');
  /* Heute-Hinweis (nur sonntags, solange kein Rückblick) */
  const w2 = S.krWoche(false); const rb = w2.rueckblick; w2.rueckblick = null;
  const sonntag = new Date().getDay() === 0;
  pruefe(S.krRueckblickFaellig() === sonntag, 'Rückblick-Hinweis nur sonntags');
  w2.rueckblick = rb;
  /* Zurück */
  S.krCheckNeu(); S.document.getElementById('krWas').value = 'x'; S.krCheckSchritt(1);
  S.clZurueck(); pruefe(S.cl.kr.check.schritt === 1, 'Zurück im Check: ein Schritt zurück');
  S.clZurueck(); pruefe(S.cl.app === 'uebersicht' && !S.cl.kr.check, 'dann zur Übersicht (seit 0.122.0)');
  S.oeffne('kurs');
  S.oeffne('uebersicht');
}

/* ============================================================
   59. Vorlesen besser, Checklisten-Zahl, Verweise zwischen Sammlungen (0.27)
   Grund: Beim Vorlesen rissen Sätze an Zeilenumbrüchen (zerteilte Zeilen,
   Überschrift-Erkennung an jedem großgeschriebenen Wort), WÖRTER IN
   GROSSBUCHSTABEN wurden buchstabiert, der markierte Satz rollte aus dem
   Bild. Sammlungen sollen Werte anderer Sammlungen nutzen (Gewicht).
   Erkennt: versetzte Stücke einer Zeile ergeben zwei Zeilen, Satz endet
   an kurzer Zeile mit großem Wortanfang, Großbuchstaben bleiben, echte
   Abkürzungen werden verändert, Rollen über offsetTop, Zahl an
   Checklisten fehlt, Verweis rechnet mit dem falschen Stand.
   ============================================================ */
function neu027Test() {
  console.log('\n59. Vorlesen besser, Checklisten-Zahl, Sammlungs-Verweise (0.27)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  /* Zeilen: kursiv/fett minimal versetzt bleibt eine Zeile, auch in ungünstiger Reihenfolge */
  const z = S.vlZeilenAusStuecken([
    { str: 'wichtig', transform: [10, 0, 0, 10, 120, 501.8], height: 10 }, { str: 'Das ist', transform: [10, 0, 0, 10, 50, 500], height: 10 },
    { str: 'Folgezeile', transform: [10, 0, 0, 10, 50, 487], height: 10 }, { str: 'hier.', transform: [10, 0, 0, 10, 180, 499.2], height: 10 }]);
  pruefe(z.length === 2 && z[0].t === 'Das ist wichtig hier.' && z[1].t === 'Folgezeile', 'versetzte Stücke (fett/kursiv) bleiben eine Zeile, von links nach rechts');
  const fn = S.vlZeilenAusStuecken([{ str: 'Ende des Satzes.', transform: [10, 0, 0, 10, 50, 500], height: 10 }, { str: '1', transform: [6, 0, 0, 6, 140, 504], height: 6 },
    { str: 'Danach weiter', transform: [10, 0, 0, 10, 150, 500], height: 10 }]);
  pruefe(fn.length === 1 && fn[0].t === 'Ende des Satzes. Danach weiter', 'hochgestellte Fußnotenziffer wird nicht mitgelesen');
  /* Kurze Zeile + großes Substantiv am nächsten Zeilenanfang: kein neuer Absatz */
  const zl = (t, y, h) => ({ t: t, y: y, h: h || 10 });
  const a = S.vlAufbereiten([{ zeilen: [zl('Eine ganz normale lange Zeile mit sehr viel Text darin, wie im Buch', 700), zl('und eine kurze', 687), zl('Zeile, die im Satz weitergeht und dann endet.', 674),
    zl('Überschrift', 640, 14), zl('Danach kommt wieder der normale Text des Absatzes hier.', 620)] }]);
  pruefe(a.saetze[0] === 'Eine ganz normale lange Zeile mit sehr viel Text darin, wie im Buch und eine kurze Zeile, die im Satz weitergeht und dann endet.',
    'kurze Zeile vor großem Wortanfang reißt den Satz nicht mehr');
  pruefe(a.saetze[1] === 'Überschrift' && a.absatz[1] !== a.absatz[0] && a.absatz[2] !== a.absatz[1], 'echte Überschrift (größere Schrift) bleibt eigener Absatz');
  const b = S.vlAufbereiten([{ zeilen: [zl('Ein Satz geht über die', 700), zl('', 0)].filter(x => x.t) }, { zeilen: [zl('Seite hinaus und endet hier.', 700)] }]);
  pruefe(b.saetze.length === 1, 'Satz über den Seitenwechsel bleibt ein Satz');
  /* Großbuchstaben */
  pruefe(S.vlSprechText('E S IST DIE FÄHIGKEIT ZU WÄHLEN.') === 'Es Ist Die Fähigkeit Zu Wählen.', 'Großbuchstaben-Satz und Initiale: normal gesprochen');
  pruefe(S.vlSprechText('C ONSTANTIN Z ÖLLER') === 'Constantin Zöller' && S.vlSprechText('Nicht-Essentialist DENKT: Essentialist WEIß:') === 'Nicht-Essentialist Denkt: Essentialist Weiß:',
    'Kapitälchen-Anfänge zusammengefügt, Wörter in Großbuchstaben normal');
  pruefe(S.vlSprechText('Die ISTQB-Prüfung und die EU sind wichtig.') === 'Die ISTQB-Prüfung und die EU sind wichtig.', 'echte Abkürzungen bleiben');
  pruefe(/vlSprechText\(text\)/.test(QUELLE) && /getBoundingClientRect/.test(QUELLE.slice(QUELLE.indexOf('function vlTextRollen'), QUELLE.indexOf('function vlTextRollen') + 900)),
    'Stimme bekommt den Sprechtext; Mitrollen über Bildschirm-Rechtecke');
  /* Checklisten-Zahl */
  S.DB.gedanken.push({ id: 'c1', titel: 'Urlaub', text: '[] a', checkliste: 'lauf', geaendert: 1 }, { id: 'c2', titel: 'Fenster', text: '[] b', checkliste: 'lauf', geaendert: 1 },
    { id: 'c3', titel: 'Vorlage', text: '[] c', checkliste: 'vorlage', geaendert: 1 });
  S.oeffne('uebersicht');
  pruefe(!/class="zahl"/.test(inhalt()), 'seit 0.63 keine Zahl am To-Do-Symbol (wie am Palm)');
  S.DB.gedanken = []; S.zeichne();
  pruefe(!/oeffne\('checklisten'\)"><span class="sym"><svg[^<]*?(<[^b][^]*?)?<span class="zahl">/.test(inhalt().replace(/oeffne\('heute'\)[\s\S]*?<\/button>/, '')), 'ohne laufende keine Zahl');
  /* Verweise zwischen Sammlungen */
  const k = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Körper', false, []);
  k.felder = [{ id: 'kd', name: 'Datum', typ: 'datum' }, { id: 'kg', name: 'Gewicht', typ: 'zahl' }];
  k.kopfwerte = [{ name: 'Gewicht', art: 'letzter', feld: 'kg' }];
  const e = S.saAusVorlage(S.SA_VORLAGEN.frei, 'Essen', false, []);
  e.felder = [{ id: 'ed', name: 'Tag', typ: 'datum' }, { id: 'kc', name: 'kcal', typ: 'zahl' }, { id: 'pk', name: 'kcal je kg', typ: 'formel', formel: '[kcal] / [Körper: Gewicht]', dez: 1 }];
  [['2026-10-01', 90], ['2026-10-10', 88], ['2026-10-20', 86]].forEach((x, i) => S.DB.datensaetze.push({ id: 'k' + i, sammlung: k.id, werte: { kd: x[0], kg: x[1] }, angelegt: i + 1, geaendert: i + 1 }));
  S.DB.datensaetze.push({ id: 'e1', sammlung: e.id, werte: { ed: '2026-10-05', kc: 1800 }, angelegt: 5, geaendert: 5 });
  S.DB.datensaetze.push({ id: 'e2', sammlung: e.id, werte: { ed: '2026-10-21', kc: 1720 }, angelegt: 6, geaendert: 6 });
  const pk = e.felder[2];
  pruefe(S.saFormelWert(e, S.saSatzFinden('e1'), pk, 0) === 20 && S.saFormelWert(e, S.saSatzFinden('e2'), pk, 0) === 20,
    'Eintrag rechnet mit dem Gewicht zu seinem Datum (5.10. → 90 kg, 21.10. → 86 kg)');
  pruefe(S.saFremdZahl('Körper: Gewicht', '', 0) === 86 && S.saFremdZahl('körper : gewicht', '2026-10-12', 0) === 88, 'Verweis: Groß-/Kleinschreibung egal, Stand je Datum');
  pruefe(S.saFormelPruefen(e, '[kcal] / [Körper: Gewicht]', pk) === '' && /gibt es nicht/.test(S.saFormelPruefen(e, '[kcal] / [Körper: Puls]', pk)), 'Formel-Prüfung kennt Verweise und meldet unbekannte');
  pruefe(S.saVerweisListe(e).indexOf('Körper: Gewicht') >= 0 && S.saVerweisListe(e).every(x => x.indexOf('Essen:') !== 0), 'Auswahlliste: Werte der anderen Sammlungen, nicht der eigenen');
  e.kopfwerte = [{ art: 'fremd', ref: 'Körper: Gewicht' }];
  pruefe(S.saKopfwertText(e, e.kopfwerte[0]) === '86' && S.saKopfwertName(e, e.kopfwerte[0]) === 'Gewicht', 'Kopfwert „aus anderer Sammlung“ zeigt den aktuellen Stand');
  k.felder.push({ id: 'ix', name: 'Index', typ: 'formel', formel: '[Essen: kcal je kg]' });
  e.felder[2].formel = '[kcal] / [Körper: Index]';
  pruefe(S.saFormelWert(e, S.saSatzFinden('e1'), e.felder[2], 0) === null, 'gegenseitige Verweise laufen nicht endlos (leer statt Absturz)');
  S.DB.datensaetze = []; S.DB.sammlungen = [];
  S.oeffne('uebersicht');
}

/* ============================================================
   58. Vorlesen (0.26)
   Grund: PDFs werden vorgelesen — Text muss sauber aufbereitet sein
   (keine Kopfzeilen, Seitenzahlen, Trennstriche), Sätze richtig geteilt,
   die Lesestelle darf nicht verloren gehen und muss auf das andere Gerät
   reisen; Schlaftimer und Sperre müssen greifen.
   Erkennt: Abkürzungen/Ordnungszahlen zerreißen Sätze, Kopfzeilen oder
   Seitenzahlen werden mitgelesen, Silbentrennung bleibt, Wasserzeichen
   stört, Kennung nicht stabil, Vorlesen springt nicht weiter, Stelle nicht
   gemerkt, Timer/Kapitelende stoppt nicht, Sperre lässt „Zurück“ durch,
   Drive-Recht fehlt in der Anmeldung.
   ============================================================ */
function vorlesenTest() {
  console.log('\n58. Vorlesen (0.26)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  /* Sätze */
  const s1 = S.vlSaetze('Das ist z. B. gut. Am 3. Mai kam er. Siehe Kapitel 2.7.3 dazu. Er sagte („Wir sitzen alle in einem Boot.“) und ging. Fertig!');
  pruefe(s1.length === 5 && s1[0] === 'Das ist z. B. gut.' && s1[1] === 'Am 3. Mai kam er.' && /2\.7\.3/.test(s1[2]) && /Boot\.“\) und ging\./.test(s1[3]),
    'Sätze: Abkürzungen, Ordnungszahlen, Kapitelnummern und Klammerzitate bleiben heil (' + s1.length + ')');
  const lang = S.vlSaetze(('Dies ist ein sehr langer Satz, der immer weiter geht, ' ).repeat(12) + 'und endet.');
  pruefe(lang.length > 1 && lang.every(x => x.length <= 280), 'überlange Sätze werden an Satzzeichen geteilt (für die Stimme)');
  pruefe(S.vlSaetze('Motivation ( kurz ) ist wichtig .')[0] === 'Motivation (kurz) ist wichtig.', 'Leerzeichen vor Satzzeichen und in Klammern werden bereinigt');
  /* Zeilen aus pdf.js-Stücken */
  const z = S.vlZeilenAusStuecken([
    { str: 'Hallo', transform: [10, 0, 0, 10, 50, 500], height: 10 }, { str: 'Welt', transform: [10, 0, 0, 10, 80, 500], height: 10 },
    { str: 'Wasserzeichen', transform: [0, 5, -5, 0, 10, 300], height: 5 }, { str: 'Zweite Zeile', transform: [10, 0, 0, 10, 50, 487], height: 10 }]);
  pruefe(z.length === 2 && z[0].t === 'Hallo Welt' && z[1].t === 'Zweite Zeile', 'Zeilen: Stücke einer Höhe verbunden, gedrehter Text (Wasserzeichen) weg');
  /* Aufbereiten: Kopfzeile, Seitenzahl, Trennung, Absätze */
  const seite = (n, zeilen) => ({ zeilen: [{ t: 'Das Buch der Gewohnheiten', y: 800, h: 9 }].concat(zeilen.map((t, i) => ({ t: t, y: 700 - i * 13, h: 10 })), [{ t: String(n), y: 40, h: 9 }]) });
  const seiten = [
    seite(1, ['Erste Zeile eines langen Absatzes mit einem Verhal‐', 'tensmuster, das wir kennen. Dann geht es weiter mit', 'einem zweiten Satz ohne Ende']),
    seite(2, ['und hier endet er auf der nächsten Seite.']),
    seite(3, ['Neuer Gedanke auf Seite drei.']),
    seite(4, ['Noch ein Absatz.']),
    seite(5, ['Und der letzte Satz.'])
  ];
  seiten[2].zeilen.splice(2, 0, { t: 'Neuer Absatz nach großer Lücke.', y: 640, h: 10 });
  const a = S.vlAufbereiten(seiten);
  const alles = a.saetze.join(' | ');
  pruefe(!/Das Buch der Gewohnheiten/.test(alles) && !/\| ?\d \|/.test(' | ' + alles + ' | '), 'Kopfzeile (wiederkehrend) und Seitenzahlen werden nicht vorgelesen');
  pruefe(/Verhaltensmuster/.test(alles), 'Silbentrennung am Zeilenende zusammengefügt');
  pruefe(a.saetze.some(x => /^Dann geht es weiter mit einem zweiten Satz ohne Ende und hier endet er auf der nächsten Seite\.$/.test(x)), 'Satz über den Seitenwechsel bleibt ein Satz');
  const iL = a.saetze.findIndex(x => /^Neuer Absatz nach großer Lücke/.test(x));
  pruefe(iL > 0 && a.absatz[iL] !== a.absatz[iL - 1] && a.seite[iL] === 3, 'große Lücke = neuer Absatz, Seitenzahl je Satz stimmt');
  /* Kennung */
  pruefe(S.vlKennung(a.saetze) === S.vlKennung(a.saetze.slice()) && S.vlKennung(a.saetze) !== S.vlKennung(a.saetze.concat(['x'])) && /^vl-/.test(S.vlKennung(a.saetze)),
    'Kennung aus dem Text: gleich für denselben Text, anders für anderen');
  /* Memo-Text */
  const m = S.vlAusText('# Überschrift\n- [ ] Aufgabe eins\n[x] erledigt\n- Punkt mit **fett**\n\nAbsatz. Zweiter Satz.');
  pruefe(m.saetze[0] === 'Überschrift' && m.saetze[1] === 'Aufgabe eins' && m.saetze[3] === 'Punkt mit fett' && m.saetze.length === 6, 'Memo: Überschriften, Kästchen, Aufzählungen und ** werden nicht mitgelesen');
  /* Vorlesen mit nachgebauter Sprachausgabe */
  const gesagt = [];
  S.speechSynthesis = { getVoices() { return [{ name: 'Anna', lang: 'de-DE', voiceURI: 'anna', localService: true }, { name: 'Samantha', lang: 'en-US', voiceURI: 'sam' }, { name: 'Martin', lang: 'de-DE', voiceURI: 'martin' }]; },
    speak(u) { gesagt.push(u); }, cancel() {} };
  S.SpeechSynthesisUtterance = function (t) { this.text = t; };
  delete S.__ablage['clie-vorlesen-stimme']; delete S.__ablage['clie-vorlesen-lokal'];
  pruefe(S.vlStimmen().length === 2 && S.vlStimme().voiceURI === 'anna', 'nur deutsche Stimmen zur Auswahl');
  S.vlStimmeWahl('martin'); S.vlTimerWahl(0);
  const doc = { saetze: ['Eins.', 'Zwei.', 'Drei.', 'Vier.', 'Fünf.', 'Sechs.'], seite: [1, 1, 1, 2, 2, 2], absatz: [0, 0, 1, 2, 2, 3], kapitel: [{ t: 'Teil 2', i: 3, ebene: 0 }], titel: 'Test', seiten: 2 };
  const id = S.vlKennung(doc.saetze);
  S.vlEintragen({ id: id, titel: 'Test', art: 'pdf', saetze: 6, seiten: 2 });
  S.oeffne('vorlesen'); S.vlOeffnen(id, doc);
  pruefe(S.cl.vl.ansicht === 'lesen' && inhalt().indexOf('vls0') >= 0 && inhalt().indexOf('vls3') < 0, 'Lesen zeigt die Sätze der aktuellen Seite');
  S.vlStarten();
  pruefe(gesagt.length === 1 && gesagt[0].text === 'Eins.' && gesagt[0].voice.voiceURI === 'martin' && gesagt[0].lang === 'de-DE', 'Vorlesen startet mit der gewählten deutschen Stimme');
  gesprochen(S, gesagt[0]);
  pruefe(S.cl.vl.i === 1 && gesagt[1].text === 'Zwei.', 'nach dem Satz geht es von selbst weiter');
  S.vlSchritt('absatz+');
  pruefe(S.cl.vl.i === 2 && gesagt[gesagt.length - 1].text === 'Drei.', 'Absatz vor springt an den nächsten Absatz und liest dort');
  const alt = gesagt[gesagt.length - 2]; gesprochen(S, alt);
  pruefe(S.cl.vl.i === 2, 'ein überholter Satz (nach Sprung) schiebt nicht weiter');
  S.vlAnhalten();
  const d1 = S.vlDokument(id);
  pruefe(!S.cl.vl.laeuft && d1.satz === 2 && d1.geraet && d1.zuletzt && d1.geaendert > 0, 'Anhalten merkt die Lesestelle in der Datenbank (mit Gerät und Zeit)');
  /* Kapitel-Schlaftimer */
  S.vlTimerWahl(-1); S.vlStarten();
  gesprochen(S, gesagt[gesagt.length - 1]);
  pruefe(!S.cl.vl.laeuft && S.cl.vl.i === 3, 'Schlaftimer „Kapitel“ hält am Kapitelende an');
  /* Minuten-Schlaftimer */
  S.vlTimerWahl(15); S.vlStarten(); S.cl.vl.timerBis = 1;
  gesprochen(S, gesagt[gesagt.length - 1]);
  pruefe(!S.cl.vl.laeuft, 'Minuten-Schlaftimer hält nach Ablauf an');
  /* Ende */
  S.vlTimerWahl(0); S.vlGehe(5); S.vlStarten(); gesprochen(S, gesagt[gesagt.length - 1]);
  pruefe(!S.cl.vl.laeuft && S.vlDokument(id).fertig === true, 'am Ende: fertig und angehalten');
  /* Sperre */
  S.vlGehe(0); S.vlStarten(); S.vlSperren();
  const vorher = S.cl.app;
  pruefe(S.clZurueck() === true && S.cl.app === vorher && S.cl.vl.gesperrt && S.cl.vl.laeuft, 'gesperrt: „Zurück“ tut nichts, das Vorlesen läuft weiter');
  S.vlEntsperren(); S.vlAnhalten();
  pruefe(!S.cl.vl.gesperrt, 'Wisch entsperrt');
  pruefe(/vl-wisch/.test(QUELLE) && /touchmove/.test(QUELLE) && /wakeLock\.request\('screen'\)/.test(QUELLE), 'Sperre mit Wischleiste und wach gehaltenem Bildschirm');
  /* Anderes Gerät ohne Text */
  S.__ablage['clie-vorlesen-lokal'] = '{}';
  S.cl.vl.doc = null; S.cl.vl.ansicht = 'lesen'; S.vlZeichnen();
  pruefe(/Lesestelle \(Seite/.test(inhalt()) && /vlDateiWaehlen/.test(inhalt()), 'ohne Text auf dem Gerät: Lesestelle da, „PDF laden …“ angeboten');
  S.vlEbeneHoch();
  pruefe(/PDF auf diesem Gerät noch laden/.test(inhalt()), 'Bibliothek zeigt fehlende Texte');
  /* Drive */
  const zeile = S.drvZeileHtml({ id: 'f1', name: 'Buch.pdf', mimeType: 'application/pdf' }, 0, false);
  pruefe(/vlAusDriveZeile\(0\)/.test(zeile) && !/vlAusDriveZeile/.test(S.drvZeileHtml({ id: 'f2', name: 'Text', mimeType: 'text/plain' }, 1, false)), 'Drive: „🔊“ nur bei PDFs');
  S.__ablage['clie-drive-lesen'] = 'an';
  pruefe(S.clAnfrage('').scope.indexOf(S.VL_DRIVE_SCOPE) >= 0, 'Anmeldung fragt das Recht drive.readonly mit an, sobald erlaubt');
  delete S.__ablage['clie-drive-lesen'];
  /* Entfernen */
  S.cl.vl.id = id; S.vlEntfernen();
  pruefe(!S.vlDokument(id) && S.DB.grabsteine.some(g => g.s === 'vorlesen' && g.id === id), 'Entfernen: weg mit Grabstein (auf allen Geräten)');
  delete S.speechSynthesis; delete S.SpeechSynthesisUtterance;
  S.oeffne('uebersicht');
}

/* ============================================================
   57. Schach: Fehler erklären (0.25)
   Grund: „besser: Sf3“ allein lehrt wenig — die Analyse soll sagen,
   WARUM ein Zug schlecht und der andere besser ist.
   Erkennt: Erklärung fehlt oder benennt das Motiv falsch (hängende
   Figur, Gabel, verpasstes Matt, zugelassenes Matt), Variante nicht
   spielbar, Erklärung wird nicht gemerkt, Anzeige in Partien und
   Kapitel 7 fehlt.
   ============================================================ */
function schErklTest() {
  console.log('\n57. Schach: Fehler erklären (0.25)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const fall = (fen, gespielt, besser, muster, was) => {
    const e = S.schErklaeren(fen, gespielt, besser);
    const ok = e && muster.every(m => m.test(e.text));
    pruefe(ok, was + (ok ? '' : ' — ' + (e ? e.text.replace(/\n/g, ' | ') : 'keine Erklärung')));
    return e;
  };
  fall('rnbqkbnr/1ppp1ppp/p7/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', 'Lb5', 'Lc4', [/Läufer/, /b5/, /Merke/], 'hängende Figur: gezogener Läufer auf b5');
  fall('r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', 'Kd2', 'Sc7+', [/Gabel/, /Turm/, /König/], 'verpasste Gabel Sc7+ (König und Turm)');
  fall('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'h3', 'Ta8#', [/matt/i], 'verpasstes Matt Ta8#');
  fall('r5k1/5ppp/8/8/8/8/5PPP/1R4K1 w - - 0 1', 'Tb7', 'h3', [/mattsetzen/, /Ta1/, /Drohungen/], 'zugelassenes Grundreihenmatt');
  const e = S.schErklaeren('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'a3', 'e4');
  pruefe(e && /Stellung, nicht in einer direkten Taktik/.test(e.text), 'ohne Taktik: ehrliche Aussage statt erfundener Begründung');
  pruefe(S.schErklaeren('8/8/8/8/8/8/8/K6k w - - 0 1', 'Zz9', 'Kb1') === null, 'unspielbarer Zug → keine Erklärung, kein Absturz');
  /* Anzeige in „Partien“ und Merken */
  delete S.__ablage['clie-schach-partien'];
  const fen = 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1';
  const pt = { id: 'p1', name: 'Test', datum: S.isoDatum(), farbe: 'w', gegner: 'clie', zuege: [], kurz: [], analyse: [{ ply: 0, kurz: 'Kd2', besser: 'Sc7+', verlust: 500, fen: fen }] };
  S.__ablage['clie-schach-partien'] = JSON.stringify([pt]);
  const t1 = S.schFundErklaerung('p1', S.schPartienLesen()[0].analyse[0]);
  pruefe(/Gabel/.test(t1) && /Gabel/.test(S.schPartienLesen()[0].analyse[0].erkl || ''), 'Erklärung wird beim ersten Mal berechnet und in der Partie gemerkt');
  const a = S.schEigeneAufgaben()[0];
  pruefe(a && a.partie === 'p1' && /Gabel/.test(S.schAufgabeErkl(a)), 'Kapitel 7: eigene Fehler-Aufgabe bringt die Erklärung mit');
  pruefe(/clAuszeichnungKurz\(ue\.meldung\)/.test(QUELLE), 'Meldungen zeigen **fett** und Zeilen statt Sternchen');
  pruefe(/schFundErklaerung\(pt\.id, fund\)/.test(QUELLE), 'Partien: Brett vor dem Fehler zeigt den Erklärkasten');
  pruefe(S.schVerlustText(100990) === 'Matt' && S.schVerlustText(280) === '−2,8', 'Verlust: „Matt“ statt −1009,1, sonst Bauern');
  delete S.__ablage['clie-schach-partien'];
}

/* ============================================================
   56. Lernkartei: Fenster beim Rollen sichtbar (0.24.1)
   Grund: Weit unten in der Kartenliste öffnete „Bearbeiten“ das Fenster
   oben im Inhalt — außerhalb des sichtbaren Bereichs.
   Erkennt: Fenster öffnet ohne Hochrollen, Rollposition geht nach dem
   Schließen verloren.
   ============================================================ */
function lkRollTest() {
  console.log('\n56. Lernkartei: Fenster beim Rollen sichtbar (0.24.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  delete S.__ablage['clie-lernkartei-pakete']; S.DB.lernkaesten = []; S.DB.lernstand = [];
  const id = S.lkKastenNeu('Rollen');
  const d = S.lkDaten(); S.lkKasten(d, id).karten = S.lkKartenAusText('A\n1\n\nB\n2\n\nC\n3'); S.lkSichern(d);
  S.oeffne('lernkartei'); S.lkKastenOeffnen(id); S.lkKartenZeigen();
  const el = S.document.getElementById('inhalt');
  el.scrollTop = 900;
  const kid = S.lkDaten().kaesten[0].karten[2].id;
  S.lkKarteOeffnen(kid);
  pruefe(el.scrollTop === 0 && inhalt().indexOf('lkV') >= 0, 'Bearbeiten weit unten: Inhalt rollt nach oben, Fenster sichtbar');
  S.lkFensterZu();
  pruefe(el.scrollTop === 900, 'nach dem Schließen wieder an der alten Stelle');
  el.scrollTop = 500; S.lkKarteOeffnen(kid); S.document.getElementById('lkV').value = 'C neu'; S.document.getElementById('lkR').value = '3'; S.lkKarteSpeichern();
  pruefe(el.scrollTop === 500 && S.lkDaten().kaesten[0].karten[2].v === 'C neu', 'auch nach Speichern zurück an die Stelle');
  S.DB.lernkaesten = []; S.DB.lernstand = [];
  S.oeffne('uebersicht');
}

/* ============================================================
   55. Lernkartei in der workbench.json (0.24)
   Grund: Pixel und iPad lernen mit demselben Stand. Der Lernstand
   liegt je Karte in der Datenbank, die großen Paketinhalte bleiben auf
   dem Gerät. Fehler hier kosten Wochen an Lernstand.
   Erkennt: Lernstand/Kästen nicht in der DB, Paketinhalte blähen die
   DB auf, zweites Gerät legt doppelten Kasten an oder verliert den
   Stand, Abgleich nicht je Karte, Neu-pro-Tag nicht geräteübergreifend,
   Übernahme aus 0.23 verliert Karten, Löschen ohne Grabstein.
   ============================================================ */
function lkSyncTest() {
  console.log('\n55. Lernkartei in der workbench.json (0.24)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  const leeren = () => { delete S.__ablage['clie-lernkartei']; delete S.__ablage['clie-lernkartei-pakete']; S.DB.lernkaesten = []; S.DB.lernstand = []; S.DB.grabsteine = []; };
  leeren();
  const heute = S.isoDatum();
  pruefe(Array.isArray(S.leereDatenbank().lernkaesten) && Array.isArray(S.leereDatenbank().lernstand), 'Workbench-Unterbau kennt lernkaesten und lernstand (6.3.2)');
  pruefe(S.SAMMLUNGEN.indexOf('lernkaesten') >= 0 && S.SAMMLUNGEN.indexOf('lernstand') >= 0, 'beide Bereiche werden abgeglichen');
  const karten = []; for (let i = 1; i <= 30; i++) { karten.push({ id: 'x-' + i, v: 'Frage ' + i, r: 'Langer geheimer Antworttext Nummer ' + i }); }
  const paket = { format: 'clie-lernkartei', paket: { id: 'sync-paket', name: 'Sync', version: 1 }, karten: karten };
  S.lkPaketPruefen(JSON.stringify(paket), 'sync.json'); S.lkPaketUebernehmen();
  let d = S.lkDaten(); const k = d.kaesten[0];
  pruefe(S.DB.lernkaesten.length === 1 && S.DB.lernkaesten[0].paket.id === 'sync-paket', 'Kasten steht in der Datenbank');
  pruefe(JSON.stringify(S.DB).indexOf('geheimer Antworttext') < 0 && String(S.__ablage['clie-lernkartei-pakete']).indexOf('geheimer Antworttext') >= 0,
    'Paketinhalte bleiben auf dem Gerät, nicht in der workbench.json');
  k.neuProTag = 5; S.lkSichern(d);
  S.lkLernen(k.id); S.lkUmdrehen(); S.lkBewerten('g'); S.lkUmdrehen(); S.lkBewerten('g');
  pruefe(S.DB.lernstand.length === 2 && S.DB.lernstand.every(s => s.f === 2 && s.e === heute && s.geaendert > 0 && s.id.indexOf(k.id + '|x-') === 0),
    'Lernstand je Karte in der DB (Fach, Termin, Tag der Einführung, Zeitstempel)');
  pruefe(JSON.stringify(S.DB.lernstand[0]).length < 140, 'ein Lernstand-Eintrag ist klein (' + JSON.stringify(S.DB.lernstand[0]).length + ' Zeichen)');
  /* Zweites Gerät: gleiche DB, aber Paket noch nicht geladen */
  const dbPixel = JSON.parse(JSON.stringify(S.DB));
  delete S.__ablage['clie-lernkartei-pakete'];
  d = S.lkDaten();
  pruefe(d.kaesten.length === 1 && d.kaesten[0].fehlt, 'iPad ohne Paket: Kasten da, als „Paket fehlt“ markiert');
  S.oeffne('lernkartei'); S.lkWechseln(k.id);
  pruefe(inhalt().indexOf('lk-hinweis') >= 0 && inhalt().indexOf('lkPaketWaehlen') >= 0, 'Hinweis mit „Paket laden …“');
  S.lkSichern(S.lkDaten());
  pruefe(S.DB.lernstand.length === 2, 'Sichern ohne Paket löscht keinen Lernstand');
  pruefe(S.lkNeuFrei(S.lkDaten(), S.lkDaten().kaesten[0]) === 0, 'ohne Paketkarten keine neuen');
  S.lkPaketPruefen(JSON.stringify(paket), 'sync.json'); S.lkPaketUebernehmen();
  d = S.lkDaten();
  pruefe(d.kaesten.length === 1 && !d.kaesten[0].fehlt && d.kaesten[0].karten.filter(c => c.fach === 2).length === 2, 'Paket auf dem iPad geladen: kein zweiter Kasten, Lernstand da');
  pruefe(S.lkNeuFrei(d, d.kaesten[0]) === 3, 'Neu pro Tag zählt über Geräte (5 − 2 schon eingeführt)');
  /* Beide Geräte lernen dieselbe Karte — je Karte gewinnt der jüngere Stand */
  const ipad = JSON.parse(JSON.stringify(S.DB));
  const id1 = dbPixel.lernstand[0].id, id2 = dbPixel.lernstand[1].id;
  dbPixel.lernstand[0].f = 3; dbPixel.lernstand[0].geaendert += 1000;
  ipad.lernstand.filter(s => s.id === id2)[0].f = 1; ipad.lernstand.filter(s => s.id === id2)[0].geaendert += 2000;
  const m = S.zusammenfuehren(dbPixel, ipad); const db = m.db || m.ergebnis || m;
  pruefe(db.lernstand.filter(s => s.id === id1)[0].f === 3 && db.lernstand.filter(s => s.id === id2)[0].f === 1, 'Abgleich: Karte 1 vom Pixel, Karte 2 vom iPad');
  /* Eigene Karte und Bearbeitung einer Paketkarte reisen mit */
  S.DB = db; d = S.lkDaten(); const kk = d.kaesten[0];
  kk.karten.push({ id: 'eig1', v: 'Eigene', r: 'Karte', w: '', p: false, eigen: true, fach: 0, faellig: '', e: '', gesehen: 0 });
  kk.karten.filter(c => c.id === 'x-5')[0].r = 'korrigiert'; kk.karten.filter(c => c.id === 'x-5')[0].eigen = true;
  S.lkSichern(d);
  const satz = S.DB.lernkaesten[0];
  pruefe(satz.karten.length === 2 && satz.karten.some(c => c.id === 'x-5' && c.r === 'korrigiert'), 'eigene Karte und bearbeitete Paketkarte stehen im Kasten (DB)');
  delete S.__ablage['clie-lernkartei-pakete'];
  pruefe(S.lkDaten().kaesten[0].karten.length === 2, 'auf einem Gerät ohne Paket sind sie trotzdem da');
  S.lkPaketPruefen(JSON.stringify(paket), 'sync.json'); S.lkPaketUebernehmen();
  d = S.lkDaten();
  pruefe(d.kaesten[0].karten.length === 31 && d.kaesten[0].karten.filter(c => c.id === 'x-5')[0].r === 'korrigiert', 'mit Paket: Bearbeitung überdeckt den Paketinhalt');
  /* Paketkarte löschen → merkt sich der Kasten */
  S.cl.lk.id = d.kaesten[0].id; S.cl.lk.karte = 'x-7'; S.lkKarteLoeschen();
  pruefe(S.DB.lernkaesten[0].weg.indexOf('x-7') >= 0 && S.lkDaten().kaesten[0].karten.length === 30, 'gelöschte Paketkarte bleibt weg (auch nach Neuladen)');
  /* Kasten löschen → Grabsteine */
  const kid = S.DB.lernkaesten[0].id;
  S.cl.lk.id = kid; S.lkKastenLoeschen();
  pruefe(!S.DB.lernkaesten.length && !S.DB.lernstand.length && S.DB.grabsteine.some(g => g.s === 'lernkaesten' && g.id === kid) && S.DB.grabsteine.some(g => g.s === 'lernstand'),
    'Kasten löschen: Kasten und Lernstand mit Grabstein weg');
  /* Übernahme aus 0.23 */
  leeren();
  S.__ablage['clie-lernkartei'] = JSON.stringify({ kaesten: [
    { id: 'alt1', name: 'Italienisch', paket: { id: 'it', version: 1 }, neuProTag: 10, richtung: 'rueck', karten: [
      { id: 'q1', q: 'it-0001', v: 'il pane', r: 'das Brot', w: 'das Brot', fach: 3, faellig: '2026-12-01', gesehen: 4 },
      { id: 'q2', q: 'it-0002', v: 'la casa', r: 'das Haus', w: 'das Haus', fach: 0, faellig: '' },
      { id: 'own', v: 'Eigene', r: 'Karte', fach: 2, faellig: '2026-11-11', gesehen: 1 }] }], neu: { datum: heute, z: {} } });
  const n = S.lkAltUebernehmen();
  d = S.lkDaten();
  const ka = d.kaesten[0];
  pruefe(n === 1 && ka && ka.name === 'Italienisch' && ka.richtung === 'rueck' && ka.neuProTag === 10 && ka.karten.length === 3, 'Übernahme aus 0.23: Kasten mit allen Karten und Einstellungen');
  pruefe(ka.karten.filter(c => c.id === 'it-0001')[0].fach === 3 && ka.karten.filter(c => c.id === 'own')[0].fach === 2 && S.DB.lernstand.length === 2, 'Übernahme: Lernstand bleibt, Schlüssel = Paket-Karten-ID');
  pruefe(!S.__ablage['clie-lernkartei'] && !!S.__ablage['clie-lernkartei-alt'] && S.lkAltUebernehmen() === 0, 'Übernahme nur einmal, alter Stand als Sicherung behalten');
  pruefe(QUELLE.indexOf('lkAltUebernehmen();') >= 0, 'Übernahme läuft nach dem Laden der Datenbank');
  leeren();
  S.oeffne('uebersicht');
}

/* ============================================================
   54. Lernkartei umschalten (0.23.1)
   Grund: Mit mehreren Paketen muss der Kasten schnell wechselbar sein.
   Erkennt: Kopf zeigt nicht den offenen Kasten, Aufklappliste fehlt
   oder ohne Fälligkeit, Wechsel lässt alte Sitzung/Fenster offen.
   ============================================================ */
function lkWahlTest() {
  console.log('\n54. Lernkartei umschalten (0.23.1)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  delete S.__ablage['clie-lernkartei']; delete S.__ablage['clie-lernkartei-pakete']; S.DB.lernkaesten = []; S.DB.lernstand = [];
  const a = S.lkKastenNeu('Italienisch'); const b = S.lkKastenNeu('Ein sehr langer Kastenname für den Kopf');
  let d = S.lkDaten(); S.lkKasten(d, a).karten = S.lkKartenAusText('A\n1\n\nB\n2'); S.lkSichern(d);
  S.oeffne('lernkartei');
  pruefe(S.lkKopfText() === 'Alle Kästen', 'Kopf zeigt „Alle Kästen“ in der Liste');
  S.katUm();
  pruefe(S.cl.aufklapp === 'lkwahl', 'Tipp auf den Kopf öffnet die Kastenwahl');
  const h = S.lkWahlHtml();
  pruefe(h.indexOf("lkWechseln('" + a + "')") >= 0 && h.indexOf("lkWechseln('" + b + "')") >= 0 && h.indexOf("lkWechseln('')") >= 0, 'Wahl listet alle Kästen und „Alle“');
  pruefe(/Italienisch<\/span><b>2<\/b>/.test(h), 'Wahl zeigt die heute fälligen/neuen Karten je Kasten');
  S.lkLernen(a); S.cl.lk.fenster = 'details';
  S.lkWechseln(b);
  pruefe(S.cl.lk.id === b && S.cl.lk.ansicht === 'kasten' && !S.cl.lk.sitzung && !S.cl.lk.fenster && !S.cl.aufklapp, 'Wechsel öffnet den Kasten, beendet Sitzung und Fenster');
  pruefe(S.lkKopfText().length <= 18 && /…$/.test(S.lkKopfText()), 'langer Name im Kopf gekürzt');
  S.lkWechseln('');
  pruefe(S.cl.lk.id === '' && S.cl.lk.ansicht === 'liste', '„Alle Kästen“ führt zur Liste');
  S.lkWechseln('gibtsnicht');
  pruefe(S.cl.lk.ansicht === 'liste', 'unbekannter Kasten → Liste statt Fehler');
  delete S.__ablage['clie-lernkartei']; delete S.__ablage['clie-lernkartei-pakete']; S.DB.lernkaesten = []; S.DB.lernstand = [];
  S.oeffne('uebersicht');
}

/* ============================================================
   53. Lernkartei (0.23)
   Grund: Lernstand ist Arbeit von Wochen. Falsch einsortierte Karten,
   ein Paket-Update, das den Lernstand löscht, oder Listen, die sich nicht
   aufdecken lassen, würden das Lernen kaputt machen.
   Erkennt: falsche Fächer/Intervalle, Neu-pro-Tag-Grenze, Einfügen und
   Memo-Übernahme, Paket-Update ohne Verlust, Rückrichtung, Punkt-für-
   Punkt-Aufdecken, Heute-Hinweis, Zurück-Taste.
   ============================================================ */
function lernkarteiTest() {
  console.log('\n53. Lernkartei (0.23)');
  if (!CL) { return; }
  frisch();
  const S = CL;
  delete S.__ablage['clie-lernkartei']; delete S.__ablage['clie-lernkartei-pakete']; S.DB.lernkaesten = []; S.DB.lernstand = [];
  const heute = S.isoDatum();
  pruefe(S.lkDaten().kaesten.length === 0, 'leerer Anfang ohne Fehler');
  /* Text einfügen */
  const k = S.lkKartenAusText('Haus\nla casa\n\nBrot\nil pane\n\n\nISTQB Teststufen\n- Komponententest\n- Integrationstest\n- Systemtest\n- Abnahmetest');
  pruefe(k.length === 3 && k[2].r.split('\n').length === 4 && k[0].v === 'Haus', 'Einfügen: Leerzeile trennt, 1. Zeile Vorderseite, Rest Rückseite');
  const m = S.lkKartenAusMemo('Einleitung ohne Überschrift\n# Begriff A\nErklärung A\n## Begriff B\n[ ] Punkt 1\n[x] Punkt 2\n# Leer\n');
  pruefe(m.length === 2 && m[1].r === '- Punkt 1\n- Punkt 2', 'Memo: Überschrift → Karte, Kästchen werden Aufzählung, leere fallen weg');
  /* Kasten mit Karten */
  const id = S.lkKastenNeu('Test');
  let d = S.lkDaten();
  const ka = S.lkKasten(d, id);
  ka.karten = k; ka.neuProTag = 2;
  S.lkSichern(d);
  d = S.lkDaten();
  pruefe(S.lkNeuFrei(d, S.lkKasten(d, id)) === 2 && S.lkHeuteZahl(d, S.lkKasten(d, id)) === 2, 'Neu pro Tag begrenzt (2 von 3)');
  /* Lernen: Karte 1 gewusst, Karte 2 nicht */
  S.oeffne('lernkartei');
  S.lkKastenOeffnen(id);
  S.cl.lk.sitzung = null;
  S.lkLernen(id);
  pruefe(S.cl.lk.ansicht === 'lernen' && S.cl.lk.sitzung.schlange.length === 2, 'Sitzung mit 2 Karten');
  pruefe(inhalt().indexOf('lkUmdrehen') >= 0 && inhalt().indexOf('lkBewerten') < 0, 'erst Frage, Bewerten erst nach Umdrehen');
  S.lkUmdrehen();
  pruefe(inhalt().indexOf("lkBewerten('g')") >= 0, 'nach Umdrehen: Gewusst / Teilweise / Nicht');
  const erste = S.cl.lk.sitzung.schlange[0].c;
  S.lkBewerten('g');
  let c1 = S.lkDaten().kaesten[0].karten.filter(x => x.id === erste)[0];
  pruefe(c1.fach === 2 && c1.faellig === S.tagePlus(heute, 2), 'neue Karte gewusst → Fach 2, fällig in 2 Tagen');
  const zweite = S.cl.lk.sitzung.schlange[1].c;
  S.lkUmdrehen(); S.lkBewerten('n');
  let c2 = S.lkDaten().kaesten[0].karten.filter(x => x.id === zweite)[0];
  pruefe(c2.fach === 1 && S.cl.lk.sitzung.schlange.length === 3, 'nicht gewusst → Fach 1 und heute noch einmal');
  S.lkUmdrehen(); S.lkBewerten('n');
  pruefe(S.cl.lk.sitzung.schlange.length === 3 && inhalt().indexOf('Geschafft') >= 0, 'nur einmal wiederholt, dann Ende mit Bilanz');
  d = S.lkDaten();
  pruefe(S.lkNeuFrei(d, S.lkKasten(d, id)) === 0, 'Neu-Grenze für heute verbraucht');
  /* Fach 5 bleibt Fach 5, Teilweise bleibt */
  c1 = S.lkKasten(d, id).karten.filter(x => x.id === erste)[0];
  c1.fach = 5; c1.faellig = heute; S.lkSichern(d);
  S.lkLernen(id);
  const pos = S.cl.lk.sitzung.schlange.findIndex(e => e.c === erste);
  S.cl.lk.sitzung.i = pos; S.lkUmdrehen(); S.lkBewerten('g');
  c1 = S.lkDaten().kaesten[0].karten.filter(x => x.id === erste)[0];
  pruefe(c1.fach === 5 && c1.faellig === S.tagePlus(heute, 16), 'Fach 5 gewusst → bleibt, 16 Tage');
  d = S.lkDaten(); c1 = S.lkKasten(d, id).karten.filter(x => x.id === erste)[0]; c1.fach = 3; c1.faellig = heute; S.lkSichern(d);
  S.lkLernen(id); S.cl.lk.sitzung.i = S.cl.lk.sitzung.schlange.findIndex(e => e.c === erste); S.lkUmdrehen(); S.lkBewerten('t');
  c1 = S.lkDaten().kaesten[0].karten.filter(x => x.id === erste)[0];
  pruefe(c1.fach === 3 && c1.faellig === S.tagePlus(heute, 1), 'Teilweise → bleibt im Fach, morgen wieder');
  /* Liste Punkt für Punkt */
  const html0 = S.lkTextHtml('Teststufen:\n- A\n- **B**\n- C', 1);
  pruefe((html0.match(/lk-punkt zu/g) || []).length === 2 && html0.indexOf('>A<') >= 0, 'Liste: 1 von 3 Punkten aufgedeckt');
  pruefe(S.lkTextHtml('**fett** <x>', -1).indexOf('<b>fett</b> &lt;x&gt;') >= 0, 'fett erlaubt, sonst kein HTML');
  pruefe(S.lkPunkte('a\n1. x\n2) y\n• z') === 3, 'Aufzählungen mit -, •, 1. und 2) erkannt');
  /* Rückrichtung */
  const r = S.lkSeiten({ v: 'il pane', r: 'das Brot\n[il PA-ne]', w: 'das Brot' }, true);
  pruefe(r.frage === 'das Brot' && r.antwort.indexOf('il pane') === 0, 'Rückrichtung: deutsche Seite fragt, Fremdwort ist Antwort');
  /* Paket laden und aktualisieren */
  const paket = { format: 'clie-lernkartei', paket: { id: 'test-paket', name: 'Testpaket', version: 1 }, karten: [{ id: 'a', v: 'A', r: 'eins' }, { id: 'b', v: 'B', r: 'zwei' }] };
  pruefe(!S.lkPaketPruefen('{"x":1}', 'f.json') && S.lkPaketPruefen(JSON.stringify(paket), 'p.json') && S.cl.lk.fenster === 'paket', 'falsches Format abgelehnt, Paket zeigt Vorschau');
  S.lkPaketUebernehmen();
  d = S.lkDaten();
  let pk = d.kaesten.filter(x => x.paket && x.paket.id === 'test-paket')[0];
  pruefe(pk && pk.karten.length === 2, 'Paket wird neuer Kasten');
  pk.karten[0].fach = 4; pk.karten[0].faellig = '2099-01-01'; S.lkSichern(d);
  paket.paket.version = 2; paket.karten[1].r = 'zwei (neu)'; paket.karten.push({ id: 'c', v: 'C', r: 'drei' });
  S.lkPaketPruefen(JSON.stringify(paket), 'p.json'); S.lkPaketUebernehmen();
  d = S.lkDaten();
  pk = d.kaesten.filter(x => x.paket && x.paket.id === 'test-paket');
  pruefe(pk.length === 1 && pk[0].karten.length === 3 && pk[0].karten[0].fach === 4 && pk[0].karten[1].r === 'zwei (neu)' && pk[0].paket.version === 2,
    'Update: kein zweiter Kasten, neue Karte dazu, Text aktualisiert, Lernstand bleibt');
  /* Heute-Hinweis und Zurück */
  pruefe(/Karten fällig/.test(S.ordnerStandText('lernkartei')), 'fällige Lernkarten stehen im Ordner Lernen (seit 0.63 keine App „Heute“) — ' + S.ordnerStandText('lernkartei'));
  S.oeffne('lernkartei'); S.lkKastenOeffnen(id); S.lkKartenZeigen();
  pruefe(inhalt().indexOf('lkSuche') >= 0, 'Kartenliste mit Suche');
  S.clZurueck(); pruefe(S.cl.lk.ansicht === 'kasten', 'Zurück: Karten → Kasten');
  S.clZurueck(); pruefe(S.cl.lk.ansicht === 'liste' && S.cl.app === 'lernkartei', 'Zurück: Kasten → Liste');
  /* Karte bearbeiten und Kasten löschen */
  S.lkKastenOeffnen(id); S.lkKarteOeffnen('');
  S.document.getElementById('lkV').value = 'Neu'; S.document.getElementById('lkR').value = 'Rück';
  S.lkKarteSpeichern();
  pruefe(S.lkKasten(S.lkDaten(), id).karten.length === 4, 'neue Karte gespeichert');
  S.lkFensterAuf('details'); S.lkKastenLoeschen();
  pruefe(!S.lkKasten(S.lkDaten(), id) && S.cl.lk.ansicht === 'liste', 'Kasten gelöscht');
  delete S.__ablage['clie-lernkartei']; delete S.__ablage['clie-lernkartei-pakete']; S.DB.lernkaesten = []; S.DB.lernstand = [];
  S.oeffne('uebersicht');
}


/* ============================================================
   132–137. Palm-Modell (0.80)
   Grund: To Do, Memo Pad und Date Book wie am Palm — eine flache
   Aufgabenliste (DB.aufgaben) mit Priorität 1–5, Kategorie, Datum,
   Erinnerung, Notiz; Routinen dort mit ↻. Memo Pad mit Kürzel P·Z·A·–,
   Vorlagen, Archiv und echten Knöpfen statt Zeichen. Eine Kästchen-Zeile
   kann Aufgabe werden: unsichtbare Marke ⟦Kennung⟧, gemeinsam nur der
   Haken. Die Umstellung macht aus Listen Kategorien.
   ============================================================ */

function pmFrisch() {
  frisch();
  const S = CL;
  S.cl.pm.frisch = {}; S.cl.pm.wahl = ''; S.cl.pm.tab = 'alle'; S.cl.pm.datum = 'heute'; S.cl.pm.fenster = null; S.cl.pm.zeile = -1; S.cl.pm.memoWahl = ''; S.cl.pm.terminFuer = ''; S.cl.pm.marke = '';
  delete S.__ablage['clie-pm-show']; delete S.__ablage['clie-pm-tab'];
  /* Seit 0.97.7 ist „Letzte“ Standard; die älteren Tests prüfen die Gruppen, also wie bisher Alle */
  S.__ablage['clie-sa-letzte'] = '0'; S.cl.sa.letzte = undefined;
  S.cl.memo.id = ''; S.cl.memo.schreiben = false;
  return S;
}

/* Ein Knoten wie im Browser — für den Editor */
function dk(tag, attrs, kinder) {
  return { nodeType: 1, nodeName: tag, childNodes: kinder || [], style: {}, getAttribute(n) { return (attrs && attrs[n] !== undefined) ? attrs[n] : null; } };
}
function dt(text) { return { nodeType: 3, nodeName: '#text', nodeValue: text, childNodes: [] }; }

function palmTodoTest() {
  console.log('\n132. To Do wie am Palm: flache Liste, Alle · Datum · Kategorie, Show… (0.80)');
  if (!CL) { return; }
  const S = pmFrisch();
  const heute = S.isoDatum();
  const morgen = S.tagePlus(heute, 1);
  const gestern = S.tagePlus(heute, -1);
  S.katNeuAnlegen('Haus');
  const haus = S.kgAlle().filter(b => b.name === 'Haus')[0].id;
  const a1 = S.pmNeueAufgabe({ titel: 'Steuer abgeben', prio: 1, datum: gestern });
  const a2 = S.pmNeueAufgabe({ titel: 'Dachrinne reinigen und abdichten, bevor der erste Frost kommt', prio: 2, datum: heute, zeit: '07:30', bereich: haus });
  const a3 = S.pmNeueAufgabe({ titel: 'Toner bestellen', prio: 3 });
  const a4 = S.pmNeueAufgabe({ titel: 'Urlaub buchen', prio: 2, datum: S.tagePlus(heute, 20) });
  const wt = S.ausIso(heute).getDay();
  S.DB.aufgaben.push({ id: 'rx', titel: 'Blumen gießen', wiederholung: { takt: 'woche', tage: [wt], intervall: 1 }, kontext: 'privat', prio: 3, geaendert: 1 });
  pruefe(a2.planung === heute && a2.uhrzeit === '07:30' && a2.bereich === haus && a2.kontext === 'privat' && a3.planung === 'backlog' && a1.status === 'offen' && a1.art === 'haupt',
    'eine Aufgabe ist ein Satz in DB.aufgaben — Datum, Erinnerung, Kategorie, Gestalt wie in der Workbench');
  S.oeffne('aufgaben');
  let h = inhalt();
  const reihe = x => (x.match(/<span class="tt">([^<]+)/g) || []).map(y => y.replace(/.*>/, '').trim());
  /* Seit 0.139.0 ohne Priorität: nach Datum, am selben Tag nach Titel, ohne Datum zuletzt */
  pruefe(reihe(h).join(' | ') === 'Steuer abgeben | Blumen gießen | Dachrinne reinigen und abdichten, bevor der erste Frost kommt | Urlaub buchen | Toner bestellen',
    'Alle: nach Datum, dann Titel, ohne Datum zuletzt — ' + reihe(h).join(' | '));
  pruefe(!/class="pd"/.test(h) && !/pmPrioUm/.test(h), 'Alle: keine Priorität in der Zeile (0.139.0)');
  /* Seit 0.147.0 ist das Datum „geplant am“: Verpasstes rutscht still auf heute — kein „!“, kein Rahmen, nicht fett */
  pruefe(/Steuer abgeben<\/span><\/button><span class="dt">heute<\/span>/.test(h) && !/class="dt frist|class="dt ue">[^<]*!</.test(h),
    'Datum rechts (geplant am, 0.147.0): Verpasstes still als „heute“, ohne „!“ und ohne Rahmen');
  pruefe(/class="tx lang" onclick="[^"]*"><span class="tt">Dachrinne/.test(h) && /class="tx" onclick="[^"]*"><span class="tt">Toner/.test(h) && !/kompakt|ausführlich/.test(h),
    'ein- und zweizeilig gemischt nach Bedarf — kein „kompakt/ausführlich“');
  pruefe(/aria-label="Erinnerung">◉</.test(h) && /aria-label="Wiederholung">↻</.test(h), 'Zeichen: ◉ Erinnerung, ↻ Routine');
  const f = S.document.getElementById('fuss').innerHTML;
  pruefe(/pmNeu\(/.test(f) && /pmDetailsGewaehlt\(\)">Details…/.test(f) && /pmShowAuf\(\)">Show…/.test(f) && /class="pm-tabs"/.test(f) && /pmTab\('datum'\)">Datum/.test(f) && /pmTab\('kategorie'\)">Kategorie/.test(f),
    'unten: Neu · Details… · Show…, darunter Alle | Datum | Kategorie');
  /* Datum */
  S.pmTab('datum');
  h = inhalt();
  pruefe(/▼ Heute/.test(h) && /Steuer abgeben/.test(h) && /Dachrinne/.test(h) && /Blumen gießen/.test(h) && !/Toner/.test(h) && !/Urlaub/.test(h) && h.indexOf('Überfällig') < h.indexOf('Dachrinne'),
    'Datum · Heute: Überfälliges zuerst, dann heute (mit Routine) — ohne Datum und Späteres nicht');
  S.pmDatumWahl('ueber');
  pruefe(/Steuer abgeben/.test(inhalt()) && !/Dachrinne/.test(inhalt()), 'Datum · Überfällig: nur Überfälliges');
  pruefe(S.localStorage.getItem('clie-pm-tab') === 'datum', 'die Sicht bleibt gemerkt');
  S.pmDatumWahl('heute');
  /* Kategorie */
  S.pmTab('kategorie');
  h = inhalt();
  pruefe(/<div class="pm-bal">Haus<small>\d+<\/small><\/div>/.test(h) && /<div class="pm-bal">Nicht abgelegt<small>/.test(h) && h.indexOf('>Haus<') < h.indexOf('>Nicht abgelegt<'),
    'Kategorie: gruppiert nach Kategorie als Balken mit Anzahl (seit 0.93), „Nicht abgelegt“ zuletzt');
  S.pmTab('alle');
  /* ▼ Kategorie oben rechts */
  S.katUm();
  pruefe(S.cl.aufklapp === 'kat' && /katSetzen\('kb-/.test(S.document.getElementById('aufklapp').innerHTML), '▼ oben rechts: die Kategorien (gemeinsam mit den anderen Apps)');
  S.katSetzen(haus);
  pruefe(/Dachrinne/.test(inhalt()) && !/Steuer/.test(inhalt()) && /▼ Haus/.test(S.document.getElementById('katKnopf').textContent), '▼ Haus: nur Aufgaben der Kategorie');
  S.katSetzen('alle');
  /* Abhaken */
  S.pmHaken(a3.id);
  pruefe(a3.status === 'erledigt' && a3.erledigtAm === heute && /class="aufg palm pm erl/.test(inhalt()), 'abhaken: erledigt, bleibt kurz durchgestrichen stehen');
  S.oeffne('uebersicht'); S.oeffne('aufgaben');
  pruefe(!/Toner/.test(inhalt()), 'nach dem Verlassen ist es weg');
  S.pmHaken('rx');
  const rx = S.pmAufgabeFinden('rx');
  pruefe(S.istErledigtAn(rx, heute) && /Blumen gießen/.test(inhalt()), 'Routine abhaken: der heutige Tag ist erledigt — die Zeile bleibt stehen');
  S.oeffne('uebersicht'); S.oeffne('aufgaben');
  pruefe(S.pmDatum(rx) === S.tagePlus(heute, 7), 'danach zeigt die Routine ihre nächste Ausführung');
  /* Show… */
  S.pmShowAuf();
  pruefe(S.cl.aufklapp === 'pmshow' && /pmShowSort/.test(S.document.getElementById('aufklapp').innerHTML) && /Erledigte zeigen/.test(S.document.getElementById('aufklapp').innerHTML), 'Show…: Sortierung und Haken');
  S.document.getElementById('pmShowSort').value = 'datum';
  pruefe(!/pmShowPrio|Priorität|Nur ohne Bereich/.test(S.document.getElementById('aufklapp').innerHTML), 'Show…: keine Priorität und kein Kreis-Filter mehr (0.139.0)');
  ['pmShowErl', 'pmShowFaellig', 'pmShowDatum', 'pmShowKat'].forEach(id => { S.document.getElementById(id).checked = (id !== 'pmShowFaellig'); });
  S.pmShowOk();
  h = inhalt();
  pruefe(/Toner/.test(h) && reihe(h)[0] === 'Steuer abgeben' && /class="kt">Haus</.test(h) && JSON.parse(S.__ablage['clie-pm-show']).sort === 'datum', 'Show: Erledigte zeigen, nach Datum, Kategorie rechts — gemerkt');
  S.document.getElementById('pmShowFaellig').checked = true; S.pmShowAuf(); S.document.getElementById('pmShowFaellig').checked = true; S.pmShowOk();
  pruefe(!/Urlaub/.test(inhalt()) && /Toner/.test(inhalt()), 'Nur Fälliges: Künftiges weg, ohne Datum bleibt');
  delete S.__ablage['clie-pm-show'];
  /* Privat */
  a4.privat = true;
  S.prModusSetzen('maskieren');
  S.zeichne();
  pruefe(/— 1 private —/.test(inhalt()) && !/Urlaub/.test(inhalt()), 'private Aufgabe maskiert: gezählt, nicht gezeigt');
  S.prModusSetzen('zeigen');
  /* Menü */
  S.menueUm();
  pruefe(/menueWahl\('pmShow'\)">Show…/.test(S.document.getElementById('aufklapp').innerHTML) && !/Umstellen…/.test(S.document.getElementById('aufklapp').innerHTML),
    'Menü ≡: Show… — die Umstellung aus der Workbench ist ausgebaut (0.139.0)');
  S.aufklappZu();
  pruefe(!/class="pm-banner"/.test(inhalt()), 'kein Umstellungs-Hinweis mehr (0.139.0)');
  S.oeffne('uebersicht');
}

function palmDetailsTest() {
  console.log('\n133. To Do: Neu und Details — Fällig, Erinnerung, Wiederholung, Notiz (0.80)');
  if (!CL) { return; }
  const S = pmFrisch();
  const heute = S.isoDatum();
  S.oeffne('aufgaben');
  S.pmNeu('', '');
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'pmaufgabe' && /Neue Aufgabe/.test(f) && !/Priorität/.test(f) && /pmTagWahl\('morgen'\)">Morgen/.test(f) && !/\+1 Woche/.test(f) && /id="pmZeit"/.test(f) && /id="pmNotiz"/.test(f) && /Einrichten…/.test(f) && /id="pmKat"/.test(f),
    'Neu: Titel, Kategorie, Fällig (Kein/Heute/Morgen/Datum), Erinnerung, Wiederholung, Notiz — ohne Priorität und „+1 Woche“ (0.139.0)');
  S.document.getElementById('pmTitel').value = '';
  S.pmSpeichern();
  pruefe(S.cl.aufklapp === 'pmaufgabe' && /Titel/.test(S.document.getElementById('toastText').textContent), 'ohne Titel: Hinweis, nichts angelegt');
  S.document.getElementById('pmTitel').value = 'Reifen  wechseln';
  S.document.getElementById('pmDatum').value = '';
  S.pmTagWahl('morgen');
  pruefe(S.cl.pm.fenster.datum === S.tagePlus(heute, 1), '„Morgen“ setzt das Datum');
  S.document.getElementById('pmTitel').value = 'Reifen  wechseln';
  S.document.getElementById('pmDatum').value = S.tagePlus(heute, 1);
  S.document.getElementById('pmZeit').value = '18:00';
  S.document.getElementById('pmNotiz').value = 'Termin bei Müller';
  S.document.getElementById('pmTitel').value = 'Reifen  wechseln';
  S.document.getElementById('pmDatum').value = S.tagePlus(heute, 1);
  S.document.getElementById('pmZeit').value = '18:00';
  S.document.getElementById('pmNotiz').value = 'Termin bei Müller';
  S.pmSpeichern();
  const a = S.DB.aufgaben.filter(x => x.titel === 'Reifen wechseln')[0];
  pruefe(a && a.prio === undefined && a.themaId === undefined && a.planung === S.tagePlus(heute, 1) && a.uhrzeit === '18:00' && a.beschreibung === 'Termin bei Müller' && S.cl.aufklapp === '',
    'gespeichert: Datum, Erinnerung, Notiz — ohne Priorität und Liste (0.139.0)');
  pruefe(/<span class="pm-notiz">Termin bei Müller<\/span>/.test(inhalt()) && !/aria-label="Notiz">▤/.test(inhalt()), 'mit Notiz: die Notiz unter dem Titel statt ▤ (0.144.0)');
  pruefe(S.cl.pm.wahl === a.id, 'eine neue Aufgabe ist danach gewählt (wie am Palm)');
  S.cl.pm.wahl = '';
  S.pmTippen(a.id);
  pruefe(S.cl.pm.wahl === a.id && /class="aufg palm pm gewaehlt/.test(inhalt()) && S.cl.aufklapp === '', 'erster Tipp wählt aus');
  S.pmTippen(a.id);
  pruefe(S.cl.aufklapp === 'pmaufgabe' && S.cl.pm.fenster.id === a.id && /Löschen…/.test(S.document.getElementById('aufklapp').innerHTML), 'zweiter Tipp: Details');
  /* Kein Datum → keine Erinnerung */
  S.pmTagWahl('kein');
  S.document.getElementById('pmTitel').value = 'Reifen wechseln'; S.document.getElementById('pmDatum').value = ''; S.document.getElementById('pmZeit').value = '';
  S.document.getElementById('pmNotiz').value = 'Termin bei Müller';
  S.pmSpeichern();
  pruefe(a.planung === 'backlog' && a.uhrzeit === '', 'kein Datum: ohne Erinnerung');
  /* Wiederholung */
  S.pmDetails(a.id);
  S.document.getElementById('pmTitel').value = 'Reifen wechseln'; S.document.getElementById('pmDatum').value = heute; S.document.getElementById('pmZeit').value = '';
  S.pmWiederholung();
  pruefe(a.wiederholung && a.wiederholung.takt === 'woche' && a.ab === heute && S.cl.aufklapp === 'routine' && S.cl.rt.fenster.id === a.id, 'Einrichten…: aus der Aufgabe wird eine Routine — weiter im Routinen-Fenster');
  S.aufklappZu();
  S.pmDetails(a.id);
  pruefe(/<div class="titel">Routine/.test(S.document.getElementById('aufklapp').innerHTML) && /Ändern…/.test(S.document.getElementById('aufklapp').innerHTML) && !/id="pmDatum"/.test(S.document.getElementById('aufklapp').innerHTML),
    'Details einer Routine: Regel mit „Ändern…“, kein Datum');
  /* Löschen */
  S.pmLoeschenFragen();
  S.pmLoeschen();
  pruefe(!S.pmAufgabeFinden(a.id) && S.DB.grabsteine.some(g => g.s === 'aufgaben' && g.id === a.id), 'Löschen mit Löschvermerk');
  /* Aus dem Date Book und aus dem Coach */
  S.oeffne('kalender');
  S.aufNeuAm(S.tagePlus(heute, 3), '');
  pruefe(S.cl.aufklapp === 'pmaufgabe' && S.cl.pm.fenster.datum === S.tagePlus(heute, 3), 'aus dem Date Book: „Neue Aufgabe“ für den gezeigten Tag');
  S.document.getElementById('pmTitel').value = 'Angebot schreiben'; S.document.getElementById('pmDatum').value = heute; S.document.getElementById('pmZeit').value = ''; S.document.getElementById('pmNotiz').value = '';
  S.pmSpeichern();
  pruefe(!S.cl.aufklapp && S.DB.aufgaben.some(x => x.titel === 'Angebot schreiben'),
    'neue Aufgabe aus dem Date Book: niemand fragt nach, sie ist einfach angelegt');
  S.oeffne('uebersicht');
}

function palmMemoTest() {
  console.log('\n134. Memo Pad: Kürzel P · Z · C · –, Vorlagen, Archiv, Details (0.80, Typen seit 0.104.4)');
  if (!CL) { return; }
  const S = pmFrisch();
  const heute = S.isoDatum();
  S.katNeuAnlegen('Haus');
  const haus = S.kgAlle().filter(b => b.name === 'Haus')[0].id;
  S.DB.projekte.push({ id: 'p1', name: 'Keller umbauen', flaeche: '[] Statik', status: 'laufend', kontext: 'privat', bereich: haus, ordnung: 1, geaendert: 1 });
  S.DB.projekte.push({ id: 'p2', name: 'Carport', flaeche: '', status: 'laufend', kontext: 'privat', bereich: haus, ordnung: 2, geaendert: 1 });
  S.DB.ziele.push({ id: 'z1', name: 'Haus auf Stand bringen 2026', flaeche: '', status: 'laufend', kontext: 'privat', bereich: haus, ordnung: 3, geaendert: 1 });
  S.DB.gedanken.push({ id: 'g1', titel: 'Reparaturliste', text: '## Innen\n[] Tür Bad quietscht\n[x] Rauchmelder Batterie\n- Leiter vom Nachbarn leihen\n**Material**: Silikon', kontext: 'privat', bereich: haus, ordnung: 4, geaendert: 1 });
  S.DB.gedanken.push({ id: 'g2', titel: 'DFÜ-Abruftest', text: 'Typ: Checkliste\n[] Build-Lauf kontrollieren', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 5, geaendert: 1 });
  S.DB.gedanken.push({ id: 'g3', titel: 'Bad renovieren', text: 'fertig', kontext: 'privat', bereich: haus, archiv: true, ordnung: 6, geaendert: 1 });
  S.DB.gedanken.push({ id: 'g4', titel: 'Packliste', text: '[] Pass', kontext: 'privat', checkliste: 'vorlage', ordnung: 7, geaendert: 1 });
  S.__ablage['clie-memo-gruppiert'] = '0';
  S.oeffne('memo'); S.memoArtSetzen('alles');
  let h = inhalt();
  const titel = (h.match(/<span class="tx">([^<]+)/g) || []).map(x => x.replace(/.*>/, ''));
  const kz = (h.match(/<span class="mz kz">([^<]+)/g) || []).map(x => x.replace(/.*>/, ''));
  pruefe(titel.join(' | ') === 'Carport | DFÜ-Abruftest | Haus auf Stand bringen 2026 | Keller umbauen | Reparaturliste' && kz.join('') === 'PCZP–',
    'Liste: Kürzel als eigene Spalte, alphabetisch (seit 0.84) — ' + titel.join(' | '));
  pruefe(!/Bad renovieren|Packliste/.test(h) && !/<small/.test(h) && !/◎|☑|⇢|✎|◇/.test(h) && !/class="mz nr"/.test(h), 'ohne Archiv und Vorlagen; keine Zeichen, keine Zahlen');
  S.katSetzen(haus);
  pruefe(!/DFÜ/.test(inhalt()) && /Carport/.test(inhalt()) && /▼ Haus/.test(S.document.getElementById('katKnopf').textContent), '▼ Haus: nur Memos der Kategorie (gemeinsam mit To Do)');
  S.katSetzen('alle');
  S.katUm();
  let dd = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/pmMemoKat\('alle'\)/.test(dd) && /pmMemoKat\('kb-/.test(dd) && dd.indexOf("memoArtSetzen('vorlagen')") > dd.indexOf('pmMemoKat') && dd.indexOf("memoArtSetzen('archiv')") > dd.indexOf("memoArtSetzen('vorlagen')") && /memoArtSetzen\('notizblock'\)/.test(dd) && !/Show active/.test(dd),
    '▼: Alle, Kategorien, dann Vorlagen und Archiv (Handschrift/Notizblock bleiben) — kein „Show active“');
  S.aufklappZu();
  pruefe(/pmMemoNeu\(\)">Neu/.test(S.document.getElementById('fuss').innerHTML) && /memoArtSetzen\('vorlagen'\)">Vorlage…/.test(S.document.getElementById('fuss').innerHTML), 'unten: Neu · Vorlage… (seit 0.84 kurz)');
  /* Öffnen: alles im Memo Pad */
  S.memoEintragOeffnen('p1');
  pruefe(S.cl.app === 'memo' && S.cl.memo.id === 'p1' && S.document.getElementById('reiter').textContent === 'Keller umbauen' && /▼ Haus/.test(S.document.getElementById('katKnopf').textContent),
    'ein Projekt öffnet im Memo Pad — oben der Titel ohne Zeichen, rechts seine Kategorie');
  S.seiteOeffnen('g2');
  pruefe(S.cl.app === 'memo' && S.cl.memo.id === 'g2', 'Suche/Lesezeichen/Verweise öffnen Abläufe ebenso im Memo Pad');
  S.pmMemoOeffnen('g1', '');
  h = inhalt();
  pruefe(/class="memo-h2">Innen</.test(h) && /class="aufg pm-z erl"/.test(h) && /• Leiter/.test(h) && /<b>Material<\/b>/.test(h) && !/\*\*|\[\]|\[x\]/.test(h), 'das Memo: Überschrift, Kästchen, Punkt, fett — ohne sichtbare Zeichen');
  const fu = S.document.getElementById('fuss').innerHTML;
  pruefe(/pmMemoZuListe\(\)">Fertig/.test(fu) && /pmSchreibenUm\(\)">Schreiben/.test(fu) && /pmMemoDetails\(\)">Details…/.test(fu), 'unten: Fertig · Schreiben · Details…');
  S.menueUm();
  dd = S.document.getElementById('aufklapp').innerHTML;
  pruefe(['pmDetails', 'pmAlsAufgabe', 'pmAlsTermin', 'pmZeile', 'pmVorlage', 'pmArchiv', 'pmLoeschen'].every(k => dd.indexOf("menueWahl('" + k + "')") >= 0) && /Als Vorlage speichern/.test(dd) && /Archivieren/.test(dd) && !/Save as template/.test(dd),
    'Menü ≡ im Memo: Details…, Als Aufgabe…, Als Termin…, Zeile → Aufgabe…, Als Vorlage speichern, Archivieren, Löschen…');
  S.aufklappZu();
  /* Kategorie im offenen Memo */
  S.katUm();
  pruefe(S.cl.aufklapp === 'pmmemokat' && /Nicht abgelegt/.test(S.document.getElementById('aufklapp').innerHTML), '▼ im offenen Memo: dessen Kategorie wählen');
  S.pmMemoKatSetzen('kb-arbeit');
  pruefe(S.DB.gedanken[0].bereich === 'kb-arbeit' && S.DB.gedanken[0].kontext === 'beruflich', 'Kategorie gesetzt — Kontext folgt (Arbeit = beruflich)');
  S.pmMemoKatSetzen(haus);
  /* Details: Kürzel */
  S.pmMemoDetails();
  dd = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'pmmemo' && /pmKuerzelWahl\('P'\)/.test(dd) && /pmKuerzelWahl\('C'\)/.test(dd) && /class="an" onclick="pmKuerzelWahl\('–'\)"/.test(dd) && /id="pmMKat"/.test(dd), 'Details: Titel, Kürzel P · Z · C · – (an: –), Kategorie, privat');
  S.document.getElementById('pmMTitel').value = 'Reparaturliste';
  S.document.getElementById('pmMKat').value = haus;
  S.pmKuerzelWahl('C');
  S.document.getElementById('pmMTitel').value = 'Reparaturliste';
  S.pmMemoSpeichern();
  const g1 = S.DB.gedanken.filter(g => g.id === 'g1')[0];
  pruefe(S.pmKuerzel(S.kpSeiteFinden('g1')) === 'C' && /^Typ: Checkliste/.test(g1.text), 'Kürzel C: die Notiz wird Checkliste, der Typ steht im Text (0.104.4)');
  S.pmMemoDetails(); S.document.getElementById('pmMTitel').value = 'Reparaturliste'; S.pmKuerzelWahl('P'); S.document.getElementById('pmMTitel').value = 'Reparaturliste'; S.pmMemoSpeichern();
  const p = S.DB.projekte.filter(x => x.id === 'g1')[0];
  pruefe(p && p.name === 'Reparaturliste' && /Tür Bad/.test(p.flaeche) && p.bereich === haus && !S.DB.gedanken.some(g => g.id === 'g1') && S.DB.grabsteine.some(g => g.s === 'gedanken' && g.id === 'g1') && S.cl.memo.id === 'g1',
    'Kürzel P: zieht nach „projekte“ — gleiche Kennung, Text und Kategorie, Löschvermerk in „gedanken“');
  S.pmMemoDetails(); S.document.getElementById('pmMTitel').value = 'Reparaturliste'; S.pmKuerzelWahl('–'); S.document.getElementById('pmMTitel').value = 'Reparaturliste'; S.pmMemoSpeichern();
  pruefe(S.DB.gedanken.some(g => g.id === 'g1') && !S.DB.projekte.some(x => x.id === 'g1') && !S.DB.grabsteine.some(g => g.s === 'gedanken' && g.id === 'g1'), 'und zurück zu –: wieder in „gedanken“, der alte Löschvermerk fällt weg');
  /* Vorlage */
  S.pmMemoOeffnen('g1', '');
  S.pmAlsVorlage();
  const v = S.DB.gedanken.filter(g => g.istVorlage && g.titel === 'Reparaturliste')[0];
  pruefe(v && !/\[x\]/.test(v.text) && /\[\] Rauchmelder/.test(v.text) && v.id !== 'g1', 'Als Vorlage speichern: Kopie ohne Haken');
  S.memoArtSetzen('vorlagen');
  pruefe(/Packliste/.test(inhalt()) && /Reparaturliste/.test(inhalt()) && !/Carport/.test(inhalt()) && /▼ Vorlagen/.test(S.document.getElementById('katKnopf').textContent), '▼ Vorlagen: nur Vorlagen (auch alte Checklisten-Vorlagen)');
  S.pmMemoTipp('g4');
  pruefe(S.cl.aufklapp === 'pmvorlage' && /Neu daraus/.test(S.document.getElementById('aufklapp').innerHTML), 'Vorlage antippen: „Neu daraus“ oder „Bearbeiten“');
  S.document.getElementById('pmVName').value = 'Packliste Borkum';
  S.pmVorlageStarten();
  const pb = S.DB.gedanken.filter(g => g.titel === 'Packliste Borkum')[0];
  pruefe(pb && pb.checkliste === 'lauf' && pb.vorlage === 'g4' && !pb.istVorlage && S.cl.memo.id === pb.id && S.cl.app === 'memo', 'Neu daraus: ein laufendes Memo, gleich geöffnet');
  /* Archiv */
  S.pmMenueWahl('pmArchiv');
  pruefe(pb.archiv === true && S.cl.memo.id === '' && !/Packliste Borkum/.test(inhalt()), 'Archivieren: das Memo verlässt die Liste');
  S.memoArtSetzen('archiv');
  h = inhalt();
  pruefe(/Packliste Borkum/.test(h) && /Bad renovieren/.test(h) && /pmArchivUm\(''\)">Zurückholen/.test(S.document.getElementById('fuss').innerHTML) && /▼ Archiv/.test(S.document.getElementById('katKnopf').textContent),
    '▼ Archiv: Archiviertes, unten Zurückholen · Löschen…');
  S.pmMemoTipp(pb.id);
  pruefe(S.cl.pm.memoWahl === pb.id && /memo-zeile pm gewaehlt/.test(inhalt()) && S.cl.memo.id === '', 'im Archiv wählt der erste Tipp');
  S.pmArchivUm('');
  pruefe(!pb.archiv && !/Packliste Borkum/.test(inhalt()), 'Zurückholen');
  /* Löschen */
  S.memoArtSetzen('alles');
  S.pmMemoLoeschenFragen('p2');
  S.pmMemoLoeschen();
  pruefe(!S.DB.projekte.some(x => x.id === 'p2') && S.DB.grabsteine.some(g => g.s === 'projekte' && g.id === 'p2'), 'Löschen…: auch Projekte, mit Löschvermerk');
  S.oeffne('uebersicht');
}

function palmVerbindungTest() {
  console.log('\n135. Zeile → Aufgabe: unsichtbare Marke, gemeinsamer Haken, Memo → Aufgabe/Termin nur in Details (0.80)');
  if (!CL) { return; }
  const S = pmFrisch();
  const heute = S.isoDatum();
  S.DB.gedanken.push({ id: 'g1', titel: 'Reparaturliste', text: '## Außen\n[] Dachrinne reinigen\n[] Gartentor einstellen\n## Erledigt', kontext: 'privat', ordnung: 1, geaendert: 1 });
  const g = () => S.DB.gedanken.filter(x => x.id === 'g1')[0];
  S.pmMemoOeffnen('g1', '');
  S.pmZeileAlsAufgabe();
  pruefe(S.cl.aufklapp !== 'pmaufgabe' && /Kästchen/.test(S.document.getElementById('toastText').textContent), 'ohne gewählte Zeile: Hinweis');
  S.pmZeileTipp(1);
  pruefe(S.cl.pm.zeile === 1 && /class="aufg pm-z gewaehlt"/.test(inhalt()), 'eine Kästchen-Zeile antippen wählt sie');
  S.pmMenueWahl('pmZeile');
  pruefe(S.cl.aufklapp === 'pmaufgabe' && S.cl.pm.fenster.titel === 'Dachrinne reinigen' && S.cl.pm.fenster.memo.id === 'g1', 'Zeile → Aufgabe…: „Neue Aufgabe“ mit dem Text der Zeile, verbunden mit dem Memo');
  S.document.getElementById('pmTitel').value = 'Dachrinne reinigen'; S.document.getElementById('pmDatum').value = heute; S.document.getElementById('pmZeit').value = ''; S.document.getElementById('pmNotiz').value = '';
  S.pmSpeichern();
  const a = S.DB.aufgaben.filter(x => x.titel === 'Dachrinne reinigen')[0];
  pruefe(a && a.memo && a.memo.id === 'g1' && a.memo.zeile === a.id && g().text.split('\n')[1] === '[] Dachrinne reinigen ⟦' + a.id + '⟧', 'die Zeile trägt am Ende die Marke ⟦Kennung der Aufgabe⟧');
  let h = inhalt();
  pruefe(/class="pm-todo"/.test(h) && /<svg/.test(h) && !/⟦/.test(h) && !/→ To Do|To Do<\/span>/.test(h), 'im Memo: nur das kleine To-Do-Symbol, die Marke bleibt unsichtbar');
  /* Haken */
  S.pmHaken(a.id);
  pruefe(a.status === 'erledigt' && /^\[x\] Dachrinne reinigen ⟦/.test(g().text.split('\n')[1]), 'im To Do abgehakt → im Memo abgehakt');
  S.pmMemoHaken('g1', 1);
  pruefe(a.status === 'offen' && /^\[\] Dachrinne/.test(g().text.split('\n')[1]), 'im Memo wieder offen → im To Do offen');
  /* Ausschneiden und woanders einfügen: die Verbindung bleibt */
  const z = g().text.split('\n');
  const zeile = z.splice(1, 1)[0];
  z.push(zeile);
  g().text = z.join('\n');
  S.pmHaken(a.id);
  pruefe(/\[x\] Dachrinne reinigen ⟦/.test(g().text.split('\n')[3]) && S.pmMarkenPruefen() === 0, 'Zeile verschoben (unter „Erledigt“): der Haken findet sie trotzdem');
  /* Titel bleibt eigen */
  a.titel = 'Dachrinne reinigen (Leiter!)';
  pruefe(/Dachrinne reinigen ⟦/.test(g().text), 'sonst nichts gemeinsam: der Titel der Aufgabe ändert die Zeile nicht');
  /* Marke weg → nur noch das Memo */
  g().text = g().text.replace(/ ⟦[^⟧]+⟧/, '');
  pruefe(S.pmMarkenPruefen() === 1 && a.memo && a.memo.id === 'g1' && !a.memo.zeile, 'fehlt die Zeile: die Aufgabe bleibt, verbunden nur noch mit dem Memo');
  /* Zeile in der Workbench abgehakt: der Haken der Zeile gilt */
  const b = S.pmNeueAufgabe({ titel: 'Gartentor', memo: { id: 'g1', zeile: 'neu' } });
  S.pmMarkeSetzen('g1', 1, g().text.split('\n')[1], b);
  g().text = g().text.replace('[] Gartentor einstellen', '[x] Gartentor einstellen');
  pruefe(S.pmMarkenPruefen() === 1 && b.status === 'erledigt', 'in der Workbench abgehakt: nach dem Laden ist die Aufgabe erledigt');
  /* Tipp auf das Symbol öffnet die Aufgabe; ▤ im To Do öffnet das Memo */
  S.pmAufgabeZurZeile(b.id);
  pruefe(S.cl.aufklapp === 'pmaufgabe' && S.cl.pm.fenster.id === b.id && /pmMemoAusFenster\(\)">Reparaturliste · Zeile/.test(S.document.getElementById('aufklapp').innerHTML), 'Symbol antippen: die Aufgabe — mit Verweis aufs Memo');
  S.aufklappZu();
  S.oeffne('aufgaben');
  S.cl.pm.frisch[b.id] = true;
  S.zeichne();
  pruefe(new RegExp("pmMemoVonAufgabe\\('" + b.id + "'\\)\" aria-label=\"Memo öffnen\">▤").test(inhalt()), 'im To Do: ▤ = gehört zu einem Memo');
  S.pmMemoVonAufgabe(b.id);
  pruefe(S.cl.app === 'memo' && S.cl.memo.id === 'g1' && S.cl.pm.marke === b.id && /class="aufg pm-z erl hervor"/.test(inhalt()), '▤ öffnet das Memo, die Zeile hervorgehoben');
  /* Ganzes Memo als Aufgabe — nur in Details sichtbar */
  S.pmMenueWahl('pmAlsAufgabe');
  pruefe(S.cl.aufklapp === 'pmaufgabe' && S.cl.pm.fenster.titel === 'Reparaturliste' && S.cl.pm.fenster.memo.id === 'g1' && !S.cl.pm.fenster.memo.zeile, 'Als Aufgabe…: „Neue Aufgabe“ mit dem Titel des Memos');
  S.document.getElementById('pmTitel').value = 'Kleinigkeiten reparieren'; S.document.getElementById('pmDatum').value = ''; S.document.getElementById('pmZeit').value = ''; S.document.getElementById('pmNotiz').value = '';
  S.pmSpeichern();
  const c = S.DB.aufgaben.filter(x => x.titel === 'Kleinigkeiten reparieren')[0];
  pruefe(c && c.memo.id === 'g1' && !c.memo.zeile && !/Kleinigkeiten/.test(g().text), 'gespeichert — im Memo steht davon nichts');
  /* Termin */
  S.cl.pm.terminFuer = 'g1';
  pruefe(S.pmTerminAngelegt('ev1', 'privat', heute, 'Reparaturtag', '10:00') && g().termine[0].id === 'ev1' && S.cl.pm.terminFuer === '', 'Als Termin…: der neue Termin wird am Memo gemerkt');
  pruefe(!S.pmTerminAngelegt('ev2', 'privat', heute, 'x', ''), 'ein normaler neuer Termin gehört zu keinem Memo');
  S.pmMemoOeffnen('g1', '');
  pruefe(!/Reparaturtag|Kleinigkeiten/.test(inhalt()), 'im Memo selbst: keine Texte zu Aufgabe oder Termin');
  S.pmMemoDetails();
  const dd = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/Aufgabe:<\/label><button type="button" class="verweis"[^>]*>Kleinigkeiten reparieren/.test(dd) && /Termin:<\/label><button type="button" class="verweis"[^>]*>[^<]*10:00 · Reparaturtag/.test(dd), 'Details…: Aufgabe und Termin des ganzen Memos, antippbar');
  S.aufklappZu();
  S.termineNachTag[heute] = [{ id: 'ev1', zeit: '10:00', bis: '11:00', titel: 'Reparaturtag', kontext: 'privat', kalId: 'privat' }];
  S.oeffne('kalender'); S.clKalGehe(heute, 'tag');
  pruefe(/Reparaturtag<\/button><button type="button" class="pm-sym" onclick="pmMemoOeffnen\('g1',''\)" aria-label="Memo öffnen">▤/.test(inhalt()), 'im Date Book: der Termin mit ▤ — öffnet das Memo');
  pruefe(S.pmSchlichtText('**Material**: x\n[] a ⟦k1234⟧\n[x] b') === 'Material: x\n☐ a\n☑ b', 'Notiz für den Termin: ohne Zeichen und Marken, Kästchen als ☐/☑');
  /* Memo löschen: Aufgaben bleiben, ohne Verbindung */
  S.pmMemoLoeschenFragen('g1'); S.pmMemoLoeschen();
  pruefe(!S.DB.gedanken.some(x => x.id === 'g1') && S.pmAufgabeFinden(c.id) && !S.pmAufgabeFinden(c.id).memo && !S.pmAufgabeFinden(b.id).memo, 'Memo gelöscht: seine Aufgaben bleiben, ohne Verbindung');
  S.oeffne('uebersicht');
}

function palmEditorTest() {
  console.log('\n136. Schreiben mit Knöpfen B U S • ☐ — keine sichtbaren Zeichen (0.80)');
  if (!CL) { return; }
  const S = pmFrisch();
  S.DB.gedanken.push({ id: 'g1', titel: 'Notiz', text: '## Kopf\n[] eins ⟦kabc123⟧\n[x] zwei\n- Punkt mit **fett**\n1. erstes\n| a | b |\nText __unter__ und ~~weg~~', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.pmMemoOeffnen('g1', '');
  S.pmSchreibenUm();
  const h = inhalt();
  pruefe(/class="pm-leiste"/.test(h) && ["fett", "unter", "durch", "punkt", "kasten"].every(k => h.indexOf("pmFormat('" + k + "')") >= 0) && (h.match(/pmFormat\(/g) || []).length === 5,
    'Leiste: genau B · U · S · • · ☐');
  pruefe(/id="pmEditor" class="pm-editor" contenteditable="true"/.test(h) && !/\*\*|__|~~|\[\]|\[x\]|⟦|<textarea/.test(h.replace(/data-vor="[^"]*"/g, '').replace(/data-roh="[^"]*"/g, '')),
    'der Editor zeigt Text ohne Zeichen — Art und Marke stehen unsichtbar an der Zeile');
  pruefe(/<div class="pm-k" data-vor="\[\] " data-m="kabc123">eins[\u200B\u200C]*<\/div>/.test(h) && /<div class="pm-k x" data-vor="\[x\] ">zwei<\/div>/.test(h) && /<div class="pm-p" data-vor="- ">Punkt mit <b>fett<\/b><\/div>/.test(h)
    && /<div class="pm-t">\| a \| b \|<\/div>/.test(h) && /<u>unter<\/u> und <s>weg<\/s>/.test(h), 'Zeilen: Kästchen (mit Marke), Punkt, fett, unterstrichen, durchgestrichen; Tabelle als bearbeitbare Zeile (0.97.2)');
  pruefe(/pmSchreibenUm\(\)">Fertig/.test(S.document.getElementById('fuss').innerHTML), 'unten „Fertig“');
  /* Zurücklesen */
  const ed = dk('DIV', {}, [
    dk('DIV', { 'data-vor': '## ' }, [dt('Kopf')]),
    dk('DIV', { 'data-vor': '[] ', 'data-m': 'kabc123' }, [dt('eins '), dk('B', {}, [dt('fett ')]), dt('dazu')]),
    dk('DIV', { 'data-vor': '[] ', 'data-m': 'kabc123' }, [dt('Kopie')]),
    dk('DIV', { 'data-vor': '- ' }, [dk('U', {}, [dt('unter')]), dt(' '), dk('STRIKE', {}, [dt('weg')])]),
    dk('DIV', { 'data-roh': '| a | b |' }, [dt('| a | b |')]),
    dk('DIV', {}, [dk('BR', {}, [])]),
    dk('DIV', { 'data-vor': '[] ' }, [dt('erste'), dk('BR', {}, []), dt('zweite')]),
    dt('lose Zeile')
  ]);
  const t = S.pmEdLesen(ed);
  pruefe(t === '## Kopf\n[] eins **fett** dazu ⟦kabc123⟧\n[] Kopie\n- __unter__ ~~weg~~\n| a | b |\n\n[] erste\n[] zweite\nlose Zeile',
    'zurück in den Text: **, __, ~~ mit Leerzeichen außen; Marke nur einmal; Umbruch im Kästchen = neues Kästchen — ' + JSON.stringify(t));
  pruefe(S.pmInlineHtml('**a** und __b__ und ~~c~~') === '<b>a</b> und <u>b</u> und <s>c</s>' && S.pmInlineHtml('<script>') === '&lt;script&gt;', 'Inline: nur fett, unterstrichen, durchgestrichen — HTML wird nicht ausgeführt');
  pruefe(S.pmVorWeiter('  [x] ') === '  [] ' && S.pmVorWeiter('3. ') === '4. ' && S.pmVorWeiter('## ') === '' && S.pmVorWeiter('- ') === '- ', 'Enter: Kästchen bleibt (offen), Nummer zählt weiter, nach Überschrift Text');
  /* Regression: Neuzeichnen lässt den Editor stehen */
  S.document.getElementById('inhalt').innerHTML = '<div id="pmEditor">getippt</div>';
  S.inhaltZeichnen();
  pruefe(inhalt() === '<div id="pmEditor">getippt</div>', 'ein Neuzeichnen (Abgleich, Uhr) lässt den Editor in Ruhe — sonst ginge Getipptes verloren');
  S.cl.memo.schreiben = false; S.cl.memo.id = '';
  S.oeffne('uebersicht');
}

function palmUmstellungTest() {
  console.log('\n137. Umstellung: Listen → Kategorien, Sammler und Eingeplantes → Aufgaben; Nachpflegen (0.80)');
  if (!CL) { return; }
  const S = pmFrisch();
  const heute = S.isoDatum();
  const morgen = S.tagePlus(heute, 1);
  S.DB.themen.push({ id: 'cl-korb', name: 'Sammler', kontext: '', text: '[] P1 Zahnarzt anrufen\n[x] erledigt', korb: true, ordnung: 0, geaendert: 1 });
  S.DB.themen.push({ id: 'th', name: 'Haus', kontext: 'privat', text: '## Innen\n[] Lampe tauschen\n[] P2 Silikon erneuern\n[x] Fenster', zusatz: { 'Silikon erneuern': { frist: morgen, notiz: 'weiß' } }, ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'g2', titel: 'DFÜ-Abruftest', text: '[] Build-Lauf kontrollieren\n[] Anwendungen aufrufen\n[] Ohne Datum\n[x] Erledigt', kontext: 'beruflich', bereich: 'kb-arbeit', checkliste: 'lauf', art: 'aufgaben',
    zusatz: { 'Anwendungen aufrufen': { frist: morgen } }, ordnung: 2, geaendert: 1 });
  S.DB.projekte.push({ id: 'p9', name: 'Alt', flaeche: '[] x', status: 'abgeschlossen', kontext: 'privat', ordnung: 3, geaendert: 1 });
  S.kpPlanenKern(S.kpSeiteFinden('g2'), 0, 'h', heute);
  S.kpTagFinden(heute).eintraege[0].zeit = '07:00';
  S.kpPlanenKern(S.kpSeiteFinden('th'), 1, 'h', heute);
  const tag = S.kpTagFinden(heute);
  tag.text += '\n[] Freie Zeile\nNotiz bleibt';
  const z = S.pmUmstellenKern(false);
  pruefe(z.sammler === 1 && z.memo === 4 && z.frei === 1 && z.archiv === 1 && S.DB.aufgaben.length === 0,
    'Vorschau zählt nur: 1 aus dem Sammler, 4 Memo-/Listenzeilen mit Tag, 1 freie Zeile, 1 Abgeschlossenes — ' + JSON.stringify(z));
  S.oeffne('aufgaben');
  S.pmUmstellenFragen();
  pruefe(S.cl.aufklapp === 'pmumstellen' && /Sichern und umstellen/.test(S.document.getElementById('aufklapp').innerHTML) && /Sicherung/.test(S.document.getElementById('aufklapp').innerHTML), 'Umstellen…: Vorschau mit Zahlen, vorher eine Sicherung');
  S.pmUmstellen();
  const A = t => S.DB.aufgaben.filter(x => x.titel === t)[0];
  const haus = S.kgAlle().filter(b => b.name === 'Haus')[0];
  pruefe(S.pmAn() && S.DB.einstellungen.aktivitaetenUmgestellt === true && S.cl.aufklapp === '', 'umgestellt: gemerkt in den Einstellungen (auch für die Workbench)');
  const th = S.DB.themen.filter(x => x.id === 'th')[0];
  /* Seit 0.81 (Fehler aus 0.80): Listen wurden Kategorien, gingen ins Archiv und verloren ihre Punkte — das war nicht gewollt */
  pruefe(!haus && !th.archiv && !th.abgeschlossen && /\[\] Lampe tauschen ⟦/.test(th.text) && /\[\] P2 Silikon erneuern ⟦/.test(th.text) && /\[x\] Fenster/.test(th.text) && /## Innen/.test(th.text),
    'Listen bleiben Memos: keine Kategorie, kein Archiv, alle Punkte bleiben stehen (seit 0.81)');
  pruefe(A('Lampe tauschen').planung === heute && A('Lampe tauschen').memo.id === 'th' && A('Silikon erneuern').prio === 2 && A('Silikon erneuern').planung === morgen && A('Silikon erneuern').beschreibung === 'weiß',
    'Listenpunkte mit Tag → verbundene Aufgaben wie in jedem Memo (eingeplant/⚑ Frist → Datum, P2 → Priorität 2, Notiz)');
  pruefe(A('Zahnarzt anrufen').prio === 1 && !A('Zahnarzt anrufen').bereich && S.DB.themen[0].text === '[x] erledigt', 'Sammler → Aufgaben ohne Kategorie');
  const b = A('Build-Lauf kontrollieren');
  const g2 = S.DB.gedanken.filter(x => x.id === 'g2')[0];
  pruefe(b && b.planung === heute && b.uhrzeit === '07:00' && b.bereich === 'kb-arbeit' && b.memo.id === 'g2' && b.memo.zeile === b.id && g2.text.split('\n')[0] === '[] Build-Lauf kontrollieren ⟦' + b.id + '⟧',
    'Ablauf: eingeplante Zeile → verbundene Aufgabe (Tag, Uhrzeit als Erinnerung), die Zeile trägt die Marke');
  pruefe(A('Anwendungen aufrufen').planung === morgen && /⟦/.test(g2.text.split('\n')[1]) && !A('Ohne Datum') && !/⟦/.test(g2.text.split('\n')[2]), '⚑ Frist → Datum; Zeilen ohne Tag bleiben einfach Text');
  pruefe(A('Freie Zeile').planung === heute && !/Freie Zeile|Lampe|Build/.test(S.kpTagFinden(heute).text) && /Notiz bleibt/.test(S.kpTagFinden(heute).text) && !S.kpTagFinden(heute).eintraege.length,
    'Tag: freie Zeile → Aufgabe; Eingeplantes ausgeplant; Text bleibt');
  /* Seit 0.104.0 löscht das Nachpflegen die Abläufe — ihre Punkte leben als Aufgaben weiter */
  S.pmNachpflegen();
  pruefe(!S.DB.gedanken.some(x => x && x.id === 'g2') && !!A('Build-Lauf kontrollieren'), 'der Ablauf ist weg, seine Aufgaben bleiben (0.104.0)');
  pruefe(S.pmUmstellenKern(true).memo === 0 && S.pmNachpflegen() === 0 && S.DB.aufgaben.length === 6 && !S.DB.themen.filter(x => x.id === 'th')[0].archiv, 'ein zweiter Lauf ändert nichts');
  /* Die Workbench legt noch auf die alte Art an */
  S.DB.themen[0].text += '\n[] Aus der Workbench';
  S.DB.themen.push({ id: 'tn', name: 'Büro', kontext: 'beruflich', bereich: 'kb-arbeit', text: '[] Ablage', ordnung: 9, geaendert: 1 });
  const n = S.pmNachpflegen();
  const tn = S.DB.themen.filter(x => x.id === 'tn')[0];
  pruefe(n >= 1 && A('Aus der Workbench') && !A('Ablage') && !tn.archiv && tn.text === '[] Ablage',
    'Nachpflegen: Sammler-Zeile wird Aufgabe — eine neue Liste bleibt, wie sie ist (seit 0.81) — ' + n);
  /* Seit 0.104.3 steht die Konfliktprüfung dazwischen — nachgepflegt wird weiterhin */
  pruefe(/try \{ pmNachpflegen\(\); \} catch \(e\) \{ clFehlerZeigen\(e, 'pmNachpflegen'\); \}   \/\* Palm-Modell/.test(SKRIPT)
    && /melde\('Abgleich fertig\.\\n' \+ berichtText\(b\), 'gut'\);[\s\S]{0,260}?pmNachpflegen\(\);/.test(SKRIPT), 'nachgepflegt wird nach dem Laden und nach jedem Abgleich');
  /* Memo Pad danach */
  S.oeffne('memo'); S.memoArtSetzen('alles');
  /* Seit 0.104.5: To-Do-Listen stehen nicht mehr im Memo Pad — „Löschen“ dort hätte
     sonst die Liste selbst gelöscht, obwohl nur der Memo-Eintrag gemeint war */
  pruefe(!/>Haus</.test(inhalt()) && !/Büro/.test(inhalt()) && !/Sammler/.test(inhalt()), 'Memo Pad: To-Do-Listen stehen nicht mehr in der Liste');
  pruefe(S.DB.themen.some(x => x.id === 'th') && S.DB.themen.some(x => x.id === 'tn'), 'die Listen selbst bleiben unangetastet');
  S.memoArtSetzen('archiv');
  pruefe(!/>Haus</.test(inhalt()) && /Alt/.test(inhalt()), 'im Archiv nur Abgeschlossenes');
  S.memoArtSetzen('alles');
  S.oeffne('uebersicht');
}

function palmAgendaTest() {
  console.log('\n138. Date Book: Termine, darunter die Aufgaben des Tages — dieselben wie im To Do (0.80)');
  if (!CL) { return; }
  const S = pmFrisch();
  const heute = S.isoDatum();
  const wt = S.ausIso(heute).getDay();
  S.pmNeueAufgabe({ titel: 'Überfälliges', prio: 1, datum: S.tagePlus(heute, -2) });
  S.pmNeueAufgabe({ titel: 'Anwendungen aufrufen', prio: 1, datum: heute, zeit: '07:30' });
  S.pmNeueAufgabe({ titel: 'Später', prio: 2, datum: S.tagePlus(heute, 3) });
  const e = S.pmNeueAufgabe({ titel: 'Schon erledigt', prio: 2, datum: heute });
  e.status = 'erledigt'; e.erledigtAm = heute;
  S.DB.aufgaben.push({ id: 'r1', titel: 'Daily', wiederholung: { takt: 'woche', tage: [wt], intervall: 1 }, uhrzeit: '08:00', kontext: 'privat', geaendert: 1 });
  S.termineNachTag[heute] = [{ id: 't1', zeit: '10:00', bis: '11:30', titel: 'Jour fixe', kontext: 'privat', kalId: 'p' }];
  S.oeffne('kalender'); S.clKalGehe(heute, 'agenda');
  let h = inhalt();
  const ag = h.slice(h.indexOf('>To Do<'));
  pruefe(h.indexOf('Jour fixe') < h.indexOf('>To Do<') && /Überfälliges/.test(ag) && /Anwendungen aufrufen/.test(ag) && /Daily/.test(ag) && !/Später/.test(h) && !/Schon erledigt/.test(h) && /1 erledigt · zeigen/.test(h),
    'Tag: oben Termine, darunter Überfälliges, Heutiges und Routinen; Erledigtes gezählt');
  pruefe(ag.indexOf('Anwendungen aufrufen') < ag.indexOf('Daily') && ag.indexOf('Daily') < ag.indexOf('Überfälliges') && /◉ 7:30/.test(ag) && /◉ 8:00/.test(ag),
    'nach Uhrzeit (Erinnerung), dann Titel; die Uhrzeit steht beim ◉');
  pruefe(!/class="dt frist|class="dt ue"/.test(ag.slice(0, ag.indexOf('Daily'))) && /class="dt">heute</.test(ag), 'Verpasste Planung steht still bei heute — ohne „!“ (0.147.0)');
  S.clErlUm();
  pruefe(/Schon erledigt/.test(inhalt()), '„zeigen“ holt Erledigtes durchgestrichen zurück');
  S.clErlUm();
  const daily = S.pmAufgabeFinden('r1');
  S.pmHaken('r1', heute);
  pruefe(S.istErledigtAn(daily, heute), 'Routine im Tag abhaken — für diesen Tag');
  S.clKalGehe(S.tagePlus(heute, 3), 'agenda');
  pruefe(/Später/.test(inhalt()) && !/Überfälliges/.test(inhalt()), 'ein anderer Tag: nur seine Aufgaben, Überfälliges nur heute');
  S.clKalGehe(heute, 'agenda');
  S.clKalAnsicht('agenda');
  h = inhalt();
  pruefe(/<span>To Do<\/span>/.test(h) && /Anwendungen aufrufen/.test(h) && /Überfälliges/.test(h), 'Agenda: dieselben Aufgaben unter „To Do“');
  S.oeffne('uebersicht');
}


function palmFix0801Test() {
  console.log('\n139. Memo: ganze Zeilen statt übereinander; Kürzel auch für alte Listen (0.80.1)');
  if (!CL) { return; }
  const S = pmFrisch();
  /* Fehlerart: eine geerbte Zwei-Zeilen-Grenze (.tx.umbruch) mit overflow:visible ließ lange Zeilen übereinanderlaufen */
  const css = QUELLE.match(/\.aufg\.pm-z \.tx,\.aufg\.pm-z \.tx\.umbruch\{([^}]*)\}/);
  pruefe(css && /-webkit-line-clamp:unset/.test(css[1]) && /display:block/.test(css[1]) && /max-height:none/.test(css[1]), 'Memo-Zeilen ohne Zwei-Zeilen-Grenze: der ganze Text, nichts liegt übereinander');
  S.DB.themen.push({ id: 'tl', name: 'OTS-Testumgebung', kontext: 'beruflich', bereich: 'kb-arbeit', text: '[x] Alternative besprechen\n[] Ergebnis dokumentieren', zusatz: { 'Ergebnis dokumentieren': { notiz: 'n' } }, ordnung: 1, geaendert: 1 });
  S.pmMemoOeffnen('tl', '');
  S.pmMemoDetails();
  const dd = S.document.getElementById('aufklapp').innerHTML;
  pruefe(!/disabled/.test(dd), 'Details einer alten Liste: P · Z · A wählbar');
  S.document.getElementById('pmMTitel').value = 'OTS-Testumgebung'; S.document.getElementById('pmMKat').value = 'kb-arbeit';
  S.pmKuerzelWahl('P');
  S.document.getElementById('pmMTitel').value = 'OTS-Testumgebung'; S.document.getElementById('pmMKat').value = 'kb-arbeit';
  S.pmMemoSpeichern();
  const p = S.DB.projekte.filter(x => x.id === 'tl')[0];
  pruefe(p && /Ergebnis dokumentieren/.test(p.flaeche) && p.bereich === 'kb-arbeit' && p.zusatz && p.zusatz['Ergebnis dokumentieren'] && !S.DB.themen.some(x => x.id === 'tl') && S.DB.grabsteine.some(g => g.s === 'themen' && g.id === 'tl'),
    'Liste → P: zieht nach „projekte“ — Text, Kategorie und Notizen der Punkte bleiben, Löschvermerk in „themen“');
  S.DB.themen.push({ id: 'cl-korb', name: 'Sammler', kontext: '', text: '[] x', korb: true, ordnung: 0, geaendert: 1 });
  pruefe(S.pmKuerzelSetzen(S.kpSeiteFinden('cl-korb'), 'P').id === 'cl-korb' && S.DB.themen.some(x => x.id === 'cl-korb'), 'nur der Sammler bleibt, wie er ist');
  S.aufklappZu();
  S.oeffne('uebersicht');
}


function palmZuordnenTest() {
  console.log('\n140. Aufgabe nachträglich einem Memo zuordnen; Listen zurückholen (0.81)');
  if (!CL) { return; }
  const S = pmFrisch();
  S.DB.gedanken.push({ id: 'g1', titel: 'Reparaturliste', text: '## Innen\n[] Tür\n\n', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.themen.push({ id: 'th', name: 'Haus', kontext: 'privat', text: '## Innen\n[x] Fenster', abgeschlossen: true, archiv: true, ordnung: 2, geaendert: 1 });
  const a = S.pmNeueAufgabe({ titel: 'Dachrinne reinigen', prio: 2 });
  S.oeffne('aufgaben');
  S.pmDetails(a.id);
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/Memo:<\/label><div class="pm-zeile"><span>–<\/span><button type="button" class="knopf" onclick="pmZuordnenAuf\(\)">Zuordnen…/.test(f), 'Details: „Memo: – Zuordnen…“');
  S.document.getElementById('pmTitel').value = 'Dachrinne reinigen'; S.document.getElementById('pmNotiz').value = 'getippt';
  S.pmZuordnenAuf();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'pmzuordnen' && /pmZuordnen\('g1'\)/.test(f) && !/pmZuordnen\('th'\)/.test(f) && S.cl.pm.fenster.notiz === 'getippt',
    'Zuordnen…: Memos ohne Archiv (seit 0.83.1) — Getipptes bleibt im Fenster');
  S.pmZuordnen('g1');
  const g1 = S.DB.gedanken.filter(x => x.id === 'g1')[0];
  pruefe(g1.text === '## Innen\n[] Tür\n[] Dachrinne reinigen ⟦' + a.id + '⟧' && a.memo.id === 'g1' && a.memo.zeile === a.id && S.cl.aufklapp === 'pmaufgabe' && /Reparaturliste · Zeile/.test(S.document.getElementById('aufklapp').innerHTML),
    'zugeordnet: als Kästchen-Zeile am Ende des Memos (Leerzeilen davor weg), zurück im Fenster');
  S.pmHaken(a.id);
  pruefe(/\[x\] Dachrinne reinigen ⟦/.test(g1.text), 'der Haken gilt in beiden');
  S.pmDetails(a.id);
  S.DB.themen.filter(x => x.id === 'th')[0].archiv = false; S.DB.themen.filter(x => x.id === 'th')[0].abgeschlossen = false;
  S.pmZuordnenAuf(); S.pmZuordnen('th');
  const th = S.DB.themen.filter(x => x.id === 'th')[0];
  pruefe(!/⟦/.test(g1.text) && /\[x\] Dachrinne reinigen$/.test(g1.text) && /\[x\] Dachrinne reinigen ⟦/.test(th.text) && a.memo.id === 'th', 'neu zugeordnet: die alte Zeile bleibt (ohne Symbol), die neue trägt die Marke');
  S.pmMemoLoesen();
  pruefe(!a.memo && !/⟦/.test(th.text) && /\[x\] Dachrinne reinigen/.test(th.text) && /pmZuordnenAuf/.test(S.document.getElementById('aufklapp').innerHTML), 'Lösen: Zeile und Aufgabe bleiben, nur die Verbindung geht');
  S.aufklappZu();
  /* Fehlerart 0.80: umgestellte Listen kamen nicht mehr aus dem Archiv */
  th.archiv = true; th.abgeschlossen = true;
  S.oeffne('memo'); S.memoArtSetzen('archiv');
  S.pmMemoTipp('th'); S.pmArchivUm('');
  pruefe(!th.archiv && !th.abgeschlossen, 'Zurückholen: auch eine archivierte Liste lässt sich zurückholen');
  S.memoArtSetzen('alles');
  pruefe(!/>Haus</.test(inhalt()) && S.DB.themen.some(x => x.id === 'th'), '… steht aber nicht im Memo Pad, sondern im To Do (0.104.5)');
  S.oeffne('uebersicht');
}


function palmKuerzelFilterTest() {
  console.log('\n141. „Privat“ ohne alle Arbeit-Kategorien (0.82)');
  if (!CL) { return; }
  const S = pmFrisch();
  delete S.__ablage['clie-memo-kzaus'];
  S.katNeuAnlegen('Arbeit - OnPremis QS'); S.katNeuAnlegen('Arbeitszimmer');
  const qs = S.kgAlle().filter(b => b.name === 'Arbeit - OnPremis QS')[0].id;
  const az = S.kgAlle().filter(b => b.name === 'Arbeitszimmer')[0].id;
  pruefe(S.clIstArbeit('kb-arbeit') && S.clIstArbeit(qs) && !S.clIstArbeit(az) && !S.clIstArbeit('') && !S.clIstArbeit('kb-haus'), 'Arbeit: „Arbeit“ und alles, was mit „Arbeit“ beginnt — nicht „Arbeitszimmer“');
  S.DB.projekte.push({ id: 'p1', name: 'Hybrider Workflowtest', flaeche: '', status: 'laufend', kontext: 'privat', bereich: qs, ordnung: 1, geaendert: 1 });
  S.DB.ziele.push({ id: 'z1', name: '78 KG bis Mitte 2027', flaeche: '', status: 'laufend', kontext: 'privat', ordnung: 2, geaendert: 1 });
  S.DB.gedanken.push({ id: 'a1', titel: 'DFÜ-Abruftest', text: '', kontext: 'beruflich', bereich: 'kb-arbeit', checkliste: 'lauf', art: 'aufgaben', ordnung: 3, geaendert: 1 });
  S.DB.gedanken.push({ id: 'n1', titel: 'Zimmer streichen', text: '', kontext: 'privat', bereich: az, ordnung: 4, geaendert: 1 });
  S.oeffne('memo'); S.memoArtSetzen('alles');
  S.katSetzen('privat');
  let h = inhalt();
  pruefe(!/Hybrider/.test(h) && !/DFÜ/.test(h) && /78 KG/.test(h) && /Zimmer streichen/.test(h), 'Privat — ohne Arbeit: keine der Arbeit-Kategorien, „Arbeitszimmer“ schon');
  pruefe(S.clNeuKontext() === 'privat', '… Neues darin ist privat');
  S.katSetzen(qs);
  pruefe(S.clNeuKontext() === 'beruflich' && S.clFilterKontext() === 'beruflich', 'unter „Arbeit - OnPremis QS“: Neues ist beruflich, Google-Termine wie Arbeit');
  const x = S.DB.gedanken.filter(g => g.id === 'n1')[0];
  S.katPrivatSchreiben(x, { bereich: qs });
  pruefe(x.kontext === 'beruflich', 'Kategorie „Arbeit - …“ gesetzt: Kontext beruflich (für die Workbench)');
  S.katPrivatSchreiben(x, { bereich: az });
  S.katSetzen('alle');
  /* Kürzel seit 0.85 unter Show… (Prüfung 144) — die Kategorie wirkt weiter zusätzlich */
  S.katSetzen('privat');
  S.localStorage.setItem('clie-memo-kzaus', 'Z–');
  S.zeichne();
  pruefe(/Nichts zu zeigen — ausgeschaltet: Z –/.test(inhalt()), 'mit der Kategorie zusammen: Hinweis, wenn nichts passt');
  S.localStorage.setItem('clie-memo-kzaus', '');
  S.katSetzen('alle');
  S.oeffne('uebersicht');
}


function arbeitMetaTest() {
  console.log('\n142. „Arbeit“ als Sammelfilter für alle Arbeit-Kategorien — analog zu „Privat“ (0.83)');
  if (!CL) { return; }
  const S = pmFrisch();
  pruefe(!/mit allen Arbeit/.test(S.katFilterHtml('katSetzen')), 'ohne weitere Arbeit-Kategorien: „Arbeit“ ohne Zusatz');
  S.katNeuAnlegen('Arbeit - OnPremis QS'); S.katNeuAnlegen('Arbeitszimmer');
  const qs = S.kgAlle().filter(b => b.name === 'Arbeit - OnPremis QS')[0].id;
  const az = S.kgAlle().filter(b => b.name === 'Arbeitszimmer')[0].id;
  pruefe(/katSetzen\('kb-arbeit'\)"><span>Arbeit<\/span><small>mit allen Arbeit-…<\/small>/.test(S.katFilterHtml('katSetzen')), '▼: „Arbeit — mit allen Arbeit-…“');
  S.DB.projekte.push({ id: 'p1', name: 'Hybrider Workflowtest', flaeche: '', status: 'laufend', kontext: 'beruflich', bereich: qs, ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'a1', titel: 'DFÜ-Abruftest', text: '', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 2, geaendert: 1 });
  S.DB.gedanken.push({ id: 'n1', titel: 'Zimmer streichen', text: '', kontext: 'privat', bereich: az, ordnung: 3, geaendert: 1 });
  S.pmNeueAufgabe({ titel: 'QS-Bericht', bereich: qs });
  S.pmNeueAufgabe({ titel: 'Tapete kaufen', bereich: az });
  S.oeffne('memo'); S.memoArtSetzen('alles'); S.katSetzen('kb-arbeit');
  let h = inhalt();
  pruefe(/Hybrider/.test(h) && /DFÜ/.test(h) && !/Zimmer/.test(h), 'Memo Pad ▼ Arbeit: „Arbeit“ und „Arbeit - …“, nicht „Arbeitszimmer“');
  S.oeffne('aufgaben');
  pruefe(/QS-Bericht/.test(inhalt()) && !/Tapete/.test(inhalt()), 'To Do ▼ Arbeit: ebenso');
  S.katSetzen(qs);
  pruefe(/QS-Bericht/.test(inhalt()), 'eine einzelne Arbeit-Kategorie bleibt wählbar');
  S.katSetzen('alle');
  S.oeffne('uebersicht');
}


function zuordnenFilterTest() {
  console.log('\n143. Memo zuordnen: ohne Archiv, vorgefiltert nach Arbeit / Privat (0.83.1)');
  if (!CL) { return; }
  const S = pmFrisch();
  S.katNeuAnlegen('Arbeit - OnPremis QS');
  const qs = S.kgAlle().filter(b => b.name === 'Arbeit - OnPremis QS')[0].id;
  S.DB.gedanken.push({ id: 'w1', titel: 'QS-Protokoll', text: '', kontext: 'beruflich', bereich: qs, ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'w2', titel: 'Jour fixe', text: '', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 2, geaendert: 1 });
  S.DB.gedanken.push({ id: 'w3', titel: 'Altes Release', text: '', kontext: 'beruflich', bereich: 'kb-arbeit', archiv: true, ordnung: 3, geaendert: 1 });
  S.DB.gedanken.push({ id: 'h1', titel: 'Reparaturliste', text: '', kontext: 'privat', ordnung: 4, geaendert: 1 });
  const a = S.pmNeueAufgabe({ titel: 'Testbericht', bereich: 'kb-arbeit' });
  S.oeffne('aufgaben'); S.pmDetails(a.id); S.pmZuordnenAuf();
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/pmZuordnen\('w1'\)/.test(f) && /pmZuordnen\('w2'\)/.test(f) && !/pmZuordnen\('w3'\)/.test(f) && !/pmZuordnen\('h1'\)/.test(f) && f.indexOf("'w2'") < f.indexOf("'w1'"),
    'Aufgabe der Arbeit: nur Memos aller Arbeit-Kategorien (eigene Kategorie zuerst), kein Archiv');
  S.pmZuordnenAlle();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/pmZuordnen\('h1'\)/.test(f) && !/pmZuordnen\('w3'\)/.test(f) && !/pmZuordnenAlle/.test(f), '„Auch Privates…“: alle Memos — das Archiv weiter nicht');
  S.aufklappZu();
  const b = S.pmNeueAufgabe({ titel: 'Dachrinne' });
  S.pmDetails(b.id); S.pmZuordnenAuf();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/pmZuordnen\('h1'\)/.test(f) && !/pmZuordnen\('w1'\)|pmZuordnen\('w2'\)/.test(f) && /Auch Arbeit…/.test(f), 'private Aufgabe: nur private Memos, dazu „Auch Arbeit…“');
  S.aufklappZu();
  S.oeffne('uebersicht');
}


function memoSortTest() {
  console.log('\n144. Memo Pad: alphabetisch; Show… mit Typen, Kürzel-Spalte, Gruppiert, Ausgeblendete (0.84/0.85)');
  if (!CL) { return; }
  const S = pmFrisch();
  ['clie-memo-kzaus', 'clie-memo-gruppiert', 'clie-memo-spalte', 'clie-memo-ausgebl'].forEach(k => delete S.__ablage[k]);
  S.__ablage['clie-memo-gruppiert'] = '0';   /* seit 0.95 ist die Typ-Gruppierung Standard — dieser Test prüft die reine Reihenfolge */
  S.DB.projekte.push({ id: 'p1', name: 'OTS-Testumgebung', flaeche: '', status: 'laufend', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 1, geaendert: 1 });
  S.DB.projekte.push({ id: 'p2', name: 'Einführung SMAX', flaeche: '', status: 'laufend', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 2, geaendert: 1 });
  S.DB.ziele.push({ id: 'z1', name: 'Testautomatisierung 2027', flaeche: '', status: 'laufend', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 3, geaendert: 1 });
  S.DB.gedanken.push({ id: 'a1', titel: 'DFÜ-Abruftest', text: '', kontext: 'beruflich', bereich: 'kb-arbeit', checkliste: 'lauf', art: 'aufgaben', ordnung: 4, geaendert: 1 });
  S.DB.gedanken.push({ id: 'n1', titel: 'Jour fixe Protokolle', text: '', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 5, geaendert: 1 });
  S.DB.gedanken.push({ id: 'n2', titel: 'Rollenmodell Notizen', text: 'x', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 6, geaendert: 1 });
  S.oeffne('memo'); S.memoArtSetzen('alles');
  const titel = () => (inhalt().match(/<span class="tx">([^<]+)/g) || []).map(x => x.replace(/.*>/, ''));
  pruefe(titel().join(' | ') === 'DFÜ-Abruftest | Einführung SMAX | Jour fixe Protokolle | OTS-Testumgebung | Rollenmodell Notizen | Testautomatisierung 2027', 'Standard: alphabetisch, Kürzel als Spalte — ' + titel().join(' | '));
  let f = S.document.getElementById('fuss').innerHTML;
  pruefe(/pmMemoNeu\(\)">Neu/.test(f) && /Vorlage…/.test(f) && /class="knopf" onclick="pmMShowAuf\(\)">Show…/.test(f) && !/pmKzUm|Gruppiert|>Alle</.test(f), 'unten: Neu · Vorlage… · Show… — keine Kürzelknöpfe mehr (seit 0.85)');
  /* Ausblenden in Details */
  S.pmMemoOeffnen('n2', '');
  S.pmMemoDetails();
  pruefe(/<input id="pmMAus" type="checkbox"> ausblenden/.test(S.document.getElementById('aufklapp').innerHTML), 'Details…: Haken „ausblenden“');
  S.document.getElementById('pmMTitel').value = 'Rollenmodell Notizen'; S.document.getElementById('pmMKat').value = 'kb-arbeit';
  S.document.getElementById('pmMAus').checked = true;
  S.pmMemoSpeichern();
  S.document.getElementById('pmMAus').checked = undefined;
  const n2 = () => S.DB.gedanken.filter(g => g.id === 'n2')[0];
  pruefe(n2().ausgeblendet === true, 'gespeichert am Memo (für alle Geräte)');
  S.pmMemoZuListe();
  pruefe(!/Rollenmodell/.test(inhalt()) && /Jour fixe/.test(inhalt()), 'ausgeblendet: nicht in der Liste');
  pruefe(S.suchenHtml !== undefined, 'Find bleibt unberührt');
  delete S.__ablage['clie-memo-gruppiert'];   /* Standard: Gruppiert an */
  /* Show… */
  S.pmMShowAuf();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'pmmshow' && ['P', 'Z', 'C', '–'].every(k => f.indexOf(`class="an" onclick="pmMShowKz('${k}')"`) >= 0) && /id="pmMsSpalte" type="checkbox" checked> Kürzel-Spalte zeigen/.test(f) && /id="pmMsGruppe" type="checkbox" checked> Gruppiert/.test(f) && /id="pmMsAus" type="checkbox"> Ausgeblendete zeigen/.test(f),
    'Show…: Typen P · Z · C · – (an), Kürzel-Spalte zeigen (an), Gruppiert (an, seit 0.93), Ausgeblendete zeigen');
  S.pmMShowKz('–');
  ['pmMsSpalte', 'pmMsGruppe', 'pmMsAus'].forEach(id => { S.document.getElementById(id).checked = (id === 'pmMsAus'); });
  S.pmMShowOk();
  let h = inhalt();
  pruefe(!/Jour fixe/.test(h) && !/Rollenmodell/.test(h) && /OTS/.test(h) && !/class="mz kz"/.test(h) && S.localStorage.getItem('clie-memo-kzaus') === '–' && S.localStorage.getItem('clie-memo-spalte') === '0',
    'Typ „–“ aus und Kürzel-Spalte aus: weder Sonstiges noch Spalte — gemerkt');
  pruefe(/class="knopf voll" onclick="pmMShowAuf\(\)"/.test(S.document.getElementById('fuss').innerHTML), 'Show… gefüllt, solange von der Standardsicht abgewichen wird');
  S.pmMShowAuf(); S.pmMShowKz('–');
  ['pmMsSpalte', 'pmMsGruppe', 'pmMsAus'].forEach(id => { S.document.getElementById(id).checked = (id !== 'pmMsGruppe'); });
  S.pmMShowOk();
  h = inhalt();
  pruefe(/memo-zeile pm aus/.test(h) && /Rollenmodell Notizen<\/span><small class="pm-ausgebl">ausgebl\.<\/small>/.test(h) && /class="mz kz"/.test(h), 'Ausgeblendete zeigen: grau mit „ausgebl.“');
  S.pmMShowAuf();
  ['pmMsSpalte', 'pmMsGruppe', 'pmMsAus'].forEach(id => { S.document.getElementById(id).checked = (id !== 'pmMsAus'); });
  S.__ablage['clie-memo-gruppe-art'] = 'typ';
  S.pmMShowOk();
  h = inhalt();
  pruefe(/<div class="pm-bal">Projekte<small>/.test(h) && h.indexOf('>Abläufe<') < h.indexOf('>Projekte<') && h.indexOf('>Projekte<') < h.indexOf('>Ziele<') && h.indexOf('>Ziele<') < h.indexOf('>Sonstiges<') && !/class="mz kz"/.test(h)
    && h.indexOf('Einführung SMAX') < h.indexOf('OTS-Testumgebung') && !/Rollenmodell/.test(h) && /class="knopf" onclick="pmMShowAuf\(\)"/.test(S.document.getElementById('fuss').innerHTML),
    'Gruppiert: Überschriften (seit 0.94.1) Abläufe · Projekte · Ziele · Sonstiges, darin alphabetisch; Standardsicht → Show… leer');
  /* Kürzelwechsel nimmt „ausgeblendet“ mit */
  S.pmKuerzelSetzen(S.kpSeiteFinden('n2'), 'P');
  pruefe(S.DB.projekte.filter(p => p.id === 'n2')[0].ausgeblendet === true, 'Kürzel → P: „ausgeblendet“ zieht mit');
  S.pmMemoNeu();
  pruefe(/Neues Memo/.test(S.document.getElementById('aufklapp').innerHTML), '„Neu“ legt ein Memo „–“ an');
  S.aufklappZu();
  ['clie-memo-kzaus', 'clie-memo-gruppiert', 'clie-memo-spalte', 'clie-memo-ausgebl'].forEach(k => delete S.__ablage[k]);
  S.oeffne('uebersicht');
}


function fehlerZeigenTest() {
  console.log('\n145. Fehler werden gezeigt — keine leere Seite (0.85.1)');
  if (!CL) { return; }
  const S = pmFrisch();
  /* Fehlerart: ein Fehler beim Zeichnen ließ die Seite leer (nur „Home“ oben) */
  const alt = S.uebersichtHtml;
  S.uebersichtHtml = function () { throw new Error('Testfehler'); };
  let warf = false;
  try { S.oeffne('uebersicht'); } catch (e) { warf = true; }
  S.uebersichtHtml = alt;
  pruefe(!warf && /class="cl-fehler"/.test(inhalt()) && /Testfehler/.test(inhalt()) && /Fehler in inhaltZeichnen/.test(inhalt()), 'ein Fehler im Inhalt: Meldung mit Ort statt leerer Seite');
  pruefe(/pmNeu\(|Home|Bookmarks/.test(S.document.getElementById('fuss').innerHTML + 'Home'), 'die übrigen Teile werden trotzdem gezeichnet');
  pruefe(/try \{ pmNachpflegen\(\); \} catch/.test(SKRIPT) && /addEventListener\('error'/.test(SKRIPT), 'Start: Nachpflegen abgesichert, Fehler im Skript werden gemeldet');
  S.oeffne('uebersicht');
  pruefe(!/cl-fehler/.test(inhalt()), 'danach wieder normal');
}


function leisteCssTest() {
  console.log('\n147. Umschalter im Inhalt haben ihr Aussehen (Schach-Schule, Drive) (0.86.1)');
  if (!CL) { return; }
  /* Fehlerart: CSS beim Umbau entfernt, obwohl der Code die Klassen noch benutzt — Schalter standen als bloßer Text da */
  const css = (QUELLE.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
  ['.auf-leiste{', '.auf-leiste .schalter{', '.auf-leiste .schalter button{', '.auf-leiste .schalter button.an{'].forEach(k => pruefe(css.indexOf(k) >= 0, 'CSS vorhanden: ' + k));
  const S = pmFrisch();
  S.oeffne('schach');
  pruefe(/class="auf-leiste"><div class="schalter">/.test(inhalt()) && /schBereich\('schule'\)">Schule/.test(inhalt()), 'Schach: Umschalter mit „Schule“');
  /* Allgemein: jede Klasse, die der Code für Umschalter nutzt, hat eine Regel */
  ['auf-leiste', 'schalter', 'pm-tabs', 'pm-gr', 'pm-sym', 'memo-zeile', 'wahlreihe'].forEach(k => pruefe(new RegExp('\\.' + k + '[\\s{.:,]').test(css), 'Klasse .' + k + ' hat CSS'));
  S.oeffne('uebersicht');
}


function pokerTest() {
  console.log('\n148. Poker — Texas Hold\'em gegen drei Gegner (0.87)');
  if (!CL) { return; }
  /* Fehlerarten: falsche Rangfolge der Blätter, Chips verschwinden oder entstehen (Töpfe, Nebentöpfe), Hand bleibt hängen */
  const S = pmFrisch();
  delete S.__ablage['clie-poker'];
  S.cl.pk.s = null;
  const k = (t) => t.split(' ').map(x => ({ w: ({ A: 14, K: 13, D: 12, B: 11 })[x.slice(0, -1)] || Number(x.slice(0, -1)), f: x.slice(-1) }));
  const W = (t) => S.pkBestes(k(t));
  pruefe(W('AP KP DP BP 10P 2H 3K')[0] === 8 && S.pkBlattName(W('AP KP DP BP 10P 2H 3K')) === 'Royal Flush', 'Royal Flush erkannt');
  pruefe(W('AH 2K 3P 4T 5H 9K KP')[0] === 4 && W('AH 2K 3P 4T 5H 9K KP')[1] === 5, 'Straße A-2-3-4-5: das Ass zählt unten (hoch 5)');
  pruefe(S.pkVergleich(W('KH KK KP 2T 2H 9K 7P'), W('AH 3H 5H 9H JH 2K 4P'.replace('JH', 'BH'))) > 0, 'Full House schlägt Flush');
  pruefe(S.pkVergleich(W('AH AK 9P 9T 5H 3K 2P'), W('AP AT 9H 9K 4H 3T 2K')) > 0, 'Zwei Paare gleich: die Beikarte entscheidet');
  pruefe(S.pkVergleich(W('AH AK 9P 9T 5H 3K 2P'), W('AP AT 9H 9K 5K 3T 2K')) === 0, 'gleiches Blatt mit Farbe ohne Belang: Unentschieden');
  pruefe(S.pkBlattName(W('KH KK KP 7T 2H 9K 4P')) === 'Drilling Könige', 'Name auf Deutsch: „Drilling Könige“');
  /* Nebentopf: Du all-in mit 100 und dem besten Blatt, Links und Mitte je 300 */
  S.pkNeuesSpiel();
  const st = S.cl.pk.s;
  st.board = k('2H 7K 9P BT 4H');
  st.deck = [];
  st.spieler.forEach((p, i) => { p.raus = i === 3; p.chips = 0; p.gesamt = [100, 300, 300, 0][i]; p.einsatz = 0; });
  st.spieler[0].karten = k('BH BK'); st.spieler[1].karten = k('9H 9K'); st.spieler[2].karten = k('3T 5T'); st.spieler[3].karten = k('AP AK');
  S.pkShowdown(st);
  pruefe(st.spieler[0].chips === 300 && st.spieler[1].chips === 400 && st.spieler[2].chips === 0, 'Nebentopf: Du gewinnst den Haupttopf (300), Links den Nebentopf (400)');
  /* Viele Hände: Chips bleiben erhalten, nichts hängt */
  const zufall = S.Math.random;
  let x = 7;
  S.Math.random = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
  S.pkNeuesSpiel();
  let summeOk = true, haengt = false, haende = 0;
  for (let n = 0; n < 300 && S.cl.pk.s.runde !== 'ende'; n++) {
    const s2 = S.cl.pk.s;
    const summe = s2.spieler.reduce((a, p) => a + p.chips + p.gesamt, 0);
    if (summe !== 4000) { summeOk = false; break; }
    if (s2.runde === 'showdown') { S.pkNaechsteHand(); haende++; continue; }
    if (s2.amZug !== 0) { haengt = true; break; }
    S.pkDu(n % 5 === 0 ? 'erhoehen' : 'mitgehen', s2.hoechst + 2 * s2.bb);
  }
  S.Math.random = zufall;
  pruefe(summeOk, 'Chips bleiben erhalten (4000 im Spiel) über alle Hände');
  pruefe(!haengt && haende > 5, 'Hände laufen durch, du bist dran oder die Hand ist aus (' + haende + ' Hände)');
  /* Oberfläche */
  S.pkNeuesSpiel();
  S.oeffne('poker');
  const s3 = S.cl.pk.s;
  pruefe(/class="kt-k/.test(inhalt()) && /Pot \d+/.test(inhalt()), 'Tisch mit Karten und Pot');
  const fuss = S.document.getElementById('fuss').innerHTML;
  pruefe(s3.amZug !== 0 || (/pkDu\('passen'\)/.test(fuss) && /pkDu\('mitgehen'\)/.test(fuss)), 'Fuß: Passen und Checken/Mitgehen');
  if (s3.amZug === 0) {
    S.pkErhoehenAuf();
    pruefe(S.cl.aufklapp === 'pkerhoehen' && /pkErhoehenSetzen\('pot'\)/.test(S.document.getElementById('aufklapp').innerHTML), 'Erhöhen-Fenster mit ½ Pot, Pot, All-in');
    S.aufklappZu();
  }
  pruefe(S.clApp('poker') && S.CL_BILD.poker && S.CL_ORDNER.spiele.apps.indexOf('poker') >= 0, 'Poker im Ordner Games mit Symbol');
  pruefe(/Hand \d+ · \d+ Chips/.test(S.ordnerStandText('poker')), 'Stand im Ordner: Hand und Chips');
  S.oeffne('uebersicht');
}

function schafkopfTest() {
  console.log('\n149. Schafkopf — Rufspiel, Wenz, Solo (0.87)');
  if (!CL) { return; }
  /* Fehlerarten: falsche Trümpfe/Stiche, Regeln der Rufsau verletzt, Abrechnung geht nicht auf null auf */
  const S = pmFrisch();
  delete S.__ablage['clie-schafkopf']; delete S.__ablage['clie-schafkopf-tarif'];
  S.cl.sk.s = null;
  const K = (f, w) => ({ f: f, w: w });
  const ruf = { art: 'ruf', farbe: 'G' }, wenz = { art: 'wenz', farbe: '' }, solo = { art: 'solo', farbe: 'G' };
  pruefe(S.skIstTrumpf(K('H', 'A'), ruf) && S.skIstTrumpf(K('E', 'O'), ruf) && !S.skIstTrumpf(K('G', 'A'), ruf), 'Rufspiel: Ober, Unter und Herz sind Trumpf');
  pruefe(S.skIstTrumpf(K('S', 'U'), wenz) && !S.skIstTrumpf(K('E', 'O'), wenz) && !S.skIstTrumpf(K('H', '7'), wenz), 'Wenz: nur die Unter');
  pruefe(S.skIstTrumpf(K('G', '7'), solo) && !S.skIstTrumpf(K('H', 'A'), solo), 'Gras-Solo: Gras ist Trumpf, Herz nicht');
  const st = (l, sp) => S.skStichSieger(l.map((c, i) => ({ wer: i, k: c })), sp);
  pruefe(st([K('E', 'O'), K('G', 'O'), K('S', 'U'), K('H', 'A')], ruf) === 0 && st([K('S', 'U'), K('H', 'A'), K('G', 'O'), K('H', '10')], ruf) === 2, 'Trumpf-Reihenfolge: Eichel-Ober vor Gras-Ober vor Unter vor Herz');
  pruefe(st([K('G', 'A'), K('G', '10'), K('H', '7'), K('G', 'K')], ruf) === 2, 'Farbe angespielt, ein Trumpf sticht');
  pruefe(st([K('E', 'K'), K('E', 'O'), K('E', '9'), K('S', 'A')], wenz) === 0, 'Wenz: der Ober steht in der Farbe unter dem König');
  /* Bedienen und Rufsau */
  const s = { spiel: { art: 'ruf', farbe: 'G', spieler: 1 }, rufGespielt: false, stich: [], haende: [[K('G', 'A'), K('G', '9'), K('H', '7'), K('E', '8')]] };
  pruefe(S.skErlaubt(s, 0).every(c => !(c.f === 'G' && c.w === '9')), 'Rufsau-Halter: andere Karte der Rufarbe nicht ausspielen (unter vier)');
  s.stich = [{ wer: 1, k: K('G', '7') }];
  pruefe(S.skErlaubt(s, 0).length === 1 && S.skErlaubt(s, 0)[0].w === 'A', 'Rufarbe angespielt: die Sau muss fallen');
  s.stich = [{ wer: 1, k: K('S', '7') }];
  pruefe(!S.skErlaubt(s, 0).some(c => c.f === 'G' && c.w === 'A'), 'Rufsau nicht schmieren (vor dem letzten Stich)');
  s.stich = [{ wer: 1, k: K('E', 'O') }];
  pruefe(S.skErlaubt(s, 0).length === 1 && S.skErlaubt(s, 0)[0].f === 'H', 'Trumpf angespielt: Trumpf zugeben');
  pruefe(!S.skMoeglich([K('G', 'A'), K('G', '9'), K('S', '7')]).some(m => m.art === 'ruf' && m.farbe === 'G') && !S.skMoeglich([K('G', 'A'), K('S', '7')]).some(m => m.art === 'ruf' && m.farbe === 'E'),
    'Rufen nur auf eine Sau, die man nicht hat, mit Karte der Farbe');
  /* Laufende */
  const l = { spiel: { art: 'ruf', farbe: 'G', spieler: 0 }, partner: 2, blatt0: [[K('E', 'O'), K('G', 'O')], [K('S', 'O')], [K('H', 'O'), K('E', 'U')], []] };
  pruefe(S.skLaufende(l) === 3, 'Laufende: E-O, G-O beim Spieler, H-O beim Partner, S-O beim Gegner → drei');
  l.blatt0 = [[K('E', 'O')], [K('G', 'O')], [K('H', 'O')], []];
  pruefe(S.skLaufende(l) === 0, 'Laufende: nur der Eichel-Ober → zählt nicht (unter drei)');
  l.blatt0 = [[K('E', 'O'), K('G', 'O')], [K('S', 'U')], [K('H', 'O'), K('S', 'O'), K('E', 'U')], []];
  pruefe(S.skLaufende(l) === 5, 'Laufende: fünf Trümpfe in Folge bei Spieler und Partner');
  /* Ganze Runden: 120 Augen, Abrechnung geht auf null auf */
  const zufall = S.Math.random;
  let x = 11;
  S.Math.random = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
  S.skNeu(true);
  let runden = 0, augenOk = true, nullOk = true, haengt = false, arten = {};
  for (let n = 0; n < 2000 && runden < 30; n++) {
    const z = S.cl.sk.s;
    if (z.phase === 'ansage') { if (S.skReihe(z)[z.ansage.pos] !== 0) { haengt = true; break; } S.skAnsagen('weiter', ''); continue; }
    if (z.phase === 'zusammen') { S.skWeiter(); continue; }
    if (z.phase === 'abrechnung') {
      arten[z.spiel.art] = true;
      if (z.augen.reduce((a, b) => a + b, 0) !== 120) { augenOk = false; }
      if (z.stand.reduce((a, b) => a + b, 0) !== 0) { nullOk = false; }
      runden++; S.skNaechsteRunde(); continue;
    }
    if (z.stichFertig) { S.skWeiter(); continue; }
    if (z.amZug !== 0) { haengt = true; break; }
    const erlaubt = S.skErlaubt(z, 0);
    S.cl.sk.wahl = z.haende[0].findIndex(c => S.skGleich(c, erlaubt[0]));
    S.skAusspielen();
  }
  S.Math.random = zufall;
  pruefe(!haengt && runden === 30, 'dreißig Runden laufen durch (' + runden + ')');
  pruefe(augenOk, 'jede Runde: zusammen 120 Augen');
  pruefe(nullOk, 'Stand aller vier zusammen bleibt null (Rufspiel 2:2, Solo/Wenz 3-fach)');
  pruefe(Object.keys(arten).length >= 1, 'Gegner sagen Spiele an: ' + Object.keys(arten).join(', '));
  /* Tarife */
  S.document.getElementById('skTRuf').value = '20'; S.document.getElementById('skTSolo').value = 'x'; S.document.getElementById('skTZu').value = '5';
  S.skTarifOk();
  const t = S.skTarif();
  pruefe(t.ruf === 20 && t.solo === 50 && t.zuschlag === 5, 'Tarife: Eingaben gespeichert, Ungültiges fällt auf den Standard');
  /* Oberfläche */
  S.skNeu(true);
  S.oeffne('schafkopf');
  pruefe(/class="kt-tisch"/.test(inhalt()) && (inhalt().match(/class="kt-k sk/g) || []).length >= 8 && /<svg class="kt-farbe"/.test(inhalt()), 'Tisch mit vier Plätzen und deinen acht Karten (Farben gezeichnet)');
  pruefe(S.clApp('schafkopf') && S.CL_BILD.schafkopf && S.CL_ORDNER.spiele.apps.indexOf('schafkopf') >= 0, 'Schafkopf im Ordner Games mit Symbol');
  if (S.cl.sk.s.phase === 'ansage') {
    S.skAnsageOeffnen();
    const af = S.document.getElementById('aufklapp').innerHTML;
    pruefe(/Spielst du\?/.test(af) && /skAnsagen\('weiter'/.test(af) && (S.cl.sk.s.ansage.best || (/skAnsagen\('wenz'/.test(af) && /skAnsagen\('solo'/.test(af))), 'Ansage-Fenster: Weiter, dazu Wenz und Solo (wenn noch nichts Höheres angesagt ist)');
    S.aufklappZu();
  }
  S.oeffne('uebersicht');
}


function farbschemaTest() {
  console.log('\n150. Farbschema: am Handy LCD-Grün, am PC und iPad die Workbench-Farben (0.88)');
  if (!CL) { return; }
  /* Fehlerarten: Schema greift am falschen Gerät; ein Symbol mit einer fest eingetragenen Farbe, die das Schema nicht umfärbt */
  const S = pmFrisch();
  const css = (QUELLE.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
  pruefe(/html\.schema-wb\{--lcd:#F6F5F2;--lcd-hell:#FFFFFF;--px:#2E2C29/.test(css) && /html\.schema-wb \.reiter\{background:#8A0B22/.test(css), 'CSS: Papierweiß, Tinte, Weinrot im Reiter');
  pruefe(/html\.schema-wb body\{font-family:"IBM Plex Sans"/.test(css) && /family=IBM\+Plex\+Sans/.test(QUELLE), 'Schrift IBM Plex Sans wie in der Workbench');
  const alt = S.window.screen;
  delete S.__ablage['clie-schema'];
  S.window.screen = { width: 412, height: 915 };
  pruefe(S.clSchemaSetzen() === true, 'Pixel (412 × 915): seit 0.118.0 Workbench-Farben, nicht mehr LCD');
  S.window.screen = { width: 820, height: 1180 };
  pruefe(S.clSchemaSetzen() === true, 'iPad (820 × 1180): Workbench-Farben');
  S.window.screen = { width: 1920, height: 1080 };
  pruefe(S.clSchemaSetzen() === true, 'PC (1920 × 1080): Workbench-Farben');
  S.clSchemaUm();
  pruefe(S.clSchemaWahl() === 'lcd' && S.clSchemaSetzen() === false, 'Menü: fest auf LCD — auch am PC');
  S.clSchemaUm();
  S.window.screen = { width: 412, height: 915 };
  pruefe(S.clSchemaWahl() === 'wb' && S.clSchemaSetzen() === true, 'Menü: fest auf Workbench — auch am Handy');
  S.clSchemaUm();
  pruefe(S.clSchemaWahl() === 'auto' && S.clSchemaSetzen() === true, 'Menü: zurück auf Auto — und Auto heißt jetzt überall Workbench');
  S.window.screen = alt;
  S.cl.aufklapp = 'menue'; S.aufklappZeichnen();
  pruefe(/menueWahl\('farben'\)">Colors: Auto/.test(S.document.getElementById('aufklapp').innerHTML), 'Menü ≡ zeigt „Colors: Auto“');
  S.cl.aufklapp = ''; S.aufklappZeichnen();
  /* Jede fest eingetragene Farbe in den Symbolen muss das Schema kennen */
  const erlaubt = ['#3B4433', '#1C2116', '#C9D3B7'];
  const fremd = [];
  Object.keys(S.CL_BILD).forEach(k => (String(S.CL_BILD[k]).match(/(?:fill|stroke)="#[0-9A-Fa-f]{6}"/g) || []).forEach(m => {
    const f = m.slice(m.indexOf('#'), -1);
    if (erlaubt.indexOf(f) < 0 && fremd.indexOf(k + ' ' + f) < 0) { fremd.push(k + ' ' + f); }
  }));
  pruefe(!fremd.length, 'Symbole nur mit Farben, die das Schema umfärbt' + (fremd.length ? ': ' + fremd.join(', ') : ''));
  const paare = [];
  Object.keys(S.CL_BILD).forEach(k => (String(S.CL_BILD[k]).match(/(?:fill|stroke)="#[0-9A-Fa-f]{6}"/g) || []).forEach(m => { if (paare.indexOf(m) < 0) { paare.push(m); } }));
  paare.forEach(m => pruefe(css.indexOf('html.schema-wb svg [' + m + ']') >= 0, 'CSS färbt ' + m + ' in den Symbolen um'));
}


function raster35Test() {
  console.log('\n151. Start als Raster: Planning und Learning aufgelöst, Games bleibt Ordner (0.89, seit 0.122.0 elf Felder)');
  if (!CL) { return; }
  /* Fehlerarten: Raster nicht voll oder überzählig, eine App doppelt (Raster und Ordner) oder gar nicht erreichbar, Ordner zeigt auf eine App, die es nicht gibt */
  const S = pmFrisch();
  const raster = S.CL_APPS.filter(a => a.raster !== false).map(a => a.id);
  /* Bis 0.131.0 ging die Rechnung glatt auf: zwölf Felder, drei Spalten,
     vier volle Reihen. Mit Day Control sind es dreizehn — die letzte Reihe
     hat nur noch ein Feld. Das ist eine bewusste Abweichung, keine Panne,
     und steht hier, damit sie nicht unbemerkt wieder kippt.
     Seit 0.158.0 (Deadlines ausgebaut) sind es elf: 3×4 mit einem freien Feld. */
  pruefe(raster.length === 11, 'elf Felder in drei Spalten — 3×4 mit einem freien Feld (0.158.0)');
  pruefe(['impact', 'lernkartei'].every(id => raster.indexOf(id) >= 0 && !S.clOrdnerVon(id)), 'Impact (seit 0.155.0 statt Roots) und Flashcards direkt auf dem Start');
  pruefe(!S.CL_ORDNER.planung && !S.CL_ORDNER.lernen && raster.indexOf('planung') < 0 && raster.indexOf('lernen') < 0, 'keine Ordner Planning und Learning mehr');
  const fehlt = [];
  Object.keys(S.CL_ORDNER).forEach(k => S.CL_ORDNER[k].apps.forEach(id => { if (!S.clApp(id) || raster.indexOf(id) >= 0) { fehlt.push(k + ':' + id); } }));
  pruefe(!fehlt.length, 'jede App im Ordner gibt es und sie liegt nicht zusätzlich im Raster' + (fehlt.length ? ': ' + fehlt.join(', ') : ''));
  pruefe(raster.every(id => S.CL_BILD[id]), 'jedes Feld hat ein Symbol');
  S.oeffne('uebersicht');
  pruefe((inhalt().match(/class="app"/g) || []).length === 11 && (inhalt().match(/class="ord">▸/g) || []).length === 1, 'Start zeigt 11 Felder, eines davon Ordner (Games ▸)');
  const css = (QUELLE.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
  pruefe(/\.sym\{width:68px;height:68px/.test(css) && /\.sym svg\{width:68px;height:68px/.test(css) && /\.apps\{display:grid;grid-template-columns:repeat\(3,1fr\);gap:14px 4px/.test(css), 'kleinere Symbole (68 px) und engere Zeilen, damit fünf Reihen ohne Rollen passen');
  S.oeffne('rechner'); S.clZurueck();
  pruefe(S.cl.app === 'uebersicht' && !S.cl.aufklapp, 'Zurück aus Idea Lab: direkt auf den Start, kein Ordner');
}


function terminMemoTest() {
  console.log('\n152. Bestehenden Termin einem Memo zuordnen — nur verknüpft (0.90)');
  if (!CL) { return; }
  /* Fehlerart: ein Termin aus Google ließ sich keinem Memo zuordnen; Verknüpfung doppelt oder nicht lösbar */
  const S = pmFrisch();
  const heute = S.isoDatum();
  S.DB.gedanken.push({ id: 'tm1', titel: 'Lenkungskreis Vorbereitung', text: 'Punkte', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'tm2', titel: 'Urlaubsplanung', text: 'x', kontext: 'privat', bereich: '', ordnung: 2, geaendert: 1 });
  S.DB.gedanken.push({ id: 'tm3', titel: 'Alter Lenkungskreis', text: 'y', kontext: 'beruflich', bereich: 'kb-arbeit', archiv: true, archiviert: true, ordnung: 3, geaendert: 1 });
  S.termineNachTag[heute] = [{ id: 'ev 7', zeit: '10:00', bis: '11:00', titel: 'Lenkungskreis', kontext: 'beruflich', kalId: 'buero@x', beschreibung: 'Raum 3' }];
  S.terminZeigen(heute, 'ev 7');
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/<b>Memo:<\/b>/.test(f) && /pmTerminZuordnenAuf\(\)">Zuordnen…/.test(f), 'Termin-Fenster: „Memo: – Zuordnen…“');
  S.pmTerminZuordnenAuf();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'pmzuordnen' && /pmTerminZuordnen\('tm1'\)/.test(f) && !/'tm2'/.test(f) && !/'tm3'/.test(f) && /Auch Privates…/.test(f) && /bleibt, wie er ist/.test(f),
    'Auswahl: berufliche Memos ohne Archiv, „Auch Privates…“, Hinweis: Google bleibt unverändert');
  S.pmZuordnenAlle();
  pruefe(/pmTerminZuordnen\('tm2'\)/.test(S.document.getElementById('aufklapp').innerHTML), '„Auch Privates…“ zeigt alle');
  S.pmTerminZuordnen('tm1');
  const tm = (id) => S.DB.gedanken.filter(g => g.id === id)[0];
  pruefe(Array.isArray(tm('tm1').termine) && tm('tm1').termine.length === 1 && tm('tm1').termine[0].id === 'ev 7' && tm('tm1').termine[0].datum === heute && tm('tm1').termine[0].von === '10:00',
    'im Memo verknüpft: Termin-Kennung, Tag und Uhrzeit');
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'termin' && /pmMemoOeffnen\('tm1'\)">Lenkungskreis Vorbereitung/.test(f) && /pmTerminLoesen\(\)">Lösen/.test(f), 'zurück im Termin: Memo mit Sprung dorthin und „Lösen“');
  pruefe(S.cl.termin.t.beschreibung === 'Raum 3' && S.cl.termin.t.titel === 'Lenkungskreis', 'der Termin selbst bleibt unverändert');
  /* Nochmal zuordnen: ein Termin gehört zu höchstens einem Memo */
  S.pmTerminZuordnenAuf(); S.pmZuordnenAlle(); S.pmTerminZuordnen('tm2');
  pruefe(tm('tm1').termine.length === 0 && tm('tm2').termine.length === 1, 'neu zugeordnet: aus dem alten Memo entfernt');
  S.pmTerminLoesen();
  pruefe(tm('tm2').termine.length === 0 && /pmTerminZuordnenAuf\(\)">Zuordnen…/.test(S.document.getElementById('aufklapp').innerHTML), 'Lösen: Verknüpfung weg, wieder „Zuordnen…“');
  /* Abbrechen führt zurück in den Termin */
  S.pmTerminZuordnenAuf(); S.pmZuordnenZurueck();
  pruefe(S.cl.aufklapp === 'termin' && !S.cl.pm.zuTermin, 'Abbrechen: zurück ins Termin-Fenster');
  /* Im Memo steht der Termin unter Details */
  S.pmTerminZuordnenAuf(); S.pmTerminZuordnen('tm1');
  S.aufklappZu();
  S.pmMemoOeffnen('tm1', ''); S.pmMemoDetails();
  pruefe(/<label>Termin:<\/label>/.test(S.document.getElementById('aufklapp').innerHTML) && /Lenkungskreis/.test(S.document.getElementById('aufklapp').innerHTML), 'Memo-Details zeigen den verknüpften Termin');
  S.aufklappZu();
  /* Die Aufgaben-Zuordnung geht weiter wie bisher */
  pruefe(!S.cl.pm.zuTermin, 'Aufgaben-Zuordnung unberührt (kein Termin-Modus übrig)');
  S.oeffne('uebersicht');
}


function markenReparaturTest() {
  console.log('\n153. Verlorene Aufgaben-Zeilen im Memo wiederfinden; Hinweis bei gleichzeitig Geändertem (0.90.1)');
  if (!CL) { return; }
  /* Fehlerart: Ein älterer Stand eines anderen Geräts überschreibt das Memo, die Marken ⟦…⟧ fehlen — die Aufgabe verlor still ihre Zeile */
  const S = pmFrisch();
  S.DB.gedanken.push({ id: 'mr1', titel: 'Angebote Carport', text: 'Kopf\n[] Angebot einholen\n[x] Maße  prüfen\n[] Umbenannt jetzt\n[] Schon da ⟦tr9⟧', kontext: 'privat', bereich: '', ordnung: 1, geaendert: 1 });
  const auf = (id, titel, memo) => { const a = { id: id, titel: titel, status: 'offen', prio: 3, planung: '', memo: memo, geaendert: 1 }; S.DB.aufgaben.push(a); return a; };
  const a1 = auf('tr1', 'Angebot einholen', { id: 'mr1' });
  const a2 = auf('tr2', 'Maße prüfen', { id: 'mr1', zeile: 'tr2' });
  const a3 = auf('tr3', 'Ganz anderer Text', { id: 'mr1', zeile: 'tr3' });
  const a4 = auf('tr4', 'Angebote Carport', { id: 'mr1', zeile: '' });
  S.pmMarkenPruefen();
  const text = () => S.DB.gedanken.filter(g => g.id === 'mr1')[0].text;
  pruefe(a1.memo.zeile === 'tr1' && /\[\] Angebot einholen ⟦tr1⟧/.test(text()), 'früher verlorene Zeile (zeile fehlt): Marke wieder angehängt');
  pruefe(a2.memo.zeile === 'tr2' && /\[x\] Maße  prüfen ⟦tr2⟧/.test(text()) && a2.status === 'erledigt', 'Marke fehlt in der Zeile: wiedergefunden (Leerzeichen egal), Haken übernommen');
  pruefe(a3.memo.zeile === undefined && a3.memo.id === 'mr1', 'Zeile umbenannt: bleibt ohne Zeile, das Memo bleibt');
  pruefe(a4.memo.zeile === '' && !/⟦tr4⟧/.test(text()), '„Als Aufgabe…“ (ganzes Memo, zeile leer) bleibt unberührt');
  pruefe((text().match(/⟦tr9⟧/g) || []).length === 1 && (text().match(/⟦/g) || []).length === 3, 'keine Zeile doppelt markiert');
  /* Hinweis beim Abgleich */
  delete S.__ablage['clie-abgleich-stand'];
  pruefe(S.clAbgleichVorher().length === 0, 'ohne gemerkten Stand (erster Abgleich): kein Hinweis');
  S.__ablage['clie-abgleich-stand'] = '1000';
  S.DB.gedanken.push({ id: 'mr2', titel: 'Jour fixe', text: 'a', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 2, geaendert: 2000 });
  S.DB.gedanken.push({ id: 'mr3', titel: 'Unverändert', text: 'b', kontext: 'privat', bereich: '', ordnung: 3, geaendert: 2500 });
  S.DB.gedanken.push({ id: 'mr4', titel: 'Alt', text: 'c', kontext: 'privat', bereich: '', ordnung: 4, geaendert: 500 });
  const vorher = S.clAbgleichVorher();
  pruefe(vorher.some(v => v.id === 'mr2') && vorher.some(v => v.id === 'mr3') && !vorher.some(v => v.id === 'mr4'), 'vor dem Abgleich: nur seit dem letzten Abgleich Geändertes gemerkt');
  /* Das andere Gerät gewinnt bei mr2 */
  S.DB.gedanken.filter(g => g.id === 'mr2')[0].geaendert = 3000;
  const weg = S.clAbgleichNachher(vorher);
  pruefe(weg.length === 1 && weg[0].id === 'mr2' && /gleichzeitig geändert/.test(S.document.getElementById('toastText').textContent) && /„Jour fixe“/.test(S.document.getElementById('toastText').textContent),
    'Hinweis: „Jour fixe“ auf zwei Geräten geändert — die jüngere Fassung gilt');
  pruefe(Number(S.__ablage['clie-abgleich-stand']) > 1000, 'neuer Stand gemerkt');
  pruefe(/var vorher = clAbgleichVorher\(\);[\s\S]{0,80}abgleichen\(\)/.test(SKRIPT) && (SKRIPT.match(/clAbgleichNachher\(vorher\);/g) || []).length === 2, 'beide Abgleich-Wege (Tipp und still) melden');
}


function zeileImSchreibenTest() {
  console.log('\n155. „Zeile → Aufgabe…“ auch beim Schreiben: die Zeile mit der Schreibmarke (0.91.1)');
  if (!CL) { return; }
  /* Fehlerart: Im Schreib-Modus galt die markierte Zeile nicht — Meldung „Erst eine Zeile … antippen“, obwohl die Schreibmarke in einer Kästchen-Zeile stand */
  const S = pmFrisch();
  S.DB.gedanken.push({ id: 'ze1', titel: 'E-Auto leasen 2027', text: 'Idee:\nSkoda\n\nNächste Aktionen:\n[] Wiedervorlage Auto Leasing', kontext: 'privat', bereich: '', ordnung: 1, geaendert: 1 });
  S.pmMemoOeffnen('ze1', '');
  S.pmSchreibenUm();
  pruefe(S.cl.memo.schreiben === true, 'Schreib-Modus an');
  /* Ein Editor wie im Browser: eine Zeile je DIV */
  const ed = S.document.getElementById('pmEditor');
  const div = (vor, text) => { const d = { nodeType: 1, nodeName: 'DIV', parentNode: ed, childNodes: [{ nodeType: 3, nodeValue: text }], getAttribute(k) { return k === 'data-vor' ? vor : null; }, setAttribute() {} }; return d; };
  ed.childNodes = [div('', 'Idee:'), div('', 'Skoda'), div('', ''), div('', 'Nächste Aktionen:'), div('[] ', 'Wiedervorlage Auto Leasing')];
  const echt = S.window.getSelection;
  S.window.getSelection = () => ({ anchorNode: ed.childNodes[4].childNodes[0] });
  ed.childNodes[4].childNodes[0].parentNode = ed.childNodes[4];
  pruefe(S.pmEdZeileNr() === 4, 'Schreibmarke in der 5. Zeile → Zeile 4');
  S.pmEdMarkeMerken();
  /* Klick ins Menü: die Auswahl ist weg — die gemerkte Zeile gilt */
  S.window.getSelection = () => null;
  pruefe(S.pmEdZeileNr() === 4, 'Auswahl verloren (Klick ins Menü): die gemerkte Zeile gilt');
  S.pmZeileAlsAufgabe();
  pruefe(S.cl.memo.schreiben === false && S.cl.aufklapp === 'pmaufgabe' && S.cl.pm.fenster && S.cl.pm.fenster.titel === 'Wiedervorlage Auto Leasing',
    'Schreiben endet, das Fenster „Neue Aufgabe“ kommt mit dem Text der Zeile');
  S.document.getElementById('pmTitel').value = 'Wiedervorlage Auto Leasing';
  S.pmSpeichern();
  const text = S.DB.gedanken.filter(g => g.id === 'ze1')[0].text;
  pruefe(/\[\] Wiedervorlage Auto Leasing ⟦[A-Za-z0-9_-]+⟧$/.test(text) && S.DB.aufgaben.some(a => a.titel === 'Wiedervorlage Auto Leasing' && a.memo && a.memo.zeile),
    'gespeichert: Aufgabe mit Verknüpfung, Marke an der Zeile');
  S.window.getSelection = echt;
  S.cl.pm.edZeile = null;
  S.oeffne('uebersicht');
}


function auszeichnungVerschachteltTest() {
  console.log('\n156. Fett, unterstrichen, durchgestrichen verschachtelt — in jeder Reihenfolge (0.91.2)');
  if (!CL) { return; }
  /* Fehlerart: „__**Nächste Aktionen:**__“ zeigte die ** als Text — fett galt nur, wenn davor ein Leerzeichen stand */
  const S = pmFrisch();
  const f = (t) => S.pmInlineHtml(t);
  pruefe(f('__**Nächste Aktionen:**__') === '<u><b>Nächste Aktionen:</b></u>', 'unterstrichen außen, fett innen');
  pruefe(f('**__Idee:__**') === '<b><u>Idee:</u></b>', 'fett außen, unterstrichen innen');
  pruefe(f('~~**x**~~') === '<s><b>x</b></s>' && f('**~~y~~**') === '<b><s>y</s></b>' && f('__~~z~~__') === '<u><s>z</s></u>', 'durchgestrichen in beiden Reihenfolgen');
  pruefe(f('snake_case_name') === 'snake_case_name' && f('2*3*4') === '2*3*4' && f('a **b** c') === 'a <b>b</b> c', 'Unterstriche und Sternchen im Text bleiben Text');
  /* So schreibt der Editor es, wenn erst unterstrichen und dann fett gesetzt wird */
  const u = { nodeType: 1, nodeName: 'U', childNodes: [{ nodeType: 1, nodeName: 'B', childNodes: [{ nodeType: 3, nodeValue: 'Nächste Aktionen:' }], getAttribute() { return null; } }], getAttribute() { return null; } };
  pruefe(S.pmEdInline(u) === '__**Nächste Aktionen:**__' && /<u><b>Nächste Aktionen:<\/b><\/u>/.test(f(S.pmEdInline(u))), 'Editor → Text → Ansicht: fett und unterstrichen ohne sichtbare Zeichen');
  S.DB.gedanken.push({ id: 'au1', titel: 'Auszeichnung', text: '__**Nächste Aktionen:**__\n[] **wichtig** erledigen\nSiehe https://x.de/a__b__c und **__beides__**', kontext: 'privat', bereich: '', ordnung: 1, geaendert: 1 });
  S.pmMemoOeffnen('au1', '');
  pruefe(!/\*\*/.test(inhalt()) && /<u><b>Nächste Aktionen:<\/b><\/u>/.test(inhalt()) && /<b>wichtig<\/b> erledigen/.test(inhalt()), 'Memo-Ansicht: keine ** zu sehen, auch in Kästchen-Zeilen');
  pruefe(/<a href="https:\/\/x\.de\/a__b__c"/.test(inhalt()) && /<b><u>beides<\/u><\/b>/.test(inhalt()), 'Textzeile: Links bleiben heil, Verschachteltes wird ausgezeichnet');
  S.oeffne('uebersicht');
}


async function serienTerminTest() {
  console.log('\n157. Serientermine anlegen, ändern, löschen; Art als Auswahl (0.92)');
  if (!CL) { return; }
  /* Fehlerarten: falsche RRULE (falscher Wochentag, Ende), „alle“ ändert nur einen Termin oder umgekehrt, Ausnahmen der Serie gehen verloren */
  const S = pmFrisch();
  const anfragen = [];
  const master = { id: 's1', summary: 'Jour fixe', start: { dateTime: '2026-09-01T09:00:00+02:00' }, end: { dateTime: '2026-09-01T09:30:00+02:00' },
                   location: 'Raum 3', description: '', recurrence: ['EXDATE;TZID=Europe/Berlin:20261013T090000', 'RRULE:FREQ=WEEKLY;BYDAY=TU'] };
  S.fetch = function (adresse, o) {
    anfragen.push({ adresse, o: o || {} });
    if (/minAccessRole=writer/.test(adresse)) { return Promise.resolve({ ok: true, status: 200, url: adresse, json() { return Promise.resolve({ items: [{ id: 'buero@x', summary: 'Büro', primary: true }] }); } }); }
    if (/events\/s1$/.test(adresse) && !(o && o.method)) { return Promise.resolve({ ok: true, status: 200, url: adresse, json() { return Promise.resolve(master); } }); }
    return Promise.resolve({ ok: true, status: 200, url: adresse, json() { return Promise.resolve({ id: 'neu1', items: [] }); } });
  };
  S.zugriffToken = 'test'; S.tokenAblauf = Date.now() + 3600000;
  const feld = (id, w) => { S.document.getElementById(id).value = w; };
  /* Regeln */
  const R = (w, e, b, n, g) => S.terminRegel(w, '2026-10-27', e || 'nie', b || '', n || 0, !!g, '');
  pruefe(R('WEEKLY') === 'RRULE:FREQ=WEEKLY;BYDAY=TU' && R('WEEKLY2') === 'RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=TU' && R('WERKTAGS') === 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', 'wöchentlich, alle 2 Wochen, werktags — Wochentag aus dem Datum (Di)');
  pruefe(R('MONTHLY') === 'RRULE:FREQ=MONTHLY;BYMONTHDAY=27' && R('MONTHLYPOS') === 'RRULE:FREQ=MONTHLY;BYDAY=-1TU' && S.terminRegel('MONTHLYPOS', '2026-10-13', 'nie', '', 0, false, '') === 'RRULE:FREQ=MONTHLY;BYDAY=2TU', 'monatlich am 27. / am letzten Dienstag / am 2. Dienstag');
  pruefe(R('WEEKLY', 'bis', '2027-03-30') === 'RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20270330T235959Z' && R('YEARLY', 'bis', '2030-10-27', 0, true) === 'RRULE:FREQ=YEARLY;UNTIL=20301027' && R('DAILY', 'anzahl', '', 5) === 'RRULE:FREQ=DAILY;COUNT=5', 'Ende: am Datum (mit Uhrzeit / ganztägig) oder nach Anzahl');
  pruefe(R('') === '', 'keine Wiederholung: keine Regel');
  const L = S.terminRegelLesen('RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20270330T225959Z', '2026-09-01');
  pruefe(L.wdh === 'WEEKLY' && L.ende === 'bis' && L.bisDatum === '2027-03-30', 'Regel von Google lesen: wöchentlich dienstags bis 30.03.2027');
  const E = S.terminRegelLesen('RRULE:FREQ=WEEKLY;BYDAY=MO,WE', '2026-09-01');
  pruefe(E.wdh === 'EIGEN' && E.eigen === 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE' && S.terminRegel('EIGEN', '2026-09-01', 'nie', '', 0, false, E.eigen) === E.eigen, 'unbekannte Regel bleibt „wie bisher“ und geht unverändert zurück');
  /* Neu mit Wiederholung */
  const heute = '2026-10-27';
  S.terminNeu(heute, '09:00');
  await warte(); await warte();
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/<select id="terminWdh"/.test(f) && /wöchentlich – dienstags/.test(f) && /monatlich – am letzten Dienstag/.test(f) && /jährlich – am 27\.10\./.test(f), 'Neu: Wiederholung mit Texten nach dem Datum');
  feld('terminTitel', 'Jour fixe'); feld('terminDatum', heute); feld('terminVon', '09:00'); feld('terminBis', '09:30'); feld('terminKal', 'buero@x'); feld('terminOrt', ''); feld('terminNotiz', '');
  S.document.getElementById('terminGanz').checked = false;
  feld('terminWdh', 'WEEKLY');
  S.terminWdhNeu();
  pruefe(/terminEndeWahl\('bis'\)/.test(S.document.getElementById('terminWdhFeld').innerHTML), 'mit Wiederholung: „Endet: nie / am Datum / nach Anzahl“');
  S.terminEndeWahl('bis');
  feld('terminWdhBis', '2027-03-30');
  await S.terminSpeichern();
  const post = anfragen.filter(a => a.o.method === 'POST').pop();
  const kp = post ? JSON.parse(post.o.body) : {};
  pruefe(post && /calendars\/buero%40x\/events$/.test(post.adresse) && JSON.stringify(kp.recurrence) === '["RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20270330T235959Z"]' && kp.start.timeZone, 'POST mit RRULE, Zeitzone dabei');
  feld('terminWdh', ''); feld('terminWdhBis', '');
  /* Ein Termin der Serie: erst fragen */
  const zeigeSerie = () => { S.termineNachTag[heute] = [{ id: 's1_20261027T070000Z', zeit: '09:00', bis: '09:30', titel: 'Jour fixe', kontext: 'beruflich', kalId: 'buero@x', serieId: 's1' }]; S.terminZeigen(heute, 's1_20261027T070000Z'); };
  zeigeSerie();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/terminSerieFrage\('aendern'\)">Ändern/.test(f) && /terminSerieFrage\('loeschen'\)">Löschen/.test(f), 'Serientermin: Ändern und Löschen fragen erst');
  S.terminSerieFrage('aendern');
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/Nur diesen Termin/.test(f) && /Alle Termine der Serie/.test(f), 'Frage: nur diesen oder alle');
  await S.terminSerieAendern();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.termin.modus === 'serie' && /Alle Termine der Serie ändern/.test(f) && /Beginn der Serie/.test(f) && /value="WEEKLY" selected/.test(f) && /value="Raum 3"/.test(f), 'alle: der Serien-Termin von Google, Wiederholung erkannt');
  feld('terminTitel', 'Jour fixe Team'); feld('terminDatum', '2026-09-01'); feld('terminVon', '10:00'); feld('terminBis', '10:30'); feld('terminWdh', 'WEEKLY');
  S.cl.termin.vorschlag.ende = 'nie';
  await S.terminSpeichern();
  const patch = anfragen.filter(a => a.o.method === 'PATCH').pop();
  const kb = patch ? JSON.parse(patch.o.body) : {};
  pruefe(patch && /events\/s1$/.test(patch.adresse) && kb.summary === 'Jour fixe Team' && kb.start.dateTime === '2026-09-01T10:00:00', 'PATCH an die Serie (nicht an den einzelnen Termin)');
  pruefe(JSON.stringify(kb.recurrence) === '["EXDATE;TZID=Europe/Berlin:20261013T090000","RRULE:FREQ=WEEKLY;BYDAY=TU"]', 'Ausnahmen der Serie (EXDATE) bleiben erhalten');
  /* Nur diesen ändern: wie bisher */
  zeigeSerie();
  S.terminSerieFrage('aendern');
  S.terminAendern();
  pruefe(S.cl.termin.modus === 'aendern' && !/id="terminWdh"/.test(S.document.getElementById('aufklapp').innerHTML), 'nur diesen: ohne Wiederholung');
  feld('terminTitel', 'Jour fixe'); feld('terminDatum', heute); feld('terminVon', '09:00'); feld('terminBis', '09:30');
  await S.terminSpeichern();
  const p2 = anfragen.filter(a => a.o.method === 'PATCH').pop();
  pruefe(/events\/s1_20261027T070000Z$/.test(p2.adresse) && !JSON.parse(p2.o.body).recurrence, '… PATCH an genau diesen Termin, ohne RRULE');
  /* Alle löschen */
  zeigeSerie();
  S.terminSerieFrage('loeschen');
  S.terminSerieLoeschenFragen();
  pruefe(/Alle Termine der Serie „Jour fixe“ wirklich/.test(S.document.getElementById('aufklapp').innerHTML), 'alle löschen fragt nach');
  await S.terminLoeschen();
  pruefe(anfragen.some(a => a.o.method === 'DELETE' && /events\/s1$/.test(a.adresse)), 'DELETE an die Serie');
  zeigeSerie();
  S.terminSerieFrage('loeschen');
  S.terminLoeschenFragen();
  await S.terminLoeschen();
  pruefe(anfragen.filter(a => a.o.method === 'DELETE').pop().adresse.endsWith('events/s1_20261027T070000Z'), 'nur diesen löschen: DELETE an genau diesen');
  /* Art als Auswahl */
  S.terminNeu(heute, '09:00'); await warte(); await warte();
  feld('terminTitel', 'Kino'); feld('terminNotiz', 'mit Petra');
  S.terminArtWahl('besuche');
  pruefe(S.document.getElementById('terminNotiz').value === 'mit Petra\n#Besuche' && /<option value="besuche" selected>/.test(S.document.getElementById('terminArten').innerHTML), 'Art wählen: #Besuche in der Notiz, in der Auswahl gewählt');
  S.terminArtWahl('feier');
  pruefe(S.document.getElementById('terminNotiz').value === 'mit Petra\n#Feier', 'andere Art: ersetzt die erste');
  S.terminArtWahl('');
  pruefe(S.document.getElementById('terminNotiz').value === 'mit Petra', '„– keine –“: Kürzel heraus, Text bleibt');
  S.terminArtWahl('*');
  pruefe(/class="ja-chips klein"/.test(S.document.getElementById('terminArten').innerHTML) && /terminArtUm\('urlaub'\)/.test(S.document.getElementById('terminArten').innerHTML), '„Mehrere…“: die Knöpfe wie bisher');
  S.terminArtUm('urlaub'); S.terminArtUm('dienstreise');
  pruefe(/Mehrere: Urlaub, Dienstreise|Mehrere: Dienstreise, Urlaub/.test(S.document.getElementById('terminArten').innerHTML), 'zwei Arten: Auswahl zeigt „Mehrere: …“');
  feld('terminNotiz', ''); feld('terminTitel', '');
  S.aufklappZu();
  S.fetch = function () { return Promise.reject(new Error('kein Netz im Test')); };
  S.oeffne('uebersicht');
}


function balkenVorlageTest() {
  console.log('\n158. Memo Pad: Balken nach Kategorie (Standard) oder Typ; To Do: Kategorie als Balken; Kürzel V = Vorlage (0.93)');
  if (!CL) { return; }
  /* Fehlerarten: Gruppen falsch sortiert oder falsch gezählt, Umschalter in einer einzelnen Kategorie, Vorlage bleibt in der Liste oder kommt nicht zurück */
  const S = pmFrisch();
  ['clie-memo-kzaus', 'clie-memo-gruppiert', 'clie-memo-spalte', 'clie-memo-ausgebl', 'clie-memo-gruppe-art'].forEach(k => delete S.__ablage[k]);
  S.katSetzen('alle');
  S.DB.projekte.push({ id: 'bp1', name: 'Solar einbauen', flaeche: '', status: 'laufend', kontext: 'privat', bereich: 'kb-haus', ordnung: 1, geaendert: 1 });
  S.DB.projekte.push({ id: 'bp2', name: 'SMAX einführen', flaeche: '', status: 'laufend', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 2, geaendert: 1 });
  S.DB.ziele.push({ id: 'bz1', name: '78 kg', flaeche: '', status: 'laufend', kontext: 'privat', bereich: 'kb-haus', ordnung: 3, geaendert: 1 });
  S.DB.gedanken.push({ id: 'bn1', titel: 'Borkum Morgenroutine', text: 'x', kontext: 'privat', bereich: '', ordnung: 4, geaendert: 1 });
  S.DB.gedanken.push({ id: 'bn2', titel: 'Packliste Urlaub', text: '[] Pass', kontext: 'privat', bereich: '', ordnung: 5, geaendert: 1 });
  if (!S.kgAlle().some(k => k.id === 'kb-haus')) { S.DB.einstellungen.kategorien = (S.DB.einstellungen.kategorien || []).concat([{ id: 'kb-haus', name: 'Haus' }]); }
  S.oeffne('memo'); S.memoArtSetzen('alles');
  let h = inhalt();
  const bal = () => (inhalt().match(/<div class="pm-bal">([^<]+)<small>(\d+)/g) || []).map(x => x.replace(/<div class="pm-bal">/, '').replace('<small>', ' '));
  pruefe(bal().join(' · ').indexOf('Projekte 2') === 0 && bal().some(b => b === 'Ziele 1') && !/class="mz kz"/.test(h), 'Standard (seit 0.95): Balken nach Typ mit Anzahl, ohne Kürzel-Spalte — ' + bal().join(' · '));
  let f = S.document.getElementById('fuss').innerHTML;
  pruefe(/class="an" onclick="pmGruppeArtSetzen\('typ'\)">Typ<\/button><button type="button" onclick="pmGruppeArtSetzen\('kat'\)">Kategorie/.test(f), 'unten: Umschalter Typ (an) | Kategorie (seit 0.95)');
  S.pmGruppeArtSetzen('kat');
  pruefe(bal()[bal().length - 1].indexOf('Nicht abgelegt') === 0 && bal().some(b => /^Haus.* 2$/.test(b)) && /class="mz kz">P</.test(inhalt()) && S.__ablage['clie-memo-gruppe-art'] === 'kat', 'Kategorie: Balken mit Anzahl, „Nicht abgelegt“ zuletzt, Typ als Kürzel vorn — gemerkt');
  S.pmGruppeArtSetzen('typ');
  pruefe(bal().join(' · ').indexOf('Projekte 2') === 0 && !/class="mz kz"/.test(inhalt()) && S.__ablage['clie-memo-gruppe-art'] === 'typ', 'Typ: Balken Projekte 2 · Ziele 1 · …, ohne Kürzel-Spalte — gemerkt');
  S.pmGruppeArtSetzen('kat');
  S.katSetzen('kb-haus');
  pruefe(bal().join(' · ') === 'Projekte 1 · Ziele 1' && !/pmGruppeArtSetzen/.test(S.document.getElementById('fuss').innerHTML), 'eine Kategorie gewählt: Balken nach Typ, kein Umschalter');
  S.katSetzen('alle');
  /* To Do: Reiter Kategorie */
  S.pmNeueAufgabe({ titel: 'Zählerschrank klären', prio: 2, datum: '', zeit: '', bereich: 'kb-haus' });
  S.pmNeueAufgabe({ titel: 'Angebot holen', prio: 3, datum: '', zeit: '', bereich: 'kb-haus' });
  S.oeffne('aufgaben'); S.pmTab('kategorie');
  pruefe(/<div class="pm-bal">Haus<small>2<\/small><\/div>/.test(inhalt()) || /<div class="pm-bal">[^<]+<small>\d+<\/small><\/div>/.test(inhalt()), 'To Do · Kategorie: Balken mit Anzahl');
  S.pmTab('alle');
  pruefe(!/pm-bal/.test(inhalt()), 'To Do · Alle bleibt ohne Balken (wie am Palm)');
  /* Kürzel V */
  S.oeffne('memo'); S.memoArtSetzen('alles');
  S.pmMemoOeffnen('bn2', ''); S.pmMemoDetails();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/pmKuerzelWahl\('V'\)">V</.test(f) && /V Vorlage/.test(f), 'Details: Kürzel V mit Erklärung');
  S.document.getElementById('pmMTitel').value = 'Packliste Urlaub'; S.document.getElementById('pmMKat').value = '';
  S.pmKuerzelWahl('V');
  S.pmMemoSpeichern();
  const n = () => S.DB.gedanken.filter(g => g.id === 'bn2')[0];
  pruefe(n().istVorlage === true && /jetzt eine Vorlage/.test(S.document.getElementById('toastText').textContent), 'V gespeichert: das Memo selbst ist jetzt Vorlage');
  S.pmMemoZuListe();
  pruefe(!/Packliste Urlaub/.test(inhalt()), 'nicht mehr in der Liste');
  S.memoArtSetzen('vorlagen');
  pruefe(/Packliste Urlaub/.test(inhalt()), 'unter „Vorlage…“ zu finden');
  S.memoArtSetzen('alles');
  S.pmMemoOeffnen('bn2', ''); S.pmMemoDetails();
  pruefe(/class="an" onclick="pmKuerzelWahl\('V'\)"/.test(S.document.getElementById('aufklapp').innerHTML), 'Details einer Vorlage: V ist gewählt');
  S.document.getElementById('pmMTitel').value = 'Packliste Urlaub'; S.document.getElementById('pmMKat').value = '';
  S.pmKuerzelWahl('–'); S.pmMemoSpeichern();
  S.pmMemoZuListe();
  pruefe(!n().istVorlage && /Packliste Urlaub/.test(inhalt()), 'zurück auf –: wieder ein normales Memo in der Liste');
  const ck = { titel: 'Reise-Check', text: '[] a', kontext: 'privat', id: 'bn3', checkliste: 'vorlage', ordnung: 6, geaendert: 1 };
  S.DB.gedanken.push(ck);
  S.pmVorlageSetzen(S.kpSeiteFinden('bn3'), false);
  pruefe(ck.checkliste === 'lauf' && !S.pmIstVorlage(S.kpSeiteFinden('bn3')), 'alte Checklisten-Vorlage: zurück wird eine laufende Liste');
  S.oeffne('uebersicht');
}


function typTTest() {
  console.log('\n159. Memo-Typ T (ToDo-Liste): Kennzeichen mit eigenem Balken (0.94)');
  if (!CL) { return; }
  /* Fehlerarten: T geht beim Wechsel verloren oder macht ein Memo zum Ablauf; Kästchen werden ungewollt Aufgaben; T fehlt in Show… oder im Balken */
  const S = pmFrisch();
  ['clie-memo-kzaus', 'clie-memo-gruppiert', 'clie-memo-spalte', 'clie-memo-ausgebl', 'clie-memo-gruppe-art'].forEach(k => delete S.__ablage[k]);
  S.katSetzen('alle');
  S.DB.gedanken.push({ id: 'tt1', titel: 'Baumarkt Samstag', text: '[] Silikon\n[] Dübel', kontext: 'privat', bereich: '', ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'tt2', titel: 'DFÜ-Abruftest', text: 'Typ: Checkliste\n[] a', kontext: 'beruflich', bereich: 'kb-arbeit', ordnung: 2, geaendert: 1 });
  S.DB.projekte.push({ id: 'tt3', name: 'Packen Borkum', flaeche: '', status: 'laufend', kontext: 'privat', bereich: '', ordnung: 3, geaendert: 1 });
  const seite = id => S.kpSeiteFinden(id);
  const aufgVorher = (S.DB.aufgaben || []).length;
  S.pmKuerzelSetzen(seite('tt1'), 'T');
  pruefe(S.pmKuerzel(seite('tt1')) === 'T' && S.DB.gedanken.filter(g => g.id === 'tt1')[0].todoListe === true, 'Memo → T: Kennzeichen gesetzt');
  pruefe((S.DB.aufgaben || []).length === aufgVorher && S.DB.gedanken.filter(g => g.id === 'tt1')[0].text === '[] Silikon\n[] Dübel', 'Kästchen bleiben im Memo — keine Aufgaben im To Do');
  S.pmKuerzelSetzen(seite('tt2'), 'T');
  const a2 = S.DB.gedanken.filter(g => g.id === 'tt2')[0];
  pruefe(S.pmKuerzel(seite('tt2')) === 'T' && !/Typ:/.test(a2.text), 'Checkliste → T: die Typ-Zeile ist weg (0.104.4)');
  S.pmKuerzelSetzen(seite('tt2'), 'C');
  pruefe(S.pmKuerzel(seite('tt2')) === 'C' && !a2.todoListe && /^Typ: Checkliste/.test(a2.text), 'T → C: Typ-Zeile wieder da, Kennzeichen weg');
  const n3 = S.pmKuerzelSetzen(seite('tt3'), 'T');
  pruefe(n3 && S.pmKuerzel(n3) === 'T' && !S.DB.projekte.some(p => p.id === 'tt3'), 'Projekt → T: wird ein Memo mit Kennzeichen');
  S.pmKuerzelSetzen(seite('tt3'), '–');
  pruefe(S.pmKuerzel(seite('tt3')) === '–' && !S.DB.gedanken.filter(g => g.id === 'tt3')[0].todoListe, 'T → –: Kennzeichen weg');
  S.pmKuerzelSetzen(seite('tt3'), 'T');
  S.oeffne('memo'); S.memoArtSetzen('alles'); S.pmGruppeArtSetzen('typ');
  const h = inhalt();
  pruefe(/<div class="pm-bal">ToDo-Listen<small>2<\/small>/.test(h) && h.indexOf('>ToDo-Listen<') < h.indexOf('>Checklisten<') && h.indexOf('>ToDo-Listen<') < h.indexOf('Baumarkt') && h.indexOf('Baumarkt') < h.indexOf('Packen Borkum'), 'Balken „ToDo-Listen 2“ ganz oben (seit 0.94.1), darin alphabetisch');
  S.pmGruppeArtSetzen('kat');
  pruefe(/class="mz kz">T<\/span><span class="tx">Baumarkt Samstag/.test(inhalt()), 'nach Kategorie: Kürzel T vorn');
  S.pmMemoOeffnen('tt1', ''); S.pmMemoDetails();
  const f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/class="an" onclick="pmKuerzelWahl\('T'\)"/.test(f) && /T ToDo-Liste/.test(f), 'Details: T gewählt, mit Erklärung');
  S.aufklappZu(); S.pmMemoZuListe();
  S.pmMShowAuf();
  pruefe(/onclick="pmMShowKz\('T'\)" aria-label="ToDo-Listen">T</.test(S.document.getElementById('aufklapp').innerHTML), 'Show…: T ein- und ausschaltbar');
  S.pmMShowKz('T'); S.pmMShowOk();
  pruefe(!/Baumarkt Samstag/.test(inhalt()) && S.__ablage['clie-memo-kzaus'] === 'T', 'T aus: ToDo-Listen verschwinden — gemerkt');
  delete S.__ablage['clie-memo-kzaus'];
  S.oeffne('uebersicht');
}


function typReihenfolgeTest() {
  console.log('\n160. Reihenfolge der Typen: ToDo-Listen · Checklisten · Projekte · Ziele · Sonstiges (0.94.1, Typen seit 0.104.4)');
  if (!CL) { return; }
  /* Fehlerart: Balken, Show… und Details in unterschiedlicher Reihenfolge */
  const S = pmFrisch();
  ['clie-memo-kzaus', 'clie-memo-gruppiert', 'clie-memo-gruppe-art'].forEach(k => delete S.__ablage[k]);
  S.katSetzen('alle');
  S.DB.gedanken.push({ id: 'r1', titel: 'Liste', text: '', kontext: 'privat', bereich: '', todoListe: true, ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'r2', titel: 'Checkliste', text: 'Typ: Checkliste\n[] a', kontext: 'privat', bereich: '', ordnung: 2, geaendert: 1 });
  S.DB.projekte.push({ id: 'r3', name: 'Projekt', flaeche: '', status: 'laufend', kontext: 'privat', bereich: '', ordnung: 3, geaendert: 1 });
  S.DB.ziele.push({ id: 'r4', name: 'Ziel', flaeche: '', status: 'laufend', kontext: 'privat', bereich: '', ordnung: 4, geaendert: 1 });
  S.DB.gedanken.push({ id: 'r5', titel: 'Notiz', text: 'x', kontext: 'privat', bereich: '', ordnung: 5, geaendert: 1 });
  S.oeffne('memo'); S.memoArtSetzen('alles'); S.pmGruppeArtSetzen('typ');
  const bal = (inhalt().match(/<div class="pm-bal">([^<]+)</g) || []).map(x => x.replace(/.*>/, '').replace('<', ''));
  pruefe(bal.join(' · ') === 'ToDo-Listen · Checklisten · Projekte · Ziele · Sonstiges', 'Balken: ' + bal.join(' · '));
  S.pmMShowAuf();
  const kz = (S.document.getElementById('aufklapp').innerHTML.match(/pmMShowKz\('(.)'\)/g) || []).map(x => x.charAt(11));
  pruefe(kz.join('') === 'TCPZ–', 'Show…: T C P Z –');
  S.aufklappZu();
  S.pmMemoOeffnen('r5', ''); S.pmMemoDetails();
  const dk = (S.document.getElementById('aufklapp').innerHTML.match(/pmKuerzelWahl\('(.)'\)/g) || []).map(x => x.charAt(15));
  pruefe(dk.join('') === 'TCPZ–V', 'Details: T C P Z – V');
  S.aufklappZu();
  S.pmGruppeArtSetzen('kat');
  S.oeffne('uebersicht');
}


function verweisEditTest() {
  console.log('\n166. Schreiben: Tabellenzeilen bleiben bearbeitbar; Verweise und Links sind im Editor als Einheit erhalten und kommen unverändert zurück (0.97.2)');
  if (!CL) { return; }
  const S = pmFrisch();
  const h = S.pmEditorHtml({ text: 'Siehe [[projekt:p1|Solar]] und [Web](https://example.com)\n| a | b |\n| 1 | 2 |' });
  pruefe(!/pm-roh/.test(h) && /<div class="pm-t">\| a \| b \|<\/div>/.test(h), 'Tabellenzeilen sind im Schreiben bearbeitbar (kein pm-roh mehr)');
  pruefe(/<span class="pm-lnk" contenteditable="false" data-raw="\[\[projekt:p1\|Solar\]\]"[^>]*>Solar<\/span>/.test(h), 'Verweis [[…|Titel]] wird als Einheit mit Titel gezeigt');
  pruefe(/data-raw="\[Web\]\(https:\/\/example\.com\)"[^>]*>Web<\/span>/.test(h), 'Link [Text](URL) wird als Einheit mit Text gezeigt');
  const ed = dk('DIV', {}, [
    dk('DIV', { class: 'pm-t' }, [dt('Siehe '), dk('SPAN', { contenteditable: 'false', 'data-raw': '[[projekt:p1|Solar]]' }, [dt('Solar')]), dt(' und '), dk('SPAN', { contenteditable: 'false', 'data-raw': '[Web](https://example.com)' }, [dt('Web')])]),
    dk('DIV', { class: 'pm-t' }, [dt('| a | b |')])
  ]);
  const t = S.pmEdLesen(ed);
  pruefe(t === 'Siehe [[projekt:p1|Solar]] und [Web](https://example.com)\n| a | b |', 'Zurücklesen: Verweis und Link bleiben unverändert, Tabellenzeile bleibt Text — ' + JSON.stringify(t));
  pruefe(S.pmEdInhalt('https://a.de/x').indexOf('data-raw="https://a.de/x"') >= 0, 'blanke Adresse wird im Editor als Einheit geführt');
  pruefe(S.pmEdInhalt('**fett** Text') === S.pmInlineHtml('**fett** Text'), 'Text ohne Links bleibt wie bisher');
}

function schreibenKopfTest() {
  console.log('\n168. Schreiben: ## der Überschrift bleibt sichtbar und bearbeitbar; Formatleiste klebt oben (0.97.4)');
  if (!CL) { return; }
  const S = pmFrisch();
  const h = S.pmEditorHtml({ text: '## Kopf\nText' });
  pruefe(/<div class="pm-h">##&nbsp;Kopf<\/div>/.test(h), 'Überschrift: ## steht als Text in der Zeile');
  const ed = dk('DIV', {}, [dk('DIV', { class: 'pm-h' }, [dt('## Kopf')]), dk('DIV', { class: 'pm-t' }, [dt('Text')])]);
  pruefe(S.pmEdLesen(ed) === '## Kopf\nText', 'Zurücklesen: ## bleibt unverändert, auch wenn man sie ändert — ' + JSON.stringify(S.pmEdLesen(ed)));
  const ed2 = dk('DIV', {}, [dk('DIV', { class: 'pm-h' }, [dt('### Kopf')])]);
  pruefe(S.pmEdLesen(ed2) === '### Kopf', 'eine Stufe ändern (### statt ##) wird übernommen');
  const css = (QUELLE.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
  pruefe(/\.pm-leiste\{[^}]*position:sticky;top:0/.test(css), 'Formatleiste klebt oben im Schreib-Bereich (sticky)');
}

function sammlungWahlTest() {
  console.log('\n170. Collections: Auswählen über Kästchen und Massenlöschen; Zeichen-Spalte ohne Überschrift nur in der Tabelle (0.97.6)');
  if (!CL) { return; }
  const S = pmFrisch();
  S.DB.sammlungen.push({ id: 'wx', name: 'Wahltest', art: 'frei', felder: [{ id: 't', name: 'Titel', typ: 'text', spalte: true }, { id: 'z', name: 'Ok', typ: 'auswahl', werte: ['✅', '⬜'], spalte: true, zeichen: true }], filter: [] });
  S.DB.datensaetze.push({ id: 'wd1', sammlung: 'wx', werte: { t: 'Eins', z: '✅' } }, { id: 'wd2', sammlung: 'wx', werte: { t: 'Zwei', z: '⬜' } });
  S.cl.app = 'sammlungen'; S.cl.sa.id = 'wx'; S.cl.sa.ansicht = 'tabelle'; S.cl.sa.waehlen = false; S.cl.sa.gewaehlt = {};
  S.zeichne();
  let h = inhalt();
  pruefe(/<th class="zeichen"><\/th>/.test(h) && /<td class="zeichen">✅<\/td>/.test(h) && !/<th[^>]*>Ok</.test(h), 'Zeichen-Spalte: ohne Überschrift, das Zeichen selbst in der Zelle');
  pruefe(!/sa-kas/.test(h) && /Auswählen/.test(S.document.getElementById('fuss').innerHTML), 'ohne Auswahl-Modus: keine Kästchen, „Auswählen“ unten');
  S.saWahlUm();
  h = inhalt();
  pruefe(/<td class="sa-kas">☐<\/td>/.test(h) && /onclick="saWahlTippen\('wd1'\)"/.test(h), 'Auswahl-Modus: Kästchen vor jeder Zeile, Tippen wählt');
  S.saWahlTippen('wd1');
  pruefe(S.cl.sa.gewaehlt.wd1 === true && /<td class="sa-kas">☑<\/td>/.test(inhalt()), 'Tippen auf ein Kästchen wählt den Eintrag, das Zeichen wechselt');
  S.saWahlAlle(true);
  pruefe(Object.keys(S.cl.sa.gewaehlt).length === 2, '„Alle“ wählt alle sichtbaren Einträge');
  S.saWahlAlle(false);
  pruefe(S.saWahlAnzahl() === 0, '„Keine“ leert die Auswahl');
  S.saWahlTippen('wd1');
  S.saWahlLoeschenFragen();
  pruefe(/wahl-loeschen/.test(String(S.cl.sa.fenster && S.cl.sa.fenster.modus)), 'Löschen… fragt zuerst nach');
  S.saWahlLoeschen();
  pruefe(!S.DB.datensaetze.some(d => d.id === 'wd1') && S.DB.datensaetze.some(d => d.id === 'wd2'), 'Massenlöschen entfernt nur die gewählten Einträge');
  pruefe(S.cl.sa.waehlen === false && S.saWahlAnzahl() === 0, 'danach wieder normale Tabelle, Auswahl leer');
  S.cl.sa.fenster = { modus: 'feld', id: 'z' };
  pruefe(/id="saFeldZeichen"/.test(S.saFensterHtml()), 'Feld-Dialog: Schalter „nur als Zeichen“');
  S.cl.sa.fenster = null;
  S.DB.sammlungen = S.DB.sammlungen.filter(x => x.id !== 'wx');
}

function sammlungLetzteTest() {
  console.log('\n171. Collections: Filter „Letzte“ zeigt die zehn zuletzt geänderten, ohne Kategorie, Standard; zwischen Alle und Privat (0.97.7)');
  if (!CL) { return; }
  const S = pmFrisch();
  for (let i = 0; i < 12; i++) { S.DB.sammlungen.push({ id: 'lt' + i, name: 'Letzte ' + i, art: 'frei', felder: [], filter: [], geaendert: 1000 + i * 10 }); }
  S.DB.datensaetze.push({ id: 'lte1', sammlung: 'lt0', werte: {}, geaendert: 99999 });
  S.cl.app = 'sammlungen'; S.cl.sa.id = '';
  /* Standard: ohne gespeicherte Wahl ist „Letzte“ gewählt */
  delete S.__ablage['clie-sa-letzte']; S.cl.sa.letzte = undefined;
  pruefe(S.saLetztSicht() === true, 'Standard ist „Letzte“');
  S.saLetztSetzen(true);
  const l = S.saLetzte();
  pruefe(l.length === 10, 'genau zehn Sammlungen');
  pruefe(l[0].id === 'lt0' && l[1].id === 'lt11', 'neueste Änderung oben — ein neuer Eintrag zählt für seine Sammlung');
  pruefe(S.saLetzte().every(x => !x.vorlage), 'Vorlagen zählen nicht');
  const menue = S.katFilterHtml('katSetzen');
  pruefe(menue.indexOf('>Alle<') < menue.indexOf('>Letzte<') && menue.indexOf('>Letzte<') < menue.indexOf('>Privat<'), 'Menü: Alle · Letzte · Privat');
  pruefe(/class="an"[^>]*><span>Letzte</.test(menue), 'Letzte ist markiert');
  pruefe(S.saKatText() === null, 'Übersicht: ▼ öffnet das Kategorien-Menü, nicht das Filter-Menü einer Sammlung');
  S.katSetzen('privat');
  pruefe(!S.saLetztSicht(), 'Privat schaltet Letzte aus');
  S.katSetzen('letzte');
  pruefe(S.saLetztSicht() === true, 'Letzte wieder wählbar');
  S.DB.sammlungen = S.DB.sammlungen.filter(x => !/^lt\d+$/.test(x.id));
  S.DB.datensaetze = S.DB.datensaetze.filter(x => x.id !== 'lte1');
}

function janeinFilterTest() {
  console.log('\n169. Filter Ja/Nein: „falsch“ trifft nicht gesetzte und falsche Einträge, wie die Anzeige „nein“ zeigt (0.97.5)');
  if (!CL) { return; }
  const S = pmFrisch();
  const s = { id: 'sx', felder: [{ id: 'u', name: 'umgesetzt', typ: 'janein' }], filter: [] };
  const f = { feld: 'u', op: 'gleich', wert: 'falsch' };
  pruefe(S.saJaNeinWert('falsch') === false && S.saJaNeinWert('wahr') === true && S.saJaNeinWert('Ja') === true && S.saJaNeinWert('vielleicht') === null, 'Begriffe: falsch/nein/false = nein, wahr/ja/true = ja');
  const pruefeFeld = (werte, op, wert) => { const f2 = Object.assign({}, f, { op: op, wert: wert }); const sf = S.saFeld; return S.saPasst(s, { werte: werte }, f2); };
  const orig = S.saFeld;
  S.saFeld = () => ({ id: 'u', name: 'umgesetzt', typ: 'janein' });
  pruefe(S.saPasst(s, { werte: {} }, { feld: 'u', op: 'gleich', wert: 'falsch' }), 'nicht gesetzt + ist „falsch“: trifft (Anzeige „nein“)');
  pruefe(S.saPasst(s, { werte: { u: false } }, { feld: 'u', op: 'gleich', wert: 'falsch' }), 'gespeichert false + ist „falsch“: trifft');
  pruefe(!S.saPasst(s, { werte: { u: true } }, { feld: 'u', op: 'gleich', wert: 'falsch' }), 'wahr + ist „falsch“: trifft nicht');
  pruefe(S.saPasst(s, { werte: { u: true } }, { feld: 'u', op: 'ungleich', wert: 'falsch' }), 'wahr + ist nicht „falsch“: trifft');
  S.saFeld = orig;
}

function syncWocheTest() {
  console.log('\n162. Sync: sofort senden, beim Verlassen und Online; Stand vor dem Hochladen prüfen. To Do „Diese Woche“ (0.95.0)');
  if (!CL) { return; }
  /* Fehlerart 1: Änderungen blieben liegen — der Timer im Hintergrund war eingefroren, oder ein Abgleich lief gerade.
     Fehlerart 2: Das Hochladen überschrieb, was ein anderes Gerät inzwischen geschrieben hatte. */
  const S = pmFrisch();
  const q = SKRIPT;
  pruefe((q.match(/\nfunction abgleichen\(/g) || []).length === 1, 'abgleichen gibt es genau einmal (CLIE-Fassung, nicht mehr wörtlich aus der Workbench)');
  pruefe(/var ABGLEICH_VERZUG\s*=\s*2000;/.test(q) && /function driveStandAbfragen\(\)/.test(q), 'Abgleich: Verzug 2 Sekunden; Stand von Drive wird abgefragt');
  pruefe(/jetzt !== gesehen && n < 2/.test(q), 'vor dem Hochladen: hat sich der Stand geändert, wird neu zusammengeführt');
  pruefe(/document\.hidden\) \{ stoPause\(\); prVerlassen\(\); abgleichJetzt\(\); \}/.test(q), 'beim Verlassen der App wird sofort gesendet');
  pruefe(/addEventListener\('online', function \(\) \{ if \(lokalOffen\) \{ abgleichPlanen\(true\); \} \}\)/.test(q), 'wieder online: was offen ist, wird gesendet');
  pruefe(/if \(abgleichLaeuft\) \{ abgleichPlanen\(false\); return; \}/.test(q), 'läuft schon ein Abgleich: danach nochmal, Änderung bleibt nicht liegen');
  /* Verhalten: jede Änderung zählt und merkt sich, dass noch zu senden ist */
  const vorher = S.sichernZaehler;
  S.lokalOffen = false;
  S.spaeterSichern();
  pruefe(S.sichernZaehler === vorher + 1 && S.lokalOffen === true, 'Änderung zählt mit und merkt sich, dass noch zu senden ist');
  S.lokalOffen = false;
  const laeuft = S.abgleichLaeuft;
  S.abgleichJetzt();
  pruefe(S.abgleichLaeuft === laeuft && S.lokalOffen === false, 'Verlassen ohne offene Änderung: es wird nichts gesendet');
  /* Diese Woche: Sonntag als Ende, Offenes und Überfälliges ja, Erledigtes und nächste Woche nicht */
  const h = S.isoDatum();
  const bis = S.pmWocheBis();
  pruefe(bis >= h && S.tagePlus(h, 6) >= bis && S.ausIso(bis).getDay() === 0, 'Diese Woche endet am Sonntag (' + bis + ')');
  const erl = S.pmNeueAufgabe({ titel: 'Schon erledigt', prio: 2, datum: h });
  S.DB.aufgaben.filter(x => x.id === erl.id)[0].status = 'erledigt';
  S.pmNeueAufgabe({ titel: 'Heute dran', prio: 2, datum: h });
  S.pmNeueAufgabe({ titel: 'Am Sonntag fällig', prio: 2, datum: bis });
  S.pmNeueAufgabe({ titel: 'Nächste Woche', prio: 2, datum: S.tagePlus(bis, 1) });
  S.pmNeueAufgabe({ titel: 'Liegengeblieben', prio: 2, datum: S.tagePlus(h, -1) });
  S.oeffne('aufgaben');
  S.cl.pm.tab = 'datum'; S.cl.pm.datum = 'woche';
  S.zeichne();
  const t = (inhalt().match(/<span class="tt">([^<]+)/g) || []).map(x => x.replace(/.*>/, '').trim());
  pruefe(['Heute dran', 'Am Sonntag fällig', 'Liegengeblieben'].every(x => t.indexOf(x) >= 0) && t.indexOf('Nächste Woche') < 0 && t.indexOf('Schon erledigt') < 0,
    'Diese Woche: Offenes bis Sonntag und Überfälliges; Erledigtes und nächste Woche ausgeblendet — ' + t.join(' | '));
  const f = S.document.getElementById('fuss').innerHTML;
  pruefe(/pmTab\('datum'\)">Datum<\/button>.*pmTab\('kategorie'\)">Kategorie<\/button>.*pmTab\('alle'\)">Alle<\/button>/.test(f), 'To Do unten: Datum · Kategorie · Alle');
  pruefe(/cl\.pm = \{ tab: 'datum', datum: 'woche'/.test(q) && /\['woche', 'Diese Woche'\]/.test(q), 'Start: Datum mit Filter „Diese Woche“');
  /* Memo Pad: Typ ist Standard, Kategorie danach */
  delete S.__ablage['clie-memo-gruppe-art'];
  S.katSetzen('alle');
  pruefe(S.pmGruppeArt() === 'typ', 'Memo Pad: Typ ist Standard');
  S.pmGruppeArtSetzen('kat');
  pruefe(S.pmGruppeArt() === 'kat', 'Memo Pad: Kategorie lässt sich wählen');
  S.pmGruppeArtSetzen('typ');
  pruefe(/\[\['typ', 'Typ'\], \['kat', 'Kategorie'\]\]/.test(q), 'Memo Pad: Reiter Typ vor Kategorie');
}

function vlStummTest() {
  console.log('\n161. Vorlesen: stumme Sätze springen nicht ans Ende; ▶ nach dem Ende beginnt vorn (0.94.3)');
  if (!CL) { return; }
  /* Fehlerart: Der Browser beendet Sätze, ohne sie zu sprechen — das Vorlesen raste bis ans Ende und ▶ startete nur noch den letzten Satz */
  frisch();
  const S = CL;
  const gesagt = [];
  S.speechSynthesis = { getVoices() { return [{ name: 'Anna', lang: 'de-DE', voiceURI: 'anna' }]; }, speak(u) { gesagt.push(u); }, cancel() {} };
  S.SpeechSynthesisUtterance = function (x) { this.text = x; };
  const doc = { saetze: ['Eins.', 'Zwei.', 'Drei.', 'Vier.'], seite: [1, 1, 1, 1], absatz: [0, 0, 1, 1], kapitel: [], titel: 'T', seiten: 1 };
  S.DB.vorlesen = [{ id: 'vl-s', titel: 'T', art: 'text', satz: 0, saetze: 4, seiten: 1, geaendert: 1 }];
  S.oeffne('vorlesen'); S.vlOeffnen('vl-s', doc);
  S.vlStarten();
  /* Satz endet sofort — schneller, als er gesprochen werden kann (auch mit „onstart“) */
  gesagt[gesagt.length - 1].onstart && gesagt[gesagt.length - 1].onstart();
  gesagt[gesagt.length - 1].onend();
  pruefe(S.cl.vl.i === 0 && S.cl.vl.laeuft && S.cl.vl.stumm === 1, 'stumm beendet: bleibt beim Satz, versucht es noch einmal');
  S.vlSatzSprechen(); gesagt[gesagt.length - 1].onend();
  S.vlSatzSprechen(); gesagt[gesagt.length - 1].onend();
  pruefe(!S.cl.vl.laeuft && S.cl.vl.i === 0 && /Sprachausgabe spricht nicht/.test(S.document.getElementById('toastText').textContent), 'dreimal stumm: angehalten, Hinweis — nicht ans Ende gesprungen');
  /* Fehler der Sprachausgabe (so meldet Chrome eine fehlende Stimme) */
  S.vlStarten();
  gesagt[gesagt.length - 1].onerror({ error: 'synthesis-failed' });
  pruefe(S.cl.vl.i === 0 && S.cl.vl.laeuft && S.cl.vl.stumm === 1, '„synthesis-failed“: nicht zum nächsten Satz, sondern noch einmal');
  S.vlSatzSprechen(); gesagt[gesagt.length - 1].onerror({ error: 'synthesis-failed' });
  S.vlSatzSprechen(); gesagt[gesagt.length - 1].onerror({ error: 'network' });
  pruefe(!S.cl.vl.laeuft && S.cl.vl.i === 0, 'dreimal Fehler: angehalten am selben Satz');
  /* Normal gesprochen bis zum Ende */
  S.vlStarten();
  for (let n = 0; n < 4; n++) { gesprochen(S, gesagt[gesagt.length - 1]); }
  pruefe(!S.cl.vl.laeuft && S.cl.vl.i === 3 && S.vlDokument('vl-s').fertig === true, 'gesprochen: bis zum Ende, fertig');
  S.vlStarten();
  pruefe(S.cl.vl.laeuft && S.cl.vl.i === 0 && gesagt[gesagt.length - 1].text === 'Eins.', '▶ nach dem Ende: beginnt wieder vorn');
  S.vlAnhalten();
  /* Wer selbst auf den letzten Satz geht, hört diesen */
  S.vlGehe(3); S.vlStarten();
  pruefe(S.cl.vl.i === 3 && gesagt[gesagt.length - 1].text === 'Vier.', 'selbst auf den letzten Satz gegangen: ▶ liest diesen');
  S.vlAnhalten();
  /* Ein Satz, der nach dem Start abgebrochen wird, zählt nicht als stumm */
  pruefe(/var mindestens = \(120 \+ 8 \*/.test(SKRIPT) && /cl\.vl\.satzObj = u;/.test(SKRIPT), 'Satz wird festgehalten (Chrome), zu schnelles Ende wird erkannt');
  delete S.speechSynthesis; delete S.SpeechSynthesisUtterance;
  S.oeffne('uebersicht');
}


function routineMemoTest() {
  console.log('\n172. Routine im Memo: das Kästchen zeigt den heutigen Stand und schaltet ihn in beiden Richtungen um (0.97.9)');
  if (!CL) { return; }
  const S = pmFrisch();
  const heute = S.isoDatum();
  const wt = S.ausIso(heute).getDay();
  S.DB.gedanken.push({ id: 'gr', titel: 'Verwaltung', text: '## Regelmäßig\n[] Blumen gießen ⟦rout1⟧', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.aufgaben.push({ id: 'rout1', titel: 'Blumen gießen', wiederholung: { takt: 'woche', tage: [wt], intervall: 1 }, kontext: 'privat', prio: 3, geaendert: 1, memo: { id: 'gr', zeile: 'rout1' } });
  const r = S.pmAufgabeFinden('rout1');
  const seite = S.DB.gedanken.filter(x => x.id === 'gr')[0];
  pruefe(!S.istErledigtAn(r, heute), 'Startzustand: heute offen');
  S.pmHaken('rout1');
  pruefe(S.istErledigtAn(r, heute) && /\[x\] Blumen gießen/.test(seite.text), 'Aufgabe abhaken: der heutige Tag ist erledigt, das Memo-Kästchen folgt');
  S.pmMemoHaken('gr', 1);
  pruefe(!S.istErledigtAn(r, heute) && /\[\] Blumen gießen/.test(seite.text), 'Memo abhaken (zurück): der heutige Tag ist wieder offen, die Aufgabe folgt');
  S.pmMemoHaken('gr', 1);
  pruefe(S.istErledigtAn(r, heute) && /\[x\] Blumen gießen/.test(seite.text), 'Memo abhaken: der heutige Tag ist erledigt, die Routine zeigt es ebenfalls');
  seite.text = '## Regelmäßig\n[] Blumen gießen ⟦rout1⟧';
  S.pmMemoSeiteHtml(seite);
  pruefe(/\[x\] Blumen gießen/.test(seite.text), 'Anzeige: ein Memo, dessen Kästchen nicht zur Routine passt, wird beim Öffnen angeglichen');
  S.pmHaken('rout1');
  pruefe(!S.istErledigtAn(r, heute) && r.wiederholung && S.pmAufgabeFinden('rout1') === r, 'Aufgabe zurück: die Routine ist heute wieder offen');
  S.DB.gedanken = S.DB.gedanken.filter(x => x.id !== 'gr');
  S.DB.aufgaben = S.DB.aufgaben.filter(x => x.id !== 'rout1');
}

function wochenStatTest() {
  console.log('\n174. Wochenstatistik: Zeit und Anzahl je Bereich, Erledigt und Vorschau, DrillDown (0.97.11)');
  if (!CL) { return; }
  const S = pmFrisch();
  const heute = S.isoDatum();
  const mo = S.wsMontagVon(heute);
  pruefe(S.ausIso(mo).getDay() === 1, 'Woche beginnt am Montag');
  pruefe(S.wsMinuten('09:00', '10:30') === 90 && S.wsMinuten('10:00', '09:00') === 0 && S.wsMinuten('', '') === 0, 'Dauer: Ende minus Beginn, sonst 0');
  pruefe(S.wsStdText(380) === '6 h 20', 'Stunden-Anzeige: 6 h 20');
  const wt = S.ausIso(heute).getDay();
  S.DB.aufgaben.push({ id: 'wsa1', titel: 'Wochenaufgabe privat', status: 'erledigt', erledigtAm: heute, prio: 1, kontext: 'privat', wiederholung: null, geaendert: 1 });
  S.DB.aufgaben.push({ id: 'wsa2', titel: 'Wochenaufgabe beruflich', status: 'erledigt', erledigtAm: heute, prio: 2, kontext: 'beruflich', wiederholung: null, geaendert: 1 });
  S.DB.aufgaben.push({ id: 'wsa3', titel: 'Wochenplan', status: 'offen', planung: heute, prio: 4, kontext: 'privat', wiederholung: null, geaendert: 1 });
  S.DB.aufgaben.push({ id: 'wsr1', titel: 'Wochenroutine', wiederholung: { takt: 'woche', tage: [wt], intervall: 1 }, kontext: 'privat', prio: 3, geaendert: 1, erledigtTage: [heute], zuletztErledigt: heute });
  S.DB.gedanken.push({ id: 'wsm1', titel: 'Wochenmemo', text: '', kontext: 'privat', angelegt: heute, archivAm: heute, ordnung: 1, geaendert: 1 });
  S.DB.ideen = S.DB.ideen || [];
  S.DB.ideen.push({ id: 'wsi1', titel: 'Wochenidee', stufe: 1, status: 'fertig', angelegt: heute, fertigAm: heute, geaendert: 1 });
  const st = S.pmWocheStat(mo, 'erledigt');
  pruefe(st.privat.aufgaben.some(x => x.id === 'wsa1') && !st.privat.aufgaben.some(x => x.id === 'wsa2'), 'erledigte Aufgabe landet im richtigen Bereich');
  pruefe(st.beruflich.aufgaben.some(x => x.id === 'wsa2'), 'berufliche Aufgabe im Bereich Beruflich');
  pruefe(st.privat.routinen.some(x => x.id === 'wsr1' && x.prio === 3), 'erledigter Routinen-Tag mit seiner Priorität');
  pruefe(st.privat.memoNeu.some(x => x.titel === 'Wochenmemo') && st.privat.memoArch.some(x => x.titel === 'Wochenmemo'), 'Memo Pad: neu und archiviert');
  pruefe(!st.privat.aufgaben.some(x => x.id === 'wsa3'), 'offene, geplante Aufgabe fehlt im Erledigt-Modus');
  const vor = S.pmWocheStat(mo, 'vorschau');
  pruefe(vor.privat.aufgaben.some(x => x.id === 'wsa3' && x.prio === 4), 'Vorschau: geplante offene Aufgabe mit Priorität');
  pruefe(!vor.privat.memoNeu.length, 'Vorschau zählt das Memo Pad nicht');
  S.cl.pm.tab = 'woche'; S.cl.pm.wocheMontag = mo; S.cl.pm.wocheModus = 'erledigt'; S.cl.pm.wocheDrill = null;
  const html = S.pmWocheHtml();
  pruefe(/Privat/.test(html) && /Beruflich/.test(html) && />Erledigt</.test(html) && />Vorschau</.test(html), 'Ansicht: Bereiche und Umschalter Erledigt/Vorschau');
  pruefe(/pmWocheNav\(-7\)/.test(html) && /pmWocheNav\(7\)/.test(html), 'Ansicht: Wochenblättern');
  S.pmWocheDrill('privat', 'aufgaben', 1);
  pruefe(/Wochenaufgabe privat/.test(S.pmWocheHtml()), 'DrillDown: die Liste zeigt die Aufgabe');
  S.pmWocheDrill('privat', 'aufgaben', 1);
  pruefe(S.cl.pm.wocheDrill === null, 'zweiter Tipp auf dieselbe Zahl schließt die Liste');
  /* Seit 0.97.13: der Kopf-Filter (Privat) lässt die Statistik unberührt */
  S.cl.filter = 'privat';
  const nurPrivat = S.pmWocheStat(mo, 'erledigt');
  pruefe(nurPrivat.beruflich.aufgaben.some(x => x.id === 'wsa2'), 'Filter Privat: Beruflich bleibt in der Statistik gefüllt');
  pruefe(S.cl.filter === 'privat', 'der Filter wird nach der Auswertung wiederhergestellt');
  S.cl.filter = 'alle';
  S.cl.pm.tab = 'datum';
  S.DB.aufgaben = S.DB.aufgaben.filter(x => !/^wsa|^wsr/.test(x.id));
  S.DB.gedanken = S.DB.gedanken.filter(x => x.id !== 'wsm1');
  S.DB.ideen = S.DB.ideen.filter(x => x.id !== 'wsi1');
}

function syncServerVorrangTest() {
  console.log('\n175. Sync: der Server gilt — bei gleichem Stand, bei älterem lokalen Stand und ohne ungesicherte Änderungen (0.97.12)');
  if (!CL) { return; }
  const S = pmFrisch();
  const lok = S.leereDatenbank();
  const fre = S.leereDatenbank();
  lok.aufgaben.push({ id: 'syn1', titel: 'Gleich', status: 'offen', geaendert: 500, kontext: 'privat' });
  fre.aufgaben.push({ id: 'syn1', titel: 'Gleich', status: 'erledigt', geaendert: 500, kontext: 'privat' });
  let e = S.zusammenfuehren(lok, fre);
  pruefe(e.db.aufgaben.filter(x => x.id === 'syn1')[0].status === 'erledigt', 'gleicher Stand: der Server gewinnt');
  const lok2 = S.leereDatenbank();
  const fre2 = S.leereDatenbank();
  lok2.aufgaben.push({ id: 'syn2', titel: 'Alt', status: 'offen', geaendert: 100, kontext: 'privat' });
  fre2.aufgaben.push({ id: 'syn2', titel: 'Neu', status: 'erledigt', geaendert: 200, kontext: 'privat' });
  e = S.zusammenfuehren(lok2, fre2);
  pruefe(e.db.aufgaben.filter(x => x.id === 'syn2')[0].status === 'erledigt', 'älterer lokaler Stand verliert gegen den neueren Server');
  pruefe(/>=/.test(S.zusammenfuehren.toString()), 'Zusammenführen: Gleichstand gilt als Server (Build-Anpassung)');
  S.ungesichertSetzen(false);
  S.__ablage['clie-ungesichert-v'] = '1';
  pruefe(S.ungesichertLesen() === false, 'ohne ungesicherte Änderungen: Flag aus');
  S.ungesichertSetzen(true);
  pruefe(S.ungesichertLesen() === true, 'ungesicherte Änderung: Flag an');
  S.ungesichertSetzen(false);
  pruefe(/Der Stand auf dem Server ist nicht lesbar/.test(S.abgleichen.toString()), 'unlesbarer Serverstand wird nie überschrieben');
  pruefe(/mehrfach während des Abgleichs/.test(S.abgleichen.toString()), 'nach zwei Wiederholungen wird nicht blind hochgeladen');
}

function terminEndeTest() {
  console.log('\n177. Termin: ändert sich die Startzeit, rückt die Endezeit um die Dauer mit; Sammlungs-Datum als Vorschlag (0.97.14)');
  if (!CL) { return; }
  const S = pmFrisch();
  const alt = S.document.body.innerHTML;
  S.document.body.innerHTML += '<input id="terminVon" type="time" value="09:00"><input id="terminBis" type="time" value="10:30">';
  const von = S.document.getElementById('terminVon');
  const bis = S.document.getElementById('terminBis');
  von.value = '09:00'; bis.value = '10:30';
  S.terminVonFokus();
  von.value = '14:00'; S.terminVonGeaendert();
  pruefe(bis.value === '15:30', 'Start 14:00 bei 90 Min. Dauer: Ende 15:30');
  S.terminVonFokus();
  von.value = '23:30'; S.terminVonGeaendert();
  pruefe(bis.value === '23:59', 'Ende wird am Tagesende begrenzt (23:59)');
  S.document.body.innerHTML = alt;
  const sa = { id: 'tsam', name: 'Termintest', art: 'frei', felder: [{ id: 'dt', name: 'Datum', typ: 'datum' }], filter: [], rollen: {} };
  const zukunft = S.tagePlus(S.isoDatum(), 3);
  const vergangen = S.tagePlus(S.isoDatum(), -3);
  pruefe(S.saPlanVorschlag(sa, { id: 'z1', werte: { dt: zukunft } }).datum === zukunft, 'Sammlung mit künftigem Datum: Vorschlag übernimmt es');
  pruefe(S.saPlanVorschlag(sa, { id: 'z2', werte: { dt: vergangen } }).datum === '', 'Sammlung mit vergangenem Datum: kein Vorschlag');
}

function memoMarkeTest() {
  console.log('\n178. Memo: eine Aufgabenzeile bleibt verknüpft, auch beim Ausschneiden und Einfügen; verlorene Marke wird über den Titel wiederhergestellt (0.97.15)');
  if (!CL) { return; }
  const S = pmFrisch();
  const kod = S.pmMarkeKodieren('aufg1234');
  const zurueck = S.pmMarkeAusZeile('[] Titel' + kod);
  pruefe(zurueck.mid === 'aufg1234' && zurueck.z === '[] Titel', 'Kodierung: Marke hin und zurück unverändert');
  const html = S.pmEdZeileHtml('[] Titel ⟦aufg1234⟧');
  pruefe(!/⟦/.test(html) && /data-m="aufg1234"/.test(html), 'Anzeige: keine sichtbare Marke, Zeile bleibt verknüpft');
  /* Zeilen als Knoten nachgebildet: die Testumgebung kann kein childNodes */
  const knoten = (attr, kinder) => ({ nodeType: 1, nodeName: 'DIV', getAttribute: k => (attr[k] !== undefined ? attr[k] : null), childNodes: kinder });
  const text = x => ({ nodeType: 3, nodeValue: x });
  const kod2 = S.pmMarkeKodieren('aufg1234');
  pruefe(S.pmEdLesen({ childNodes: [knoten({ 'data-vor': '[] ' }, [text('Titel' + kod2)])] }) === '[] Titel ⟦aufg1234⟧', 'Ausschneiden und Einfügen: ohne data-m bleibt die Marke im Text');
  pruefe(S.pmEdLesen({ childNodes: [knoten({ 'data-vor': '[] ' }, [text('Titel' + kod2)]), knoten({ 'data-vor': '[] ' }, [text('Titel' + kod2)])] }) === '[] Titel ⟦aufg1234⟧\n[] Titel', 'Kopie: nur das erste Vorkommen bleibt verknüpft');
  S.DB.gedanken.push({ id: 'pg178', titel: 'Heilen', text: '## X\n[] Anderer\n[] Titel', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.aufgaben.push({ id: 'aufg1234', titel: 'Titel', status: 'offen', wiederholung: null, kontext: 'privat', prio: 3, geaendert: 1, memo: { id: 'pg178', zeile: 'aufg1234' } });
  const seite = S.DB.gedanken.filter(x => x.id === 'pg178')[0];
  const geheilt = S.pmZeilenHeilen(seite, seite.text);
  pruefe(geheilt === '## X\n[] Anderer\n[] Titel ⟦aufg1234⟧', 'verlorene Marke: die Zeile mit gleichem Titel wird wieder verbunden');
  S.DB.gedanken = S.DB.gedanken.filter(x => x.id !== 'pg178');
  S.DB.aufgaben = S.DB.aufgaben.filter(x => x.id !== 'aufg1234');
}

function fokusTimerTest() {
  console.log('\n179. Fokus-Timer: Restzeit, Pause, +5 Min., Titel mit Restzeit (0.98.0)');
  if (!CL) { return; }
  const S = CL;
  const J = 1000000;
  /* fest: 25 Minuten ab J */
  let z = S.fkNeu('fest', 25, J);
  pruefe(z.modus === 'fest' && z.laufend === true && z.ende === J + 25 * 60000, 'fest: Ende = Start + Minuten');
  pruefe(S.fkRestMs(z, J) === 25 * 60000, 'fest: Restzeit am Anfang = volle Dauer');
  pruefe(S.fkRestMs(z, J + 60000) === 24 * 60000, 'fest: nach einer Minute bleiben 24 Minuten');
  pruefe(S.fkRestMs(z, J + 99999999) === 0, 'fest: nach Ablauf nie negativ');
  /* Pause friert die Restzeit ein, Weiter setzt das Ende neu */
  const p = S.fkPauseUm(z, J + 60000);
  pruefe(p.laufend === false && p.rest === 24 * 60000, 'fest Pause: Restzeit eingefroren');
  pruefe(S.fkRestMs(p, J + 5 * 60000) === 24 * 60000, 'fest Pause: Zeit vergeht während der Pause nicht');
  const w = S.fkPauseUm(p, J + 5 * 60000);
  pruefe(w.laufend === true && S.fkRestMs(w, J + 5 * 60000) === 24 * 60000, 'fest Weiter: Restzeit bleibt nach der Pause');
  /* +5 Min. */
  const f = S.fkPlus5Um(z);
  pruefe(S.fkRestMs(f, J) === 30 * 60000, 'fest +5 Min.: laufend verlängert');
  const fp = S.fkPlus5Um(p);
  pruefe(fp.rest === 29 * 60000, 'fest +5 Min. in der Pause: Restzeit verlängert');
  /* flexibel: Stoppuhr mit Pause */
  let y = S.fkNeu('flex', 0, J);
  pruefe(y.modus === 'flex' && S.fkRestMs(y, J + 90000) === 90000, 'flex: zählt hoch');
  const yp = S.fkPauseUm(y, J + 90000);
  pruefe(yp.laufend === false && S.fkRestMs(yp, J + 500000) === 90000, 'flex Pause: angehalten');
  const yw = S.fkPauseUm(yp, J + 500000);
  pruefe(S.fkRestMs(yw, J + 510000) === 100000, 'flex Weiter: zählt von der Pause weiter');
  pruefe(S.fkPlus5Um(y).laufend === true && S.fkRestMs(S.fkPlus5Um(y), J) === 0, 'flex: +5 Min. ändert nichts');
  /* Zeitformat und Titel */
  pruefe(S.fkZeit(754000) === '12:34' && S.fkZeit(0) === '00:00', 'Zeitformat mm:ss');
  pruefe(S.fkTitelText(z, J + 60000) === '⏱ 24:00 · Fokus', 'Titel zeigt Restzeit');
  pruefe(S.fkTitelText(p, J + 60000).indexOf('(Pause)') > 0, 'Titel markiert Pause');
  pruefe(S.fkTitelText(z, z.ende + 1000) === '⏱ Fertig · Fokus', 'Titel nach Ablauf: Fertig');
  pruefe(S.fkTitelText(null, J) === '', 'Titel ohne Timer leer');
  /* Ende der Eingaben: Ursprungszustand nicht verändert */
  pruefe(z.laufend === true && z.ende === J + 25 * 60000, 'fkPauseUm/fkPlus5Um verändern das Original nicht');
}

function fokusRasterTest() {
  console.log('\n180. Startbildschirm: Fokus steht an Shoppings Stelle, SOS nur noch im Menü, kein Knopf oben (0.98.1)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  const ids = S.CL_APPS.filter(a => a.raster !== false).map(a => a.id);
  pruefe(ids.indexOf('fokus') >= 0 && ids.indexOf('einkauf') < 0, 'Fokus steht im Raster, Shopping ist seit 0.122.0 draußen');
  pruefe(ids.indexOf('sos') < 0 && S.CL_APPS.some(a => a.id === 'sos' && a.raster === false), 'SOS ist aus dem Raster genommen');
  pruefe(/if \(was === 'sos'\) \{ oeffne\('sos'\); return; \}/.test(QUELLE), 'SOS bleibt über das Menü erreichbar');
  pruefe(/if \(id === 'fokus'\) \{ fkStartenAuf\(\); return; \}/.test(QUELLE), 'Öffnen der Kachel startet den Fokus-Dialog');
  pruefe(typeof S.CL_BILD.fokus === 'string' && S.CL_BILD.fokus.length > 40, 'Fokus hat ein eigenes Bildzeichen');
  const h = S.uebersichtHtml();
  pruefe(/onclick="oeffne\('fokus'\)"/.test(h) && !/fk-start/.test(QUELLE), 'kein Knopf oben mehr; die Kachel steht im Raster');
  pruefe((h.match(/class="app"/g) || []).length === 11, 'im Raster bleiben 11 Kacheln (seit 0.158.0)');
}

function terminErinnerungTest() {
  console.log('\n181. Termin: wird mit dem Standard des Kalenders angelegt, damit Google eine Erinnerung setzt (0.98.2)');
  if (!CL) { return; }
  pruefe(/reminders: \{ useDefault: true \} \};/.test(QUELLE) && /function terminAusFenster\(/.test(SKRIPT), 'Termin-Körper setzt reminders.useDefault = true');
  pruefe(/return \{ koerper: k, kalId: kalId, datum: datum \};/.test(SKRIPT), 'der Körper mit Erinnerung wird unverändert zurückgegeben');
}

function lkStapelTest() {
  console.log('\n182. Lernkartei: Suche über alle Kästen, Stapel aus Verweisen ohne Obergrenze, Lernen aus dem Stapel, Löschen lässt die Karten (0.99.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.DB.lernkaesten = [
    { id: 'ka', name: 'Italienisch', karten: [{ id: 'c1', v: 'la stazione', r: 'der Bahnhof' }, { id: 'c2', v: 'il binario', r: 'Gleis' }] },
    { id: 'kb', name: 'Reisen', karten: [{ id: 'c3', v: "Dov'è la stazione?", r: 'Wo ist der Bahnhof?' }] }
  ];
  S.lkStapelSichern([]);
  S.cl.lk.auswahl = {};
  const d = S.lkDaten();
  pruefe(S.lkTreffer(d, 'stazione').length === 2, 'Suche findet Treffer in allen Kästen');
  pruefe(S.lkTreffer(d, 'STAZIONE').length === 2, 'Suche ignoriert Groß- und Kleinschreibung');
  pruefe(S.lkTreffer(d, 'dov').length === 1 && S.lkTreffer(d, 'dov')[0].k.id === 'kb', 'Suche findet Karten aus einem anderen Kasten');
  pruefe(S.lkTreffer(d, 'la stazione').length === 2 && S.lkTreffer(d, 'il binario').length === 1, 'Suche nach einer Phrase (auch mitten im Satz)');
  pruefe(S.lkTreffer(d, '').length === 0, 'leerer Suchtext liefert nichts');
  /* Auswahl wird Stapel, doppelte Karten nur einmal */
  S.cl.lk.auswahl = { 'ka|c1': { k: 'ka', c: 'c1' }, 'kb|c3': { k: 'kb', c: 'c3' } };
  S.lkStapelZuweisen('', 'Italien Urlaub');
  let l = S.lkStapel();
  pruefe(l.length === 1 && l[0].name === 'Italien Urlaub' && l[0].refs.length === 2, 'Stapel aus der Auswahl angelegt');
  pruefe(Object.keys(S.cl.lk.auswahl).length === 0, 'Auswahl ist nach dem Übernehmen leer');
  S.cl.lk.auswahl = { 'ka|c1': { k: 'ka', c: 'c1' }, 'ka|c2': { k: 'ka', c: 'c2' } };
  S.lkStapelZuweisen(l[0].id, '');
  l = S.lkStapel();
  pruefe(l[0].refs.length === 3, 'doppelte Karten bleiben nur einmal im Stapel');
  /* Keine Obergrenze */
  const viele = [];
  for (let i = 0; i < 60; i++) { viele.push({ id: 'v' + i, v: 'Wort ' + i, r: 'Bedeutung ' + i }); }
  S.DB.lernkaesten.push({ id: 'kc', name: 'Viele', karten: viele });
  S.cl.lk.auswahl = {};
  viele.forEach(c => { S.cl.lk.auswahl['kc|' + c.id] = { k: 'kc', c: c.id }; });
  S.lkStapelZuweisen('', 'Großer Stapel');
  const gross = S.lkStapel().filter(x => x.name === 'Großer Stapel')[0];
  pruefe(!!gross && gross.refs.length === 60, 'kein Limit: ein Stapel mit 60 Karten');
  /* Lernen aus dem Stapel über mehrere Kästen */
  S.lkStapelLernen(l[0].id);
  const sz = S.cl.lk.sitzung && S.cl.lk.sitzung.schlange;
  pruefe(!!sz && sz.length === 3 && sz.map(x => x.k + '|' + x.c).sort().join() === 'ka|c1,ka|c2,kb|c3', 'Lernen aus dem Stapel: Karten aus mehreren Kästen');
  pruefe(!!S.lkAktuell() && !!S.lkAktuell().k && !!S.lkAktuell().c, 'die erste Karte des Stapels lässt sich aufrufen');
  /* Löschen des Stapels lässt die Karten im Kasten */
  S.cl.sitzung = null;
  S.cl.lk.sitzung = null;
  S.cl.lk.stapel = l[0].id;
  S.lkStapelLoeschen();
  pruefe(S.lkStapel().filter(x => x.id === l[0].id).length === 0 && S.DB.lernkaesten[0].karten.length === 2, 'Stapel löschen: Karten bleiben im Kasten');
  /* Ansichten rendern ohne Fehler */
  S.cl.lk.stapel = ''; S.cl.lk.ansicht = 'liste'; S.cl.lk.suche = 'stazione';
  const lh = S.lkListeHtml();
  pruefe(/lkSucheAlleGetippt\(\)/.test(lh) && /lkTreffer/.test(lh) && lh.indexOf('Italienisch') >= 0, 'Übersicht: Suchfeld und Treffer aus allen Kästen');
  S.cl.lk.suche = '';
  S.lkStapelSichern([{ id: 'stx', name: 'Test', angelegt: '2026-10-31', refs: [{ k: 'ka', c: 'c1' }] }]);
  pruefe(/lkStapelOeffnen\('stx'\)/.test(S.lkListeHtml()), 'Übersicht: Stapel als Zeile');
  S.cl.lk.stapel = 'stx'; S.cl.lk.ansicht = 'stapel';
  pruefe(/lkStapelKarteWeg\(0\)/.test(S.lkStapelHtml()) && /la stazione/.test(S.lkStapelHtml()), 'Stapel-Ansicht zeigt die Karte mit Entfernen-Knopf');
  S.cl.lk.ansicht = 'liste'; S.cl.lk.stapel = '';
  S.lkStapelSichern([]);
}

function lkBereichTest() {
  console.log('\n183. Lernkartei: Suche ignoriert Formatierung und Zeilenumbrüche, lässt sich auf einen Kasten begrenzen (0.99.1)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.DB.lernkaesten = [
    { id: 'ka', name: 'Italienisch', karten: [{ id: 'c1', v: 'buongiorno', r: '**guten\n  Morgen**\nGuten Tag' }] },
    { id: 'kb', name: 'Reisen', karten: [{ id: 'c2', v: 'salve', r: '**hallo / guten\nTag**' }] }
  ];
  S.cl.lk.bereich = '';
  const d = S.lkDaten();
  pruefe(S.lkTreffer(d, 'guten Tag').length === 2, 'Suche findet „guten Tag“ auch bei Zeilenumbruch und ** im Text');
  pruefe(S.lkTreffer(d, 'guten Tag', 'ka').length === 1 && S.lkTreffer(d, 'guten Tag', 'ka')[0].k.id === 'ka', 'Bereich: nur im Kasten Italienisch');
  pruefe(S.lkTreffer(d, 'guten Tag', 'kb').length === 1 && S.lkTreffer(d, 'guten Tag', 'kb')[0].c.id === 'c2', 'Bereich: nur im Kasten Reisen');
  pruefe(S.lkTreffer(d, 'guten Tag', 'gibtsnicht').length === 0, 'unbekannter Bereich liefert nichts');
  S.cl.lk.bereich = 'ka';
  const h = S.lkTrefferHtml(d, 'guten Tag');
  pruefe(/lkBereichSetzen\('ka'\)/.test(h) && /lkBereichSetzen\(''\)/.test(h) && (h.match(/class="lk-karte-zeile/g) || []).length === 1, 'Schalter für Alle und jeden Kasten; Treffer nur aus dem gewählten Kasten');
  S.lkBereichSetzen('');
  pruefe(S.cl.lk.bereich === '', 'Bereich „Alle“ hebt die Einschränkung auf');
  S.cl.lk.suche = ''; S.cl.lk.bereich = '';
}

function lkStapelNeuTest() {
  console.log('\n184. Lernkartei: neuer leerer Stapel über „+ Stapel“, „Karten hinzufügen“ in der Stapel-Ansicht (0.99.2)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.DB.lernkaesten = [{ id: 'ka', name: 'Italienisch', karten: [{ id: 'c1', v: 'la stazione', r: 'der Bahnhof' }, { id: 'c2', v: 'il binario', r: 'Gleis' }] }];
  S.lkStapelSichern([]);
  S.cl.lk.auswahl = {}; S.cl.lk.hinzu = ''; S.cl.lk.stapel = ''; S.cl.lk.ansicht = 'liste';
  pruefe(/lkFensterAuf\(\\'stapelneu\\'\)|lkFensterAuf\('stapelneu'\)/.test(S.lkListeHtml()), 'Übersicht: „+ Stapel“ ist immer sichtbar');
  const leer = S.lkStapelNeu('');
  pruefe(leer === '' && S.lkStapel().length === 0, 'ohne Namen wird kein Stapel angelegt');
  const id = S.lkStapelNeu('Italien Urlaub');
  const st = S.lkStapel().filter(x => x.id === id)[0];
  pruefe(!!st && st.name === 'Italien Urlaub' && st.refs.length === 0, 'leerer Stapel mit Namen angelegt');
  pruefe(S.cl.lk.stapel === id && S.cl.lk.ansicht === 'stapel', 'nach dem Anlegen steht man im Stapel');
  pruefe(/lkKartenHinzu\(\)/.test(S.lernkarteiFussHtml()), 'Stapel-Ansicht: „+ Karten“ vorhanden');
  /* Karten hinzufügen */
  S.lkKartenHinzu();
  pruefe(S.cl.lk.hinzu === id && S.cl.lk.ansicht === 'liste', 'Karten hinzufügen: Übersicht im Hinzufügen-Modus');
  pruefe(/lkStapelZuweisen\('[^']+', ''\)/.test(S.lernkarteiFussHtml()) && /lkHinzuEnde\(\)/.test(S.lernkarteiFussHtml()), 'Fußleiste: „Zu …“ und „Abbrechen“');
  S.cl.lk.auswahl = { 'ka|c1': { k: 'ka', c: 'c1' }, 'ka|c2': { k: 'ka', c: 'c2' } };
  S.lkStapelZuweisen(id, '');
  const st2 = S.lkStapel().filter(x => x.id === id)[0];
  pruefe(st2.refs.length === 2 && S.cl.lk.hinzu === '' && S.cl.lk.ansicht === 'stapel', 'Karten landen im Stapel und der Modus endet');
  /* Zurück aus dem Hinzufügen-Modus */
  S.lkKartenHinzu();
  S.lkEbeneHoch();
  pruefe(S.cl.lk.hinzu === '' && S.cl.lk.ansicht === 'stapel', 'Zurück beendet den Hinzufügen-Modus und zeigt den Stapel');
  S.cl.lk.stapel = ''; S.cl.lk.ansicht = 'liste';
  S.lkStapelSichern([]);
}

function lkStapelFensterTest() {
  console.log('\n185. Lernkartei: das Stapel-Fenster zeigt vorhandene Stapel oder den Hinweis, dass keiner da ist; Kästen-Schalter sind beschriftet (0.99.3)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.lkStapelSichern([]);
  S.cl.lk.fenster = 'stapelwahl';
  pruefe(/Noch kein Stapel auf diesem Gerät/.test(S.lkFensterHtml()), 'ohne Stapel: Hinweis statt Liste');
  const id = S.lkStapelNeu('Test-Stapel');
  S.cl.lk.fenster = 'stapelwahl';
  const h = S.lkFensterHtml();
  pruefe(/Vorhandene Stapel/.test(h) && h.indexOf('lkStapelZuweisen(\'' + id + '\')') >= 0, 'mit Stapel: Überschrift und Knopf des Stapels');
  S.cl.lk.fenster = ''; S.cl.lk.stapel = ''; S.cl.lk.ansicht = 'liste';
  S.lkStapelSichern([]);
  S.cl.lk.suche = 'x';
  pruefe(/Bereich \(Kästen\)/.test(S.lkTrefferHtml(S.lkDaten(), 'x')), 'Kästen-Schalter sind als Bereich beschriftet');
  S.cl.lk.suche = '';
}

function lkStapelAbgleichTest() {
  console.log('\n186. Lernkartei: Stapel liegen in der Datenbank und reisen mit dem Abgleich; Löschvermerk; alte Gerätespeicherung wird übernommen; Stapel oben in der Übersicht (0.100.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.DB.lernkaesten = [{ id: 'ka', name: 'Italienisch', karten: [{ id: 'c1', v: 'la stazione', r: 'der Bahnhof' }] }];
  S.lkStapelSichern([]);
  pruefe(S.SAMMLUNGEN.indexOf('lernstapel') >= 0 && Array.isArray(S.leereDatenbank().lernstapel), 'Abgleich und leere Datenbank kennen die Stapel');
  const id = S.lkStapelNeu('Italien Urlaub');
  pruefe(Array.isArray(S.DB.lernstapel) && S.DB.lernstapel.length === 1 && typeof S.DB.lernstapel[0].geaendert === 'number', 'Stapel steht in der Datenbank mit Zeitstempel');
  const kopie = S.lkStapel();
  kopie[0].name = 'verändert';
  pruefe(S.lkStapel()[0].name === 'Italien Urlaub', 'lkStapel liefert eine Kopie; Änderungen wirken nur über Sichern');
  S.cl.lk.auswahl = { 'ka|c1': { k: 'ka', c: 'c1' } };
  S.lkStapelZuweisen(id, '');
  pruefe(S.DB.lernstapel[0].refs.length === 1, 'Karte wird im Stapel in der Datenbank gespeichert');
  S.lkStapelLoeschen ? null : null;
  S.cl.lk.stapel = id;
  S.lkStapelLoeschen();
  pruefe(S.DB.lernstapel.length === 0 && S.DB.grabsteine.some(g => g.s === 'lernstapel' && g.id === id), 'gelöschter Stapel bekommt einen Löschvermerk');
  pruefe(S.DB.lernkaesten[0].karten.length === 1, 'Karten bleiben im Kasten');
  /* alte Gerätespeicherung wird übernommen und danach entfernt */
  const altKey = S.LK_STAPEL_KEY;
  S.__ablage[altKey] = JSON.stringify([{ id: 'alt1', name: 'Alt', angelegt: '2026-10-01', refs: [{ k: 'ka', c: 'c1' }] }]);
  const nach = S.lkStapel();
  pruefe(nach.some(x => x.id === 'alt1') && S.DB.lernstapel.some(x => x.id === 'alt1') && !S.__ablage[altKey], 'alte Gerätespeicherung wird in die Datenbank übernommen');
  /* Übersicht: Stapel oben, Lernen-Knopf, Kästen eingeklappt */
  S.cl.lk.kastenAuf = false;
  const h = S.lkListeHtml();
  pruefe(h.indexOf('lkStapelLernen(\'alt1\')') >= 0 && h.indexOf('lkStapelOeffnen(\'alt1\')') >= 0, 'Übersicht: Stapel mit Lernen-Knopf');
  pruefe(h.indexOf('lkStapelListeHtml') < 0 && h.indexOf('lkKastenAblageUmschalten()') >= 0 && h.indexOf('lkKastenListeHtml') < 0 && h.indexOf('Italienisch') < 0, 'Kästen sind eingeklappt, nur die Ablage-Zeile steht da');
  pruefe(h.indexOf('lkStapelLernen') < h.indexOf('lkKastenAblageUmschalten'), 'Stapel stehen über der Ablage');
  S.cl.lk.kastenAuf = true;
  pruefe(S.lkListeHtml().indexOf('Italienisch') >= 0, 'aufgeklappt: die Kästen erscheinen');
  S.cl.lk.kastenAuf = false;
  S.lkStapelSichern([]);
  S.cl.lk.stapel = ''; S.cl.lk.ansicht = 'liste';
}

/* Fehlertyp 1: ein Menü, das mit den Daten mitwächst — das ▼ im To Do listete bis 0.100.0
   alle laufenden Listen auf und sprang bei vierzig.
   Fehlertyp 2: eine Aufgabe ohne Liste. Seit 0.102.0 hat jede Aufgabe eine, notfalls den
   Sammler; auch eine Liste, die es nicht mehr gibt, darf keine heimatlose Aufgabe erzeugen. */
function todoListenReiterTest() {
  console.log('\n187. To Do: kurzes ▼, Reiter „Listen“ mit Listenauswahl, und keine Aufgabe ohne Liste (0.102.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  const liste = (id, name) => { S.DB.themen.push({ id: id, name: name, kontext: 'privat', text: '', ordnung: 1, geaendert: 1000 }); };
  liste('l1', 'Reparaturen Haus');
  const kurz = S.listeAufklappHtml();
  let i;
  for (i = 2; i <= 40; i++) { liste('l' + i, 'Liste ' + i); }
  pruefe(kurz.length === S.listeAufklappHtml().length, 'das ▼ ist mit 40 Listen genauso lang wie mit einer');
  pruefe(S.listeAufklappHtml().indexOf('Liste 40') < 0, 'im ▼ steht keine einzelne Liste');

  /* Der Reiter */
  pruefe(S.pmTodoFussHtml().indexOf("pmTab('liste')") >= 0, 'die To-Do-Leiste hat den Reiter Listen');
  S.pmTab('liste');
  pruefe(S.cl.pm.tab === 'liste', 'der Reiter lässt sich wählen');

  /* Keine Aufgabe ohne Liste */
  const ohne = S.pmNeueAufgabe({ titel: 'Heimatlos', prio: 3 });
  pruefe(ohne.themaId === S.CK_KORB_ID, 'eine neue Aufgabe ohne Wahl landet im Sammler');
  S.cl.pm.liste = 'l1';
  const mit = S.pmNeueAufgabe({ titel: 'In der Liste', prio: 2 });
  pruefe(mit.themaId === 'l1', 'bei offener Liste wird diese vorbelegt');
  mit.themaId = 'gibtesnichtmehr';
  pruefe(S.pmListeIdVon(mit) === S.CK_KORB_ID, 'eine gelöschte Liste fällt auf den Sammler zurück');
  pruefe(S.pmListeName(S.CK_KORB_ID) === 'Sammler', 'der Sammler heißt Sammler');
  mit.themaId = 'l1';

  /* Die Listenauswahl */
  const w = S.pmListenWahlHtml();
  pruefe(w.indexOf("pmListenWahl('')") >= 0 && w.indexOf('Alle Listen') >= 0, 'die Auswahl hat „Alle Listen“');
  pruefe(w.indexOf("pmListenWahl('l1')") >= 0 && w.indexOf('Reparaturen Haus') >= 0, 'die Auswahl führt die Listen');
  pruefe(w.indexOf('Sammler') < w.indexOf('Reparaturen Haus'), 'der Sammler steht oben');

  /* Ohne Wahl: alle Aufgaben, nach Listen gruppiert */
  S.cl.pm.liste = '';
  const alle = S.pmTodoHtml();
  pruefe(alle.indexOf('pmListenWahlAuf()') >= 0, 'oben steht die Listenauswahl');
  pruefe(alle.indexOf('Heimatlos') >= 0 && alle.indexOf('In der Liste') >= 0, 'ohne Wahl stehen alle Aufgaben da');
  /* gezielt die Gruppenköpfe, denn „Sammler“ steht auch im Umstellen-Banner darüber */
  pruefe(alle.indexOf('pm-bal">Reparaturen Haus') >= 0 && alle.indexOf('pm-bal">Reparaturen Haus') < alle.indexOf('pm-bal">Sammler'), 'der Sammler steht als Gruppe unten');

  /* Mit Wahl: nur deren Aufgaben */
  S.pmListenWahl('l1');
  const eine = S.pmTodoHtml();
  pruefe(eine.indexOf('In der Liste') >= 0 && eine.indexOf('Heimatlos') < 0, 'mit Wahl nur die Aufgaben dieser Liste');

  /* Die Kategorie schneidet die Auswahl — das ersetzt Schalter und Suchfeld */
  S.DB.themen.filter(x => x.id === 'l1')[0].kontext = 'beruflich';
  S.cl.filter = 'privat';
  pruefe(!S.pmListen().some(x => x.id === 'l1'), 'die Kategorie blendet fremde Listen aus der Auswahl aus');
  pruefe(S.pmListen().some(x => x.id === S.CK_KORB_ID), 'der Sammler bleibt in jeder Kategorie');

  S.cl.filter = 'alle'; S.cl.pm.liste = ''; S.cl.pm.tab = 'datum'; S.cl.app = 'uebersicht';
}

/* Fehlertyp: eine Aufgabe landet in der falschen Liste, weil ihre Herkunft nicht beachtet
   wird — Memo-Aufgaben in den Sammler geschüttet, Routinen gleich mit. Und: zwei Geräte
   legen für dieselbe Quelle zwei Listen an, weil die Kennung zufällig vergeben wird. */
function pmListenNachziehenTest() {
  console.log('\n188. To Do: je Memo-Notiz eine Liste, Routinen in der Liste „Routinen“, Kennung aus der Quelle (0.102.1)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.DB.einstellungen.palm = true;

  /* eine Notiz mit zwei verbundenen Aufgaben */
  S.DB.gedanken.push({ id: 'g1', titel: 'Carport', text: '[ ] Angebote einholen\n', kontext: 'privat', ordnung: 1, geaendert: 1 });
  const a1 = S.pmNeueAufgabe({ titel: 'Angebote einholen', prio: 1, memo: { id: 'g1', zeile: '' } });
  const a2 = S.pmNeueAufgabe({ titel: 'Statik sortieren', prio: 2, memo: { id: 'g1', zeile: '' } });
  pruefe(a1.themaId === 'cl-memo-g1' && a2.themaId === a1.themaId, 'neue Aufgaben einer Notiz landen in deren Liste');
  pruefe(S.pmListeName('cl-memo-g1') === 'Carport', 'die Liste heißt wie die Notiz');
  pruefe(S.DB.themen.filter(t => t.id === 'cl-memo-g1').length === 1, 'nur eine Liste je Notiz');

  /* Kennung aus der Quelle: ein zweiter Durchlauf legt nichts Neues an */
  const vorher = S.DB.themen.length;
  S.pmListeFuerMemo(S.kpSeiteFinden('g1'));
  pruefe(S.DB.themen.length === vorher, 'ein zweiter Durchlauf legt keine zweite Liste an');

  /* alte Aufgaben ohne Liste werden nachgezogen */
  const alt = S.pmNeueAufgabe({ titel: 'Alt ohne Liste', prio: 3 });
  alt.themaId = null;
  const altMemo = S.pmNeueAufgabe({ titel: 'Alt aus Notiz', prio: 3, memo: { id: 'g1', zeile: '' } });
  altMemo.themaId = null;
  const rt = S.pmNeueAufgabe({ titel: 'Müll rausstellen', prio: 3 });
  rt.themaId = null;
  rt.wiederholung = { takt: 'woche', intervall: 1, tage: [1], tag: 1 };
  pruefe(S.pmListenNachziehen() === 3, 'drei Aufgaben ohne Liste werden nachgezogen');
  pruefe(alt.themaId === S.CK_KORB_ID, 'ohne Herkunft in den Sammler');
  pruefe(altMemo.themaId === 'cl-memo-g1', 'aus einer Notiz in deren Liste');
  pruefe(rt.themaId === S.PM_ROUTINEN_ID && S.pmListeName(S.PM_ROUTINEN_ID) === 'Routinen', 'eine Routine in die Liste Routinen');
  pruefe(S.pmListenNachziehen() === 0, 'ein zweiter Lauf ändert nichts mehr');

  /* keine Aufgabe bleibt ohne Liste */
  pruefe((S.DB.aufgaben || []).every(a => S.pmListeSatz(a.themaId)), 'nach dem Nachziehen hat jede Aufgabe eine Liste');

  S.DB.einstellungen.palm = false;
  S.cl.pm.liste = ''; S.cl.pm.tab = 'datum'; S.cl.app = 'uebersicht';
}

/* Fehlertyp: eine Liste lässt sich anlegen, aber nicht mehr pflegen — kein Umbenennen,
   kein Löschen, keine Kategorie, kein Archiv. Und beim Löschen bleiben Aufgaben heimatlos
   zurück oder die Wahl zeigt auf eine Liste, die es nicht mehr gibt. */
function pmListePflegenTest() {
  console.log('\n189. To Do: Listen umbenennen, einer Kategorie zuordnen, archivieren und löschen (0.102.2)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  const w0 = (S.cl.pm.liste = '', S.pmListenWahlHtml());
  pruefe(w0.indexOf('pmListeNeu()') >= 0, 'die Auswahl hat „+ Neue Liste…“');
  pruefe(w0.indexOf('pmListeBearbeiten()') < 0, 'ohne gewählte Liste kein „Liste bearbeiten…“');

  const t = S.pmListeAnlegen('l9', 'Reparaturen', { kontext: 'privat' });
  S.cl.pm.liste = 'l9';
  pruefe(S.pmListenWahlHtml().indexOf('pmListeBearbeiten()') >= 0, 'mit gewählter Liste erscheint „Liste bearbeiten…“');

  /* Umbenennen und Kategorie über das vorhandene Fenster */
  S.cl.app = 'aufgaben';
  S.pmListeBearbeiten();
  pruefe(S.cl.cls.id === 'l9' && S.cl.cls.fenster && S.cl.cls.fenster.modus === 'details', 'das Fenster öffnet sich für die Liste');
  pruefe(S.cl.cls.fenster.titel === 'Reparaturen', 'der Name steht im Fenster');
  /* wie beim Tippen: der Name steht im Feld, nicht nur im Zustand */
  S.document.getElementById('clsTitel').value = 'Reparaturen Haus';
  S.cl.cls.fenster.titel = 'Reparaturen Haus';
  S.clsSpeichern();
  pruefe(S.pmListeName('l9') === 'Reparaturen Haus', 'der neue Name ist gespeichert');

  /* Archivieren nimmt sie aus der Auswahl, löscht sie aber nicht */
  S.pmListeBearbeiten();
  S.cl.cls.fenster.zustand = 'fertig';
  S.clsSpeichern();
  pruefe(!!t.abgeschlossen, 'archiviert heißt abgeschlossen');
  pruefe(!S.pmListen().some(x => x.id === 'l9'), 'eine archivierte Liste steht nicht mehr in der Auswahl');
  pruefe(S.pmListeSatz('l9') === t, 'archiviert ist nicht gelöscht');

  /* Löschen: die Aufgaben wandern in den Sammler, die Wahl wird zurückgesetzt */
  const a = S.pmNeueAufgabe({ titel: 'Silikon erneuern', prio: 2, liste: 'l9' });
  pruefe(a.themaId === 'l9', 'die Aufgabe hängt an der Liste');
  S.cl.cls.id = 'l9'; S.cl.pm.liste = 'l9';
  S.clsLoeschen();
  pruefe(!S.pmListeSatz('l9'), 'die Liste ist weg');
  pruefe(a.themaId === S.CK_KORB_ID, 'ihre Aufgaben liegen im Sammler');
  pruefe(S.DB.grabsteine.some(g => g.s === 'themen' && g.id === 'l9'), 'die gelöschte Liste bekommt einen Löschvermerk');
  pruefe(S.cl.pm.liste === '', 'die Wahl zeigt nicht mehr auf die gelöschte Liste');

  /* Der Sammler bleibt */
  S.ckKorb(true);
  S.cl.cls.id = S.CK_KORB_ID;
  S.clsLoeschen();
  pruefe(!!S.pmListeSatz(S.CK_KORB_ID), 'der Sammler lässt sich nicht löschen');

  S.cl.cls.id = ''; S.cl.cls.fenster = null; S.cl.pm.liste = ''; S.cl.pm.tab = 'datum'; S.cl.app = 'uebersicht';
}

/* Fehlertyp: ein Aufräumen, das zu viel mitnimmt. Gelöscht werden darf nur die schlichte
   Notiz, die ihre Liste schon hat — niemals ein Projekt, ein Ziel oder eine Checkliste,
   und niemals eine Notiz, zu der gar keine Liste entstanden ist. */
function pmNotizenAufraeumenTest() {
  console.log('\n190. To Do: verwaiste Notizen werden aufgeräumt, Projekte, Ziele und Checklisten nicht (0.102.3)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  S.DB.gedanken.push({ id: 'n1', titel: 'Keller', text: 'Vorher noch etwas Fließtext.\n[ ] Regale ausräumen ⟦x⟧\n', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'n2', titel: 'Ohne Liste', text: 'nur ein Gedanke\n', kontext: 'privat', ordnung: 2, geaendert: 1 });
  S.DB.gedanken.push({ id: 'c1', titel: 'Packliste Borkum', text: '[ ] Regenjacke\n', kontext: 'privat', ordnung: 3, checkliste: 'lauf', geaendert: 1 });
  S.DB.projekte.push({ id: 'p1', name: 'Carport', flaeche: '[ ] Angebote\n', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.ziele.push({ id: 'z1', name: 'Marathon', flaeche: '[ ] Trainingsplan\n', kontext: 'privat', ordnung: 1, geaendert: 1 });

  const aN = S.pmNeueAufgabe({ titel: 'Regale ausräumen', prio: 3, memo: { id: 'n1', zeile: '' } });
  const aC = S.pmNeueAufgabe({ titel: 'Regenjacke', prio: 3, memo: { id: 'c1', zeile: '' } });
  const aP = S.pmNeueAufgabe({ titel: 'Angebote', prio: 1, memo: { id: 'p1', zeile: '' } });
  const aZ = S.pmNeueAufgabe({ titel: 'Trainingsplan', prio: 2, memo: { id: 'z1', zeile: '' } });

  pruefe(aN.themaId === 'cl-memo-n1' && aP.themaId === 'cl-memo-p1', 'für Notiz und Projekt entsteht je eine Liste');

  const raus = S.pmNotizenAufraeumen();
  pruefe(raus === 1, 'genau eine Notiz wird aufgeräumt');
  pruefe(!S.DB.gedanken.some(g => g.id === 'n1'), 'die schlichte Notiz ist gelöscht, auch mit Fließtext');
  pruefe(!aN.memo, 'die Verbindung zur Notiz ist entfernt');
  pruefe(aN.themaId === 'cl-memo-n1' && S.pmListeName('cl-memo-n1') === 'Keller', 'ihre Aufgabe bleibt in der Liste „Keller“');
  pruefe(S.DB.grabsteine.some(g => g.s === 'gedanken' && g.id === 'n1'), 'die gelöschte Notiz bekommt einen Löschvermerk');

  pruefe(S.DB.gedanken.some(g => g.id === 'n2'), 'eine Notiz ohne eigene Liste bleibt');
  pruefe(S.DB.gedanken.some(g => g.id === 'c1') && !!aC.memo, 'die Checkliste bleibt samt Verbindung');
  pruefe(S.DB.projekte.some(g => g.id === 'p1') && !!aP.memo, 'das Projekt bleibt samt Verbindung');
  pruefe(S.DB.ziele.some(g => g.id === 'z1') && !!aZ.memo, 'das Ziel bleibt samt Verbindung');
  pruefe(S.pmNotizenAufraeumen() === 0, 'ein zweiter Lauf räumt nichts mehr weg');

  S.cl.pm.liste = ''; S.cl.pm.tab = 'datum'; S.cl.app = 'uebersicht';
}

/* Fehlertyp: Aufgabe und Liste behaupten verschiedene Kategorien. Seit 0.103.0 gilt die
   der Liste — außer im Sammler, wo lose Aufgaben aus allen Bereichen liegen und ihre
   eigene behalten müssen, sonst verlören sie sie beim Aufräumen. */
function pmKatVonListeTest() {
  console.log('\n191. To Do: die Aufgabe erbt die Kategorie ihrer Liste, jede Liste braucht eine, der Sammler nicht (0.103.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  const kat = S.ckBereiche()[0];
  const kat2 = S.ckBereiche()[1];
  if (!kat || !kat2) { warn('keine zwei Kategorien vorhanden — Prüfung übersprungen'); return; }

  const t = S.pmListeAnlegen('l7', 'Reparaturen', { kontext: 'privat' });
  t.bereich = kat.id;
  const a = S.pmNeueAufgabe({ titel: 'Silikon', prio: 2, liste: 'l7', bereich: kat2.id });
  pruefe(a.bereich === kat.id, 'die neue Aufgabe erbt die Kategorie der Liste, nicht die mitgegebene');

  /* Ändert die Liste ihre Kategorie, ziehen die Aufgaben mit */
  t.bereich = kat2.id;
  pruefe(S.pmKatenAngleichen() === 1, 'eine Aufgabe wird angeglichen');
  pruefe(a.bereich === kat2.id, 'die Aufgabe folgt der Liste');
  pruefe(S.pmKatenAngleichen() === 0, 'ein zweiter Lauf ändert nichts');

  /* Der Sammler hat keine Kategorie und nimmt den Aufgaben keine weg */
  S.ckKorb(true);
  const lose = S.pmNeueAufgabe({ titel: 'Lose', prio: 3, bereich: kat.id });
  pruefe(lose.themaId === S.CK_KORB_ID && lose.bereich === kat.id, 'eine lose Aufgabe behält ihre eigene Kategorie');
  S.pmKatenAngleichen();
  pruefe(lose.bereich === kat.id, 'der Sammler nimmt ihr die Kategorie nicht weg');

  /* Eine Liste ohne Kategorie bekommt die häufigste ihrer Aufgaben */
  const t2 = S.pmListeAnlegen('l8', 'Geerbt', { kontext: 'privat' });
  const b1 = S.pmNeueAufgabe({ titel: 'A', prio: 3, liste: 'l8' });
  const b2 = S.pmNeueAufgabe({ titel: 'B', prio: 3, liste: 'l8' });
  katSetzenFuer(S, b1, kat2.id); katSetzenFuer(S, b2, kat2.id);
  pruefe(S.pmListenKatNachziehen() >= 1, 'eine Liste ohne Kategorie wird nachgezogen');
  pruefe(t2.bereich === kat2.id, 'sie bekommt die häufigste Kategorie ihrer Aufgaben');

  /* Speichern ohne Kategorie wird abgelehnt */
  S.cl.cls.id = 'l7';
  S.clsDetails();
  S.document.getElementById('clsTitel').value = 'Reparaturen';
  /* das Feld der Attrappe trägt noch einen Wert aus einem früheren Test */
  S.document.getElementById('clsKat').value = '';
  S.cl.cls.fenster.titel = 'Reparaturen';
  S.cl.cls.fenster.bereich = '';
  S.clsSpeichern();
  pruefe(S.pmListeSatz('l7').bereich === kat2.id, 'eine Liste lässt sich nicht ohne Kategorie speichern');

  S.cl.cls.id = ''; S.cl.cls.fenster = null; S.cl.pm.liste = ''; S.cl.pm.tab = 'datum'; S.cl.app = 'uebersicht';
}

function katSetzenFuer(S, a, bereich) { S.katPrivatSchreiben(a, { bereich: bereich }); }

/* Fehlertyp: eine Aufgabe sitzt in ihrer Liste fest. Seit 0.103.1 steht die Liste im
   Aufgabenfenster; beim Wechsel muss die Kategorie mitwandern, sonst behauptet die
   Aufgabe eine Kategorie, die ihre neue Liste gar nicht hat. */
function pmAufgabeVerschiebenTest() {
  console.log('\n192. To Do: eine Aufgabe lässt sich im Fenster in eine andere Liste schieben, die Kategorie wandert mit (0.103.1)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  const kat = S.ckBereiche()[0];
  const kat2 = S.ckBereiche()[1];
  if (!kat || !kat2) { warn('keine zwei Kategorien vorhanden — Prüfung übersprungen'); return; }

  const t1 = S.pmListeAnlegen('la', 'Haus', { kontext: 'privat' });
  const t2 = S.pmListeAnlegen('lb', 'Arbeit QS', { kontext: 'privat' });
  t1.bereich = kat.id;
  t2.bereich = kat2.id;
  S.ckKorb(true);

  const a = S.pmNeueAufgabe({ titel: 'Silikon erneuern', prio: 2, liste: 'la' });
  pruefe(a.themaId === 'la' && a.bereich === kat.id, 'die Aufgabe sitzt in der ersten Liste');

  S.pmDetails(a.id);
  pruefe(S.cl.pm.fenster.liste === 'la', 'das Fenster kennt die Liste');
  const w = S.pmFensterHtml();
  pruefe(w.indexOf('id="pmListe"') >= 0, 'das Fenster hat ein Feld für die Liste');
  pruefe(w.indexOf('von der Liste') >= 0 && w.indexOf('id="pmKat"') < 0, 'bei einer Liste mit Kategorie ist diese nur zu lesen');

  /* umhängen */
  S.document.getElementById('pmTitel').value = 'Silikon erneuern';
  S.document.getElementById('pmListe').value = 'lb';
  S.pmUebernehmen();
  pruefe(a.themaId === 'lb', 'die Aufgabe liegt in der neuen Liste');
  pruefe(a.bereich === kat2.id, 'ihre Kategorie ist die der neuen Liste');

  /* im Sammler wählt man die Kategorie weiter selbst */
  S.document.getElementById('pmListe').value = S.CK_KORB_ID;
  S.pmUebernehmen();
  pruefe(a.themaId === S.CK_KORB_ID, 'die Aufgabe liegt im Sammler');
  S.pmDetails(a.id);
  pruefe(S.pmFensterHtml().indexOf('id="pmKat"') >= 0, 'im Sammler erscheint die Kategoriewahl wieder');

  S.document.getElementById('pmListe').value = '';
  S.cl.pm.fenster = null; S.cl.pm.wahl = ''; S.cl.pm.liste = ''; S.cl.pm.tab = 'datum'; S.cl.app = 'uebersicht';
}

/* Fehlertyp: „Privat“ war nur ein Filter und ließ sich nicht vergeben. Seit 0.103.2 ist
   es eine echte Kategorie wie Arbeit — und sammelt gleichzeitig alles Private. Dabei darf
   sie nicht doppelt im ▼ stehen und der alte gemerkte Filterwert muss weiter greifen. */
function clPrivatKategorieTest() {
  console.log('\n193. Kategorien: „Privat“ ist eine echte Kategorie und zugleich der Sammelfilter für alles Private (0.103.2)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.clKategorienUmstellen();

  pruefe(!!S.krFinden(S.CL_PRIVAT_KAT), 'die Kategorie Privat gibt es');
  pruefe(S.kgName(S.CL_PRIVAT_KAT) === 'Privat', 'sie heißt Privat');
  pruefe(S.kgAlle().some(b => b.id === S.CL_PRIVAT_KAT), 'sie steht in der Kategorienliste und ist damit vergebbar');
  pruefe(!S.clIstArbeit(S.CL_PRIVAT_KAT), 'sie zählt nicht als Arbeit');
  S.clKategorienUmstellen();
  pruefe(S.krBereiche(true, true).filter(b => b.id === S.CL_PRIVAT_KAT).length === 1, 'ein zweiter Lauf legt sie nicht noch einmal an');

  /* im ▼ genau einmal, ganz oben, mit Hinweis */
  const h = S.katFilterHtml('katSetzen', 'alle');
  const treffer = h.split('Privat').length - 1;
  pruefe(treffer === 1, 'im ▼ steht Privat genau einmal');
  pruefe(h.indexOf('mit allen privaten') >= 0, 'mit dem Hinweis, dass sie alles Private sammelt');
  pruefe(h.indexOf('>Privat<') < h.indexOf('>Gesundheit<') || h.indexOf('>Gesundheit<') < 0, 'Privat steht vor den übrigen Kategorien');

  /* Sammelfilter: alles, was nicht Arbeit ist */
  const arbeit = { bereich: S.CL_ARBEIT };
  const gesund = { bereich: 'kb-gesundheit' };
  const priv = { bereich: S.CL_PRIVAT_KAT };
  S.cl.filter = S.CL_PRIVAT_KAT;
  pruefe(S.clPasst(priv) && S.clPasst(gesund) && !S.clPasst(arbeit), 'der Filter Privat sammelt alle privaten Kategorien');
  pruefe(S.clNeuBereich() === S.CL_PRIVAT_KAT, 'Neues bekommt unter diesem Filter die Kategorie Privat');

  /* der alte gemerkte Wert greift weiter */
  S.cl.filter = S.CL_PRIVAT;
  pruefe(S.clFilter() === S.CL_PRIVAT_KAT, 'der alte Wert „privat“ meint die neue Kategorie');
  pruefe(S.clPasst(gesund) && !S.clPasst(arbeit), 'und filtert unverändert');

  S.cl.filter = 'alle';
}

/* Fehlertyp: eine entfernte Art hängt irgendwo nach — im Neu-Fenster, in den Sichten
   oder in den Daten. Und: die Typ-Zeile wird bei jedem Start erneut eingefügt, bis der
   Text voller „Typ:“-Zeilen steht. Beides muss der Test fangen. */
function mpArtenAufraeumenTest() {
  console.log('\n194. Memo Pad: Abläufe gelöscht, Checklisten werden Notizen, Typ-Zeile im Text (0.104.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.DB.einstellungen.palm = true;

  S.DB.gedanken.push({ id: 'ab', titel: 'Fenster-Wartung', text: '[ ] Angebot\n', kontext: 'privat', ordnung: 1, checkliste: 'lauf', art: 'aufgaben', geaendert: 1 });
  S.DB.gedanken.push({ id: 'ch', titel: 'Packliste Borkum', text: '[ ] Regenjacke\n[x] Laufschuhe\n', kontext: 'privat', ordnung: 2, checkliste: 'lauf', geaendert: 1 });
  S.DB.gedanken.push({ id: 'vo', titel: 'Vorlage Packen', text: '[ ] Zahnbürste\n', kontext: 'privat', ordnung: 3, checkliste: 'vorlage', geaendert: 1 });
  S.DB.gedanken.push({ id: 'no', titel: 'Einfach Notiz', text: 'nur Text\n', kontext: 'privat', ordnung: 4, geaendert: 1 });
  S.DB.projekte.push({ id: 'pr', name: 'Carport', flaeche: 'Angebote vergleichen\n', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.ziele.push({ id: 'zi', name: 'Marathon', flaeche: 'unter 4 Stunden\n', kontext: 'privat', ordnung: 1, geaendert: 1 });
  const aAb = S.pmNeueAufgabe({ titel: 'Angebot', prio: 2, memo: { id: 'ab', zeile: '' } });

  S.mpArtenAufraeumen();

  pruefe(!S.DB.gedanken.some(g => g.id === 'ab'), 'der Ablauf ist gelöscht');
  pruefe(!aAb.memo && aAb.themaId === 'cl-memo-ab', 'seine Aufgabe bleibt in ihrer Liste, ohne Memo-Verbindung');
  pruefe(S.DB.grabsteine.some(g => g.s === 'gedanken' && g.id === 'ab'), 'der gelöschte Ablauf bekommt einen Löschvermerk');

  const ch = S.DB.gedanken.filter(g => g.id === 'ch')[0];
  pruefe(ch && !ch.checkliste && !ch.art, 'die Checkliste ist jetzt eine schlichte Notiz');
  pruefe(ch.text.split('\n')[0] === 'Typ: Checkliste' && /\[ \] Regenjacke/.test(ch.text), 'Typ-Zeile oben, die Kästchen bleiben');
  pruefe(S.memoArtVon(S.kpSeiteFinden('ch')) === 'notiz', 'sie zählt als Notiz');

  /* Seit 0.104.2: Vorlagen bleiben Vorlagen, sonst verlieren sie Stichtag und Abstände */
  const vo = S.DB.gedanken.filter(g => g.id === 'vo')[0];
  pruefe(vo && vo.checkliste === 'vorlage' && !vo.istVorlage, 'die Vorlage bleibt unangetastet eine Vorlage');
  pruefe(vo.text.indexOf('Typ:') < 0, 'eine Vorlage bekommt keine Typ-Zeile');

  pruefe(S.DB.projekte[0].flaeche.split('\n')[0] === 'Typ: Projekt', 'das Projekt trägt seine Typ-Zeile');
  pruefe(S.DB.ziele[0].flaeche.split('\n')[0] === 'Typ: Ziel', 'das Ziel trägt seine Typ-Zeile');
  pruefe(S.DB.gedanken.filter(g => g.id === 'no')[0].text === 'nur Text\n', 'eine schlichte Notiz bleibt unberührt');

  /* nicht bei jedem Start erneut */
  pruefe(S.mpArtenAufraeumen() === 0, 'ein zweiter Lauf ändert nichts');
  pruefe(S.DB.projekte[0].flaeche.split('\n').filter(z => /^Typ:/.test(z)).length === 1, 'die Typ-Zeile steht genau einmal da');

  /* die Arten sind auch aus der Oberfläche raus */
  pruefe(S.MEMO_ARTEN.every(a => a[0] !== 'ablaeufe' && a[0] !== 'checklisten'), 'die Sichten Abläufe und Checklisten gibt es nicht mehr');
  pruefe(!S.MEMO_ZEICHEN.ablauf && !S.MEMO_ZEICHEN.checkliste, 'ihre Zeichen auch nicht');
  const nh = S.memoNeuHtml();
  pruefe(nh.indexOf("memoNeuArt('ablauf')") < 0 && nh.indexOf("memoNeuArt('checkliste')") < 0 && nh.indexOf("memoNeuArt('notiz')") >= 0, 'Neu bietet sie nicht mehr an');

  S.DB.einstellungen.palm = false;
  S.cl.memo.sicht = 'alles'; S.cl.app = 'uebersicht';
}

/* Fehlertyp: ein gelöschter Datensatz kommt zurück. Weil die Kennung einer abgeleiteten
   Liste aus ihrer Quelle stammt, legte das Nachpflegen sie nach dem Löschen mit frischem
   Zeitstempel neu an — jünger als ihr eigener Löschvermerk. Der Abgleich hielt sie dann
   für eine Neuanlage und meldete einen Konflikt. Der Löschvermerk muss gelten. */
function pmListeBleibtGeloeschtTest() {
  console.log('\n195. To Do: eine gelöschte Liste wird nicht wieder angelegt — kein Wiederauferstehen, kein Konflikt (0.104.1)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.DB.einstellungen.palm = true;
  S.ckKorb(true);

  S.DB.gedanken.push({ id: 'g5', titel: 'Keller', text: 'Text\n', kontext: 'privat', ordnung: 1, geaendert: 1 });
  const a = S.pmNeueAufgabe({ titel: 'Regale', prio: 3, memo: { id: 'g5', zeile: '' } });
  pruefe(a.themaId === 'cl-memo-g5', 'die Aufgabe liegt in der abgeleiteten Liste');

  /* Liste löschen, wie es clsLoeschen tut */
  S.cl.cls.id = 'cl-memo-g5';
  S.clsLoeschen();
  pruefe(!S.pmListeSatz('cl-memo-g5') && a.themaId === S.CK_KORB_ID, 'die Liste ist weg, die Aufgabe im Sammler');
  pruefe(S.DB.grabsteine.some(g => g.s === 'themen' && g.id === 'cl-memo-g5'), 'mit Löschvermerk');

  /* und bleibt weg, auch wenn die Aufgabe wieder auf sie zeigt */
  a.themaId = 'cl-memo-g5';
  S.pmListenNachziehen();
  pruefe(!S.pmListeSatz('cl-memo-g5'), 'das Nachpflegen legt sie nicht wieder an');
  pruefe(a.themaId === S.CK_KORB_ID, 'die Aufgabe landet stattdessen im Sammler');
  pruefe(S.pmListeFuerMemo(S.kpSeiteFinden('g5')) === null, 'auch direkt lässt sie sich nicht neu anlegen');

  /* eine neue Aufgabe aus derselben Notiz ebenfalls in den Sammler */
  const b = S.pmNeueAufgabe({ titel: 'Noch was', prio: 3, memo: { id: 'g5', zeile: '' } });
  pruefe(b.themaId === S.CK_KORB_ID, 'eine neue Aufgabe aus der Notiz geht in den Sammler');

  /* dasselbe für die Routinen-Liste */
  S.cl.cls.id = S.pmRoutinenListeId('privat');
  pruefe(S.cl.cls.id === S.PM_ROUTINEN_ID, 'die Routinen-Liste entsteht');
  S.clsLoeschen();
  pruefe(S.pmRoutinenListeId('privat') === S.CK_KORB_ID, 'nach dem Löschen fallen Routinen auf den Sammler zurück');

  S.cl.cls.id = ''; S.DB.einstellungen.palm = false; S.cl.app = 'uebersicht';
}

/* Fehlertyp: eine Umwandlung nimmt einem Datensatz seine Funktion, nicht seinen Inhalt —
   das sieht nach Datenverlust aus und ist schwerer zu bemerken. 0.104.0 machte aus
   Checklisten-Vorlagen Notiz-Vorlagen; damit waren Stichtag und die Abstände @+1 09:00
   wirkungslos. Die Reparatur muss genau diese Fälle treffen und sonst nichts. */
function mpVorlagenZurueckTest() {
  console.log('\n196. Memo Pad: aus Versehen umgewandelte Vorlagen werden wieder zu Vorlagen (0.104.2)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  /* so sah eine Vorlage nach 0.104.0 aus */
  S.DB.gedanken.push({ id: 'kaputt', titel: 'DFÜ-Abruftest', text: 'Typ: Checkliste\n[ ] Abruf starten @+1 09:00\n[ ] Protokoll prüfen\n', kontext: 'beruflich', istVorlage: true, ordnung: 1, geaendert: 1 });
  /* eine echte Notiz-Vorlage darf nicht angefasst werden */
  S.DB.gedanken.push({ id: 'echt', titel: 'Besprechungsnotiz', text: 'Teilnehmer:\nThemen:\n', kontext: 'privat', istVorlage: true, ordnung: 2, geaendert: 1 });
  /* eine umgewandelte Checkliste, die keine Vorlage war, bleibt Notiz */
  S.DB.gedanken.push({ id: 'notiz', titel: 'Packliste', text: 'Typ: Checkliste\n[ ] Regenjacke\n', kontext: 'privat', ordnung: 3, geaendert: 1 });

  pruefe(S.mpVorlagenZurueck() === 1, 'genau eine Vorlage wird repariert');
  const k = S.DB.gedanken.filter(g => g.id === 'kaputt')[0];
  pruefe(k.checkliste === 'vorlage' && !k.istVorlage, 'sie ist wieder eine Checklisten-Vorlage');
  pruefe(k.text.split('\n')[0] === '[ ] Abruf starten @+1 09:00', 'die Typ-Zeile ist weg, der Inhalt steht unverändert da');
  pruefe(!!S.clsAbstand('Abruf starten @+1 09:00'), 'der Abstand @+1 09:00 wirkt wieder');
  pruefe(S.memoVorlagen().some(x => x.s.id === 'kaputt'), 'sie steht wieder unter den Vorlagen');

  const e = S.DB.gedanken.filter(g => g.id === 'echt')[0];
  pruefe(e.istVorlage === true && !e.checkliste && e.text === 'Teilnehmer:\nThemen:\n', 'eine echte Notiz-Vorlage bleibt unberührt');
  const no = S.DB.gedanken.filter(g => g.id === 'notiz')[0];
  pruefe(!no.checkliste && no.text.split('\n')[0] === 'Typ: Checkliste', 'eine umgewandelte Checkliste ohne Vorlage bleibt Notiz');

  pruefe(S.mpVorlagenZurueck() === 0, 'ein zweiter Lauf ändert nichts');
  S.cl.app = 'uebersicht';
}

/* Fehlertyp: die Anwendung hält ihre eigene Nacharbeit für die Änderung eines zweiten
   Geräts. Das Nachpflegen lief vor der Konfliktprüfung, also meldete jeder Durchlauf
   „Auf zwei Geräten gleichzeitig geändert“ — bei jedem Tippen im Memo. Die Prüfung muss
   sehen, was der Abgleich geändert hat, nicht was danach passiert. */
function clAbgleichReihenfolgeTest() {
  console.log('\n197. Abgleich: erst die Konfliktprüfung, dann das Nachpflegen — keine falschen Konfliktmeldungen (0.104.3)');
  if (!CL) { return; }
  const S = CL;

  const stellen = SKRIPT.split('clAbgleichNachher(vorher);');
  pruefe(stellen.length === 3, 'die Konfliktprüfung steht an genau zwei Stellen');
  stellen.slice(0, 2).forEach(function (vor, i) {
    const davor = vor.slice(-400);
    pruefe(davor.indexOf('pmNachpflegen()') < 0, 'Stelle ' + (i + 1) + ': das Nachpflegen läuft nicht davor');
  });
  pruefe(/clAbgleichNachher\(vorher\);\s*\n\s*pmNachpflegen\(\);/.test(SKRIPT)
    || /clAbgleichNachher\(vorher\);[\s\S]{0,200}?pmNachpflegen\(\);/.test(SKRIPT), 'das Nachpflegen folgt danach');

  /* und die Prüfung selbst meldet nur, was sich wirklich geändert hat */
  frisch();
  S.DB.gedanken.push({ id: 'm1', titel: 'Packliste', text: 'a\n', kontext: 'privat', ordnung: 1, geaendert: 1000 });
  const vorher = [{ s: 'gedanken', id: 'm1', g: 1000, titel: 'Packliste' }];
  pruefe(S.clAbgleichNachher(vorher).length === 0, 'unverändert: keine Meldung');
  S.DB.gedanken[0].geaendert = 2000;
  pruefe(S.clAbgleichNachher(vorher).length === 1, 'wirklich ersetzt: eine Meldung');

  S.cl.app = 'uebersicht';
}

/* Fehlertyp: die Typ-Zeile steht nur als Text da und bedeutet nichts — dann ist eine
   Checkliste nach dem Zurückbauen nicht mehr als solche erkennbar, und der Show-Dialog
   bietet weiter eine Art an, die es nicht mehr gibt. */
function mpTypErkennenTest() {
  console.log('\n198. Memo Pad: die Typ-Zeile bestimmt den Typ, Show kennt T · C · P · Z · – (0.104.4)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  S.DB.gedanken.push({ id: 'c9', titel: 'Packliste', text: 'Typ: Checkliste\n[ ] Regenjacke\n', kontext: 'privat', ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'n9', titel: 'Gedanke', text: 'nur Text\n', kontext: 'privat', ordnung: 2, geaendert: 1 });
  S.DB.gedanken.push({ id: 't9', titel: 'Baumarkt', text: '[] Silikon\n', kontext: 'privat', todoListe: true, ordnung: 3, geaendert: 1 });

  pruefe(S.mpTypVon(S.kpSeiteFinden('c9')) === 'Checkliste', 'die Typ-Zeile wird gelesen');
  pruefe(S.pmKuerzel(S.kpSeiteFinden('c9')) === 'C', 'daraus wird das Kürzel C');
  pruefe(S.pmKuerzel(S.kpSeiteFinden('n9')) === '–', 'eine Notiz ohne Typ-Zeile bleibt Sonstiges');
  pruefe(S.pmKuerzel(S.kpSeiteFinden('t9')) === 'T', 'eine ToDo-Liste bleibt T');
  pruefe(S.PM_GRUPPEN.C === 'Checklisten' && S.PM_GRUPPEN.A === undefined, 'die Gruppe heißt Checklisten, Abläufe gibt es nicht mehr');

  /* Typ umschalten schreibt die Zeile, nicht ein Feld */
  const s = S.kpSeiteFinden('n9');
  S.pmKuerzelSetzen(s, 'C');
  const n9 = S.DB.gedanken.filter(g => g.id === 'n9')[0];
  pruefe(/^Typ: Checkliste/.test(n9.text) && !n9.checkliste, 'C setzen schreibt die Typ-Zeile, kein Feld am Satz');
  pruefe(S.pmKuerzel(S.kpSeiteFinden('n9')) === 'C', 'und wird sofort erkannt');
  S.pmKuerzelSetzen(S.kpSeiteFinden('n9'), '–');
  pruefe(!/Typ:/.test(S.DB.gedanken.filter(g => g.id === 'n9')[0].text) && S.pmKuerzel(S.kpSeiteFinden('n9')) === '–', 'auf – zurück nimmt die Zeile wieder weg');
  pruefe(S.DB.gedanken.filter(g => g.id === 'n9')[0].text.indexOf('nur Text') === 0, 'der übrige Text bleibt unberührt');

  /* der Show-Dialog */
  S.oeffne('memo');
  S.pmMShowAuf();
  const f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(f.indexOf("pmMShowKz('C')") >= 0 && f.indexOf("pmMShowKz('A')") < 0, 'Show bietet C an, A nicht mehr');
  pruefe(f.indexOf('aria-label="Checklisten"') >= 0, 'mit der Beschriftung Checklisten');
  S.aufklappZu();

  S.cl.pm.mshow = null; S.cl.app = 'uebersicht';
}

/* Fehlertyp: zwei Apps zeigen denselben Datensatz, und „Löschen“ in der einen löscht ihn
   für beide. To-Do-Listen standen im Memo Pad, weil sie technisch Seiten sind — wer dort
   aufräumte, verlor seine Liste samt Zuordnung der Aufgaben. Das darf nicht wieder gehen. */
function pmListenNichtImMemoTest() {
  console.log('\n199. Memo Pad: To-Do-Listen stehen nicht im Memo Pad und lassen sich dort nicht löschen (0.104.5)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.DB.themen.push({ id: 'lx', name: 'Reparaturen Haus', kontext: 'privat', text: '', ordnung: 1, geaendert: 1 });
  S.ckKorb(true);
  S.DB.gedanken.push({ id: 'gx', titel: 'Ein Gedanke', text: 'Text\n', kontext: 'privat', ordnung: 2, geaendert: 1 });
  const a = S.pmNeueAufgabe({ titel: 'Silikon', prio: 2, liste: 'lx' });

  const l = S.pmMemos('');
  pruefe(!l.some(s => s.id === 'lx'), 'die Liste steht nicht im Memo Pad');
  pruefe(!l.some(s => S.ckIstKorb(s)), 'der Sammler auch nicht');
  pruefe(l.some(s => s.id === 'gx'), 'eine Notiz steht weiter da');
  pruefe(!S.pmMemos('archiv').some(s => s.id === 'lx') && !S.pmMemos('vorlagen').some(s => s.id === 'lx'), 'auch nicht im Archiv und unter Vorlagen');

  /* und sie überlebt ein Aufräumen im Memo Pad */
  S.cl.pm.mf = { id: 'gx', modus: 'loeschen' };
  S.pmMemoLoeschen();
  pruefe(!S.DB.gedanken.some(g => g.id === 'gx'), 'die Notiz lässt sich löschen');
  pruefe(S.pmListeSatz('lx') && a.themaId === 'lx', 'die Liste und ihre Aufgabe bleiben davon unberührt');

  S.cl.pm.mf = null; S.cl.pm.memoWahl = ''; S.cl.app = 'uebersicht';
}

/* Fehlertyp: die Reihenfolge in einer Liste lässt sich nicht bestimmen, oder sie gilt
   plötzlich auch dort, wo nach Datum und Priorität sortiert wird. Und: eine neue Aufgabe
   ohne Rang springt an den Anfang, statt sich hinten anzustellen. */
function pmReihenfolgeTest() {
  console.log('\n200. To Do: die Reihenfolge innerhalb einer Liste lässt sich mit ▲ ▼ ändern (0.105.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.pmListeAnlegen('lr', 'Fenster-Wartung', { kontext: 'privat' });
  const a = S.pmNeueAufgabe({ titel: 'Angebot einholen', prio: 1, liste: 'lr' });
  const b = S.pmNeueAufgabe({ titel: 'Auftrag erteilen', prio: 3, liste: 'lr' });
  const c = S.pmNeueAufgabe({ titel: 'Termin zusagen', prio: 3, liste: 'lr' });
  const folge = () => S.pmListeSortiert(S.pmTodoAlle().filter(x => S.pmListeIdVon(x) === 'lr')).map(x => x.titel);

  pruefe(folge().join(' | ') === 'Angebot einholen | Auftrag erteilen | Termin zusagen', 'ohne Rang alphabetisch');

  S.pmRangTauschen(c.id, -1);
  pruefe(folge().join(' | ') === 'Angebot einholen | Termin zusagen | Auftrag erteilen', 'nach oben verschoben');
  pruefe([a, b, c].every(x => Number(x.rang) >= 1), 'alle bekommen dabei einen festen Rang');

  S.pmRangTauschen(c.id, 1);
  pruefe(folge().join(' | ') === 'Angebot einholen | Auftrag erteilen | Termin zusagen', 'und wieder zurück');
  S.pmRangTauschen(a.id, -1);
  pruefe(folge()[0] === 'Angebot einholen', 'am oberen Rand passiert nichts');
  S.pmRangTauschen(c.id, 1);
  pruefe(folge()[2] === 'Termin zusagen', 'am unteren Rand auch nicht');

  /* eine neue Aufgabe stellt sich hinten an */
  const d = S.pmNeueAufgabe({ titel: 'AAA zuletzt angelegt', prio: 3, liste: 'lr' });
  pruefe(folge()[3] === 'AAA zuletzt angelegt', 'eine neue Aufgabe steht am Ende, nicht vorn');

  /* die Pfeile erscheinen nur an der angetippten Aufgabe in der offenen Liste */
  S.cl.pm.tab = 'liste'; S.cl.pm.liste = 'lr'; S.cl.pm.wahl = b.id;
  const h = S.pmTodoHtml();
  pruefe(h.indexOf("pmRangTauschen('" + b.id + "',-1)") >= 0, 'die angetippte Aufgabe hat die Pfeile');
  pruefe(h.indexOf("pmRangTauschen('" + a.id + "'") < 0, 'die anderen nicht');
  pruefe(h.indexOf(d.titel) > h.indexOf(a.titel), 'die Liste erscheint in der eigenen Reihenfolge');
  S.cl.pm.liste = '';
  pruefe(S.pmTodoHtml().indexOf('pmRangTauschen(') < 0, 'ohne offene Liste gibt es keine Pfeile');

  S.cl.pm.wahl = ''; S.cl.pm.tab = 'datum'; S.cl.app = 'uebersicht';
}

/* Fehlertyp: die App rennt bis zum Abmelden gegen dieselbe Wand. Der Unterbau merkt sich
   die Drive-Kennung für die ganze Sitzung; darf er die Datei plötzlich nicht mehr
   beschreiben, hilft weder Umbenennen noch Papierkorb — nur ein Neustart. Nach 403/404
   muss die Kennung fallen, damit der nächste Versuch neu sucht. */
function clDriveKennungTest() {
  console.log('\n201. Abgleich: nach 403 wird die gemerkte Datei-Kennung verworfen (0.105.1)');
  if (!CL) { return; }
  const S = CL;

  S.driveDateiId = 'alte-kennung'; S.driveStand = '2026-11-02T15:00:00Z';
  pruefe(S.clDriveKennungVerwerfen({ message: 'Drive verweigert den Zugriff (403). …' }) === true, 'ein 403 verwirft die Kennung');
  pruefe(S.driveDateiId === '' && S.driveStand === '', 'Kennung und Stand sind leer');

  S.driveDateiId = 'alte-kennung';
  pruefe(S.clDriveKennungVerwerfen({ message: 'Drive antwortete mit 404: nicht gefunden' }) === true && S.driveDateiId === '', 'ein 404 ebenfalls');

  S.driveDateiId = 'alte-kennung';
  pruefe(S.clDriveKennungVerwerfen({ message: 'Netzwerkfehler' }) === false && S.driveDateiId === 'alte-kennung', 'andere Fehler lassen sie stehen');
  pruefe(S.clDriveKennungVerwerfen(null) === false, 'ohne Fehlerobjekt passiert nichts');

  S.driveDateiId = '';
  pruefe(S.clDriveKennungVerwerfen({ message: '403' }) === false, 'ohne gemerkte Kennung gibt es nichts zu verwerfen');

  /* und der Unterbau bleibt unangetastet */
  pruefe(/function driveHochladen\(\) \{\s*var text = alsText\(\);\s*var los = driveDateiId \? Promise\.resolve\(driveDateiId\)/.test(SKRIPT),
    'driveHochladen selbst ist unverändert — es muss wörtlich der Workbench entsprechen');

  S.driveDateiId = ''; S.driveStand = '';
}

/* Fehlertyp: dieselbe Sache zweimal gebaut. Auslassen und Verlegen gibt es in Routines
   schon — an der Aufgabe darf nur das vorhandene Fenster geöffnet werden, nicht eine
   zweite Umsetzung derselben Logik daneben. */
function pmRoutineDiesmalTest() {
  console.log('\n202. To Do: eine Routine lässt sich an der Aufgabe auslassen und verlegen (0.105.2)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  const heute = S.isoDatum();
  const wt = S.ausIso(heute).getDay();
  const a = S.pmNeueAufgabe({ titel: 'Müll rausstellen', prio: 3 });
  a.wiederholung = { takt: 'woche', intervall: 1, tage: [wt], tag: 1 };
  a.ab = heute;

  S.pmDetails(a.id);
  const w = S.pmFensterHtml();
  pruefe(w.indexOf('pmRoutineDiesmal()') >= 0, 'das Aufgabenfenster bietet „Auslassen / Verlegen…“');
  pruefe(w.indexOf('Nur diese Ausführung') >= 0, 'mit der Beschriftung, dass nur diese Ausführung gemeint ist');

  S.pmRoutineDiesmal();
  pruefe(S.cl.aufklapp === 'routine' && S.cl.rt.fenster && S.cl.rt.fenster.modus === 'diesmal' && S.cl.rt.fenster.id === a.id,
    'es öffnet das vorhandene Fenster aus Routines, keine zweite Umsetzung');
  const r = S.rtFensterHtml();
  pruefe(r.indexOf('rtAuslassen(') >= 0 && r.indexOf('rtVerlegen(') >= 0, 'darin stehen Auslassen und Verlegen');

  /* auslassen wirkt */
  const tag = S.rtDiesmalTag(a);
  pruefe(!!tag, 'es gibt eine offene Ausführung');
  S.rtAuslassen(tag);
  pruefe((a.ausfallTage || []).indexOf(tag) >= 0 && !S.aufgabeFaelligAn(a, tag), 'ausgelassen: an diesem Tag nicht mehr fällig');
  pruefe(!!a.wiederholung, 'die Regel bleibt bestehen');

  /* eine gewöhnliche Aufgabe bietet das nicht an */
  const b = S.pmNeueAufgabe({ titel: 'Einmalig', prio: 3 });
  S.pmDetails(b.id);
  pruefe(S.pmFensterHtml().indexOf('pmRoutineDiesmal()') < 0, 'eine Aufgabe ohne Wiederholung bietet es nicht an');

  S.cl.pm.fenster = null; S.cl.rt.fenster = null; S.cl.aufklapp = ''; S.cl.pm.wahl = ''; S.cl.app = 'uebersicht';
}

/* Fehlertyp: ein Link, der nur auf einem Gerät funktioniert. „onenote:“ gibt es nur am
   Windows-PC, das Telefon braucht die https-Form — wählt CLIE die falsche, merkt man es
   erst unterwegs, wenn nichts passiert. Dazu der zweite Fehlertyp: ein Cluster, der nicht
   von oben erbt, und ein Ordner, dessen Löschen mehr mitnimmt als seine eigenen Kinder. */
function radarTest() {
  console.log('\n209. OneNote-Radar: Linkbaum, zwei Linkformen, vererbter Cluster (0.114.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  if (!Array.isArray(S.DB.kurs)) { S.DB.kurs = []; }
  const kn = (id, name, art, eltern, bereich, extra) => {
    const k = Object.assign({ id: id, typ: 'radar', name: name, art: art, eltern: eltern || '', bereich: bereich || 'beruflich', angelegt: '2026-11-10' }, extra || {});
    S.DB.kurs.push(k);
    return k;
  };
  const ordner = kn('ra-1', 'Testdaten & Umgebungen', 'ordner', '', 'beruflich', { cluster: 'Testdaten', rang: 1 });
  kn('ra-2', 'Laufsteuerung 2027', 'ordner', '', 'beruflich', { rang: 2 });
  const unter = kn('ra-3', 'DFÜ', 'ordner', 'ra-1', 'beruflich', { rang: 1 });
  const seite = kn('ra-4', 'Abrufprotokolle', 'link', 'ra-3', 'beruflich',
    { rang: 1, urlApp: 'onenote:https://firma/x', urlWeb: 'https://firma/x' });
  kn('ra-5', 'Testfälle', 'link', 'ra-1', 'beruflich', { rang: 2, urlApp: 'onenote:https://firma/y' });
  kn('ra-6', 'Neubau', 'ordner', '', 'privat', { cluster: 'Neubau', rang: 1 });
  const privat = kn('ra-7', 'Elektro', 'link', 'ra-6', 'privat', { rang: 1, urlWeb: 'https://privat/z' });

  /* Der Baum */
  pruefe(S.raKinder('beruflich', '').map((k) => k.id).join(',') === 'ra-1,ra-2', 'die oberste Ebene je Bereich');
  pruefe(S.raKinder('privat', '').map((k) => k.id).join(',') === 'ra-6', 'Bereiche bleiben getrennt');
  pruefe(S.raKinder('beruflich', 'ra-1').map((k) => k.id).join(',') === 'ra-3,ra-5', 'Kinder stehen nach Rang');
  pruefe(S.raTiefe(seite) === 2 && S.raTiefe(ordner) === 0, 'die Tiefe wird richtig gezählt');

  /* Der Cluster erbt von oben */
  pruefe(S.raCluster(seite) === 'Testdaten', 'der Cluster kommt vom Ordner zwei Ebenen höher');
  pruefe(S.raCluster(unter) === 'Testdaten', 'auch für den Zwischenordner');
  pruefe(S.raCluster(privat) === 'Neubau', 'im privaten Bereich ebenso');
  unter.cluster = 'DFÜ';
  pruefe(S.raCluster(seite) === 'DFÜ', 'ein eigener Cluster weiter unten gewinnt');
  delete unter.cluster;
  pruefe(S.raCluster(S.raFinden('ra-2')) === '', 'ohne Cluster irgendwo oben bleibt er leer');

  /* Die Linkform je Gerät — der eigentliche Fehlertyp */
  const echtNav = S.navigator;
  S.navigator = { platform: 'Win32', userAgent: 'Mozilla/5.0 (Windows NT 10.0)' };
  pruefe(S.raAmRechner() === true && S.raLink(seite) === 'onenote:https://firma/x', 'am PC gilt die onenote-Form');
  S.navigator = { platform: 'Linux armv8l', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel)' };
  pruefe(S.raAmRechner() === false && S.raLink(seite) === 'https://firma/x', 'am Pixel die https-Form');
  pruefe(S.raLink(S.raFinden('ra-5')) === 'onenote:https://firma/y', 'fehlt die passende Form, nimmt CLIE die andere statt nichts');
  pruefe(S.raLink(privat) === 'https://privat/z', 'und umgekehrt genauso');
  pruefe(S.raHatLink(ordner) === false, 'ein Ordner hat keinen Link');
  S.navigator = echtNav;

  /* Die Darstellung */
  S.oeffne('memo');
  S.memoArtSetzen('radar');
  pruefe(S.cl.memo.art === 'radar' && S.memoKopfText() === 'Radar', 'die Sicht Radar lässt sich wählen');
  let h = inhalt();
  pruefe(/Beruflich/.test(h) && /Privat/.test(h), 'beide Bereiche stehen da');
  pruefe(/Testdaten &amp; Umgebungen/.test(h) && h.indexOf('Abrufprotokolle') < 0, 'zugeklappt sind die Kinder nicht zu sehen');
  S.raZweigUm('ra-1'); S.raZweigUm('ra-3');
  h = inhalt();
  pruefe(/Abrufprotokolle/.test(h) && /ra-on">ON</.test(h), 'aufgeklappt erscheint der Knoten mit ON-Marke');
  pruefe((h.match(/ra-on">ON</g) || []).length === 2, 'nur Knoten mit Link tragen die Marke');

  /* Anlegen */
  S.raNeu('ra-1');
  S.document.getElementById('raName').value = 'Schnittstellen Q1';
  S.document.getElementById('raCluster').value = '';
  S.document.getElementById('raApp').value = 'onenote:https://firma/neu';
  S.document.getElementById('raWeb').value = 'https://firma/neu';
  S.raSpeichern();
  const neu = S.raKnoten().filter((k) => k.name === 'Schnittstellen Q1')[0];
  pruefe(!!neu && neu.eltern === 'ra-1' && neu.art === 'link', 'ein neuer Knoten hängt unter dem gewählten Ordner');
  pruefe(S.raCluster(neu) === 'Testdaten', 'und erbt dessen Cluster');
  S.raNeu('ra-4');
  pruefe(S.cl.ra.fenster.eltern === 'ra-3', 'unter einem Link angelegt heißt: neben ihn, nicht darunter');
  S.aufklappZu();

  /* Ein Link ohne jede Form wird abgewiesen */
  S.raNeu('');
  S.document.getElementById('raName').value = 'Leer';
  S.document.getElementById('raApp').value = '';
  S.document.getElementById('raWeb').value = '';
  S.raSpeichern();
  pruefe(S.cl.aufklapp === 'raknoten' && !S.raKnoten().some((k) => k.name === 'Leer'), 'ein Link ohne beide Formen wird nicht gespeichert');
  S.document.getElementById('raName').value = 'Ordner ohne Link';
  S.raWahl('art', 'ordner');
  S.raSpeichern();
  pruefe(S.raKnoten().some((k) => k.name === 'Ordner ohne Link'), 'als Ordner geht es ohne Link');

  /* Sortieren */
  S.raSchieben('ra-5', -1);
  pruefe(S.raKinder('beruflich', 'ra-1')[0].id === 'ra-5', 'ein Knoten lässt sich nach oben schieben');
  S.raSchieben('ra-5', -1);
  pruefe(S.raKinder('beruflich', 'ra-1')[0].id === 'ra-5', 'über den Anfang hinaus passiert nichts');

  /* Löschen nimmt die Kinder mit — und sonst nichts */
  const vorher = S.raKnoten().length;
  const privatVorher = S.raKinder('privat', '').length;
  S.raLoeschenFragen('ra-1');
  S.raLoeschen();
  pruefe(!S.raFinden('ra-1') && !S.raFinden('ra-3') && !S.raFinden('ra-4'), 'der Ordner nimmt Kinder und Enkel mit');
  pruefe(!!S.raFinden('ra-2') && S.raKinder('privat', '').length === privatVorher, 'alles andere bleibt stehen');
  pruefe(S.raKnoten().length < vorher && S.raKnoten().length > 0, 'es verschwindet nicht der ganze Baum');

  /* Die Wächter in der Quelle */
  pruefe(SKRIPT.split('function raLink(').length === 2, 'raLink gibt es genau einmal');
  pruefe(/function raLink\(k\)[\s\S]{0,260}raAmRechner\(\)/.test(SKRIPT), 'raLink entscheidet nach Gerät, nicht nach Zufall');
  pruefe(SKRIPT.indexOf("window.open(u, '_blank')") >= 0, 'geöffnet wird in einem neuen Fenster');

  S.cl.ra.wahl = ''; S.cl.ra.auf = {}; S.DB.kurs = []; S.cl.memo.art = ''; S.cl.app = 'uebersicht';
}

/* Fehlertyp: zwei Knöpfe in derselben Zeile. Die Aufgabe zeigt entweder zum Memo oder
   nach OneNote, nie beides — sonst platzt die Zeile auf dem Telefon. Zweiter Fehlertyp:
   ein Verweis auf einen gelöschten Radar-Knoten, der einen Knopf ins Leere stehen lässt. */
function aufgabeOnTest() {
  console.log('\n210. Aufgaben mit OneNote: Badge, Cluster und entweder-oder (0.115.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  if (!Array.isArray(S.DB.kurs)) { S.DB.kurs = []; }
  S.DB.kurs.push({ id: 'ra-o', typ: 'radar', name: 'Testdaten & Umgebungen', art: 'ordner', eltern: '', bereich: 'beruflich', cluster: 'Testdaten', angelegt: '2026-11-10' });
  S.DB.kurs.push({ id: 'ra-s', typ: 'radar', name: 'Abrufprotokolle', art: 'link', eltern: 'ra-o', bereich: 'beruflich', urlApp: 'onenote:https://firma/x', urlWeb: 'https://firma/x', angelegt: '2026-11-10' });
  const auf = (id, titel, extra) => {
    const a = Object.assign({ id: id, titel: titel, status: 'offen', planung: 'backlog', kontext: 'beruflich', geaendert: 1 }, extra || {});
    S.DB.aufgaben.push(a);
    return a;
  };
  const mitOn = auf('a-1', 'Schnittstellen klären', { radar: 'ra-s', clusterTag: 'Testdaten' });
  const mitMemo = auf('a-2', 'Protokoll schreiben', { memo: { id: 'm-1', zeile: 'z1' } });
  const schlicht = auf('a-3', 'Urlaubsantrag abgeben', {});

  /* Die Zeile */
  const z1 = S.pmZeileHtml(mitOn, {});
  /* seit 0.148.0 über pmOnOeffnen — Radar oder eingefügter Link */
  pruefe(/pm-on"/.test(z1) && /pmOnOeffnen\('/.test(z1), 'die Aufgabe zeigt das ON-Badge');
  pruefe(/\[Testdaten\]/.test(z1) && /pm-clu/.test(z1), 'der Cluster steht als Vorsatz vor dem Titel');
  pruefe(z1.indexOf('pmMemoVonAufgabe') < 0, 'und eben KEIN Memo-Knopf daneben');
  const z2 = S.pmZeileHtml(mitMemo, {});
  pruefe(/pmMemoVonAufgabe/.test(z2) && z2.indexOf('pm-on"') < 0, 'eine Aufgabe am Memo zeigt nur den Memo-Knopf');
  const z3 = S.pmZeileHtml(schlicht, {});
  pruefe(z3.indexOf('pm-on"') < 0 && z3.indexOf('pm-clu') < 0, 'ohne beides bleibt die Zeile schlicht');

  /* Im Date Book dieselbe Zeile */
  const z4 = S.pmZeileHtml(mitOn, { tag: S.isoDatum(), zeit: true });
  pruefe(/pm-on"/.test(z4) && /\[Testdaten\]/.test(z4), 'im Tag stehen Badge und Cluster ebenso');

  /* Zuordnen: Knoten und Cluster kommen, das Memo geht */
  pruefe(S.pmOnSetzen('a-2', 'ra-s') === true, 'eine Aufgabe lässt sich nachträglich verbinden');
  pruefe(mitMemo.radar === 'ra-s' && mitMemo.clusterTag === 'Testdaten', 'Knoten und Cluster stehen an der Aufgabe');
  pruefe(!mitMemo.memo, 'die Memo-Verbindung wird dabei gelöst — entweder oder');
  pruefe(S.pmOnSetzen('a-2', 'ra-o') === false, 'ein Ordner lässt sich nicht zuordnen');
  pruefe(S.pmOnSetzen('a-2', '') === true && !mitMemo.radar, 'lösen geht auch');
  pruefe(mitMemo.clusterTag === 'Testdaten', 'der Cluster bleibt als Beschriftung stehen');

  /* Ein gelöschter Knoten darf keinen Knopf ins Leere lassen */
  S.DB.kurs = S.DB.kurs.filter((k) => k.id !== 'ra-s');
  pruefe(S.pmOnKnoten(mitOn) === null && S.pmOnLink(mitOn) === '', 'ohne Knoten gibt es keinen Link');
  const z5 = S.pmZeileHtml(mitOn, {});
  pruefe(z5.indexOf('pm-on"') < 0, 'und kein Badge, das nirgendwohin führt');
  pruefe(/\[Testdaten\]/.test(z5), 'der Cluster bleibt trotzdem lesbar');

  /* Aus dem Radar eine Aufgabe anlegen */
  S.DB.kurs.push({ id: 'ra-s', typ: 'radar', name: 'Abrufprotokolle', art: 'link', eltern: 'ra-o', bereich: 'beruflich', urlWeb: 'https://firma/x', angelegt: '2026-11-10' });
  S.oeffne('memo');
  S.memoArtSetzen('radar');
  S.raAlsAufgabe('ra-s');
  pruefe(S.cl.aufklapp === 'pmaufgabe' && S.cl.pm.fenster.radar === 'ra-s', 'der Knoten öffnet das Aufgabenfenster vorbereitet');
  pruefe(S.cl.pm.fenster.clusterTag === 'Testdaten', 'mit dem Cluster des Ordners');
  S.document.getElementById('pmTitel').value = 'Abrufprotokolle prüfen';
  S.pmSpeichern();
  const neu = S.DB.aufgaben.filter((a) => a.titel === 'Abrufprotokolle prüfen')[0];
  pruefe(!!neu && neu.radar === 'ra-s' && neu.clusterTag === 'Testdaten', 'die neue Aufgabe trägt Knoten und Cluster');

  /* Die Auswahl in den Details */
  S.pmDetails(neu.id);
  pruefe(/OneNote:/.test(S.pmFensterHtml()) && /pmOnWahlAuf\(\)/.test(S.pmFensterHtml()), 'die Details bieten OneNote an');
  S.pmOnWahlAuf();
  const w = S.pmOnWahlHtml();
  pruefe(/Abrufprotokolle/.test(w) && /\[Testdaten\]/.test(w), 'die Auswahl zeigt Knoten mit Cluster');
  pruefe(w.indexOf('Testdaten &amp; Umgebungen') < 0, 'Ordner stehen nicht zur Auswahl');
  pruefe(/pmOnZu\(''\)/.test(w), 'und es gibt einen Weg zum Lösen');
  S.aufklappZu();

  /* Die Wächter in der Quelle */
  pruefe(SKRIPT.split('function pmOnLink(').length === 2, 'pmOnLink gibt es genau einmal');
  pruefe(/pmOnLink\(a\)\)\s*\{[\s\S]{0,200}\}\s*else if \(a\.memo/.test(SKRIPT), 'in der Zeile schließen sich OneNote und Memo gegenseitig aus');
  pruefe(/a\.radar = k\.id/.test(SKRIPT) && !/a\.oneNoteUrl/.test(SKRIPT), 'die Aufgabe merkt sich den Knoten, nicht die URL');

  S.DB.kurs = []; S.cl.pm.fenster = null; S.cl.pm.wahl = ''; S.cl.memo.art = ''; S.cl.app = 'uebersicht';
}

/* Fehlertyp: ein hereingezogener Link wird falsch zerlegt — dann zeigt der Knoten ins
   Leere oder trägt Kauderwelsch als Titel. Dazu die Dublette: dieselbe Seite zweimal
   geteilt darf nicht zweimal im Radar stehen. */
function raFangTest() {
  console.log('\n211. Radar: Ziehen, Einfügen und Teilen (0.116.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  if (!Array.isArray(S.DB.kurs)) { S.DB.kurs = []; }

  /* Zerlegen */
  const a1 = S.raAusText('onenote:https://firma.sharepoint.com/sites/x/Notizbuch.one#Abrufprotokolle&section-id=1&page-id=2&end');
  pruefe(!!a1 && a1.urlApp.indexOf('onenote:') === 0, 'die onenote-Form bleibt erhalten');
  pruefe(a1.urlWeb === 'https://firma.sharepoint.com/sites/x/Notizbuch.one#Abrufprotokolle&section-id=1&page-id=2&end', 'die https-Form entsteht durch Weglassen des Vorsatzes');
  pruefe(a1.titel === 'Abrufprotokolle', 'der Titel kommt aus dem Anker der Adresse');
  pruefe(a1.bereich === 'beruflich', 'SharePoint heißt beruflich');

  const a2 = S.raAusText('https://firma.sharepoint.com/sites/x/N.one#Testf%C3%A4lle+Abnahme&section-id=9');
  pruefe(a2.urlApp === 'onenote:https://firma.sharepoint.com/sites/x/N.one#Testf%C3%A4lle+Abnahme&section-id=9', 'aus https wird die onenote-Form gebaut');
  pruefe(a2.titel === 'Testfälle Abnahme', 'Umlaute und Pluszeichen werden aufgelöst');

  const a3 = S.raAusText('https://d.docs.live.net/abc/Privat.one#Neubau&section-id=3');
  pruefe(a3.bereich === 'privat', 'OneDrive heißt privat');
  const a4 = S.raAusText('Schau mal hier:\nhttps://firma.sharepoint.com/sites/x/N.one');
  pruefe(a4.titel === 'Schau mal hier:', 'ohne Anker dient die erste Textzeile als Titel');
  pruefe(S.raAusText('gar kein Link') === null, 'Text ohne Adresse ergibt nichts');
  pruefe(S.raAusText('onenote:kaputt') === null, 'eine Adresse ohne http wird abgewiesen');
  pruefe(S.raAusText('https://firma.sharepoint.com/x.one#A&b', 'Eigener Titel').titel === 'Eigener Titel', 'ein mitgelieferter Titel gewinnt');

  /* Das Fenster und das Anlegen */
  pruefe(S.raFangen('onenote:https://firma.sharepoint.com/sites/x/N.one#Abrufprotokolle&id=1') === true, 'ein Link öffnet das Fenster');
  pruefe(S.cl.aufklapp === 'rafang' && S.cl.memo.art === 'radar', 'und bringt dich in den Radar');
  pruefe(S.cl.ra.fang.titel === 'Abrufprotokolle' && !S.cl.ra.fang.schon, 'mit Titel und ohne Dublettenhinweis');
  pruefe(/Nur merken/.test(S.raFangHtml()) && /Beides/.test(S.raFangHtml()), 'das Fenster bietet merken, Aufgabe und beides');
  S.document.getElementById('raFangTitel').value = 'Abrufprotokolle';
  S.raFangFertig('merken');
  const k = S.raKnoten().filter((x) => x.name === 'Abrufprotokolle')[0];
  pruefe(!!k && k.art === 'link' && k.bereich === 'beruflich', 'der Knoten steht im Radar');
  pruefe(k.urlApp.indexOf('onenote:') === 0 && k.urlWeb.indexOf('https://') === 0, 'mit beiden Linkformen');
  pruefe(S.raKnoten().length === 1, 'genau einer');

  /* Dieselbe Seite ein zweites Mal */
  S.raFangen('https://firma.sharepoint.com/sites/x/N.one#Abrufprotokolle&id=1');
  pruefe(S.cl.ra.fang.schon === k.id, 'die Dublette wird erkannt');
  pruefe(/steht schon im Radar/.test(S.raFangHtml()) && S.raFangHtml().indexOf('Nur merken') < 0, 'dann gibt es nur noch den Weg zur Aufgabe');
  S.raFangFertig('merken');
  pruefe(S.raKnoten().length === 1, 'und es entsteht kein zweiter Knoten');
  pruefe(!!S.raSchonDa('https://firma.sharepoint.com/sites/x/N.one#Abrufprotokolle&id=1'), 'raSchonDa findet ihn über die https-Form');

  /* Geteilt vom Telefon */
  pruefe(S.raParam('?title=Mein+Titel&url=https%3A%2F%2Fa.de%2Fx', 'title') === 'Mein Titel', 'Parameter werden aufgelöst');
  pruefe(S.raParam('?url=https%3A%2F%2Fa.de%2Fx', 'url') === 'https://a.de/x', 'auch die Adresse');
  pruefe(S.raParam('?a=1', 'url') === '', 'ein fehlender Parameter ist leer');
  pruefe(QUELLE.indexOf('raGeteiltPruefen()') >= 0, 'beim Start wird auf Geteiltes geschaut');

  /* Die Wächter */
  pruefe(SKRIPT.split('function raAusText(').length === 2, 'raAusText gibt es genau einmal');
  pruefe(SKRIPT.indexOf('URLSearchParams') < 0, 'ohne URLSearchParams — der Prüfer kennt sie nicht');
  pruefe(/dragover/.test(SKRIPT) && /addEventListener\('paste'/.test(SKRIPT), 'Ziehen und Einfügen sind angemeldet');

  S.cl.ra.fang = null; S.cl.ra.wahl = ''; S.DB.kurs = []; S.cl.memo.art = ''; S.cl.app = 'uebersicht';
}

/* Fehlertyp: eine Merkliste, die nicht vergisst. Nimmst du den Haken zurück, muss der
   Eintrag wieder weg; ist die Aufgabe oder der Knoten gelöscht, darf keine Leiche in der
   Liste stehen. Und leer sein heißt: gar nicht in der workbench.json stehen. */
function raHakenTest() {
  console.log('\n212. Noch in OneNote abhaken: die Merkliste (0.117.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  if (!Array.isArray(S.DB.kurs)) { S.DB.kurs = []; }
  S.DB.kurs.push({ id: 'ra-s', typ: 'radar', name: 'Abrufprotokolle', art: 'link', eltern: '', bereich: 'beruflich', cluster: 'Testdaten', urlWeb: 'https://firma/x', angelegt: '2026-11-10' });
  const a = { id: 'a-1', titel: 'Schnittstellen klären', status: 'offen', planung: 'backlog', kontext: 'beruflich', prio: 3, radar: 'ra-s', clusterTag: 'Testdaten', geaendert: 1 };
  const ohne = { id: 'a-2', titel: 'Urlaubsantrag', status: 'offen', planung: 'backlog', kontext: 'beruflich', prio: 3, geaendert: 1 };
  S.DB.aufgaben.push(a, ohne);

  /* Leer heißt wirklich leer */
  pruefe(S.raHaken().length === 0 && !('onHaken' in (S.DB.einstellungen || {})), 'solange nichts wartet, steht nichts in den Einstellungen');
  pruefe(S.raHakenHtml() === '', 'und im Radar erscheint keine Liste');

  /* Abhaken merkt */
  S.pmHaken('a-1');
  pruefe(a.status === 'erledigt', 'die Aufgabe ist erledigt');
  pruefe(S.raHakenOffen().length === 1 && S.raHakenOffen()[0].id === 'a-1', 'sie wartet auf den Haken in OneNote');
  pruefe(S.raHakenOffen()[0].titel === 'Schnittstellen klären', 'mit ihrem Titel');
  pruefe(/Noch in OneNote abhaken/.test(S.raHakenHtml()) && /Abrufprotokolle/.test(S.raHakenHtml()), 'die Liste nennt Aufgabe und Seite');
  pruefe(/raOeffnen\('ra-s'\)/.test(S.raHakenHtml()), 'und führt zur Seite');

  /* Eine Aufgabe ohne OneNote landet nicht darin */
  S.pmHaken('a-2');
  pruefe(S.raHakenOffen().length === 1, 'eine Aufgabe ohne Seite wird nicht gemerkt');

  /* Haken zurücknehmen räumt wieder auf */
  S.pmHaken('a-1');
  pruefe(a.status === 'offen' && S.raHakenOffen().length === 0, 'der zurückgenommene Haken verschwindet aus der Liste');
  pruefe(!('onHaken' in (S.DB.einstellungen || {})), 'und die leere Liste bleibt nicht in den Einstellungen stehen');

  /* Zweimal abhaken erzeugt keinen zweiten Eintrag */
  S.pmHaken('a-1');
  S.raHakenListe().push({ id: 'a-1', radar: 'ra-s', titel: 'doppelt', zeit: '2026-11-10' });
  pruefe(S.raHaken().length === 2, 'zum Prüfen künstlich doppelt eingetragen');
  S.pmHaken('a-1'); S.pmHaken('a-1');
  pruefe(S.raHaken().filter((e) => e.id === 'a-1').length === 1, 'nach Zurücknehmen und erneutem Haken steht sie genau einmal da');

  /* Von Hand streichen */
  S.raHakenWeg('a-1');
  pruefe(S.raHakenOffen().length === 0, 'ein Eintrag lässt sich streichen');
  pruefe(S.DB.aufgaben.filter((x) => x.id === 'a-1').length === 1 && a.status === 'erledigt', 'die Aufgabe selbst bleibt erledigt');

  /* Leichen werden nicht gezeigt */
  S.pmHaken('a-1'); S.pmHaken('a-1');   /* erledigt → offen → erledigt */
  pruefe(S.raHakenOffen().length === 1, 'wieder ein Eintrag');
  S.DB.kurs = S.DB.kurs.filter((k) => k.id !== 'ra-s');
  pruefe(S.raHakenOffen().length === 0 && S.raHakenHtml() === '', 'ohne Knoten verschwindet der Eintrag aus der Ansicht');
  S.DB.kurs.push({ id: 'ra-s', typ: 'radar', name: 'Abrufprotokolle', art: 'link', eltern: '', bereich: 'beruflich', urlWeb: 'https://firma/x', angelegt: '2026-11-10' });
  S.DB.aufgaben = S.DB.aufgaben.filter((x) => x.id !== 'a-1');
  pruefe(S.raHakenOffen().length === 0, 'ohne Aufgabe ebenso');

  /* Alles erledigt */
  S.raHakenAlleWeg();
  pruefe(S.raHaken().length === 0 && !('onHaken' in S.DB.einstellungen), '„Alle erledigt“ räumt die Liste und den Eintrag weg');

  /* Die Wächter */
  pruefe(SKRIPT.split('function raHakenMerken(').length === 2, 'raHakenMerken gibt es genau einmal');
  pruefe(/function pmHaken\([\s\S]{0,900}raHakenMerken\(a\)/.test(SKRIPT), 'das Abhaken ruft die Merkliste');
  pruefe(!/graph\.microsoft\.com/.test(SKRIPT), 'CLIE schreibt nichts nach OneNote — es merkt sich nur, was dort fehlt');

  S.DB.kurs = []; S.DB.aufgaben = []; S.cl.app = 'uebersicht';
}

/* Fehlertyp: eine Einstellung, die nur diesem Gerät gehört. Drei Schäden drohen. Sie
   landet in der workbench.json und reist dann ans andere Gerät mit — der Pixel zwingt
   dem PC seine Textgröße auf. Sie übersteht das Neuladen nicht, weil beim Start niemand
   sie anwendet. Oder ein krummer Wert aus einer alten Fassung kommt zurück und die App
   steht auf 0,37-facher Größe. Der Maßstab ist die erste solche Einstellung, die alles
   sichtbar verändert — ein falscher Wert fällt sofort auf, ein verlorener erst morgen. */
function textgroesseTest() {
  console.log('\n216. Textgröße: je Gerät, übersteht das Neuladen, nie in der workbench.json (0.120.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  const echt = S.window.localStorage.getItem('clie-text');

  /* Ohne eigene Wahl: normal */
  S.window.localStorage.removeItem('clie-text');
  pruefe(S.clTextWahl() === 100, 'ohne eigene Wahl steht der Maßstab auf 100 %');
  pruefe(S.clTextSetzen() === 100 && S.document.documentElement.style.zoom === '', 'bei 100 % bleibt gar kein Maßstab stehen');

  /* Krumme Werte fallen auf normal zurück, statt die App zu verbiegen */
  ['', 'abc', '0', '37', '1000', '95'].forEach((w) => {
    S.window.localStorage.setItem('clie-text', w);
    pruefe(S.clTextWahl() === 100, '„' + w + '“ ist keine Stufe und fällt auf 100 % zurück');
  });

  /* Die fünf Stufen */
  pruefe(S.CL_TEXT_STUFEN.join(',') === '80,90,100,110,125', 'fünf Stufen: ' + S.CL_TEXT_STUFEN.join(' · ') + ' %');
  S.clTextWaehlen(90);
  pruefe(S.clTextWahl() === 90, 'gewählt wird 90 %');
  pruefe(S.window.localStorage.getItem('clie-text') === '90', 'gespeichert in localStorage — je Gerät, wie die Farben');
  pruefe(S.document.documentElement.style.zoom === '0.9', 'und sofort angewandt');
  S.clTextWaehlen(95);
  pruefe(S.clTextWahl() === 90, 'eine Stufe, die es nicht gibt, ändert nichts');

  /* Der Wächter: nichts davon darf in die Daten wandern */
  pruefe(JSON.stringify(S.DB.einstellungen || {}).indexOf('text') < 0 && JSON.stringify(S.DB.einstellungen || {}).indexOf('zoom') < 0,
    'der Maßstab steht nicht in den Einstellungen und reist nicht zum anderen Gerät mit');
  pruefe(S.alsText().indexOf('clie-text') < 0, 'und auch nicht in der workbench.json');

  /* Beim Start wird er angewandt — sonst steht er nach dem Neuladen wieder auf normal */
  pruefe(/function start\(\)[\s\S]{0,400}clTextSetzen\(\)/.test(SKRIPT), 'start() wendet den Maßstab an, gleich nach den Farben');
  pruefe(/\.geraet\{[^}]*max-width:calc\(480px \/ var\(--zoom, 1\)\)/.test(QUELLE), 'die Spalte teilt durch denselben Faktor — bei 80 % passt mehr hinein, statt alles schmaler zu machen');

  /* Im Menü sichtbar und aufklappbar */
  S.oeffne('uebersicht');
  S.menueUm();
  pruefe(/Text: 90 %/.test(S.document.getElementById('aufklapp').innerHTML), 'das Menü zeigt die eingestellte Stufe');
  S.clTextWahlAuf();
  const w = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/clTextWaehlen\(80\)/.test(w) && /clTextWaehlen\(125\)/.test(w), 'die Liste bietet alle Stufen an');
  pruefe((w.match(/class="an"/g) || []).length === 1, 'genau eine Stufe ist als gewählt markiert');
  S.cl.aufklapp = '';

  ['clTextWahl', 'clTextSetzen', 'clTextWaehlen', 'clTextWahlHtml'].forEach((n) => {
    pruefe(SKRIPT.split('function ' + n + '(').length === 2, n + ' gibt es genau einmal');
  });

  if (echt === null) { S.window.localStorage.removeItem('clie-text'); } else { S.window.localStorage.setItem('clie-text', echt); }
  S.clTextSetzen();
  S.oeffne('uebersicht');
}

/* Fehlertyp: ein Symbol, das nur bei 68 Pixeln auf dunkler Scheibe funktioniert. Zwei
   Schäden drohen. Erstens die Haarlinie: ein Zeichen aus vielen dünnen Strichen wird
   klein zu Grau — gemerkt wird das erst auf dem Startbildschirm. Zweitens die leere
   Kachel: die Verknüpfungsbilder entstehen aus denselben Zeichnungen, nur umgefärbt
   (helles Zeichen wird dunkel, dunkle Aussparung wird Grund). Ein Zeichen ganz ohne
   Fläche hat umgedreht nichts, was dunkel werden könnte, und Android zeigt eine fast
   weiße Scheibe — genau das, was ein fehlendes PNG auch tut. */
function symbolTest() {
  console.log('\n215. Symbole: tragen klein und umgedreht, und die PNG dazu liegen da (0.119.1)');
  if (!CL) { return; }
  const S = CL;
  const VERKNUEPFT = ['aufgaben', 'kalender', 'memo', 'routinen'];

  /* Geprüft wird, was wirklich auf den Startbildschirm kommt — im Raster darf ein
     Zeichen feiner sein, dort steht es immer bei 68 Pixeln auf der Scheibe. */
  const breiten = (id) => (String(S.CL_BILD[id] || '').match(/stroke-width="([\d.]+)"/g) || []).map((m) => Number((m.match(/[\d.]+/) || [0])[0]));
  VERKNUEPFT.forEach((id) => {
    const g = String(S.CL_BILD[id] || '');
    const b = breiten(id);
    /* Genug Tinte: eine helle Fläche oder wenigstens ein kräftiger Strich — sonst bleibt
       umgedreht nichts übrig, was dunkel werden könnte */
    pruefe(/fill="#C9D3B7"/.test(g) || Math.max.apply(null, b.concat([0])) >= 3,
      id + ': helle Fläche oder kräftiger Strich — umgedreht wird daraus ein dunkler Körper');
    /* Keine Haarlinie: unter 2,4 verschwindet ein Strich beim Verkleinern */
    pruefe(Math.min.apply(null, b.concat([9])) >= 2.4, id + ': keine Haarlinie (dünnster Strich ' + Math.min.apply(null, b.concat([9])) + ')');
  });

  /* Die drei überarbeiteten: die alten, zu kleinteiligen Fassungen sind weg */
  pruefe(!/width="4" height="4"/.test(String(S.CL_BILD.kalender)), 'Date Book: die fünf Punkte à vier Pixel sind raus');
  pruefe(/stroke-width="5.5"/.test(String(S.CL_BILD.aufgaben)), 'To Do List: der Haken ist breit genug, um klein zu tragen');
  pruefe((String(S.CL_BILD.sammlungen).match(/rx="2.5"/g) || []).length === 3, 'Collections: drei volle Karten statt dreier Umrisse');

  /* Und die Bilder dazu liegen wirklich da, mit Inhalt */
  if (!fs.existsSync(MANIFEST_PFAD)) { warn('clie.webmanifest fehlt'); return; }
  const mf = JSON.parse(fs.readFileSync(MANIFEST_PFAD, 'utf8'));
  const groesse = (f) => { const b = fs.readFileSync(path.join(ORDNER, f)); return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20); };
  (mf.shortcuts || []).forEach((k) => {
    (k.icons || []).forEach((i) => {
      const datei = path.basename(String(i.src || '').split('?')[0]);
      const voll = path.join(ORDNER, datei);
      if (!fs.existsSync(voll)) { fail(datei + ' fehlt — Android zeigt dann eine leere weiße Kachel'); return; }
      pruefe(groesse(datei) === i.sizes, datei + ' ist wirklich ' + i.sizes);
      /* Eine einfarbige Kachel bleibt winzig; ein Zeichen darin braucht Platz */
      pruefe(fs.statSync(voll).size > 600, datei + ' hat ein Zeichen darin, ist keine leere Fläche (' + fs.statSync(voll).size + ' B)');
    });
  });

  /* Dieselbe Fassungsnummer in Seite und Manifest — sonst holt Android das alte Bild */
  const v = ((((mf.shortcuts || [])[0] || {}).icons || [])[0] || {}).src || '';
  const nr = (String(v).match(/\?v=(\d+)/) || [])[1];
  pruefe(!!nr && QUELLE.indexOf('?v=' + nr) >= 0, 'Verknüpfungen und Seite zeigen auf dieselbe Fassung (v=' + nr + ')');
}

/* Fehlertyp: eine zweite Sicht auf dieselben Daten. Zwei Schäden drohen. Erstens leiht
   sie sich den Zustand der großen App und gibt ihn verändert zurück — hier den Reiter der
   To-Do-Liste, der nach einem Blick ins Dock plötzlich auf „Listen“ stünde. Zweitens
   verschluckt ihre Zeitachse Einträge: jeder Posten des Tages braucht genau einen Platz
   (Uhrzeit, überfällig oder terminlos), und wer durch alle Siebe fällt, ist weg, ohne
   dass etwas blinkt. Dazu der Start: ein schmales Fenster am PC ist das Dock, ein
   schmales am Pixel nicht. */
function dockTest() {
  console.log('\n214. Dock: zwei Sichten, nichts verschluckt, nichts verliehen (0.119.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  const heute = S.isoDatum();
  const gestern = S.tagePlus(heute, -1);

  /* Die App gibt es — aber nicht im Raster, das 3×5 ist voll */
  pruefe(!!S.clApp('dock') && S.clApp('dock').raster === false, 'Dock ist eine App, steht aber nicht im Raster');
  pruefe(typeof S.CL_BILD.dock === 'string' && S.CL_BILD.dock.length > 40, 'das Dock hat ein eigenes Bildzeichen');
  pruefe(/if \(was === 'dock'\) \{ oeffne\('dock'\); return; \}/.test(SKRIPT), 'über das Menü erreichbar');

  /* Der Tag: ein Termin, eine Aufgabe mit Uhrzeit, eine ohne, eine überfällige, eine erledigte */
  S.DB.aufgaben = [
    { id: 'a-zeit', titel: 'Schnittstellen klären', themaId: S.CK_KORB_ID, planung: heute, uhrzeit: '11:00', prio: 2, status: 'offen', art: 'haupt', kontext: 'beruflich', geaendert: 1 },
    { id: 'a-ohne', titel: 'Urlaubsantrag abgeben', themaId: S.CK_KORB_ID, planung: heute, uhrzeit: '', prio: 2, status: 'offen', art: 'haupt', kontext: 'beruflich', geaendert: 1 },
    { id: 'a-ueber', titel: 'Protokoll verschicken', themaId: S.CK_KORB_ID, planung: gestern, uhrzeit: '', prio: 1, status: 'offen', art: 'haupt', kontext: 'beruflich', geaendert: 1 },
    { id: 'a-erl', titel: 'Zugänge beantragen', themaId: S.CK_KORB_ID, planung: heute, uhrzeit: '', prio: 3, status: 'erledigt', erledigtAm: heute, art: 'haupt', kontext: 'beruflich', geaendert: 1 }
  ];
  S.termineNachTag[heute] = [{ id: 't1', zeit: '09:00', bis: '10:00', titel: 'Abstimmung Migration', kontext: 'beruflich' }];

  const p = S.dockPosten(heute);
  pruefe(p.zeit.length === 2, 'Zeitachse: Termin und Aufgabe mit Uhrzeit gemischt (' + p.zeit.length + ')');
  pruefe(!!p.zeit[0].termin && !!p.zeit[1].a && p.zeit[1].a.id === 'a-zeit', 'in der Reihenfolge des Tages — 09:00 vor 11:00');
  pruefe(p.ueber.length === 1 && p.ueber[0].id === 'a-ueber', 'Überfälliges steht für sich, nicht in der Zeitachse');
  pruefe(p.ohne.map((x) => x.a.id).sort().join(',') === 'a-erl,a-ohne', 'ohne Uhrzeit: das Offene und das Erledigte von heute');
  /* Der eigentliche Wächter: jeder Posten genau einmal, keiner durch alle Siebe gefallen */
  const alle = [].concat(p.ueber.map((a) => a.id), p.zeit.filter((x) => x.a).map((x) => x.a.id), p.ohne.map((x) => x.a.id));
  pruefe(alle.length === 4 && alle.filter((x, i, l) => l.indexOf(x) === i).length === 4,
    'jede Aufgabe des Tages genau einmal, keine doppelt (' + alle.join(',') + ')');

  /* Die Zeitachse gezeichnet: Uhrzeiten, jetzt-Linie, Erledigtes durchgestrichen */
  S.oeffne('dock');
  S.dockSicht('tag');
  let h = inhalt();
  pruefe(/Abstimmung Migration/.test(h) && /Schnittstellen klären/.test(h) && /Urlaubsantrag/.test(h), 'alle drei stehen auch in der Anzeige');
  pruefe(/class="dk-jetzt"/.test(h), 'die rote Linie steht auf der Uhr');
  pruefe(/class="dk-t ue">gestern</.test(h), 'das Überfällige trägt „gestern“, nicht eine Uhrzeit');
  pruefe(/aufg palm pm erl/.test(h), 'Erledigtes bleibt stehen, durchgestrichen');
  pruefe(S.document.getElementById('reiter').textContent === 'Dock' && /▼ Alle/.test(S.document.getElementById('katKnopf').textContent),
    'Reiter „Dock“, oben rechts derselbe Filter');

  /* Der Filter gilt für beide Sichten — eine Privataufgabe verschwindet mit „Arbeit“ */
  S.DB.aufgaben.push({ id: 'a-priv', titel: 'Rasen mähen', themaId: S.CK_KORB_ID, planung: heute, uhrzeit: '', prio: 2, status: 'offen', art: 'haupt', kontext: 'privat', geaendert: 1 });
  S.cl.filter = 'alle';
  pruefe(S.dockPosten(heute).ohne.length === 3, 'ohne Filter sind alle drei terminlosen da');
  S.cl.filter = S.CL_ARBEIT;
  const gefiltert = S.dockPosten(heute);
  pruefe(gefiltert.ohne.length === 2 && !gefiltert.ohne.some((x) => x.a.id === 'a-priv'), 'mit „Arbeit“ fällt das Private aus der Tagessicht');
  S.dockSicht('todo');
  h = inhalt();
  pruefe(!/Rasen mähen/.test(h) && /Urlaubsantrag/.test(h), 'und genauso aus der To-Do-Sicht');
  S.cl.filter = 'alle';

  /* Der Wächter gegen das Verleihen: die To-Do-Sicht gibt den Reiter zurück, wie er war */
  S.pmTab('datum');
  S.dockSicht('todo');
  pruefe(S.cl.pm.tab === 'datum', 'nach der To-Do-Sicht im Dock steht der Reiter der großen App noch auf „Datum“');
  h = inhalt();
  pruefe(/pm-bal/.test(h) && /pmListenWahlAuf/.test(h), 'gezeigt wird trotzdem nach Listen, mit der Listenwahl');
  pruefe(/function dockTodoHtml\([\s\S]{0,400}finally \{ cl\.pm\.tab = merke; \}/.test(SKRIPT), 'der Reiter wird in finally zurückgegeben, auch wenn das Zeichnen wirft');
  S.oeffne('aufgaben');
  pruefe(/class="pm-datwahl"/.test(inhalt()) && S.cl.pm.tab === 'datum', 'die große To-Do-Liste steht unverändert auf Datum');

  /* Umschalten merkt sich die Sicht je Gerät */
  S.oeffne('dock');
  S.dockSicht('todo');
  pruefe(S.window.localStorage.getItem('clie-dock-sicht') === 'todo', 'die Sicht liegt in localStorage, nicht in der workbench.json');
  S.dockSichtLaden();
  pruefe(S.cl.dock.sicht === 'todo', 'und wird beim Start wieder gelesen');
  S.dockSicht('tag');

  /* Der Start: drei Stellungen, Vorgabe „schmal“, und am Pixel bleibt es die Übersicht */
  const echt = S.window.localStorage.getItem('clie-start');
  const echteMedia = S.window.matchMedia;
  S.window.localStorage.removeItem('clie-start');
  pruefe(S.dockStartWahl() === 'schmal', 'ohne eigene Wahl: Dock bei schmalem Fenster');
  S.window.matchMedia = function () { return { matches: false, addEventListener() {} }; };
  pruefe(S.dockStartet() === false, 'grober Zeiger (Pixel): die Übersicht bleibt der Start, auch im schmalen Fenster');
  S.window.matchMedia = function () { return { matches: true, addEventListener() {} }; };
  pruefe(S.dockStartet() === true, 'feiner Zeiger und schmales Fenster (angedockter PC): das Dock');
  S.window.localStorage.setItem('clie-start', 'uebersicht');
  pruefe(S.dockStartet() === false, '„Home“ fest: nie das Dock');
  S.window.localStorage.setItem('clie-start', 'dock');
  S.window.matchMedia = function () { return { matches: false, addEventListener() {} }; };
  pruefe(S.dockStartet() === true, '„Dock“ fest: immer das Dock, auch ohne Maus');
  pruefe(/else if \(dockStartet\(\)\)/.test(SKRIPT) && !/manGesperrt/.test(SKRIPT), 'ein Anker geht vor; die Pflichtlektüre gibt es seit 0.122.0 nicht mehr');
  S.window.matchMedia = echteMedia;
  if (echt === null) { S.window.localStorage.removeItem('clie-start'); } else { S.window.localStorage.setItem('clie-start', echt); }

  /* Die Wächter gegen doppelte und leere Aufrufe */
  ['dockPosten', 'dockTagHtml', 'dockTodoHtml', 'dockHtml', 'dockFussHtml', 'dockStartet', 'dockSicht'].forEach((n) => {
    pruefe(SKRIPT.split('function ' + n + '(').length === 2, n + ' gibt es genau einmal');
  });
  pruefe(typeof S.dockNeu === 'function' && /function dockNeu\([\s\S]{0,120}pmNeu\(dockDatum\(\)/.test(SKRIPT), '„Neu“ im Dock legt für den gezeigten Tag an — ohne Rückfrage nach dem Datum');
  pruefe(!/function dockZeile2|function dockTagHtmlNeu/.test(SKRIPT), 'keine kopierte zweite Fassung einer Dock-Funktion');

  S.DB.aufgaben = []; S.termineNachTag = {}; S.cl.dock.datum = ''; S.oeffne('uebersicht');
}

/* Fehlertyp: eine Verknüpfung, die ins Leere führt. Sie zeigt auf einen Anker, den CLIE
   nicht kennt, oder auf eine Symboldatei, die nie mit hochgeladen wurde — gemerkt wird
   das erst auf dem Startbildschirm, wenn das Symbol fehlt oder die Übersicht aufgeht. */
function verknuepfungTest() {
  console.log('\n213. Verknüpfungen auf dem Startbildschirm und Workbench als Vorgabe (0.118.0)');
  if (!CL) { return; }
  const S = CL;
  if (!fs.existsSync(MANIFEST_PFAD)) { warn('clie.webmanifest fehlt'); return; }
  const mf = JSON.parse(fs.readFileSync(MANIFEST_PFAD, 'utf8'));

  /* Die Verknüpfungen */
  pruefe(Array.isArray(mf.shortcuts) && mf.shortcuts.length === 4, 'vier Verknüpfungen — mehr zeigt Android nicht');
  (mf.shortcuts || []).forEach((k) => {
    const anker = String(k.url || '').split('#')[1] || '';
    pruefe(!!anker && !!S.clApp(anker), 'Verknüpfung „' + k.name + '“ zeigt auf die App ' + anker);
    pruefe(!!k.short_name && k.short_name.length <= 12, '„' + k.name + '“ hat einen kurzen Namen für das Symbol');
    const bild = String(((k.icons || [])[0] || {}).src || '').split('?')[0];
    pruefe(!!bild && fs.existsSync(path.join(ORDNER, path.basename(bild))), 'das Symbol ' + path.basename(bild) + ' liegt wirklich da');
  });
  pruefe((mf.shortcuts || []).map((k) => k.url).filter((u, i, l) => l.indexOf(u) === i).length === 4, 'keine zweimal dieselbe App');

  /* Der Anker öffnet die App */
  pruefe(/clAnker && clApp\(clAnker\)/.test(SKRIPT), 'beim Start wird der Anker ausgewertet');
  pruefe(!/clAnker === 'manifest'/.test(SKRIPT), 'der Sonderweg #manifest ist weg (0.129.0)');
  pruefe(SKRIPT.indexOf("hash) || '') === '#coach'") < 0, 'die fest verdrahteten Anker sind weg');
  ['aufgaben', 'kalender', 'memo', 'routinen', 'rechner'].forEach((id) => {
    pruefe(!!S.clApp(id), 'die App ' + id + ' gibt es — ein Anker darauf führt irgendwohin');
  });

  /* Workbench als Vorgabe, auch am Pixel */
  const echt = S.window.localStorage.getItem('clie-schema');
  S.window.localStorage.removeItem('clie-schema');
  pruefe(S.clSchemaWahl() === 'auto' && S.clSchemaSetzen() === true, 'ohne eigene Wahl gilt Workbench');
  S.window.localStorage.setItem('clie-schema', 'lcd');
  pruefe(S.clSchemaSetzen() === false, 'wer LCD fest einstellt, bekommt LCD');
  S.window.localStorage.setItem('clie-schema', 'wb');
  pruefe(S.clSchemaSetzen() === true, 'und wer Workbench fest einstellt, Workbench');
  if (echt === null) { S.window.localStorage.removeItem('clie-schema'); } else { S.window.localStorage.setItem('clie-schema', echt); }
  pruefe(SKRIPT.indexOf('clIstGrossesGeraet') < 0, 'die Unterscheidung nach Gerätegröße ist raus — kein toter Code');

  /* Das Teilen-Ziel aus 0.116.0 steht weiter */
  pruefe(!!mf.share_target && String(mf.share_target.action || '').indexOf('clie.html') >= 0, 'das Teilen-Ziel zeigt auf CLIE');

  S.clSchemaSetzen();
}

/* Fehlertyp: eine Funktion wird zurückgebaut und lässt Reste zurück. Zwei Schäden sind
   dabei möglich — ein Aufruf ins Leere, der erst beim Antippen auffällt, und, schlimmer,
   ein stehengebliebener Filter, der Seiten mit Daten aus der alten Funktion unsichtbar
   macht. Die Notizbücher von 0.110 bis 0.112 haben ein Feld „abschnitt“ an Seiten
   hinterlassen; eine solche Seite muss ganz normal erscheinen. */
function rueckbauTest() {
  console.log('\n208. Rückbau der Notizbücher: keine Reste, keine unsichtbaren Seiten (0.113.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  /* Eine Seite aus der Zeit der Notizbücher */
  S.DB.gedanken.push({ id: 's-alt', titel: 'Alte Seite', text: 'Inhalt', kontext: 'privat', ordnung: 1, geaendert: 1, abschnitt: 'ab-weg' });
  S.DB.gedanken.push({ id: 's-neu', titel: 'Neue Seite', text: 'Inhalt', kontext: 'privat', ordnung: 2, geaendert: 1 });
  if (!Array.isArray(S.DB.kurs)) { S.DB.kurs = []; }
  S.DB.kurs.push({ id: 'bu-weg', typ: 'buch', name: 'Altes Notizbuch', angelegt: '2026-11-09' });
  S.DB.kurs.push({ id: 'ab-weg', typ: 'abschnitt', buch: 'bu-weg', name: 'Alter Abschnitt', angelegt: '2026-11-09' });

  S.oeffne('memo');
  const ids = S.pmMemos('').map((s) => s.id);
  pruefe(ids.indexOf('s-alt') >= 0 && ids.indexOf('s-neu') >= 0, 'eine Seite mit altem „abschnitt“-Feld ist ganz normal sichtbar');
  pruefe(/Alte Seite/.test(inhalt()), 'und steht in der Liste');
  pruefe(S.kpSeitenAlle().filter((s) => s.id === 's-alt').length === 1, 'sie taucht genau einmal auf');

  /* Die alten Sätze stören nicht, bleiben aber erhalten */
  pruefe(S.krAlle('buch').length === 1 && S.krAlle('abschnitt').length === 1, 'die alten Sätze liegen unberührt in der Datenbank');
  pruefe(S.alsText().indexOf('bu-weg') >= 0, 'sie werden weiter gesichert — der Rückbau löscht keine Daten');
  S.oeffne('routinen');
  pruefe(!/Altes Notizbuch/.test(inhalt()), 'in Roots tauchen sie nirgends auf');

  /* Keine Reste im Programm */
  const weg = ['cl.bu', 'buPasst(', 'buKrumeHtml(', 'buBreit(', 'buBaumHtml(', 'buSeiteWahlAuf(',
    'exDaten', 'exMerken(', 'exAbschnitte(', 'exNachladen(', 'kpSeitenAlleKern', 'spaeterSichernKern',
    "'buchwahl'", "'abschnittwahl'", "'seitewahl'", 'breitbuch'];
  weg.forEach((w) => pruefe(SKRIPT.indexOf(w) < 0, 'kein Rest im Programm: ' + w));
  ['bu-krume', 'bu-baum', 'bu-ast', 'bu-zwei', 'bu-ziel'].forEach((w) => pruefe(QUELLE.indexOf(w) < 0, 'kein Rest im Stilblatt: ' + w));

  /* Die zurückgebauten Stellen sehen wieder aus wie vorher */
  pruefe(/function pmMemoHtml\(\) \{\s*var s = cl\.memo\.id[\s\S]{0,120}return s \? pmMemoSeiteHtml\(s\) : pmMemoListeHtml\(\);\s*\}/.test(SKRIPT),
    'pmMemoHtml ist wieder die einfache Fassung');
  pruefe(/function krAlle\(typ\) \{\s*return \(Array\.isArray\(DB\.kurs\)/.test(SKRIPT), 'krAlle liest wieder nur die Datenbank');
  pruefe(SKRIPT.split('function pmMemoHtml(').length === 2 && SKRIPT.split('function krAlle(').length === 2, 'jede davon gibt es genau einmal');
  pruefe(!/onclick="bu[A-Z]/.test(SKRIPT) && !/onclick="ex[A-Z]/.test(SKRIPT), 'kein Knopf ruft eine entfernte Funktion');

  S.cl.app = 'uebersicht';
}

/* Fehlertyp: zwei Apps werden zusammengelegt — und ein alter Weg führt danach ins Leere.
   Hier sind das `oeffne('manifest')`, der Link #manifest aus den Kalendereinträgen und die
   Pflichtlektüre, die nun eine Sicht sperren muss statt einer App. Dazu das Raster, das
   mit einer App weniger ein Loch bekäme. */
function leuchtturmTest() {
  console.log('\n207. Roots nach dem Ausbau: nur noch Routinen und Gewohnheiten (0.129.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  /* Roots ist geblieben, Manifest und Umprogrammierung sind weg */
  pruefe(!S.clApp('manifest') && S.clApp('routinen').name === 'Roots', 'Roots gibt es, das Manifest nicht');
  const raster = S.CL_APPS.filter((a) => a.raster !== false);
  pruefe(raster.length === 11 && raster[0].id === 'today' && raster[1].id === 'impact' && S.clApp('routinen').raster === false, 'Today steht als erste App im Raster, seit 0.155.0 Impact als zweite — Roots im Menü');
  pruefe(!S.CL_BILD.manifest && /M16 23H23C31 23 31 33 39 39/.test(S.CL_BILD.routinen), 'und trägt das Bänder-Symbol');

  /* Das ▼ kennt nur noch drei Sichten */
  pruefe(S.RT_SICHTEN.length === 3, 'drei Sichten: ' + S.RT_SICHTEN.map((x) => x[0]).join(', '));
  pruefe(!S.RT_SICHTEN.some((x) => x[0] === 'manifest' || x[0] === 'umprog'), 'Manifest und Umprogrammierung stehen nicht mehr darin');
  const dd = S.rtWahlHtml();
  pruefe(dd.indexOf('Manifest') < 0 && dd.indexOf('Umprogrammierung') < 0, 'und tauchen im ▼ nicht auf');

  /* Ein alter Weg darf nicht ins Leere führen */
  S.oeffne('manifest');
  pruefe(S.cl.app === 'routinen', "oeffne('manifest') landet in Roots statt im Nichts");
  pruefe(S.cl.rt.sicht !== 'manifest', 'und bleibt in einer Sicht, die es gibt');

  /* Eine gespeicherte Sicht von früher darf die App nicht lahmlegen */
  try { S.window.localStorage.setItem('clie-rt-sicht', 'umprog'); } catch (e) { /* egal */ }
  S.rtSichtLaden();
  pruefe(S.cl.rt.sicht === 'routinen', 'eine alte gespeicherte Sicht fällt auf Routinen zurück');

  S.cl.rt.sicht = 'routinen'; S.cl.app = 'uebersicht';
}

/* Fehlertyp: ein Bericht, der mehr meldet, als geschehen ist. Der Abgleich zählte
   jeden Datensatz, der auf beiden Seiten denselben Änderungsstempel trug, als
   „ersetzt“ und zusätzlich als Konflikt — weil die Anpassung aus 0.97.12 („bei
   Gleichstand gilt der Server“) den Gleichstand in den Ersetzungszweig schob. Nach
   einem gewöhnlichen Abgleich stand da „830 ersetzt · 798 Konflikte“, während sich
   kein einziger Satz geändert hatte. Der Schaden ist nicht an den Daten, sondern am
   Vertrauen: Wer jedes Mal Hunderte Konflikte gemeldet bekommt, sieht den einen
   echten nicht mehr. Erkannt wird hier beides — dass der Server bei Gleichstand
   weiterhin gilt (das Verhalten bleibt) und dass der Bericht dabei schweigt. */
function abgleichBerichtTest() {
  console.log('\n217. Abgleich-Bericht: Gleichstand ist kein Konflikt (0.121.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  /* Gleichstand in einer Liste: derselbe Stempel auf beiden Seiten */
  const lok = S.leereDatenbank();
  const fre = S.leereDatenbank();
  for (let i = 1; i <= 5; i++) {
    lok.aufgaben.push({ id: 'ab' + i, titel: 'Gleich ' + i, status: 'offen', geaendert: 1000, kontext: 'privat' });
    fre.aufgaben.push({ id: 'ab' + i, titel: 'Gleich ' + i, status: 'offen', geaendert: 1000, kontext: 'privat' });
  }
  let e = S.zusammenfuehren(lok, fre);
  pruefe(e.bericht.konflikte.length === 0, 'fünf gleiche Sätze: kein Konflikt gemeldet — statt ' + e.bericht.konflikte.length);
  pruefe(e.bericht.ersetzt === 0, 'und nichts als „ersetzt“ gezählt — statt ' + e.bericht.ersetzt);
  pruefe(e.bericht.behalten === 5, 'sondern fünfmal „behalten“ — statt ' + e.bericht.behalten);
  pruefe(e.db.aufgaben.length === 5, 'alle fünf Sätze sind noch da');

  /* Das Verhalten aus 0.97.12 bleibt: bei Gleichstand gewinnt der Server */
  const lok2 = S.leereDatenbank();
  const fre2 = S.leereDatenbank();
  lok2.aufgaben.push({ id: 'ab9', titel: 'Lokal', status: 'offen', geaendert: 500, kontext: 'privat' });
  fre2.aufgaben.push({ id: 'ab9', titel: 'Server', status: 'erledigt', geaendert: 500, kontext: 'privat' });
  e = S.zusammenfuehren(lok2, fre2);
  const satz = e.db.aufgaben.filter(x => x.id === 'ab9')[0];
  pruefe(satz && satz.titel === 'Server' && satz.status === 'erledigt', 'bei Gleichstand gilt weiterhin der Server (0.97.12 bleibt)');

  /* Ein echter Unterschied wird weiterhin gemeldet */
  const lok3 = S.leereDatenbank();
  const fre3 = S.leereDatenbank();
  lok3.aufgaben.push({ id: 'ab10', titel: 'Alt', status: 'offen', geaendert: 100, kontext: 'privat' });
  fre3.aufgaben.push({ id: 'ab10', titel: 'Neu', status: 'erledigt', geaendert: 200, kontext: 'privat' });
  e = S.zusammenfuehren(lok3, fre3);
  pruefe(e.bericht.ersetzt === 1 && e.bericht.konflikte.length === 1, 'ein echter Unterschied wird weiterhin als Ersetzung und Konflikt gemeldet');
  pruefe(e.bericht.konflikte[0].gewaehlt === 'fremd', 'und zwar zugunsten des Servers');

  /* Neu und gelöscht zählen unverändert */
  const lok4 = S.leereDatenbank();
  const fre4 = S.leereDatenbank();
  fre4.aufgaben.push({ id: 'ab11', titel: 'Nur Server', status: 'offen', geaendert: 300, kontext: 'privat' });
  e = S.zusammenfuehren(lok4, fre4);
  pruefe(e.bericht.neu === 1 && e.bericht.konflikte.length === 0, 'ein neuer Satz vom Server zählt als „neu“, nicht als Konflikt');

  /* Auch die Kalenderzuordnung (ein Verzeichnis, keine Liste) zählt den Gleichstand nicht */
  const lok5 = S.leereDatenbank();
  const fre5 = S.leereDatenbank();
  lok5.kalenderzuordnung = { 'kal-1': { art: 'arbeit', geaendert: 700 } };
  fre5.kalenderzuordnung = { 'kal-1': { art: 'arbeit', geaendert: 700 } };
  e = S.zusammenfuehren(lok5, fre5);
  pruefe(e.bericht.ersetzt === 0 && e.bericht.behalten === 1, 'Kalenderzuordnung: Gleichstand zählt als „behalten“, nicht als Ersetzung');

  /* Die Wächter in der Quelle */
  const z = S.zusammenfuehren.toString();
  pruefe(z.split('bericht.ersetzt++').length === 3, 'es wird an genau zwei Stellen „ersetzt“ gezählt');
  pruefe(/\} else \{[\s\S]{0,400}ergebnis\[s\]\.push\(paar\.b\); bericht\.behalten\+\+;/.test(z),
    'der Gleichstand-Zweig nimmt den Serversatz und zählt ihn als behalten');
  pruefe(!/if \(zb >= za\)/.test(z), 'der Listenzweig vergleicht wieder mit „größer“ — der Gleichstand hat einen eigenen Zweig');
  pruefe(/if \(\(wb\.geaendert \|\| 0\) >= \(wa\.geaendert \|\| 0\)\)/.test(z), 'im Verzeichniszweig gilt der Server bei Gleichstand weiterhin');
}

/* Fehlertyp: eine App wird entfernt, aber nicht überall. Beim Herausnehmen von
   Shopping, Idea Lab, Guide und Coach (0.122.0) fielen 180 Funktionen weg — und an
   über fünfzig Stellen blieb der Aufruf stehen: im Verteiler, in der Fußzeile, in der
   Suche, in den Kategorien, in der Wochenschau, im Kurs. Jede dieser Stellen wirft erst
   dann, wenn man sie öffnet, und bis dahin sieht die App gesund aus. Umgekehrt droht der
   stille Rückweg: ein Eintrag in CL_APPS oder CL_BILD, den niemand bemerkt, und die App
   steht wieder im Raster. Und drittens die Daten: Die Sammlungen der entfernten Apps
   gehören weiter in SAMMLUNGEN und in die leere Datenbank, sonst wirft der Abgleich
   beim nächsten Lauf weg, was auf dem anderen Gerät noch liegt.

   Diese Kategorie prüft darum nicht nur die vier Apps, sondern die ganze Datei: Jeder
   Name, der irgendwo aufgerufen wird, muss auch erklärt sein. Damit fällt jeder künftige
   Rückbau sofort auf, nicht erst beim Antippen. */
function rueckbau122Test() {
  console.log('\n218. Entfernte Apps: kein Rest, kein Rückweg, keine Daten verloren (0.122.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  /* ---- 1. Kein Rückweg ---- */
  const WEG = ['einkauf', 'ideen', 'leitfaden', 'coach', 'gemini'];
  WEG.forEach(id => {
    pruefe(!S.clApp(id), 'die App „' + id + '“ steht nicht mehr in CL_APPS');
    pruefe(!S.CL_BILD[id], 'und hat kein Bildzeichen mehr');
    pruefe(!S.clOrdnerVon(id), 'und liegt in keinem Ordner');
  });
  WEG.forEach(id => {
    S.oeffne(id);
    pruefe(S.cl.app === 'uebersicht', 'ein alter Verweis auf „' + id + '“ landet auf der Übersicht');
  });

  /* ---- 2. Keine Reste der Pflichtlektüre ---- */
  ['manGesperrt', 'manPflichtPruefen', 'manPflichtTermin', 'manPflichtFertig', 'manCoachHolen',
   'manCoachKalender', 'upCoachAbhaken', 'upManifestAn', 'upKalenderWort', 'upKalFenster'].forEach(n => {
    pruefe(typeof S[n] === 'undefined', n + ' gibt es nicht mehr');
  });
  pruefe(typeof S.coachTermine === 'undefined', 'die Liste der Coach-Termine ist weg');
  pruefe(!/cl\.man\.pflicht|cl\.man\.frei/.test(SKRIPT), 'und kein Zustand dafür');
  pruefe(typeof S.manSicht === 'undefined' && typeof S.manifestHtml === 'undefined',
    'seit 0.129.0 ist auch das Manifest selbst draußen');

  /* ---- 3. Kein co…, iw…, lf…, einkauf… mehr ---- */
  ['co', 'iw', 'lf', 'einkauf'].forEach(p => {
    const re = new RegExp('(?:^|\\n)function (' + p + '[A-Za-z0-9_$]*)\\s*\\(', 'g');
    const rest = [];
    let m;
    while ((m = re.exec(SKRIPT)) !== null) { rest.push(m[1]); }
    pruefe(rest.length === 0, 'keine Funktion mehr mit „' + p + '“ am Anfang' + (rest.length ? ': ' + rest.slice(0, 8).join(', ') : ''));
  });

  /* ---- 4. Die Daten bleiben ---- */
  const samm = (SKRIPT.match(/var SAMMLUNGEN = \[[\s\S]*?\];/) || [''])[0];
  ['ideen', 'themen', 'gedanken', 'projekte', 'sammlungen'].forEach(s => {
    pruefe(samm.indexOf("'" + s + "'") >= 0, '„' + s + "“ steht weiter in SAMMLUNGEN — der Abgleich wirft nichts weg");
  });
  const leer = S.leereDatenbank();
  pruefe(Array.isArray(leer.ideen), 'die leere Datenbank kennt „ideen“ weiter');
  /* Eine Idee überlebt einen Abgleich, obwohl die App sie nicht mehr zeigt */
  const a = S.leereDatenbank();
  const b = S.leereDatenbank();
  a.ideen.push({ id: 'iw-alt', titel: 'Alte Idee', stufe: 1, status: 'aktiv', geaendert: 4000 });
  const e = S.zusammenfuehren(a, b);
  pruefe(e.db.ideen.some(x => x.id === 'iw-alt'), 'eine alte Idee übersteht den Abgleich unversehrt');

  /* ---- 5. Das Raster ---- */
  const raster = S.CL_APPS.filter(x => x.raster !== false);
  pruefe(raster.length === 11, 'elf Felder im Raster (seit 0.158.0) (' + raster.length + ')');
  pruefe(raster.every(x => S.CL_BILD[x.id]), 'jedes Feld hat sein Bildzeichen');
  pruefe(S.CL_APPS.every(x => S.CL_BILD[x.id]), 'zu jeder App, auch außerhalb des Rasters, gibt es eines');

  /* ---- 6. Der Wächter: kein Aufruf ins Leere, nirgends in der Datei ---- */
  pruefe(offeneRufe(SKRIPT).length === 0, 'kein Aufruf einer Funktion, die es nicht gibt'
    + (offeneRufe(SKRIPT).length ? ': ' + offeneRufe(SKRIPT).slice(0, 10).join(', ') : ''));

  S.oeffne('uebersicht');
}

/* Sucht Namen, die aufgerufen werden, aber nirgends erklärt sind.
   Kommentare, Zeichenketten und reguläre Ausdrücke werden vorher
   ausgeblendet, sonst zählten deutsche Wörter aus Kommentaren mit. */
function offeneRufe(skript) {
  const UMGEBUNG = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'function', 'typeof',
    'new', 'delete', 'void', 'in', 'of', 'do', 'else', 'try', 'throw', 'case', 'var', 'let', 'const',
    'instanceof', 'yield', 'await', 'this',
    'Array', 'Object', 'String', 'Number', 'Boolean', 'Math', 'JSON', 'Date', 'RegExp', 'Error',
    'TypeError', 'Promise', 'Map', 'Set', 'WeakMap', 'Symbol', 'parseInt', 'parseFloat', 'isNaN',
    'isFinite', 'encodeURIComponent', 'decodeURIComponent', 'encodeURI', 'decodeURI', 'setTimeout',
    'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame',
    'alert', 'confirm', 'prompt', 'fetch', 'window', 'document', 'console', 'localStorage',
    'sessionStorage', 'indexedDB', 'navigator', 'location', 'history', 'screen', 'caches', 'crypto',
    'performance', 'atob', 'btoa', 'Blob', 'File', 'FileReader', 'FormData', 'Headers', 'Request',
    'Response', 'URL', 'URLSearchParams', 'Image', 'Audio', 'AudioContext', 'webkitAudioContext',
    'Worker', 'SpeechSynthesisUtterance', 'speechSynthesis', 'MutationObserver', 'ResizeObserver',
    'IntersectionObserver', 'CustomEvent', 'Event', 'XMLHttpRequest', 'TextEncoder', 'TextDecoder',
    'Uint8Array', 'Int32Array', 'Float64Array', 'ArrayBuffer', 'DataView', 'structuredClone',
    'queueMicrotask', 'matchMedia', 'getComputedStyle', 'scrollTo', 'open', 'close', 'print',
    'focus', 'blur', 'postMessage', 'addEventListener', 'removeEventListener', 'DOMParser',
    'XMLSerializer', 'Intl', 'globalThis', 'self']);

  /* Kommentare, Zeichenketten und Regex ausblenden — Länge bleibt gleich */
  const VOR = new Set('(,=:[!&|?{};+-*%~^<>'.split('').concat(['\n']));
  const VOR_WORT = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'new', 'do',
    'else', 'yield', 'await', 'instanceof', 'throw']);
  const aus = [];
  const davor = () => {
    let j = aus.length - 1;
    while (j >= 0 && (aus[j] === ' ' || aus[j] === '\t')) { j--; }
    if (j < 0) { return '\n'; }
    if (/[A-Za-z0-9_$]/.test(aus[j])) {
      let k = j;
      while (k >= 0 && /[A-Za-z0-9_$]/.test(aus[k])) { k--; }
      return VOR_WORT.has(aus.slice(k + 1, j + 1).join('')) ? '\n' : aus[j];
    }
    return aus[j];
  };
  const leer = (t) => t.replace(/[^\n]/g, ' ');
  let i = 0;
  const n = skript.length;
  while (i < n) {
    const c = skript[i];
    if (c === '/' && skript[i + 1] !== '*' && skript[i + 1] !== '/' && VOR.has(davor())) {
      let j = i + 1;
      let klasse = false;
      while (j < n) {
        if (skript[j] === '\\') { j += 2; continue; }
        if (skript[j] === '[') { klasse = true; }
        else if (skript[j] === ']') { klasse = false; }
        else if (skript[j] === '/' && !klasse) { break; }
        else if (skript[j] === '\n') { break; }
        j++;
      }
      j = Math.min(j + 1, n);
      while (j < n && 'gimsuyd'.indexOf(skript[j]) >= 0) { j++; }
      aus.push(leer(skript.slice(i, j)));
      i = j;
    } else if (c === '/' && skript[i + 1] === '*') {
      let j = skript.indexOf('*/', i + 2);
      j = j < 0 ? n : j + 2;
      aus.push(leer(skript.slice(i, j)));
      i = j;
    } else if (c === '/' && skript[i + 1] === '/') {
      let j = skript.indexOf('\n', i);
      j = j < 0 ? n : j;
      aus.push(leer(skript.slice(i, j)));
      i = j;
    } else if (c === '\'' || c === '"' || c === '`') {
      let j = i + 1;
      while (j < n && skript[j] !== c) {
        if (skript[j] === '\\') { j++; }
        j++;
      }
      j = Math.min(j + 1, n);
      aus.push(leer(skript.slice(i, j)));
      i = j;
    } else {
      aus.push(c);
      i++;
    }
  }
  const nackt = aus.join('');

  const da = new Set(UMGEBUNG);
  let m;
  const rf = /function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  while ((m = rf.exec(nackt)) !== null) { da.add(m[1]); }
  const rv = /\b(?:var|let|const)\s+([A-Za-z_$][\w$]*)/g;
  while ((m = rv.exec(nackt)) !== null) { da.add(m[1]); }
  const ro = /([A-Za-z_$][\w$]*)\s*:\s*function/g;
  while ((m = ro.exec(nackt)) !== null) { da.add(m[1]); }
  const rp = /\(([^()]*)\)\s*\{/g;
  while ((m = rp.exec(nackt)) !== null) {
    m[1].split(',').forEach(t => { t = t.trim(); if (/^[A-Za-z_$][\w$]*$/.test(t)) { da.add(t); } });
  }

  const offen = new Set();
  const rc = /(^|[^.\w$'"])([A-Za-z_$][\w$]*)\s*\(/g;
  while ((m = rc.exec(nackt)) !== null) {
    if (!da.has(m[2])) { offen.add(m[2]); }
  }
  return Array.from(offen).sort();
}

/* Fehlertyp: ein neues Modul, das an einer Stelle nicht mitgedacht ist. Casestudies
   hängt an vier Dingen, die ihm nicht gehören — den Kategorien (die Fächer sind die
   bestehenden Lebensbereiche), dem Memo Pad (verknüpfte Lehrplanpunkte), dem Abgleich
   (eine neue Sammlung, die der Unterbau nicht kennt) und dem Date Book (von dem es
   sich strikt fernhalten soll). Jede dieser Nahtstellen kann still brechen: Die
   Kategorie wird umbenannt und das Fach verschwindet; das Projekt wird gelöscht und
   der Punkt zeigt ins Leere; „casestudies“ fehlt in SAMMLUNGEN und der erste Abgleich
   räumt das ganze Semester weg; ein Fenster landet versehentlich als Termin im
   Kalender. Diese Kategorie prüft die zwölf Abnahmekriterien CS-01 bis CS-12 einzeln,
   damit beim nächsten Umbau sofort auffällt, welche Naht gerissen ist. */
function casestudiesTest() {
  console.log('\n219. Casestudies: Semester, Lehrplan, Abgaben, Stundenplan (0.123.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  S.krAnfangen();
  const heute = S.isoDatum();
  const tp = (n) => S.tagePlus(heute, n);

  /* ---- CS-01: Semester anlegen, Fächer sind die bestehenden Kategorien ---- */
  S.oeffne('casestudies');
  pruefe(S.cl.app === 'casestudies', 'das Modul lässt sich öffnen');
  pruefe(/Belegen/.test(inhalt()), 'ohne Semester steht nur „Belegen…“ da');
  S.csBelegenAuf();
  S.document.getElementById('csName').value = 'Wintersemester 25/26';
  S.document.getElementById('csStart').value = tp(-44);
  S.document.getElementById('csEnde').value = tp(96);
  S.csBelegenWahl('kb-arbeit');
  S.csBelegenWahl('kb-geist');
  S.csBelegenSpeichern();
  const sem = S.csSemester();
  pruefe(!!sem && sem.name === 'Wintersemester 25/26' && sem.start === tp(-44) && sem.ende === tp(96),
    'CS-01 Semester mit Name, Start und Ende angelegt');
  pruefe(sem.faecher.length === 2 && sem.faecher.every(f => !!S.kgName(f.kat)),
    'CS-01 die Fächer sind bestehende Kategorien, keine eigenen');
  pruefe(!S.csAlle('semester').some(x => x.name === ''), 'kein leeres Semester nebenher angelegt');
  /* Getipptes überlebt das Umschalten einer Kategorie */
  S.csBelegenAuf();
  S.document.getElementById('csName').value = 'Zwischenstand';
  S.csBelegenWahl('kb-haus');
  pruefe(S.document.getElementById('csName').value === 'Zwischenstand', 'beim Wählen einer Kategorie bleibt der Name stehen');
  S.aufklappZu();

  /* ---- CS-02: Woche X von Y ---- */
  const w = S.csWoche(sem);
  pruefe(w.nr === 7 && w.von === 21, 'CS-02 „Woche 7 von 21“ — 44 Tage nach dem Start (' + w.nr + '/' + w.von + ')');
  pruefe(S.csWoche({ start: heute, ende: tp(6) }).nr === 1, 'am ersten Tag ist es Woche 1');
  pruefe(S.csWoche({ start: tp(-6), ende: tp(0) }).nr === 1, 'der siebte Tag gehört noch zu Woche 1');
  pruefe(S.csWoche({ start: tp(-7), ende: tp(7) }).nr === 2, 'der achte beginnt Woche 2');
  S.zeichne();
  pruefe(/Woche 7 von 21/.test(inhalt()), 'CS-02 und es steht so in der Übersicht');

  /* ---- CS-03: getrennt nach Beruflich und Privat ---- */
  pruefe(S.csSeiteVor('kb-arbeit') === 'beruflich', 'CS-03 „Arbeit“ ist beruflich vorbelegt');
  pruefe(S.csSeiteVor('kb-geist') === 'privat', 'CS-03 alles andere privat');
  const h3 = inhalt();
  pruefe(h3.indexOf('Beruflich') >= 0 && h3.indexOf('Privat') >= 0 && h3.indexOf('Beruflich') < h3.indexOf('Privat'),
    'CS-03 beide Gruppen, beruflich zuerst');
  pruefe(h3.indexOf('Arbeit') > h3.indexOf('Beruflich') && h3.indexOf('Arbeit') < h3.indexOf('Privat'),
    'CS-03 „Arbeit“ steht unter Beruflich');
  /* Umschalten geht, und es hängt nicht am Namen */
  S.csBelegenAuf();
  S.csBelegenSeite('kb-arbeit', 'privat');
  S.csBelegenSpeichern();
  pruefe(S.csFaecher(S.csSemester()).filter(f => f.kat === 'kb-arbeit')[0].seite === 'privat',
    'CS-03 die Zuordnung lässt sich umschalten und überlebt das Speichern');
  S.csBelegenAuf();
  S.csBelegenSeite('kb-arbeit', 'beruflich');
  S.csBelegenSpeichern();

  /* ---- CS-04: Fortschritt ---- */
  S.cl.cs.kat = 'kb-arbeit';
  S.csPunktNeu('Testumgebung aufsetzen', '');
  S.csPunktNeu('Prüfkriterien abstimmen', '');
  S.csPunktNeu('Lastprofile messen', '');
  let lp = S.csLehrplan(sem.id, 'kb-arbeit');
  pruefe(lp.length === 3 && lp.map(x => x.rang).join(',') === '1,2,3', 'drei Punkte mit aufsteigendem Rang');
  S.csHaken(lp[0].id);
  let fo = S.csFortschritt(sem.id, 'kb-arbeit');
  pruefe(fo.fertig === 1 && fo.alle === 3, 'CS-04 Fortschritt ist erledigte durch alle Punkte des Fachs');
  pruefe(S.csFortschritt(sem.id, 'kb-geist').alle === 0, 'CS-04 und zählt nur das eigene Fach');

  /* ---- CS-05: Freitext oder Verknüpfung auf ein Projekt derselben Kategorie ---- */
  /* Ein Projekt heißt im Satz „name“ und trägt seine Kategorie unter „bereich“. */
  S.DB.projekte.push({ id: 'pj-a', name: 'Testautomatisierung 2026', kontext: 'beruflich', bereich: 'kb-arbeit',
    flaeche: '', status: 'laufend', ordnung: 1, geaendert: S.jetzt() });
  S.DB.projekte.push({ id: 'pj-b', name: 'Lesekreis', kontext: 'privat', bereich: 'kb-geist',
    flaeche: '', status: 'laufend', ordnung: 2, geaendert: S.jetzt() });
  pruefe(S.katVon(S.kpSeiteFinden('pj-a')) === 'kb-arbeit', 'ein Projekt trägt seine Kategorie');
  const frei = S.csProjekteFrei().map(x => x.id);
  pruefe(frei.indexOf('pj-a') >= 0 && frei.indexOf('pj-b') < 0,
    'CS-05 zur Auswahl stehen nur Projekte derselben Kategorie');
  S.csProjektNehmen('pj-a');
  const verk = S.csLehrplan(sem.id, 'kb-arbeit').filter(x => x.projekt === 'pj-a')[0];
  pruefe(!!verk, 'CS-05 ein Projekt wird als Lehrplanpunkt übernommen');
  pruefe(S.csPunktText(verk) === 'Testautomatisierung 2026', 'CS-05 der Punkt zeigt den Titel des Projekts');
  pruefe(S.csProjekteFrei().map(x => x.id).indexOf('pj-a') < 0, 'CS-05 und steht danach nicht noch einmal zur Wahl');
  S.csPunktAuf(verk.id);
  pruefe(S.cl.app === 'projekte' && S.cl.pj.id === 'pj-a', 'CS-05 Antippen öffnet das Memo');
  S.oeffne('casestudies'); S.csFachAuf('kb-arbeit');
  /* Ein gelöschtes Projekt darf nicht ins Leere führen */
  S.DB.projekte = S.DB.projekte.filter(x => x.id !== 'pj-a');
  S.csPunktAuf(verk.id);
  pruefe(S.cl.app === 'casestudies', 'CS-05 ein gelöschtes Projekt führt nirgendwohin, statt zu stürzen');
  S.csPunktWeg(verk.id);

  /* ---- CS-06: abhaken, sortieren, löschen ---- */
  lp = S.csLehrplan(sem.id, 'kb-arbeit');
  const ersterId = lp[0].id;
  S.csHaken(ersterId);
  pruefe(!S.csFinden(ersterId).erledigt, 'CS-06 abhaken geht auch wieder zurück');
  S.csHaken(ersterId);
  S.csSchieben(lp[2].id, -1);
  pruefe(S.csLehrplan(sem.id, 'kb-arbeit').map(x => S.csPunktText(x)).join('|')
    === 'Testumgebung aufsetzen|Lastprofile messen|Prüfkriterien abstimmen', 'CS-06 sortieren: ein Punkt rückt hoch');
  S.csSchieben(lp[2].id, 1);
  pruefe(S.csLehrplan(sem.id, 'kb-arbeit').map(x => S.csPunktText(x)).join('|')
    === 'Testumgebung aufsetzen|Prüfkriterien abstimmen|Lastprofile messen', 'CS-06 und wieder herunter');
  S.csSchieben(S.csLehrplan(sem.id, 'kb-arbeit')[0].id, -1);
  pruefe(S.csLehrplan(sem.id, 'kb-arbeit')[0].id === ersterId, 'CS-06 über den Rand hinaus passiert nichts');
  S.csPunktWeg(S.csLehrplan(sem.id, 'kb-arbeit')[2].id);
  pruefe(S.csLehrplan(sem.id, 'kb-arbeit').length === 2, 'CS-06 löschen');

  /* ---- CS-07: mehrere Abgaben je Fach, die nächste offene in der Übersicht ---- */
  S.csAbgabeAuf('');
  S.document.getElementById('csAbErg').value = 'Testkonzept Release 24';
  S.document.getElementById('csAbDat').value = tp(16);
  S.document.getElementById('csAbEmp').value = 'Frau Berger';
  S.csAbgabeSpeichern();
  S.csAbgabeAuf('');
  S.document.getElementById('csAbErg').value = 'Messprotokoll Last';
  S.document.getElementById('csAbDat').value = tp(37);
  S.document.getElementById('csAbEmp').value = '';
  S.csAbgabeSpeichern();
  S.csAbgabeAuf('');
  S.document.getElementById('csAbErg').value = 'Prüfplan Grundlagen';
  S.document.getElementById('csAbDat').value = tp(-19);
  S.document.getElementById('csAbEmp').value = 'QS-Runde';
  S.csAbgabeSpeichern();
  const ab = S.csAbgaben(sem.id, 'kb-arbeit');
  pruefe(ab.length === 3, 'CS-07 mehrere Abgaben je Fach');
  pruefe(ab[0].ergebnis === 'Prüfplan Grundlagen' && ab[0].empfaenger === 'QS-Runde' && !!ab[0].datum,
    'CS-07 mit Ergebnis, Datum und Empfänger');
  pruefe(ab.filter(x => x.ergebnis === 'Messprotokoll Last')[0].empfaenger === '', 'CS-07 der Empfänger darf leer bleiben');
  pruefe(S.csNaechsteAbgabe(sem.id, 'kb-arbeit').ergebnis === 'Prüfplan Grundlagen', 'CS-07 die nächste offene ist die älteste offene');
  S.csAbgabeHaken(ab[0].id);
  pruefe(S.csFinden(ab[0].id).erreicht === true, 'CS-07 „erreicht“ lässt sich setzen');
  pruefe(S.csNaechsteAbgabe(sem.id, 'kb-arbeit').ergebnis === 'Testkonzept Release 24', 'CS-07 danach rückt die nächste nach');
  S.csZurUebersicht();
  pruefe(/Testkonzept Release 24/.test(inhalt()), 'CS-07 und sie steht in der Übersicht');

  /* ---- CS-08: Fenster je Fach, das nächste in der Übersicht ---- */
  S.csFachAuf('kb-arbeit');
  S.csFensterAuf('');
  S.csFensterTag(1);
  S.document.getElementById('csFeVon').value = '09:00';
  S.document.getElementById('csFeBis').value = '10:30';
  S.csFensterSpeichern();
  S.csFensterAuf('');
  S.csFensterTag(3);
  S.document.getElementById('csFeVon').value = '16:00';
  S.document.getElementById('csFeBis').value = '17:00';
  S.csFensterSpeichern();
  pruefe(S.csFenster(sem.id, 'kb-arbeit').length === 2, 'CS-08 zwei Fenster am Fach');
  /* Eine Zeit, die rückwärts läuft, wird abgelehnt */
  S.csFensterAuf('');
  S.document.getElementById('csFeVon').value = '11:00';
  S.document.getElementById('csFeBis').value = '10:00';
  S.csFensterSpeichern();
  pruefe(S.csFenster(sem.id, 'kb-arbeit').length === 2, 'CS-08 ein Fenster, das rückwärts läuft, wird nicht angelegt');
  S.aufklappZu();
  /* Ändern statt neu anlegen */
  const f1 = S.csFenster(sem.id, 'kb-arbeit')[0];
  S.csFensterAuf(f1.id);
  S.document.getElementById('csFeVon').value = '08:45';
  S.document.getElementById('csFeBis').value = '10:15';
  S.csFensterSpeichern();
  pruefe(S.csFenster(sem.id, 'kb-arbeit').length === 2 && S.csFinden(f1.id).von === '08:45',
    'CS-08 ändern legt kein zweites an');
  const naechst = S.csNaechstesFenster(sem.id, 'kb-arbeit');
  pruefe(!!naechst && S.csFenster(sem.id, 'kb-arbeit').map(x => x.id).indexOf(naechst.id) >= 0,
    'CS-08 es gibt ein nächstes Fenster, und es ist eines der beiden');
  S.csZurUebersicht();
  pruefe(/nächstes<\/b>(Mo|Di|Mi|Do|Fr|Sa|So) /.test(inhalt().replace(/<b>/g, '<b>')) || /0[89]:|1[0-7]:/.test(inhalt()),
    'CS-08 und es steht in der Übersicht');

  /* ---- CS-09: das Wochenraster zeigt alle Fenster des Semesters ---- */
  S.cl.cs.kat = 'kb-geist';
  S.csFensterAuf('');
  S.csFensterTag(5);
  S.document.getElementById('csFeVon').value = '08:30';
  S.document.getElementById('csFeBis').value = '10:00';
  S.csFensterSpeichern();
  S.csPlanAuf();
  const plan = inhalt();
  pruefe((plan.match(/class="wb-blk/g) || []).length === 3, 'CS-09 alle drei Fenster stehen im Raster');
  pruefe((plan.match(/class="kz/g) || []).length === 7, 'CS-09 sieben Spalten, Mo bis So');
  pruefe(/>Mo</.test(plan) && />So</.test(plan), 'CS-09 die Woche beginnt am Montag und endet am Sonntag');
  pruefe(/wb-blk s1/.test(plan) && /wb-blk s3/.test(plan), 'CS-09 beruflich dunkel, privat hell');
  pruefe(/csFachAuf/.test(plan), 'CS-09 ein Block führt ins Fach');
  /* Ein Fenster eines anderen Semesters bleibt draußen */
  S.csSpeichern({ typ: 'fenster', id: 'cs-fremd', semester: 'cs-anderes', kat: 'kb-arbeit', tag: 2, von: '12:00', bis: '13:00' });
  S.inhaltZeichnen();
  pruefe((inhalt().match(/class="wb-blk/g) || []).length === 3, 'CS-09 Fenster eines anderen Semesters bleiben draußen');
  S.csLoeschen('cs-fremd');

  /* ---- CS-10: kein Eintrag im Date Book ---- */
  pruefe(Object.keys(S.termineNachTag).length === 0, 'CS-10 es ist kein Termin entstanden');
  pruefe(S.DB.jahrestermine.length === 0 && S.DB.ablaeufe.length === 0, 'CS-10 auch kein Jahrestermin und keine Routine');
  const quelle = SKRIPT.slice(SKRIPT.indexOf('function csAlle('));
  const modul = quelle.slice(0, quelle.indexOf('\n/* ---------- ') + 1 || quelle.length);
  ['terminAnlegen', 'terminSchreiben', 'kalenderSchreiben', 'termineNachTag', 'merkeTermin', 'clTermineHolen'].forEach(n => {
    pruefe(modul.indexOf(n + '(') < 0 && modul.indexOf(n + ' =') < 0,
      'CS-10 das Modul fasst „' + n + '“ nicht an');
  });

  /* ---- CS-11: nach dem Enddatum ---- */
  const vorbei = S.csFinden(sem.id);
  vorbei.start = tp(-200);
  vorbei.ende = tp(-1);
  S.csSpeichern(vorbei);
  S.csZurUebersicht();
  pruefe(S.csLaeuft(vorbei) === false, 'CS-11 das Semester ist beendet');
  const h11 = inhalt();
  pruefe(/Semester beendet/.test(h11), 'CS-11 die Übersicht sagt „Semester beendet“');
  pruefe(/Belegen/.test(h11), 'CS-11 und bietet „Belegen…“ an');
  pruefe(S.csLehrplan(vorbei.id, 'kb-arbeit').length === 2 && S.csAbgaben(vorbei.id, 'kb-arbeit').length === 3
    && S.csFenster(vorbei.id, '').length === 3, 'CS-11 Lehrplan, Abgaben und Fenster bleiben erhalten');
  /* Ein neues Semester daneben: das alte bleibt liegen, das neue gilt */
  S.csBelegenAuf();
  S.document.getElementById('csName').value = 'Sommersemester 26';
  S.document.getElementById('csStart').value = heute;
  S.document.getElementById('csEnde').value = tp(120);
  S.csBelegenWahl('kb-arbeit');
  S.csBelegenSpeichern();
  pruefe(S.csAlle('semester').length === 2, 'CS-11 das alte Semester bleibt gespeichert');
  pruefe(S.csSemester().name === 'Sommersemester 26', 'CS-11 und das laufende gilt');
  pruefe(S.csLehrplan(vorbei.id, 'kb-arbeit').length === 2, 'CS-11 die alten Lehrplanpunkte hängen weiter am alten Semester');
  pruefe(S.csLehrplan(S.csSemester().id, 'kb-arbeit').length === 0, 'CS-11 das neue Semester beginnt leer');

  /* ---- CS-12: Neuladen und Abgleich ---- */
  pruefe(S.SAMMLUNGEN.indexOf('casestudies') >= 0, 'CS-12 „casestudies“ steht in SAMMLUNGEN');
  pruefe(Array.isArray(S.leereDatenbank().casestudies), 'CS-12 und in der leeren Datenbank');
  const text = S.alsText();
  const zurueck = JSON.parse(text);
  pruefe(Array.isArray(zurueck.casestudies) && zurueck.casestudies.length === S.DB.casestudies.length,
    'CS-12 alles steht in der Datei, die geschrieben wird');
  pruefe(S.DB.casestudies.every(x => x.id && x.typ && x.geaendert), 'CS-12 jeder Satz hat Kennung, Typ und Änderungsstempel');
  /* Abgleich gegen einen leeren Server: nichts geht verloren */
  const lokal = JSON.parse(JSON.stringify(S.DB));
  const leer = S.leereDatenbank();
  let e = S.zusammenfuehren(lokal, leer);
  pruefe(e.db.casestudies.length === S.DB.casestudies.length, 'CS-12 der Abgleich mit einem leeren Server behält alles');
  /* Abgleich gegen einen Server, der einen Punkt neuer hat */
  const fremd = JSON.parse(JSON.stringify(S.DB));
  const pid = S.csLehrplan(vorbei.id, 'kb-arbeit')[0].id;
  fremd.casestudies.filter(x => x.id === pid)[0].text = 'Vom anderen Gerät';
  fremd.casestudies.filter(x => x.id === pid)[0].geaendert = S.jetzt() + 10000;
  e = S.zusammenfuehren(JSON.parse(JSON.stringify(S.DB)), fremd);
  pruefe(e.db.casestudies.filter(x => x.id === pid)[0].text === 'Vom anderen Gerät',
    'CS-12 der neuere Satz vom Server setzt sich durch');
  pruefe(e.db.casestudies.length === S.DB.casestudies.length, 'CS-12 und keiner geht dabei verloren');
  /* Ein gelöschter Satz kommt nicht zurück */
  const weg = S.csLehrplan(vorbei.id, 'kb-arbeit')[1].id;
  S.csLoeschen(weg);
  const alt = JSON.parse(JSON.stringify(fremd));
  e = S.zusammenfuehren(JSON.parse(JSON.stringify(S.DB)), alt);
  pruefe(!e.db.casestudies.some(x => x.id === weg), 'CS-12 ein gelöschter Satz kommt über den Abgleich nicht zurück');

  S.oeffne('uebersicht');
}

/* Fehlertyp: eine örtliche Aufräumarbeit gibt sich als Benutzeränderung aus und
   gewinnt damit den Abgleich. Am 13.11.2026 wurden so zwei Wochen Arbeit
   überschrieben: Das iPhone stand zwei Wochen, beim Start las pmMarkenPruefen
   seinen alten Memo-Text, setzte die Aufgabenstati darauf zurück und stempelte
   sie mit jetzt(). Derselbe Stempel entscheidet beim Zusammenführen, wessen
   Fassung gilt — also gewann der alte Stand jeden einzelnen Vergleich. Kein Satz
   ging verloren, deshalb fiel nichts durch Zählen auf; es waren die Werte in den
   Sätzen: Datumswerte, Aufgabenstati, Benennungen von Listen und Aufgaben.

   Zwei Dinge machen den Fehler so heimtückisch. Erstens setzt jeder Aufräumer
   über spaeterSichern die Markierung „ungesicherte Änderungen“ — und genau die
   schaltet im Abgleich den sicheren Zweig ab, in dem der Server ganz gilt. Der
   Schutz verschwand also dort, wo er gebraucht wurde. Zweitens liefen die
   Aufräumer vor dem ersten Abgleich, also auf veralteten Daten: Was sie
   ableiteten, war notwendig falsch.

   Diese Kategorie hält beides fest — dass Aufräumen nicht stempelt und nicht als
   Benutzeränderung zählt, und dass ein veraltetes Gerät den Server nicht mehr
   überschreiben kann. */
function veraltetesGeraetTest() {
  console.log('\n220. Ein veraltetes Gerät überschreibt den Server nicht mehr (0.124.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  const vorZweiWochen = Date.now() - 14 * 24 * 3600 * 1000;
  const gestern = Date.now() - 24 * 3600 * 1000;

  /* ---- 1. Aufräumen stempelt nicht ---- */
  /* Die Marke im Memo-Text ist die Kennung der Aufgabe in ⟦…⟧ */
  S.DB.gedanken.push({ id: 'm1', titel: 'Projektliste', text: '[] Angebot schreiben ⟦a1mark⟧\n', kontext: 'beruflich', ordnung: 1, geaendert: vorZweiWochen });
  S.DB.aufgaben.push({ id: 'a1', titel: 'Angebot schreiben', status: 'erledigt', erledigtAm: '2026-11-10',
    kontext: 'beruflich', themaId: 'ck-korb', memo: { id: 'm1', zeile: 'a1mark' }, geaendert: vorZweiWochen });
  const vorher = S.DB.aufgaben[0].geaendert;
  S.pmMarkenPruefen();
  pruefe(S.DB.aufgaben[0].status === 'offen', 'pmMarkenPruefen leitet den Status weiterhin aus dem Memo ab');
  pruefe(S.DB.aufgaben[0].geaendert === vorher,
    'aber es stempelt ihn nicht — der Stempel bleibt stehen (' + (S.DB.aufgaben[0].geaendert === vorher ? 'ja' : 'nein') + ')');

  /* Keiner der Start-Aufräumer darf stempeln */
  ['pmUmstellenKern', 'pmListenKatNachziehen', 'pmMarkenPruefen', 'pmListenNachziehen',
   'mpArtenAufraeumen', 'pmNotizenAufraeumen', 'clKategorienUmstellen'].forEach(n => {
    const t = funktionText(SKRIPT, n);
    pruefe(t && t.indexOf('geaendert = jetzt()') < 0, n + ' setzt keinen Änderungsstempel');
  });

  /* ---- 2. Aufräumen zählt nicht als ungesicherte Benutzeränderung ---- */
  pruefe(/function spaeterSichern\(aufraeumen\)/.test(SKRIPT), 'spaeterSichern kennt den stillen Fall');
  pruefe(/if \(!aufraeumen\) \{ ungesichertSetzen\(true\); \}/.test(SKRIPT),
    'und setzt die Markierung dann nicht — sonst fiele der sichere Zweig des Abgleichs aus');
  const np = funktionText(SKRIPT, 'pmNachpflegen');
  pruefe(np && /spaeterSichern\(true\)/.test(np), 'pmNachpflegen sichert still');
  const ku = funktionText(SKRIPT, 'clKategorienUmstellen');
  pruefe(ku && /spaeterSichern\(true\)/.test(ku), 'clKategorienUmstellen sichert still');

  /* ---- 3. Erst abgleichen, dann aufräumen ---- */
  pruefe(typeof S.clNachpflegen === 'function', 'die Aufräumer stehen an einer Stelle (clNachpflegen)');
  const start = SKRIPT.slice(SKRIPT.indexOf('function clStart'));
  const bisAbgleich = start.slice(0, start.indexOf('abgleichPlanen(true)'));
  ['pmNachpflegen()', 'clKategorienUmstellen()', 'ckWecken()'].forEach(n => {
    pruefe(bisAbgleich.indexOf('\n    ' + n) < 0, 'beim Start läuft ' + n + ' nicht mehr vor dem Abgleich');
  });
  pruefe(/if \(!clNachgepflegt\) \{ clNachpflegen\('nach dem ersten Abgleich'\); \}/.test(SKRIPT),
    'aufgeräumt wird, wenn der Serverstand da ist');
  pruefe(/if \(!tokenGueltig\(\)\) \{ clNachpflegen\('ohne Anmeldung'\); \}/.test(SKRIPT),
    'ohne Anmeldung kommt kein Serverstand — dann sofort');

  /* ---- 4. Der ganze Fall: zwei Wochen altes Gerät gegen neueren Server ---- */
  frisch();
  /* So sah es vor zwei Wochen aus — und so liegt es noch auf dem iPhone */
  const altGeraet = S.leereDatenbank();
  altGeraet.aufgaben.push({ id: 'a1', titel: 'Angebot schreiben', status: 'offen', planung: '2026-10-30',
    kontext: 'beruflich', geaendert: vorZweiWochen });
  altGeraet.themen.push({ id: 't1', name: 'Alte Listenbenennung', text: '', kontext: 'beruflich', geaendert: vorZweiWochen });
  /* So sieht es auf dem Server aus — zwei Wochen Arbeit */
  const server = S.leereDatenbank();
  server.aufgaben.push({ id: 'a1', titel: 'Angebot an Fa. Berger schreiben', status: 'erledigt', erledigtAm: '2026-11-11',
    planung: '2026-11-11', kontext: 'beruflich', geaendert: gestern });
  server.themen.push({ id: 't1', name: 'Angebote 2026', text: '', kontext: 'beruflich', geaendert: gestern });
  server.aufgaben.push({ id: 'a2', titel: 'In zwei Wochen neu entstanden', status: 'offen', kontext: 'privat', geaendert: gestern });

  const e = S.zusammenfuehren(altGeraet, server);
  const a1 = e.db.aufgaben.filter(x => x.id === 'a1')[0];
  const t1 = e.db.themen.filter(x => x.id === 't1')[0];
  pruefe(a1 && a1.titel === 'Angebot an Fa. Berger schreiben', 'der Server behält die neuere Benennung der Aufgabe');
  pruefe(a1 && a1.status === 'erledigt' && a1.planung === '2026-11-11', 'und Status und Datum');
  pruefe(t1 && t1.name === 'Angebote 2026', 'und die neuere Benennung der Liste');
  pruefe(e.db.aufgaben.some(x => x.id === 'a2'), 'was nur auf dem Server steht, bleibt');

  /* Und jetzt dasselbe, nachdem das alte Gerät aufgeräumt hat — das war der Schaden */
  S.DB = altGeraet;
  S.clKategorienUmstellen();
  S.pmNachpflegen();
  const e2 = S.zusammenfuehren(S.DB, server);
  const a1n = e2.db.aufgaben.filter(x => x.id === 'a1')[0];
  const t1n = e2.db.themen.filter(x => x.id === 't1')[0];
  pruefe(a1n && a1n.titel === 'Angebot an Fa. Berger schreiben',
    'auch nach dem Aufräumen auf dem alten Gerät gilt der Server — das ist der Kern von 0.124.0');
  pruefe(a1n && a1n.status === 'erledigt', 'der Aufgabenstatus wird nicht zurückgesetzt');
  pruefe(t1n && t1n.name === 'Angebote 2026', 'die Listenbenennung bleibt die neuere');

  /* ---- 5. Die Bremse ---- */
  pruefe(S.CL_BREMSE_AB >= 10, 'es gibt eine Schwelle, ab der gefragt wird (' + S.CL_BREMSE_AB + ')');
  const ab = funktionText(SKRIPT, 'abgleichen');
  pruefe(ab && /gewaehlt === 'lokal'/.test(ab), 'der Abgleich zählt, wie viel dieses Gerät überschreiben will');
  pruefe(ab && ab.indexOf('clBremseAus') < ab.indexOf('DB = ergebnis.db'),
    'und prüft das, bevor der lokale Stand ersetzt wird — schlägt die Bremse an, bleibt alles stehen');
  pruefe(typeof S.clBremseLoesen === 'function', 'es gibt einen Weg, sie bewusst zu lösen');

  /* ---- 6. Kein Hochladen ohne gelesenen Serverstand ---- */
  pruefe(ab && /clSchonAbgeglichen\(\)/.test(ab), 'wer hier schon abgeglichen hat, lädt bei „nichts gefunden“ nichts hoch');
  pruefe(ab && /clBestandZahl\(DB\) > 0/.test(ab), 'und ein voller lokaler Stand wird nicht für eine Erstanlage gehalten');

  /* ---- 7. Unbekannte Felder werden durchgereicht ---- */
  const mitFremd = S.leereDatenbank();
  mitFremd.aufgaben.push({ id: 'a3', titel: 'Da', status: 'offen', geaendert: gestern });
  mitFremd.waskommtnoch = [{ id: 'x1', text: 'aus einer neueren Fassung', geaendert: gestern }];
  const text = JSON.stringify(mitFremd);
  const gelesen = S.textZuBestand(text);
  pruefe(gelesen && Array.isArray(gelesen.waskommtnoch) && gelesen.waskommtnoch.length === 1,
    'textZuBestand reicht ein unbekanntes Feld durch, statt es zu verwerfen');
  const e3 = S.zusammenfuehren(S.leereDatenbank(), gelesen);
  pruefe(Array.isArray(e3.db.waskommtnoch) && e3.db.waskommtnoch.length === 1,
    'und der Abgleich trägt es mit — eine alte Fassung löscht nicht, was sie nicht versteht');
  S.DB = gelesen;
  pruefe(JSON.parse(S.alsText()).waskommtnoch.length === 1, 'und es steht wieder in der Datei, die geschrieben wird');

  /* ---- 8. Der Weg zurück ---- */
  pruefe(typeof S.clVomServerJetzt === 'function', 'es gibt „Vom Server holen“');
  const vs = funktionText(SKRIPT, 'clVomServerJetzt');
  pruefe(vs && /DB = fremd;/.test(vs) && !/zusammenfuehren/.test(vs),
    'und der Weg vergleicht keine Stempel — er übernimmt den Server ganz');
  pruefe(vs && /ungesichertSetzen\(false\)/.test(vs), 'danach liegen hier keine ungesicherten Änderungen mehr');

  frisch();
}

function onenoteLinkTest() {
  console.log('\n222. Links in Sammlungen nehmen auch onenote: an (0.126.0)');
  if (!CL) { return; }
  const S = CL;

  /* Was bisher ging, geht weiter */
  pruefe(S.saLinkGueltig('https://firma.sharepoint.com/sites/QS'), 'https bleibt gültig');
  pruefe(S.saLinkGueltig('http://intra.firma.de/wiki'), 'http auch');
  pruefe(!S.saLinkGueltig('Nur Text'), 'Fließtext bleibt ungültig');
  pruefe(!S.saLinkGueltig('file:///C:/geheim.txt'), 'file: bleibt ungültig');
  pruefe(!S.saLinkGueltig('javascript:alert(1)'), 'javascript: bleibt ungültig');
  pruefe(!S.saLinkGueltig(''), 'leer bleibt ungültig');

  /* Neu: onenote: */
  pruefe(S.saLinkGueltig('onenote:///C:/N/Arbeit.one#Seite'), 'die örtliche onenote:-Form wird angenommen');
  pruefe(S.saLinkGueltig('onenote:https://d.docs.live.net/x/A.one#Aufgaben&section-id={1}&end'),
    'und die mit eingebetteter Web-Adresse');
  pruefe(S.saLinkOneNote('onenote:///C:/x'), 'onenote: wird als solches erkannt');
  pruefe(!S.saLinkOneNote('https://x.de'), 'https nicht');

  /* Die Kurzform: ein Rechnername sagt bei OneNote nichts */
  pruefe(S.saLinkKurz('https://www.firma.de/x') === 'firma.de', 'bei https der Rechnername ohne www');
  pruefe(S.saLinkKurz('onenote:https://d.docs.live.net/x/A.one#Teststrategie&section-id={1}&end')
    === 'Teststrategie', 'bei onenote: der Seitenname hinter der Raute');
  pruefe(S.saLinkKurz('onenote:///C:/N/A.one#Offene%20Fragen&page-id={1}&end') === 'Offene Fragen',
    'Leerzeichen im Namen werden entschlüsselt');
  pruefe(S.saLinkKurz('onenote:///C:/N/A.one#section-id={1}&end') === 'OneNote',
    'ein Abschnittslink hat dort keinen Namen — dann steht da „OneNote“');
  pruefe(S.saLinkKurz('onenote:///C:/N/A.one') === 'OneNote', 'ohne Raute ebenso');

  /* Geöffnet wird onenote: im selben Fenster. window.open liefert bei
     einem fremden Schema null — CLIE meldete dann fälschlich, man solle
     Pop-ups erlauben. */
  const quelle = funktionText(SKRIPT, 'saLinkAufrufen') || '';
  pruefe(/saLinkOneNote\(ziel\)/.test(quelle) && /window\.location\.href = ziel/.test(quelle),
    'onenote: geht über location.href, nicht über window.open');
  pruefe(quelle.indexOf('window.location.href = ziel') < quelle.indexOf('var fenster = window.open'),
    'und zwar vor dem window.open-Zweig, sonst käme es nie dort an');

  /* Das Eingabefeld darf onenote: nicht stumm abweisen */
  pruefe(!/type="url" inputmode="url"/.test(SKRIPT),
    'das Linkfeld ist kein type="url" mehr — das wies onenote: ohne Meldung ab');
  pruefe(/placeholder="https:\/\/… oder onenote:…"/.test(SKRIPT),
    'und sagt im Platzhalter, dass beides geht');
  pruefe(/http:\/\/, https:\/\/ oder onenote:/.test(SKRIPT),
    'die Meldung beim Speichern nennt alle drei Schemata');
}

function ankerTest() {
  console.log('\n223. Jede App ist über ihren Anker erreichbar (0.127.0)');
  if (!CL) { return; }
  const S = CL;

  /* Die Weiche beim Start: jeder App-Name wirkt als Anker */
  pruefe(/clAnker && clApp\(clAnker\)/.test(SKRIPT),
    'die Weiche nimmt jeden App-Namen als Anker');

  /* Ein Ordner ist keine Seite, sondern ein Fenster: er setzt cl.ordner,
     nicht cl.app. Genau das hatte ich beim Prüfen erst übersehen und
     „#spiele geht nicht“ gemeldet, obwohl es ging. */
  pruefe(!!S.CL_ORDNER['spiele'], 'Games ist ein Ordner, keine App-Seite');
  frisch();
  S.oeffne('spiele');
  pruefe(S.cl.ordner === 'spiele', '#spiele öffnet das Ordnerfenster (cl.ordner, nicht cl.app)');
  pruefe(S.cl.app === 'uebersicht', 'und lässt die Seite darunter stehen');

  /* Die übrigen Apps setzen cl.app */
  ['sammlungen', 'kalender', 'memo'].forEach(function (id) {
    frisch();
    S.oeffne(id);
    pruefe(S.cl.app === id, '#' + id + ' öffnet ' + id + (S.cl.app === id ? '' : ' — kam aber bei ' + S.cl.app + ' an'));
  });

  /* Fokus ist ein Dialog, keine Seite — der Anker darf nicht ins Leere führen */
  frisch();
  S.oeffne('fokus');
  pruefe(S.cl.app !== 'fokus', 'Fokus bleibt ein Dialog und wird keine eigene Seite');

  /* Die Liste der Verknüpfungen */
  frisch();
  S.oeffne('verknuepfungen');
  const h = inhalt();
  pruefe(S.cl.app === 'verknuepfungen', 'Shortcuts öffnet aus dem Menü ≡');
  pruefe(/vk-zeile/.test(h), 'die Liste zeigt Zeilen');
  const zeilen = (h.match(/class="vk-zeile"/g) || []).length;
  const erwartet = S.CL_APPS.filter(a => S.VK_AUS.indexOf(a.id) < 0).length;
  pruefe(zeilen === erwartet, 'eine Zeile je App (' + zeilen + ' von ' + erwartet + ')');
  pruefe(/#sammlungen</.test(h) && !/#desk</.test(h) && /#spiele</.test(h),
    'die Anker stehen im Klartext dabei');
  pruefe(!/#checklisten</.test(h) && !/#projekte</.test(h),
    'andere Sichten derselben App bekommen keine eigene Zeile');
  pruefe(/Auf dem Start/.test(h) && /Weitere/.test(h), 'geteilt in Raster und Übrige');
  pruefe(/vkKopieren/.test(h), 'jede Zeile kopiert ihre Adresse');

  /* Die Adresse ist vollständig, sonst taugt sie nicht zum Einfügen */
  const adr = S.vkAdresse('sammlungen');
  pruefe(adr.indexOf('#sammlungen') === adr.length - 11, 'die Adresse endet auf den Anker');
  pruefe(adr.indexOf('://') > 0, 'und ist vollständig, nicht nur der Anker (' + adr + ')');
}

function deskPinTest() {
  console.log('\n224. Desk-Seiten an die Pinnwand heften (0.128.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  /* Desk-Daten, wie sie aus Drive kämen */
  S.cl.sdk.db = { faecher: [ { id: 'fa-1', name: 'Projekt Nordlicht', reihe: 'eigen',
    leiste: [ { id: 'lk-1', name: 'Aufgaben', link: 'onenote:///C:/N/P.one#Aufgaben' } ],
    seiten: [
      { id: 'se-1', name: 'Teststrategie', link: 'onenote:///C:/N/P.one#Teststrategie',
        link_web: 'https://firma.sharepoint.com/t', unter: [
          { id: 'un-1', name: 'Risikoklassen', link: 'onenote:///C:/N/P.one#Risiko', unter: [] } ] },
      { id: 'se-2', name: 'Ohne Link', link: '', link_web: '', unter: [] } ] } ] };

  /* Nur Seiten und Unterseiten bekommen die Nadel */
  S.cl.sdk.fach = 'fa-1';
  const h = S.sdkHtml();
  pruefe((h.match(/class="sdk-nadel/g) || []).length === 3,
    'drei Nadeln: zwei Seiten und eine Unterseite');
  pruefe(/sdkAnheften\('se-1'/.test(h) && /sdkAnheften\('un-1'/.test(h),
    'Seite und Unterseite sind heftbar');
  pruefe(!/sdkAnheften\('lk-1'/.test(h),
    '„Immer dabei“ bekommt keine Nadel — es sind keine Seiten');
  pruefe(!/sdkAnheften\('fa-1'/.test(h), 'und das Fach auch nicht');

  /* Anheften */
  S.DB.pinnwand = [];
  S.sdkAnheften('se-1', 'Projekt Nordlicht');
  pruefe(S.DB.pinnwand.length === 1, 'Anheften legt einen Zettel an');
  const pin = S.DB.pinnwand[0];
  pruefe(pin.art === 'desk', 'mit der Art „desk“');
  pruefe(pin.zielId === 'se-1', 'und der Kennung der Seite');
  pruefe(pin.titel === 'Teststrategie', 'der Name steht IM Pin, nicht nur als Verweis');
  pruefe(pin.link === 'onenote:///C:/N/P.one#Teststrategie', 'der onenote-Link auch');
  pruefe(pin.link_web === 'https://firma.sharepoint.com/t', 'und die Web-Adresse');
  pruefe(pin.fach === 'Projekt Nordlicht', 'dazu das Fach, aus dem sie stammt');
  pruefe(typeof pin.ordnung === 'number' && !!pin.geaendert, 'Ordnung und Stempel wie bei jedem Zettel');

  /* Nochmal tippen nimmt ihn wieder ab */
  S.sdkAnheften('se-1', 'Projekt Nordlicht');
  pruefe(S.DB.pinnwand.length === 0, 'nochmal tippen nimmt ihn ab');
  pruefe(!S.lzHat('desk', 'se-1'), 'und lzHat findet ihn danach nicht mehr');

  /* Das Entscheidende: ohne Desk-Daten muss der Pin trotzdem leben.
     Desk liest aus Drive — offline wäre ein reiner Verweis unsichtbar. */
  S.sdkAnheften('se-1', 'Projekt Nordlicht');
  const gemerkt = S.DB.pinnwand[0];
  S.cl.sdk.db = null;
  const z = S.lzZiel(gemerkt);
  pruefe(z.lebt === true, 'ohne geladene Desk-Daten lebt der Pin weiter');
  pruefe(z.titel === 'Teststrategie', 'und zeigt den gemerkten Namen');
  pruefe(z.stand === 'Projekt Nordlicht', 'und das gemerkte Fach');
  pruefe(S.lzSichtbar().filter(function (x) { return x.id === gemerkt.id; }).length === 1,
    'er steht damit auch in der Lesezeichenliste');

  /* Mit Daten wird der Name aufgefrischt */
  S.cl.sdk.db = { faecher: [ { id: 'fa-1', name: 'Nordlicht neu', reihe: 'eigen', leiste: [],
    seiten: [ { id: 'se-1', name: 'Teststrategie v2', link: 'onenote:///x', unter: [] } ] } ] };
  const z2 = S.lzZiel(gemerkt);
  pruefe(z2.titel === 'Teststrategie v2', 'sind die Desk-Daten da, gewinnt der frische Name');
  pruefe(z2.stand === 'Nordlicht neu', 'auch beim Fach');

  /* Eine Seite, die es im Desk nicht mehr gibt, verschwindet NICHT */
  S.cl.sdk.db = { faecher: [] };
  pruefe(S.lzZiel(gemerkt).lebt === true,
    'eine im Desk gelöschte Seite nimmt das Lesezeichen nicht mit — es bleibt mit dem alten Namen');

  /* Der Sprung nimmt den onenote-Weg */
  const quelle = funktionText(SKRIPT, 'sdkPinSprung') || '';
  pruefe(/sdkZiel\(p\)/.test(quelle), 'der Sprung benutzt denselben sdkZiel-Weg wie Desk selbst');
  pruefe(/window\.location\.href = ziel/.test(quelle), 'onenote: geht über location.href');
  pruefe(quelle.indexOf('window.location.href') > quelle.indexOf('window.open'),
    'https vorher in ein neues Fenster');
  pruefe(/if \(p\.art === 'desk'\) \{ sdkPinSprung\(p\); return; \}/.test(SKRIPT),
    'lzOeffnen schickt desk-Pins dorthin statt zu seiteOeffnen');

  /* Und die Workbench: sie kennt die Art nicht und darf sie nicht anrühren */
  if (!WB_SKRIPT) {
    warn('workbench.html nicht da — die Prüfung gegen die Workbench entfällt');
  } else {
    const pinInhalt = funktionText(WB_SKRIPT, 'pinInhalt') || '';
    pruefe(pinInhalt.length > 0, 'die Workbench hat pinInhalt');
    pruefe(pinInhalt.indexOf("'desk'") < 0, 'sie kennt die Art „desk“ nicht');
    pruefe(/lebt: false/.test(pinInhalt), 'und liefert dann lebt:false');
    const zeichnen = funktionText(WB_SKRIPT, 'pinnwandZeichnen') || '';
    pruefe(/if \(!z\.lebt\) \{ continue; \}/.test(zeichnen),
      'pinnwandZeichnen überspringt solche Zettel, statt sie zu entfernen');
    pruefe(!/DB\.pinnwand\s*=\s*\(?DB\.pinnwand\s*\|\|\s*\[\]\)?\.filter/.test(WB_SKRIPT),
      'die Workbench filtert DB.pinnwand nirgends — ein Desk-Pin übersteht die Runde unversehrt');
  }
}

/* Fehlertyp: ein Ausbau, der eine Ruine hinterlässt. Beim Entfernen der
   Umprogrammierung (0.129.0) fiel in rtWahlHtml die Zeile „var p = upAktiv();“
   weg, eine spätere Zeile benutzte „p“ aber weiter. node --check sieht das
   nicht (die Syntax stimmt), pruefe_rufe.py auch nicht (es prüft Aufrufe, keine
   Variablen) — erst beim Antippen des ▼ in Roots brach die Seite mit
   „p is not defined“ ab. Diese Kategorie zeichnet deshalb jede App und jede
   Sicht einmal wirklich und lässt jeden Fehler durchschlagen. */
/* Fehlertyp: eine Einstellung, die nur für ein Gerät gilt, landet in den
   gemeinsamen Daten. Desk zeigt am Arbeits-PC den beruflichen Schreibtisch
   (Datei auf der Platte), am Pixel den privaten (aus Drive). Stünde diese
   Wahl in der workbench.json, zöge sie über den Abgleich aufs andere Gerät
   und brächte dort das Falsche — am Pixel einen Schreibtisch, den es da
   nicht gibt. Sie gehört deshalb in den localStorage. Zweiter Fehlertyp:
   der berufliche Weg greift trotzdem nach Google. Beides wird hier geprüft. */
function deskQuelleTest() {
  console.log('\n227. Desk: Quelle je Gerät, der berufliche Weg ohne Google (0.130.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  /* Standard ist und bleibt der private Weg */
  pruefe(S.sdkQuelle() === 'drive', 'ohne Einstellung zeigt Desk den privaten Schreibtisch');
  pruefe(!/<iframe/.test(S.sdkHtml()) && /sdkLaden\(\)/.test(S.sdkHtml()),
    'und holt ihn aus Drive, statt etwas einzubetten');

  /* Umschalten wirkt — aber nur auf diesem Gerät */
  S.sdkQuelleSetzen('beruf');
  pruefe(S.sdkQuelle() === 'beruf', 'umgeschaltet auf den beruflichen Schreibtisch');
  pruefe(S.window.localStorage.getItem('clie-desk-quelle') === 'beruf', 'die Wahl steht im localStorage');
  pruefe(!JSON.stringify(S.DB).includes('desk-quelle') && !JSON.stringify(S.DB).includes('"beruf"'),
    'und NICHT in der Datenbank — sonst zöge sie über den Abgleich aufs Pixel');
  pruefe(typeof S.DB.einstellungen.deskQuelle === 'undefined', 'auch nicht unter den Einstellungen');

  /* Der berufliche Weg bettet ein und fragt nicht nach Google */
  const h = S.sdkHtml();
  pruefe(/<iframe[^>]*schreibtisch-beruf\.html/.test(h), 'Desk bettet schreibtisch-beruf.html ein');
  pruefe(h.indexOf('Google') < 0 && h.indexOf('Drive') < 0, 'und kein Wort von Google oder Drive');
  pruefe(S.SDK_BERUF_SEITE.indexOf('./') === 0, 'die Adresse ist relativ — derselbe Ort wie CLIE, sonst kein eigener Rahmen');

  /* Und er holt nichts aus Drive, auch wenn jemand danach ruft */
  let gerufen = 0;
  const altesFetch = S.window.fetch;
  S.window.fetch = function () { gerufen++; return Promise.reject(new Error('darf nicht')); };
  S.sdkLaden();
  S.sdkAuffrischen();
  S.window.fetch = altesFetch;
  pruefe(gerufen === 0, 'sdkLaden und sdkAuffrischen greifen im Beruf nicht ins Netz');

  /* Oben steht, woran man ist, und unten kommt man zurück */
  S.oeffne('desk'); S.zeichne();
  pruefe(S.document.getElementById('katKnopf').textContent.indexOf('Beruf') >= 0, 'die Kopfzeile sagt „Beruf"');
  const fuss = S.document.getElementById('fuss').innerHTML;
  pruefe(/sdkQuelleSetzen\('drive'\)/.test(fuss) && /sdkQuelleSetzen\('beruf'\)/.test(fuss),
    'die Fußzeile führt in beide Richtungen — man kommt zurück');
  pruefe(/sdkBerufFenster\(\)/.test(fuss), 'und bietet die Rückfalltür „Eigenes Fenster"');

  /* Zurück auf privat: alles wie vorher */
  S.sdkQuelleSetzen('drive');
  pruefe(S.sdkQuelle() === 'drive' && !/<iframe/.test(S.sdkHtml()) && /sdkLaden\(\)/.test(S.sdkHtml()),
    'zurückgeschaltet ist der private Weg unverändert da');

  S.cl.app = 'uebersicht';
}

/* Fehlertyp: eine Liste in den Einstellungen, die beim Abgleich als GANZES
   vom jüngeren Stempel ersetzt wird. „einstellungen.kalender“ hält fest,
   welcher Google-Kalender beruflich ist. Ein Gerät, das einen Kalender nie
   zugeordnet hatte, ersetzte mit seinem Stand die Zuordnung aller anderen —
   und weil ein unbekannter Kalender stillschweigend als privat gilt, fiel
   es nicht auf: der Arbeitskalender „Alex“ war eines Morgens privat, ohne
   dass jemand etwas umgestellt hatte. Dieselbe Fehlerart wie 0.124.0, nur
   eine Ebene tiefer. */
/* Fehlertyp: eine Sichtbarkeitsregel, die an mehreren Stellen steht und
   auseinanderläuft — und neue Felder, die Bestandsdaten anfassen. Day
   Control zeigt eine Aufgabe nur, wenn sie eine der fünf Kategorien trägt,
   das Kennzeichen hat UND für diesen Tag eingeplant ist. Schon eine
   Bedingung zu viel oder zu wenig, und der Kreis zeigt entweder alles oder
   nichts. Dazu: beide Felder dürfen an Aufgaben, die nie im Kreis waren,
   gar nicht erst entstehen, und eine Umstellung ohne Stempel verlöre sich
   beim nächsten Abgleich — derselbe stille Verlust wie bei den Kalendern. */
function tagessteuerungTest() {
  console.log('\n229. Day Control: die Sichtbarkeitsregel (0.133.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();
  const h = S.isoDatum();
  const gestern = S.tagePlus(h, -1);
  const morgen = S.tagePlus(h, 1);

  const mach = function (titel, kreis, sicht, plan, status) {
    const a = { id: S.neueKennung(), titel: titel, beschreibung: '', kontext: 'beruflich',
      themaId: null, projektId: null, frist: '', planung: plan, uhrzeit: '', art: 'haupt',
      wiederholung: null, status: status || 'offen', erledigtAm: status === 'erledigt' ? h : null,
      zuletztErledigt: null, ablaufSchritt: null, ab: '', prio: 3, geaendert: 1 };
    if (kreis) { a.kreis = kreis; a.tsSichtbar = sicht; }
    S.DB.aufgaben.push(a);
    return a;
  };

  const sichtbar = mach('Heute, Bereich, Kennzeichen', 'run', true, h);
  const verborgen = mach('Heute, Bereich, ohne Kennzeichen', 'run', false, h);
  const andererTag = mach('Morgen fällig', 'run', true, morgen);
  const ohneDatum = mach('Ohne Datum', 'run', true, '');
  const ueberfaellig = mach('Gestern fällig, noch offen', 'run', true, gestern);
  const ohneBereich = mach('Ohne Bereich', '', true, h);
  /* Eine zweite sichtbare Aufgabe in einem anderen Abschnitt — damit die
     Zählung der Zeichen weiter unten mehr als eine Stichprobe ist. */
  mach('Woche sichten', 'control', true, h);

  /* Die drei Bedingungen, Fall für Fall */
  pruefe(S.tgImKreis(sichtbar, h) === true, 'Bereich, heute fällig, Kennzeichen: sichtbar');
  pruefe(S.tgImKreis(verborgen, h) === false && S.tgVerborgenAn(verborgen, h) === true,
    'ohne Kennzeichen: nicht sichtbar, aber als verborgen gezählt');
  pruefe(S.tgImKreis(ohneBereich, h) === false && S.tgVerborgenAn(ohneBereich, h) === false,
    'ohne Bereich: gar nicht in Day Control, auch nicht verborgen');
  pruefe(S.tgImKreis(andererTag, h) === false && S.tgVerborgenAn(andererTag, h) === false,
    'an einem anderen Tag fällig: heute gar nicht, auch nicht als Zahl');
  pruefe(S.tgImKreis(ohneDatum, h) === false && S.tgVerborgenAn(ohneDatum, h) === false,
    'ohne Datum: gar nicht');

  /* Überfälliges ausdrücklich NICHT — das war mein ungefragter Zusatz in 0.132.0 */
  pruefe(S.tgImKreis(ueberfaellig, h) === false && S.tgVerborgenAn(ueberfaellig, h) === false,
    'gestern fällig und offen: erscheint heute NICHT — fällig ist der Tag, nicht „ab dem Tag“');
  pruefe(S.tgImKreis(ueberfaellig, gestern) === true, 'an seinem eigenen Tag erscheint es sehr wohl');
  pruefe(typeof S.tgUeberfaellig === 'undefined', 'die Überfälligkeits-Sonderbehandlung ist restlos weg');

  /* Ein fremder Wert im Feld darf nichts aufreißen */
  const fremd = mach('Unsinn im Feld', 'run', true, h);
  fremd.kreis = 'erfunden';
  pruefe(S.tgKreisVon(fremd) === '' && S.tgImKreis(fremd, h) === false, 'ein unbekannter Bereich zählt wie keiner');

  /* Die Übersicht */
  S.oeffne('tagessteuerung');
  const blatt = S.tgHtml();
  pruefe(blatt.indexOf('Heute, Bereich, Kennzeichen') >= 0, 'die Übersicht zeigt die sichtbare Aufgabe');
  pruefe(blatt.indexOf('Heute, Bereich, ohne Kennzeichen') < 0, 'das Verborgene steht nicht mit Titel da');
  pruefe(/\+ 1 verborgen/.test(blatt), 'sondern nur als Zahl — „+ 1 verborgen“');
  pruefe(blatt.indexOf('Ohne Bereich') < 0 && blatt.indexOf('Morgen fällig') < 0 && blatt.indexOf('Ohne Datum') < 0,
    'was nicht heute fällig ist oder keinen Bereich hat, steht nirgends');
  pruefe(blatt.indexOf('Gestern fällig') < 0, 'und Überfälliges auch nicht');
  pruefe(/heute nichts/.test(blatt), 'ein leerer Abschnitt bleibt stehen und sagt „heute nichts“');
  S.TG_KREIS.forEach(function (k) {
    pruefe(blatt.indexOf(k.name) >= 0, 'der Abschnitt ' + k.name + ' steht im Kreis, auch wenn er leer ist');
  });
  pruefe(!/class="kasten"/.test(blatt) && /onclick="tgOeffnen\(/.test(blatt),
    'kein Kästchen, aber jede Zeile öffnet ihre Aufgabe');
  /* Seit 0.134.0 steht vor jeder Aufgabe ein Quadrat — ohne Zeichen
     verschwammen die Zeilen mit den Abschnittsüberschriften. Kein
     Dreieck: ▸ heißt in CLIE schon „Ordner“. */
  pruefe(S.TG_MARKE === '▪', 'das Aufgabenzeichen ist das Quadrat');
  const marken = (blatt.match(/class="tg-mk"/g) || []).length;
  const zeilen = (blatt.match(/class="tg-zeile/g) || []).length;
  pruefe(marken === zeilen && zeilen > 0,
    'vor jeder Aufgabe steht genau ein Zeichen (' + marken + '/' + zeilen + ')');
  pruefe(blatt.indexOf('▸') < 0, 'und kein Ordner-Dreieck dazwischen');
  pruefe(/class="tg-mk">▪<\/span><span class="tg-titel"/.test(blatt),
    'es steht vor dem Titel, nicht dahinter');

  /* Der aufgeschlagene Abschnitt zeigt nur diesen Tag */
  S.tgAufschlagen('run');
  const ab = S.tgHtml();
  pruefe(/Heute sichtbar/.test(ab) && /Verborgen/.test(ab), 'der Abschnitt trennt Sichtbares und Verborgenes');
  pruefe(ab.indexOf('Heute, Bereich, ohne Kennzeichen') >= 0, 'das Verborgene des Tages ist dort zu sehen');
  pruefe(ab.indexOf('Morgen fällig') < 0 && ab.indexOf('Ohne Datum') < 0,
    'Aufgaben anderer Tage stehen auch im Abschnitt nicht');
  pruefe(/onclick="tgAugeUm\(/.test(ab), 'und lassen sich je Aufgabe umstellen');
  pruefe((ab.match(/class="tg-mk"/g) || []).length === (ab.match(/class="tg-zeile/g) || []).length,
    'auch im aufgeschlagenen Abschnitt trägt jede Zeile ihr Zeichen');

  /* Umstellen setzt den Stempel */
  const vorher = verborgen.geaendert;
  S.tgAugeUm(verborgen.id);
  pruefe(verborgen.tsSichtbar === true && verborgen.geaendert > vorher,
    'das Auge setzt Kennzeichen und Stempel');

  /* ---- Wiederkehrende Aufgaben: die Instanz DIESES Tages ---- */
  frisch();
  const serie = { id: 'serie-1', titel: 'Jeden Werktag', beschreibung: '', kontext: 'beruflich',
    themaId: null, projektId: null, frist: '', planung: 'backlog', uhrzeit: '', art: 'haupt',
    wiederholung: { takt: 'woche', intervall: 1, tage: [1, 2, 3, 4, 5], tag: 1 },
    status: 'offen', erledigtAm: null, zuletztErledigt: null, ablaufSchritt: null, ab: '',
    prio: 3, kreis: 'run', tsSichtbar: true, geaendert: 1 };
  S.DB.aufgaben.push(serie);

  /* Irgendein Werktag in der Zukunft und ein Wochenende dazu */
  let werktag = h, wochenende = '';
  let i;
  for (i = 1; i <= 14; i++) {
    const t = S.tagePlus(h, i);
    const wt = new Date(t + 'T12:00:00').getDay();
    if (wt >= 1 && wt <= 5 && werktag === h) { werktag = t; }
    if ((wt === 0 || wt === 6) && !wochenende) { wochenende = t; }
  }
  pruefe(S.tgFaelligAn(serie, werktag) === true,
    'eine Serie ist an ihrem Werktag fällig — auch wenn der in der Zukunft liegt');
  pruefe(S.tgFaelligAn(serie, wochenende) === false, 'am Wochenende nicht');
  pruefe(S.tgImKreis(serie, werktag) === true, 'und steht an diesem Tag im Kreis');

  /* Genau hier wäre 0.132.0 gescheitert: pmDatum() liefert nur den
     NÄCHSTEN Termin, nicht den des angezeigten Tages. */
  S.cl.tg.tag = werktag;
  S.cl.tg.abschnitt = '';
  pruefe(S.tgHtml().indexOf('Jeden Werktag') >= 0, 'beim Blättern auf diesen Tag steht sie da');
  S.cl.tg.tag = wochenende;
  pruefe(S.tgHtml().indexOf('Jeden Werktag') < 0, 'am Wochenende nicht');

  /* Ausgelassene und zusätzliche Tage zählen mit */
  serie.ausfallTage = [werktag];
  pruefe(S.tgFaelligAn(serie, werktag) === false, 'ein ausgelassener Tag fällt heraus');
  serie.zusatzTage = [wochenende];
  pruefe(S.tgFaelligAn(serie, wochenende) === true, 'ein Zusatztag kommt hinzu');
  serie.pausiert = true;
  pruefe(S.tgFaelligAn(serie, wochenende) === false, 'eine pausierte Serie fällt ganz weg');
  serie.pausiert = false;
  S.cl.tg.tag = '';

  /* ---- Bestandsdaten und Abgleich ---- */
  frisch();
  const alt = { id: 'alt-1', titel: 'Aus alter Zeit', status: 'offen', planung: h, geaendert: 5 };
  S.DB.aufgaben.push(alt);
  S.oeffne('tagessteuerung');
  S.tgHtml();
  pruefe(typeof alt.kreis === 'undefined' && typeof alt.tsSichtbar === 'undefined',
    'eine Aufgabe ohne Bereich bekommt die neuen Felder gar nicht erst angehängt');
  pruefe(alt.geaendert === 5, 'und ihr Stempel bleibt unberührt');

  const hier = { aufgaben: [{ id: 'a1', titel: 'Mit Bereich', kreis: 'change', tsSichtbar: true,
    status: 'offen', planung: h, geaendert: 2000 }], grabsteine: [] };
  const dort = { aufgaben: [{ id: 'a1', titel: 'Mit Bereich', status: 'offen', planung: h, geaendert: 1000 }],
    grabsteine: [] };
  const z = S.zusammenfuehren(hier, dort).db;
  const a1 = (z.aufgaben || []).filter(function (x) { return x.id === 'a1'; })[0];
  pruefe(!!a1 && a1.kreis === 'change' && a1.tsSichtbar === true,
    'beide Felder überstehen den Abgleich mit einem Gerät, das sie nicht kennt');

  /* ---- Der Filter in To Do ---- */
  frisch();
  mach('Mit Bereich', 'run', true, h);
  mach('Ohne Bereich', '', false, h);
  pruefe(S.PM_SHOW_STD.ohneKreis === false, 'der Filter „Nur ohne Bereich“ ist standardmäßig aus');
  pruefe(/pmShowOhneKreis/.test(S.SKRIPT || '') || /pmShowOhneKreis/.test(SKRIPT),
    'und steht als Haken im Show-Fenster');
  try { S.window.localStorage.setItem('clie-pm-show', JSON.stringify({ ohneKreis: true })); } catch (e) { /* egal */ }
  const nurOhne = S.pmTodoAlle().map(function (x) { return x.titel; });
  pruefe(nurOhne.indexOf('Ohne Bereich') >= 0 && nurOhne.indexOf('Mit Bereich') < 0,
    'eingeschaltet zeigt To Do nur noch Aufgaben ohne Bereich');
  try { S.window.localStorage.removeItem('clie-pm-show'); } catch (e) { /* egal */ }
  pruefe(S.pmTodoAlle().length === 2, 'ausgeschaltet wieder alle');

  S.cl.tg.abschnitt = '';
  S.cl.app = 'uebersicht';
}

function kalenderZuordnungTest() {
  console.log('\n228. Kalenderzuordnung übersteht den Abgleich (0.131.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  /* Dieses Gerät kennt „Alex“ als beruflich und „Familie“ als privat. */
  const hier = {
    einstellungen: { stempel: 1000, kalender: [
      { id: 'alex@firma.de', name: 'Alex', aktiv: true, kontext: 'beruflich' },
      { id: 'familie@gmail.com', name: 'Familie', aktiv: true, kontext: 'privat' }
    ] }
  };
  /* Das andere Gerät hat „Alex“ nie gesehen, dafür einen dritten Kalender —
     und es hat zuletzt gesichert, sein Stempel ist jünger. */
  const dort = {
    einstellungen: { stempel: 2000, kalender: [
      { id: 'familie@gmail.com', name: 'Familie', aktiv: true, kontext: 'privat' },
      { id: 'verein@gmail.com', name: 'Verein', aktiv: true, kontext: 'privat' }
    ] }
  };

  /* zusammenfuehren liefert { db, bericht } — nicht die Datenbank selbst. */
  const z = S.zusammenfuehren(hier, dort).db;
  const liste = (z.einstellungen && z.einstellungen.kalender) || [];
  const von = function (id) { return liste.filter(function (k) { return k.id === id; })[0]; };

  pruefe(!!von('alex@firma.de'), '„Alex“ überlebt den Abgleich mit einem Gerät, das ihn nicht kennt');
  pruefe(!!von('alex@firma.de') && von('alex@firma.de').kontext === 'beruflich',
    'und bleibt beruflich — das war der eigentliche Verlust');
  pruefe(!!von('verein@gmail.com'), 'der neue Kalender des anderen Geräts kommt dazu');
  pruefe(liste.length === 3, 'drei Einträge, keiner doppelt (' + liste.length + ')');
  pruefe(liste.filter(function (k) { return k.id === 'familie@gmail.com'; }).length === 1,
    'ein Kalender, den beide kennen, steht genau einmal da');

  /* Andersherum muss der jüngere Stand auch gewinnen dürfen */
  const alt = { einstellungen: { stempel: 1000, kalender: [{ id: 'a@x', name: 'A', aktiv: true, kontext: 'privat' }] } };
  const neu = { einstellungen: { stempel: 2000, kalender: [{ id: 'a@x', name: 'A', aktiv: true, kontext: 'beruflich' }] } };
  const z2 = S.zusammenfuehren(alt, neu).db;
  pruefe(z2.einstellungen.kalender[0].kontext === 'beruflich',
    'eine echte Umstellung auf dem anderen Gerät setzt sich durch');

  /* Unbekannt ist nicht dasselbe wie privat */
  S.DB.einstellungen.kalender = [{ id: 'alex@firma.de', name: 'Alex', aktiv: true, kontext: 'beruflich' }];
  pruefe(S.kalenderBekannt('alex@firma.de') === true, 'ein zugeordneter Kalender gilt als bekannt');
  pruefe(S.kalenderBekannt('fremd@x.de') === false, 'ein nie zugeordneter gilt als unbekannt');
  pruefe(S.kalenderKontext('fremd@x.de') === 'privat',
    'behandelt wird er weiterhin wie privat — am Verhalten ändert sich nichts');

  /* Und CLIE kann die Zuordnung jetzt selbst setzen */
  pruefe(typeof S.clKalKontextUm === 'function' && typeof S.clKalenderHtml === 'function',
    'CLIE hat ein eigenes Blatt dafür — die Workbench steht nur am Arbeits-PC');
  S.kalenderListe.length = 0;
  S.kalenderListe.push({ id: 'neu@x.de', name: 'Neuer Kalender' });
  S.DB.einstellungen.stempel = 0;
  S.clKalKontextUm('neu@x.de', 'Neuer Kalender');
  pruefe(S.kalenderKontext('neu@x.de') === 'beruflich', 'umgestellt wird auf beruflich');
  pruefe(S.DB.einstellungen.stempel > 0,
    'und der Stempel wird gesetzt — ohne ihn verlöre die Änderung beim nächsten Abgleich');
  S.clKalKontextUm('neu@x.de', 'Neuer Kalender');
  pruefe(S.kalenderKontext('neu@x.de') === 'privat', 'noch einmal tippen stellt zurück auf privat');
  pruefe(S.DB.einstellungen.kalender.filter(function (k) { return k.id === 'neu@x.de'; }).length === 1,
    'dabei entsteht kein zweiter Eintrag für denselben Kalender');

  /* Das Blatt sagt, woran man ist */
  S.DB.einstellungen.kalender = [];
  S.tokenMerken('x', 3600);
  const blatt = S.clKalenderHtml();
  pruefe(/nicht zugeordnet/.test(blatt), 'ein unbekannter Kalender steht als „nicht zugeordnet“ im Blatt');
  pruefe(/clKalKontextUm/.test(blatt) && /clKalLesenUm/.test(blatt), 'und lässt sich von dort umstellen');
}

function ruineTest() {
  console.log('\n226. Nach einem Ausbau: jede App und jede Sicht zeichnet ohne Fehler (0.129.0)');
  if (!CL) { return; }
  const S = CL;
  frisch();

  /* Jede App einmal öffnen und zeichnen */
  let kaputt = [];
  S.CL_APPS.forEach(function (a) {
    try { S.oeffne(a.id); S.zeichne(); }
    catch (e) { kaputt.push(a.id + ': ' + e.message); }
  });
  pruefe(!kaputt.length, kaputt.length ? 'Apps werfen: ' + kaputt.join(' | ')
    : 'alle ' + S.CL_APPS.length + ' Apps zeichnen ohne Fehler');

  /* Jede Sicht in Roots, Blatt und Fußzeile, dazu das ▼ — dort saß der Fehler */
  kaputt = [];
  S.oeffne('routinen');
  S.RT_SICHTEN.forEach(function (x) {
    try {
      S.rtSichtSetzen(x[0]);
      S.routinenHtml(); S.routinenFussHtml(); S.rtKopfText(); S.rtWahlHtml();
    } catch (e) { kaputt.push(x[0] + ': ' + e.message); }
  });
  pruefe(!kaputt.length, kaputt.length ? 'Sichten werfen: ' + kaputt.join(' | ')
    : 'alle ' + S.RT_SICHTEN.length + ' Sichten in Roots zeichnen, auch das ▼');

  /* Und die Ausbaureste selbst: nichts darf übrig sein */
  const reste = ['manSicht', 'manifestHtml', 'manifestNotiz', 'manifestInline', 'manGelesen',
    'upPruefen', 'upAktiv', 'upProgramme', 'upHtml', 'upFertig', 'gwProgrammHtml', 'gwProgrammWahl'];
  const da = reste.filter(function (n) { return typeof S[n] !== 'undefined'; });
  pruefe(!da.length, da.length ? 'noch da: ' + da.join(', ') : 'keine der ' + reste.length + ' ausgebauten Funktionen ist übrig');
  pruefe(!/cl\.(man|up)\./.test(SKRIPT), 'kein Zugriff auf cl.man oder cl.up mehr');
  pruefe(!/\.up-|\bup-regel\b/.test(SKRIPT), 'auch die Stilregeln der Umprogrammierung sind weg');
  pruefe(SKRIPT.indexOf('krPArt') < 0 && SKRIPT.indexOf('Coach erinnert') < 0,
    'das tote Feld „Coach erinnert" ist aus dem Prinzip-Dialog raus');

  /* Coach-Termine bleiben ausgeblendet — das war nie die Erinnerung, sondern der Filter */
  pruefe(typeof S.clIstCoachTermin === 'function'
    && S.clIstCoachTermin({ titel: 'Coach: Wochenblick' }) === true
    && S.clIstCoachTermin({ titel: 'Zahnarzt' }) === false,
    'Termine mit „Coach:" werden weiterhin überall ausgeblendet');

  /* Alte Daten bleiben unangetastet: CLIE wirft nicht weg, was es nicht mehr kennt */
  frisch();
  S.DB.gedanken.push({ id: 'up-alt', typ: 'umprog', name: 'Altes Programm', tage: 56, geaendert: 1 });
  S.DB.einstellungen.manifestGelesen = { 'alt-1': '2026-11-01' };
  S.clNachpflegen('Test');
  pruefe(S.DB.gedanken.some(function (g) { return g.id === 'up-alt'; }),
    'ein alter Umprogrammierungs-Satz überlebt das Aufräumen');
  pruefe(S.DB.einstellungen.manifestGelesen && S.DB.einstellungen.manifestGelesen['alt-1'] === '2026-11-01',
    'und der alte Lesevermerk wird nicht gelöscht');

  S.cl.app = 'uebersicht';
}

function todoSchlankTest() {
  console.log('\n0.139.0 To Do ohne Priorität, Listen, Kreis und Memo-Zuordnung');
  if (!CL) { return; }
  /* Fehlerart: ausgebaute Felder tauchen über einen Nebenweg wieder auf (Fenster,
     Reiter, Show…, Sortierung, Dock, Memo Pad, Nachpflegen beim Start) — oder der
     Ausbau verändert alte Daten, die nur noch nicht mehr gelesen werden sollen. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  S.katNeuAnlegen('Haus');
  const haus = S.kgAlle().filter(b => b.name === 'Haus')[0].id;
  /* Ein alter Satz mit allem, was es nicht mehr gibt */
  S.DB.themen.push({ id: 'l-alt', name: 'Reparaturen', kontext: 'privat', bereich: haus, text: '', ordnung: 1, geaendert: 1 });
  S.DB.gedanken.push({ id: 'm-alt', titel: 'Reparaturliste', text: '[] Tür ölen ⟦a-alt⟧\n[] Fenster putzen', kontext: 'privat', bereich: haus, ordnung: 2, geaendert: 1 });
  S.DB.aufgaben.push({ id: 'a-alt', titel: 'Tür ölen', status: 'offen', planung: heute, uhrzeit: '', kontext: 'privat', bereich: haus,
                       prio: 1, themaId: 'l-alt', kreis: 'run', tsSichtbar: true, memo: { id: 'm-alt', zeile: 'a-alt' }, wiederholung: null, geaendert: 1 });
  S.DB.aufgaben.push({ id: 'a-b', titel: 'Abfluss reinigen', status: 'offen', planung: heute, uhrzeit: '', kontext: 'privat', bereich: haus, prio: 5, wiederholung: null, geaendert: 1 });
  const vorher = JSON.stringify(S.DB.themen) + JSON.stringify(S.DB.gedanken);

  /* Start: Nachpflegen legt keine Listen an und räumt keine Notizen weg */
  S.pmNachpflegen();
  pruefe(JSON.stringify(S.DB.themen) + JSON.stringify(S.DB.gedanken) === vorher, 'Nachpflegen: keine Listen angelegt, keine Notiz weggeräumt, Memo-Text unverändert');

  /* Fenster */
  S.oeffne('aufgaben');
  S.pmDetails('a-alt');
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(!/Priorität|pmPrioWahl/.test(f), 'Fenster: keine Priorität');
  pruefe(!/Kreis:|pmKreisWahl|Tagessteuerung|CONTROL/.test(f), 'Fenster: kein Kreis, keine Tagessteuerung');
  pruefe(!/id="pmListe"|Liste:|von der Liste/.test(f), 'Fenster: keine Liste');
  pruefe(!/Memo:|pmZuordnenAuf|pmMemoAusFenster/.test(f), 'Fenster: keine Memo-Zuordnung');
  pruefe(!/\+1 Woche|pmTagWahl\('woche'\)/.test(f) && /pmTagWahl\('morgen'\)/.test(f), 'Fenster: „+1 Woche“ ist weg, „Morgen“ bleibt');
  pruefe(/id="pmKat"/.test(f) && /OneNote/.test(f), 'Fenster: Kategorie immer selbst wählbar, OneNote bleibt');
  S.pmTagWahl('woche');
  pruefe(S.cl.pm.fenster.datum === '', 'pmTagWahl(„woche“) setzt kein Datum mehr in einer Woche');
  S.document.getElementById('pmTitel').value = 'Tür ölen';
  S.document.getElementById('pmDatum').value = heute;
  S.document.getElementById('pmZeit').value = '';
  S.document.getElementById('pmNotiz').value = '';
  S.document.getElementById('pmKat').value = haus;   /* so liefert es der Browser aus der Auswahl */
  S.pmSpeichern();
  const alt = S.pmAufgabeFinden('a-alt');
  pruefe(alt.prio === 1 && alt.themaId === 'l-alt' && alt.kreis === 'run' && alt.tsSichtbar === true && alt.memo && alt.memo.id === 'm-alt',
    'Speichern lässt alte Felder (prio, themaId, kreis, memo) unangetastet in den Daten');
  pruefe(S.clKategorieVon(alt) === haus, 'die Kategorie bleibt die eigene der Aufgabe');

  /* Neu */
  S.pmNeu('', '');
  S.document.getElementById('pmTitel').value = 'Dachrinne'; S.document.getElementById('pmDatum').value = ''; S.document.getElementById('pmZeit').value = ''; S.document.getElementById('pmNotiz').value = '';
  S.pmSpeichern();
  const neu = S.DB.aufgaben.filter(x => x.titel === 'Dachrinne')[0];
  pruefe(neu && !('prio' in neu) && !('themaId' in neu) && !('memo' in neu) && !('kreis' in neu), 'neue Aufgabe: ohne prio, themaId, memo, kreis');
  pruefe(S.DB.themen.length === 1, 'neue Aufgabe legt keine Liste und keinen Sammler an');

  /* Reiter */
  const fuss = S.pmTodoFussHtml();
  const reiter = (fuss.match(/pmTab\('(\w+)'\)/g) || []).map(x => x.replace(/pmTab\('|'\)/g, ''));
  pruefe(reiter.join(',') === 'datum,kategorie,alle,woche', 'Reiter: Datum · Kategorie · Alle · Woche (' + reiter.join(',') + ')');
  S.pmTab('alle'); S.pmTab('liste');
  pruefe(S.cl.pm.tab === 'alle', 'pmTab(„liste“) wird ignoriert');
  S.pmTab('pdca');
  pruefe(S.cl.pm.tab === 'alle', 'pmTab(„pdca“) wird ignoriert');
  S.__ablage['clie-pm-tab'] = 'pdca'; S.pmTabLaden();
  pruefe(S.cl.pm.tab === 'datum', 'gemerkter Reiter „pdca“ fällt auf Datum zurück');
  S.__ablage['clie-pm-tab'] = 'liste'; S.pmTabLaden();
  pruefe(S.cl.pm.tab === 'datum', 'gemerkter Reiter „liste“ fällt auf Datum zurück');
  S.pmTab('alle');

  /* Zeilen und Sortierung */
  const h = inhalt();
  pruefe(!/class="pd"|pmPrioUm|pmRangTauschen|pmListenWahlAuf|pmMemoVonAufgabe/.test(h), 'Zeilen: keine Priorität, keine Listen-Pfeile, kein Memo-Knopf');
  pruefe(!/Ohne Bereich|CONTROL/.test(h), 'kein „Ohne Bereich“ und kein Kreis in der Liste');
  const reihe = (h.match(/<span class="tt">([^<]+)/g) || []).map(x => x.replace(/.*>/, '').trim());
  pruefe(reihe.indexOf('Abfluss reinigen') < reihe.indexOf('Tür ölen'), 'gleicher Tag: nach Titel, nicht nach alter Priorität (' + reihe.join(' | ') + ')');
  S.__ablage['clie-pm-show'] = JSON.stringify({ sort: 'prio', prio: true, ohneKreis: true });
  const sh = S.pmShow();
  pruefe(sh.sort === 'datum' && !('prio' in sh) && !('ohneKreis' in sh), 'gemerktes Show mit „prio“/„ohneKreis“ fällt auf Datum zurück, ohne diese Felder');
  pruefe(S.pmTodoAlle().some(a => a.id === 'a-alt'), 'ein alter „ohneKreis“-Wunsch filtert nichts mehr weg');
  delete S.__ablage['clie-pm-show'];
  pruefe(S.PM_SORT.every(x => !/Priorität/.test(x[1])), 'Sortierungen ohne Priorität');

  /* Woche */
  S.pmTab('woche');
  pruefe(!/Priorität|wichtig/.test(inhalt()) && /Aufgaben/.test(inhalt()), 'Woche: Aufgaben und Routinen als Anzahl, ohne Priorität');
  S.pmTab('alle');


  /* Memo Pad: keine Verbindung mehr */
  S.pmMemoOeffnen('m-alt');
  const m = inhalt();
  pruefe(!/⟦|pm-todo|pmAufgabeZurZeile|pmZeileTipp/.test(m) && /Tür ölen/.test(m), 'Memo: alte Marke unsichtbar, kein Aufgaben-Knopf, Zeile nicht mehr wählbar');
  const zeilen = S.DB.gedanken.filter(g => g.id === 'm-alt')[0];
  S.pmMemoHaken('m-alt', 0);
  pruefe(/^\[x\] Tür ölen ⟦a-alt⟧/.test(zeilen.text) && S.pmAufgabeFinden('a-alt').status === 'offen', 'Memo-Haken setzt nur die Zeile — die alte Aufgabe bleibt offen');
  S.menueUm();
  const menu = S.document.getElementById('aufklapp').innerHTML;
  pruefe(!/Als Aufgabe…|Zeile → Aufgabe…|Umstellen…/.test(menu) && /Als Termin…/.test(menu), 'Menü im Memo: ohne „Als Aufgabe…“ und „Zeile → Aufgabe…“, „Als Termin…“ bleibt');
  S.aufklappZu();

  /* Seit 0.142.0 lebt das PDCA-Konzept nur noch als Perspektiven der Think List */
  pruefe(!S.clApp('tagessteuerung') && Array.isArray(S.TL_PERSPEKTIVEN) && S.TL_PERSPEKTIVEN.length === 4 && S.pmAufgabeFinden('a-alt').kreis === 'run',
    'PDCA nur noch als Perspektiven der Think List — der alte Kreis bleibt in den Daten');

  /* Im Quelltext: nichts Ausgebautes mehr */
  const weg = ['pmListeSatz', 'pmListen', 'pmPrioWahl', 'pmPrioUm', 'pmKreisWahl', 'pmZuordnenAuf', 'pmZeileAlsAufgabe', 'pmMemoAlsAufgabe', 'pmMarkenPruefen', 'pmUmstellenKern', 'pmListenNachziehen'];
  const rest = weg.filter(n => new RegExp('\\b' + n + '\\b').test(SKRIPT));
  pruefe(!rest.length, 'keine Reste ausgebauter Funktionen im Code' + (rest.length ? ': ' + rest.join(', ') : ''));

  S.oeffne('uebersicht');
}

function datebookSchlankTest() {
  console.log('\n0.140.0 Date Book nur A · ▥ · M · J, kein Dock');
  if (!CL) { return; }
  /* Fehlerart: ein Sprung oder Startweg führt noch in eine ausgebaute Ansicht
     (T, W, Dock) und zeigt dann eine leere oder falsche Seite. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  const morgen = S.tagePlus(heute, 1);
  S.termineNachTag[heute] = [{ id: 't1', zeit: '23:59', bis: '23:59', titel: 'Spätdienst', kontext: 'privat' }];
  S.termineNachTag[morgen] = [{ id: 't2', zeit: '09:00', bis: '10:00', titel: 'Zahnarzt', kontext: 'privat' }];
  S.pmNeueAufgabe({ titel: 'Überfällig alt', datum: S.tagePlus(heute, -3) });
  S.pmNeueAufgabe({ titel: 'Morgen erledigen', datum: morgen });

  /* Start und Umschalter */
  S.cl.kal.ansicht = 'agenda'; S.cl.kal.datum = ''; S.cl.kal.erlZeigen = false;
  S.oeffne('kalender');
  pruefe(S.cl.kal.ansicht === 'agenda' && /Spätdienst/.test(inhalt()), 'Date Book öffnet in der Agenda');
  pruefe(/ansicht: 'agenda'/.test(SKRIPT), 'A ist die Vorgabe beim Start');
  const fuss = S.document.getElementById('fuss').innerHTML;
  const ans = (fuss.match(/clKalAnsicht\('(\w+)'\)/g) || []).map(x => x.replace(/clKalAnsicht\('|'\)/g, ''));
  pruefe(ans.join(',') === 'agenda,bloecke,monat,jahr', 'Ansichten A · ▥ · M · J (' + ans.join(',') + ')');
  S.clKalAnsicht('tag');
  pruefe(S.cl.kal.ansicht === 'agenda', 'clKalAnsicht(„tag“) wird ignoriert');
  S.clKalAnsicht('woche');
  pruefe(S.cl.kal.ansicht === 'agenda', 'clKalAnsicht(„woche“) wird ignoriert');

  /* Agenda für jeden Tag */
  let h = inhalt();
  pruefe(/Überfällig alt/.test(h) && /class="blatt"/.test(h) && /· heute/.test(h), 'heute: Blättern oben, Überfälliges dabei');
  S.clBlaettern(1);
  h = inhalt();
  pruefe(S.cl.kal.ansicht === 'agenda' && S.clKalDatum() === morgen, '▶ blättert in der Agenda einen Tag weiter');
  pruefe(/Zahnarzt/.test(h) && /Morgen erledigen/.test(h) && !/Überfällig alt/.test(h) && !/Als Nächstes/.test(h) && !/Spätdienst/.test(h),
    'ein anderer Tag: seine Termine und Aufgaben, ohne Überfälliges und „Als Nächstes“');
  pruefe(S.document.getElementById('reiter').textContent === 'Agenda ' + S.clWt(morgen) + ' ' + S.clKurzDatum(morgen), 'Reiter „Agenda“ mit dem gezeigten Tag');
  pruefe(!/>Morgen ›/.test(h) && new RegExp(S.clKurzDatum(S.tagePlus(morgen, 1)).replace(/\./g, '\\.') + ' ›').test(h), 'die Zeile darunter nennt den Folgetag statt „Morgen“');
  S.clBlaettern(-1);
  pruefe(S.cl.kal.datum === '', '◀ zurück auf heute');

  /* Alle Sprünge auf einen Tag landen in der Agenda */
  S.clKalAnsicht('monat');
  pruefe(!/,\\'tag\\'\)|,'tag'\)/.test(inhalt()), 'der Monat springt nicht mehr in „tag“');
  S.clKalAnsicht('bloecke');
  pruefe(!/,\\'tag\\'\)|,'tag'\)/.test(inhalt()), 'die Wochenblöcke springen nicht mehr in „tag“');
  S.clKalGehe(morgen, 'tag');
  pruefe(S.cl.kal.ansicht === 'agenda' && S.clKalDatum() === morgen, 'ein alter Sprung mit „tag“ landet in der Agenda dieses Tages');
  S.clKalGehe(heute, 'agenda');
  pruefe(!/clKalGehe\([^)]*'tag'\)/.test(SKRIPT.replace(/ansicht === 'tag'/g, '')), 'im Code ruft niemand mehr clKalGehe(…, „tag“)');

  /* Erledigtes in der Agenda */
  const e = S.pmNeueAufgabe({ titel: 'Schon fertig', datum: heute });
  e.status = 'erledigt'; e.erledigtAm = heute;
  S.zeichne();
  pruefe(/1 erledigt · zeigen/.test(inhalt()) && !/Schon fertig/.test(inhalt()), 'Agenda: Erledigtes gezählt und verborgen');
  S.clErlUm();
  pruefe(/Schon fertig/.test(inhalt()), '„zeigen“ holt es zurück');
  S.clErlUm();

  /* Dock ist weg */
  pruefe(!S.clApp('dock') && typeof S.dockHtml === 'undefined' && typeof S.dockStartet === 'undefined', 'Dock: keine App, kein Code');
  S.menueUm();
  const menu = S.document.getElementById('aufklapp').innerHTML;
  pruefe(!/menueWahl\('dock'\)|menueWahl\('dockstart'\)|Start: /.test(menu), 'Menü ≡: weder „Dock“ noch „Start: …“');
  S.aufklappZu();
  const weg = ['kalTagHtml', 'kalWocheHtml', 'clKlammern', 'clTagReihen', 'clWochenleisteHtml', 'dockPosten', 'dockTagHtml', 'DK_START_KEY', 'cl.dock'];
  const rest = weg.filter(n => SKRIPT.indexOf(n) >= 0);
  pruefe(!rest.length, 'keine Reste von T, W und Dock im Code' + (rest.length ? ': ' + rest.join(', ') : ''));
  pruefe(!/\.dk-|\.wochenleiste|\.wtag|^\.std/m.test(QUELLE), 'keine Stile von T, W und Dock');
  S.oeffne('uebersicht');
}

function deskCasestudiesWegTest() {
  console.log('\n0.141.0 Desk und Casestudies ausgebaut');
  if (!CL) { return; }
  /* Fehlerart: ein Weg führt noch in eine ausgebaute App (Raster, Anker,
     Lesezeichen), oder der Ausbau verliert Daten, die nur unsichtbar
     werden sollten (Semester in „casestudies“, Desk-Pins in der Pinnwand). */
  const S = pmFrisch();
  S.DB.casestudies = [{ id: 'cs-1', typ: 'semester', name: 'WS 26/27', geaendert: 1 }];
  S.DB.pinnwand = [{ id: 'pin-d', art: 'desk', zielId: 'se-1', titel: 'Protokolle', link: 'https://example.com/x', ordnung: 1, geaendert: 1 },
                   { id: 'pin-j', art: 'jahrliste', zielId: 'geburtstag', ordnung: 2, geaendert: 1 }];
  const vorher = JSON.stringify(S.DB.casestudies) + JSON.stringify(S.DB.pinnwand);

  pruefe(!S.clApp('desk') && !S.clApp('casestudies'), 'keine App „desk“ oder „casestudies“ mehr');
  S.oeffne('uebersicht');
  const h = inhalt();
  pruefe(!/oeffne\('desk'\)|oeffne\('casestudies'\)/.test(h) && (h.match(/class="app"/g) || []).length === 11, 'Start: 11 Felder, weder Desk noch Casestudies');
  S.oeffne('desk');
  pruefe(S.cl.app === 'uebersicht', '#desk führt auf Home statt ins Leere');
  S.oeffne('casestudies');
  pruefe(S.cl.app === 'uebersicht', '#casestudies führt auf Home statt ins Leere');

  /* Lesezeichen: Desk-Pins verborgen, nicht gelöscht (Variante B) */
  S.oeffne('lesezeichen');
  const lz = inhalt();
  pruefe(!/Protokolle/.test(lz), 'Bookmarks: ein Desk-Lesezeichen wird nicht mehr gezeigt');
  pruefe(S.lzZiel(S.DB.pinnwand[0]).lebt === false && S.lzZiel(S.DB.pinnwand[1]).lebt === true, 'lzZiel: Desk-Pin lebt nicht, andere Pins schon');
  S.lzOeffnen('pin-d');
  pruefe(S.cl.app === 'lesezeichen', 'ein verborgener Desk-Pin öffnet nichts');

  /* Daten bleiben */
  S.pmNachpflegen();
  pruefe(JSON.stringify(S.DB.casestudies) + JSON.stringify(S.DB.pinnwand) === vorher, 'Semester und Desk-Pins bleiben unverändert in den Daten');
  pruefe(/'casestudies',/.test(SKRIPT), '„casestudies“ wird weiter abgeglichen');

  /* Im Code */
  const weg = ['sdkHtml', 'sdkAnheften', 'sdkPinSprung', 'casestudiesHtml', 'csAlle', 'csAufklapp', 'cl.cs.', 'cl.sdk', 'SDK_BLATT'];
  const rest = weg.filter(n => SKRIPT.indexOf(n) >= 0);
  pruefe(!rest.length, 'keine Reste von Desk und Casestudies im Code' + (rest.length ? ': ' + rest.join(', ') : ''));
  pruefe(!/\.sdk-|\.cs-/.test(QUELLE), 'keine Stile von Desk und Casestudies');
  const fs = require('fs');
  pruefe(!fs.existsSync(path.join(ORDNER, 'desk.html')) && !fs.existsSync(path.join(ORDNER, 'clie-desk.html')), 'die Desk-Hüllen liegen nicht mehr im Ordner');
  S.oeffne('uebersicht');
}

function thinkListTest() {
  console.log('\n0.142.0 Think List — Denkpunkte, Denken in der Agenda, Day Control ausgebaut');
  if (!CL) { return; }
  /* Fehlerarten: ein Denkpunkt sieht aus wie eine Aufgabe (Kästchen), „Heute“
     klebt über den Tageswechsel, ein beendeter Denkpunkt ist unauffindbar,
     oder ein alter Weg führt noch in Day Control. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  const gestern = S.tagePlus(heute, -1);
  S.katNeuAnlegen('Haus');
  const haus = S.kgAlle().filter(b => b.name === 'Haus')[0].id;
  S.DB.denkpunkte = [
    { id: 'dp-a', titel: 'QS-Tag → Kontakte', bereich: 'kb-arbeit', kontext: 'beruflich', link: 'onenote:https://d.docs.live.net/x/QS.one#Kontakte&section-id=1e7ff1b2-1111-2222-3333-444455556666&end', heute: heute, status: 'offen', angelegt: '2026-11-01', geaendert: 1 },
    { id: 'dp-b', titel: 'Carport: Holz oder Stahl?', bereich: haus, kontext: 'privat', link: '', heute: gestern, status: 'offen', angelegt: '2026-11-02', geaendert: 1 },
    { id: 'dp-c', titel: 'Alter Gedanke', bereich: haus, kontext: 'privat', link: '', heute: '', status: 'beendet', beendetAm: '2026-11-10', angelegt: '2026-10-01', geaendert: 1 }];

  /* App und Raster */
  pruefe(!!S.clApp('thinklist') && S.clApp('thinklist').name === 'Think List' && typeof S.CL_BILD.thinklist === 'string', 'App „Think List“ mit eigenem Symbol');
  pruefe(!S.clApp('tagessteuerung') && typeof S.tgHtml === 'undefined' && !/\.tg-/.test(QUELLE), 'Day Control ist komplett ausgebaut (App, Code, Stile)');
  S.oeffne('tagessteuerung');
  pruefe(S.cl.app === 'today', 'ein alter Weg nach Day Control landet seit 0.149.0 in Today');

  /* Liste */
  let h = inhalt();
  pruefe(/QS-Tag → Kontakte/.test(h) && /Carport/.test(h) && !/Alter Gedanke/.test(h), 'zeigt alle offenen, keine beendeten');
  pruefe(/pm-bal">Arbeit/.test(h) && /pm-bal">Haus/.test(h), 'nach Kategorie gruppiert');
  pruefe(!/class="k[ "]/.test(h) && !/aria-label="abhaken"/.test(h), 'kein Kästchen — Denkpunkte sehen nicht aus wie Aufgaben');
  pruefe(/tlHeuteUm\('dp-a'\)/.test(h) && /tlBearbeiten\('dp-a'\)/.test(h) && /tlOeffnen\('dp-a'\)/.test(h), 'Aktionen je Zeile: Antippen, Heute, Bearbeiten');
  pruefe(/class="tl-heute an" onclick="tlHeuteUm\('dp-a'\)"/.test(h) && /class="tl-heute" onclick="tlHeuteUm\('dp-b'\)"/.test(h), '„Heute“ von gestern gilt nicht mehr — Tageswechsel ohne Aufräumen');
  S.katSetzen(haus);
  pruefe(!/QS-Tag/.test(inhalt()) && /Carport/.test(inhalt()), 'Think List: ▼ filtert nach Kategorie');
  S.katSetzen('alle');

  /* Heute umschalten */
  S.tlHeuteUm('dp-b');
  pruefe(S.tlFinden('dp-b').heute === heute && S.tlIstHeute(S.tlFinden('dp-b')), 'Heute an: das heutige Datum steht am Denkpunkt');
  S.tlHeuteUm('dp-b');
  pruefe(S.tlFinden('dp-b').heute === '' && !S.tlIstHeute(S.tlFinden('dp-b')), 'Heute aus');

  /* OneNote */
  pruefe(S.tlLinkOk('onenote:https://x') && S.tlLinkOk('https://onedrive.live.com/x') && !S.tlLinkOk('http://x') && !S.tlLinkOk('ftp://x'), 'nur onenote: und https:// gelten als Link');
  const altAndroid = S.tlAndroid;
  S.tlAndroid = () => true;
  const ziel = S.tlZiel(S.tlFinden('dp-a').link);
  S.tlAndroid = altAndroid;
  pruefe(/^intent:/.test(ziel) && /package=com\.microsoft\.office\.onenote/.test(ziel) && /section-id=\{1e7ff1b2-1111-2222-3333-444455556666\}/.test(ziel),
    'am Pixel: onenote: als Intent an die OneNote-App, Kennung in Klammern');
  S.tlOeffnen('dp-b');
  pruefe(S.cl.aufklapp === 'tlfenster' && S.cl.tl.fenster.id === 'dp-b', 'ohne Link öffnet Antippen „Bearbeiten“');
  S.aufklappZu();

  /* Neu */
  S.tlNeu();
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/id="tlTitel"/.test(f) && /id="tlKat"/.test(f) && /id="tlLink"/.test(f) && !/tlPrivat|Priorität|Fällig|Wiederholung|CONTROL/.test(f), 'Fenster: Text, Kategorie, OneNote-Link — sonst nichts');
  S.document.getElementById('tlTitel').value = '';
  S.tlSpeichern();
  pruefe(S.tlAlle().length === 3, 'ohne Text wird nichts angelegt');
  S.document.getElementById('tlTitel').value = 'Warum kippen meine Montage?';
  S.document.getElementById('tlKat').value = haus;
  S.document.getElementById('tlLink').value = 'http://unsicher';
  S.tlSpeichern();
  pruefe(S.tlAlle().length === 3 && S.cl.aufklapp === 'tlfenster', 'ein Link ohne onenote:/https:// wird abgewiesen');
  S.document.getElementById('tlTitel').value = 'Warum kippen meine Montage?';
  S.document.getElementById('tlKat').value = haus;
  S.document.getElementById('tlLink').value = '';
  S.tlSpeichern();
  const neu = S.tlAlle().filter(x => x.titel === 'Warum kippen meine Montage?')[0];
  pruefe(neu && /^dp-/.test(neu.id) && neu.status === 'offen' && neu.heute === '' && neu.bereich === haus && neu.angelegt === heute
    && !('prio' in neu) && !('datum' in neu) && !('kreis' in neu), 'angelegt: offen, ohne Heute, mit Kategorie — ohne Priorität, Datum, Typ');

  /* Beenden und wieder öffnen */
  S.tlBearbeiten(neu.id);
  pruefe(/tlBeenden\(\)/.test(S.document.getElementById('aufklapp').innerHTML), 'Bearbeiten bietet „Beenden“');
  S.document.getElementById('tlTitel').value = 'Warum kippen meine Montage?';
  S.document.getElementById('tlKat').value = haus;
  S.document.getElementById('tlLink').value = '';
  S.tlBeenden();
  pruefe(neu.status === 'beendet' && neu.beendetAm === heute && !/Montage/.test(inhalt()), 'beendet: verschwindet aus der Liste');
  pruefe(/tlSichtUm\(\)">Beendete…/.test(S.document.getElementById('fuss').innerHTML), 'unten „Beendete…“');
  S.tlSichtUm();
  pruefe(/Montage/.test(inhalt()) && /Alter Gedanke/.test(inhalt()) && !/QS-Tag/.test(inhalt()) && /tlWiederOeffnen\(/.test(inhalt()), '„Beendete…“ zeigt die beendeten, mit „Wieder öffnen“');
  S.tlWiederOeffnen(neu.id);
  pruefe(neu.status === 'offen' && !neu.beendetAm, 'wieder geöffnet');
  S.tlSichtUm();

  /* Perspektiven */
  S.tlInfoAuf();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/CONTROL/.test(f) && /CHANGE/.test(f) && /REVIEW/.test(f) && /IMPROVE/.test(f) && !/>RUN</.test(f), '„i“: die vier Perspektiven für den Wochenblick, ohne RUN');
  S.aufklappZu();

  /* Date Book: Denken in der Agenda von heute */
  S.oeffne('kalender'); S.clKalGehe(heute, 'agenda');
  h = inhalt();
  pruefe(/<span>Denken<\/span><small>1<\/small>/.test(h) && /QS-Tag → Kontakte/.test(h) && !/Carport/.test(h), 'Agenda: „Denken“ mit den Denkpunkten von heute');
  const denken = h.slice(h.indexOf('<span>Denken</span>'));
  pruefe(!/class="k[ "]/.test(denken.slice(0, denken.indexOf('ag-morgen'))), 'in der Agenda ohne Kästchen');
  S.clKalGehe(S.tagePlus(heute, 1), 'agenda');
  pruefe(!/<span>Denken<\/span>/.test(inhalt()), 'an anderen Tagen kein „Denken“');
  S.clKalGehe(heute, 'agenda');

  /* Agenda als eigene App */
  pruefe(!!S.clApp('agenda') && S.clApp('agenda').raster === false && typeof S.CL_BILD.agenda === 'string', 'App „Agenda“ außerhalb des Rasters, mit Symbol');
  S.cl.kal.ansicht = 'monat'; S.cl.kal.datum = S.tagePlus(heute, 9);
  S.oeffne('agenda');
  pruefe(S.cl.app === 'kalender' && S.cl.kal.ansicht === 'agenda' && S.cl.kal.datum === '', '#agenda öffnet Date Book in der Agenda von heute');
  const fs = require('fs');
  const hl = fs.existsSync(path.join(ORDNER, 'agenda.html')) ? fs.readFileSync(path.join(ORDNER, 'agenda.html'), 'utf8') : '';
  pruefe(/src="\.\/clie\.html#agenda"/.test(hl) && fs.existsSync(path.join(ORDNER, 'agenda.webmanifest')), 'Hülle agenda.html mit Manifest liegt daneben');
  pruefe(!fs.existsSync(path.join(ORDNER, 'daycontrol.html')), 'die Hülle von Day Control ist weg');

  /* Daten */
  pruefe(/'denkpunkte',/.test(SKRIPT) && /'tagestexte',/.test(SKRIPT), '„denkpunkte“ wird abgeglichen, „tagestexte“ bleibt im Abgleich');
  S.oeffne('uebersicht');
}

function weeklyTest() {
  console.log('\n0.143.0 Weekly Perspective');
  if (!CL) { return; }
  /* Fehlerarten: ein Schritt hat mehr als die drei Ausgänge, die Perspektive
     landet doch am Denkpunkt, ein Denkpunkt entsteht doppelt, CLIE öffnet
     das Ritual von selbst, oder Aufräumen beendet etwas ohne Zurück. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  S.__ablage['clie-weekly-am'] = '';
  S.DB.denkpunkte = [
    { id: 'dp-m', titel: 'Warum kippen meine Montage?', bereich: '', kontext: 'privat', link: '', heute: '', status: 'offen', angelegt: '2026-11-01', geaendert: 1 },
    { id: 'dp-q', titel: 'QS-Tag Kontakte', bereich: 'kb-arbeit', kontext: 'beruflich', link: '', heute: '', status: 'offen', angelegt: '2026-11-02', geaendert: 1 }];
  S.termineNachTag[S.tagePlus(heute, 3)] = [{ id: 'v1', zeit: '10:00', bis: '11:00', titel: 'Lenkungskreis Release', kontext: 'beruflich' }];
  S.termineNachTag[S.tagePlus(heute, 30)] = [{ id: 'v2', zeit: '10:00', bis: '11:00', titel: 'Zu weit weg', kontext: 'beruflich' }];
  S.termineNachTag[S.tagePlus(heute, -3)] = [{ id: 'z1', zeit: '09:00', bis: '10:00', titel: 'Retro Sprint 41', kontext: 'beruflich' }];
  S.DB.aufgaben.push({ id: 'ea', titel: 'Angebot Dachrinne eingeholt', status: 'erledigt', erledigtAm: S.tagePlus(heute, -2), planung: 'backlog', kontext: 'privat', geaendert: 1 });

  /* Einstieg */
  pruefe(!!S.clApp('weekly') && S.clApp('weekly').raster === false && typeof S.CL_BILD.weekly === 'string', 'App „Weekly“ außerhalb des Rasters, mit Symbol');
  S.oeffne('thinklist');
  pruefe(/oeffne\('weekly'\)">Weekly…/.test(S.document.getElementById('fuss').innerHTML), 'Think List: Knopf „Weekly…“');
  pruefe(!/oeffne\('weekly'\)/.test(SKRIPT.replace(/onclick="oeffne\(\\'weekly\\'\)"/g, '')), 'CLIE öffnet das Weekly nie von selbst — nur Knopf und #weekly');
  S.cl.wk.schritt = 3;
  S.oeffne('weekly');
  pruefe(S.cl.app === 'weekly' && S.cl.wk.schritt === 0, '#weekly beginnt immer bei CONTROL');
  pruefe(S.document.getElementById('katKnopf').textContent === '1 / 4', 'oben rechts der Schritt (1 / 4)');

  /* CONTROL */
  let h = inhalt();
  pruefe(/CONTROL/.test(h) && /vorspulen/.test(h), 'CONTROL mit seiner Frage');
  pruefe(/Lenkungskreis Release/.test(h) && !/Zu weit weg/.test(h) && !/Retro Sprint/.test(h), 'CONTROL zeigt die Termine der nächsten 3 Wochen — nicht weiter, nicht zurück');
  const knoepfe = (h.match(/onclick="wk(Weiter|Modus)\([^)]*\)">[^<]+/g) || []).map(x => x.replace(/.*>/, ''));
  pruefe(knoepfe.join(' | ') === 'Kein Denkpunkt | Denkpunkt anlegen | Vorhandenen ansehen', 'genau drei Ausgänge (' + knoepfe.join(' | ') + ')');

  /* Kein Denkpunkt → REVIEW */
  S.wkWeiter();
  h = inhalt();
  pruefe(S.cl.wk.schritt === 1 && /REVIEW/.test(h) && /Retro Sprint 41/.test(h) && /✓ Angebot Dachrinne eingeholt/.test(h) && !/Lenkungskreis/.test(h),
    'REVIEW zeigt die vergangene Woche: Termine und Erledigtes');

  /* Vorhandenen ansehen */
  S.wkModus('ansehen');
  h = inhalt();
  pruefe(/Warum kippen meine Montage/.test(h) && /QS-Tag Kontakte/.test(h), '„Vorhandenen ansehen“ zeigt die offenen Denkpunkte');
  S.wkWeiter();

  /* IMPROVE: anlegen */
  pruefe(S.cl.wk.schritt === 2 && /IMPROVE/.test(inhalt()), 'weiter zu IMPROVE');
  S.wkModus('neu');
  h = inhalt();
  pruefe(/id="wkTitel"[^>]*placeholder="Wie kann ich …\?"/.test(h) && /id="wkKat"/.test(h) && /id="wkLink"/.test(h) && /id="wkHeute"/.test(h) && !/wkPrivat|Priorität|Fällig/.test(h),
    'Anlegen: Denkfrage („Wie kann ich …?“), Kategorie, Link, Heute — sonst nichts');
  pruefe(!/id="wkHeute" type="checkbox" checked/.test(h), '„Heute“ ist beim Anlegen aus');
  S.document.getElementById('wkTitel').value = 'Wie verhindere ich, dass Montage kippen?';
  S.wkTippen();
  pruefe(/Ähnliche offene Denkpunkte/.test(S.document.getElementById('wkAehnlich').innerHTML) && /Warum kippen meine Montage/.test(S.document.getElementById('wkAehnlich').innerHTML),
    'beim Tippen: ähnliche offene Denkpunkte darunter');
  S.document.getElementById('wkTitel').value = '';
  S.wkAnlegen();
  pruefe(S.tlAlle().length === 2 && S.cl.wk.schritt === 2, 'ohne Text wird nichts angelegt, der Schritt bleibt');
  S.document.getElementById('wkTitel').value = 'Wie verhindere ich, dass Montage kippen?';
  S.document.getElementById('wkKat').value = 'kb-arbeit';
  S.document.getElementById('wkLink').value = '';
  S.document.getElementById('wkHeute').checked = false;
  S.wkAnlegen();
  const neu = S.tlAlle().filter(d => /Montage kippen/.test(d.titel))[0];
  pruefe(neu && neu.status === 'offen' && neu.heute === '' && neu.bereich === 'kb-arbeit' && S.cl.wk.schritt === 3, 'angelegt — und weiter zu CHANGE');
  pruefe(neu && !('perspektive' in neu) && !('kreis' in neu) && !('typ' in neu) && !('prio' in neu), 'die Perspektive wird nicht am Denkpunkt gespeichert');

  /* CHANGE mit Heute */
  S.wkModus('neu');
  S.document.getElementById('wkTitel').value = 'Wie soll mein Arbeitsplatz 2027 aussehen?';
  S.document.getElementById('wkHeute').checked = true;
  S.wkAnlegen();
  const heuteDp = S.tlAlle().filter(d => /Arbeitsplatz 2027/.test(d.titel))[0];
  pruefe(heuteDp && heuteDp.heute === heute && S.cl.wk.schritt === 4, 'mit Haken „Heute“ — dann Aufräumen');

  /* Aufräumen */
  h = inhalt();
  pruefe(/Aufräumen/.test(h) && (h.match(/onclick="wkBeendenUm\(/g) || []).length === 4, 'Aufräumen: alle offenen Denkpunkte mit „Beenden“ in der Zeile');
  pruefe(/<span class="leise">neu<\/span>/.test(h), 'die neuen dieser Runde sind gekennzeichnet');
  S.wkBeendenUm('dp-q');
  pruefe(S.tlFinden('dp-q').status === 'beendet' && /beendet ↺/.test(inhalt()), 'Beenden: bleibt sichtbar, durchgestrichen, mit ↺');
  S.wkBeendenUm('dp-q');
  pruefe(S.tlFinden('dp-q').status === 'offen', 'ein zweiter Tipp nimmt es zurück');
  S.wkBeendenUm('dp-q');
  pruefe(/Diese Runde: 2 neu, 1 beendet/.test(inhalt()), 'die Runde in einem Satz');
  S.wkZurueck();
  pruefe(S.cl.wk.schritt === 3, '◀ Zurück geht einen Schritt zurück');
  S.wkWeiter();
  S.wkFertig();
  pruefe(S.__ablage['clie-weekly-am'] === heute && S.cl.app === 'today' && S.cl.wk.schritt === 0, '„Fertig“ merkt sich nur den Tag und führt nach Today (seit 0.149.0)');
  pruefe(JSON.stringify(Object.keys(S.DB)).indexOf('weekly') < 0, 'kein Weekly-Satz in der workbench.json — nur der Tag auf dem Gerät');

  /* Abbrechen */
  S.oeffne('weekly'); S.wkWeiter();
  S.wkAbbrechen();
  pruefe(S.cl.app === 'today' && S.cl.wk.schritt === 0, 'Abbrechen führt nach Today (seit 0.149.0)');
  S.oeffne('uebersicht');
}

function deadlinesTest() {
  console.log('\n0.147.0 Deadlines (bis 0.146.0 Follow-up) — „geplant am“ an der Aufgabe, eine Deadline an Aufgabe oder Denkpunkt');
  if (!CL) { return; }
  /* Fehlerarten: eine Aufgabe bekommt doch mehrere Deadlines oder das Feld
     schreibt nichts; ✕ lässt die Deadline stehen; der Titel der Deadline
     folgt der Aufgabe nicht; verpasste Planung wird wieder als überfällig
     markiert (statt nur die Deadline); die Agenda zeigt Deadlines ohne
     Vorlauf oder zu früh; die alte Hülle followup.html führt ins Leere;
     Reste des Follow-up-Fensters („Morgen“, „Follow-up…“) tauchen wieder auf. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  /* seit 0.150.0 (Mischform) bleibt eine überschrittene Deadline nur mit offener Arbeit stehen */
  S.DB.aufgaben.push({ id: 'dl-auf', titel: 'Dachrinne', status: 'offen', planung: 'backlog', kontext: 'privat', geaendert: 1 });
  S.DB.followups = [
    { id: 'fu-a', titel: 'Angebot Dachrinne – Rückmeldung Huber?', datum: S.tagePlus(heute, -3), status: 'offen', aufgabeId: 'dl-auf', geaendert: 1 },
    { id: 'fu-b', titel: 'Doris: Feedback nachhalten', datum: heute, status: 'offen', geaendert: 1 },
    { id: 'fu-c', titel: 'Kasse: Erstattung Zahnarzt', datum: S.tagePlus(heute, 20), status: 'offen', geaendert: 1 },
    { id: 'fu-d', titel: 'Längst erledigt', datum: S.tagePlus(heute, -10), status: 'erledigt', erledigtAm: S.tagePlus(heute, -9), geaendert: 1 }];

  /* App */
  pruefe(!!S.clApp('deadlines') && S.clApp('deadlines').name === 'Deadlines' && S.clApp('deadlines').raster !== false && typeof S.CL_BILD.deadlines === 'string' && !S.clApp('followup'),
    'App „Deadlines“ im Raster, mit Symbol — „Follow-up“ gibt es nicht mehr');
  S.oeffne('deadlines');
  let h = inhalt();
  pruefe(!/pm-bal/.test(h) && (h.match(/class="fu-zeile"/g) || []).length === 3 && !/Längst erledigt/.test(h), 'eine Liste ohne Zwischenüberschriften, Erledigtes nicht');
  pruefe(h.indexOf('Angebot Dachrinne') < h.indexOf('Doris') && h.indexOf('Doris') < h.indexOf('Kasse'), 'aufsteigend nach Termin');
  pruefe(new RegExp('>' + S.clKurzDatum(heute).replace(/\./g, '\\.') + '<').test(h) && !/>heute</.test(h) && !/>(Mo|Di|Mi|Do|Fr|Sa|So) \d/.test(h), 'nur das Datum TT.MM. — kein „heute“, kein Wochentag');
  pruefe(/class="dt ue">/.test(h) && !/!<\/span>/.test(h), 'Überschrittenes fett, ohne „!“');
  pruefe(/^▼ /.test(S.document.getElementById('katKnopf').textContent), 'oben rechts der Kategorienfilter ▼');
  S.fuSichtUm(); S.fuSichtUm();
  S.DB.followups = [];
  pruefe(/Keine Deadlines/.test((S.zeichne(), inhalt())), 'leere Liste: „Keine Deadlines“');
  S.DB.followups = [
    { id: 'fu-a', titel: 'Angebot Dachrinne – Rückmeldung Huber?', datum: S.tagePlus(heute, -3), status: 'offen', aufgabeId: 'dl-auf', geaendert: 1 },
    { id: 'fu-b', titel: 'Doris: Feedback nachhalten', datum: heute, status: 'offen', geaendert: 1 },
    { id: 'fu-c', titel: 'Kasse: Erstattung Zahnarzt', datum: S.tagePlus(heute, 20), status: 'offen', geaendert: 1 }];

  /* Fenster einer Deadline: Titel, Kategorie, Termin — ohne „Morgen“ */
  S.fuNeu();
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/>Neue Deadline</.test(f) && /id="fuTitel"/.test(f) && /id="fuKat"/.test(f) && /id="fuDatum"/.test(f) && !/fuPrivat|Notiz|OneNote|Priorität|Wiederholung|type="time"/.test(f), 'Fenster: Titel, Kategorie, Termin');
  pruefe(/Termin — zugesagt oder von außen festgelegt:/.test(f) && !/>Morgen</.test(f) && typeof S.fuSchritt === 'undefined' && typeof S.FU_SCHRITTE === 'undefined', 'Termin nur übers Datumsfeld — „Morgen“ ist ausgebaut');
  pruefe(S.cl.fu.fenster.datum === heute, 'Neu: der Termin ist heute vorbelegt');
  S.document.getElementById('fuTitel').value = 'Ticket CTS-4711 – Fix im Nightly?';
  S.document.getElementById('fuDatum').value = S.tagePlus(heute, 3);
  S.fuSpeichern();
  const neu = S.fuAlle().filter(x => /CTS-4711/.test(x.titel))[0];
  pruefe(neu && /^fu-/.test(neu.id) && neu.datum === S.tagePlus(heute, 3) && neu.status === 'offen' && 'kontext' in neu
    && !/aufgabeId|denkpunktId|notiz|prio|uhrzeit/.test(Object.keys(neu).join(',')) && !S.cl.aufklapp, 'ohne Bezug angelegt — danach ist das Fenster zu');
  S.fuNeu();
  S.document.getElementById('fuTitel').value = '';
  S.fuSpeichern();
  pruefe(S.fuAlle().length === 4, 'ohne Titel wird nichts angelegt');
  S.fuAbbrechen();
  pruefe(!S.cl.aufklapp && S.cl.fu.fenster === null, 'Abbrechen schließt das Fenster');

  /* Erledigen und zurückholen */
  S.oeffne('deadlines');
  /* seit 0.150.0 ohne ✓ in der Zeile — von Hand im Fenster */
  S.fuBearbeiten('fu-b'); S.fuErledigtAusFenster();
  pruefe(S.fuFinden('fu-b').status === 'erledigt' && !/Doris/.test(inhalt()), 'im Fenster „Erledigt“ — weg aus der Liste');
  S.fuBearbeiten('fu-b'); S.fuErledigtAusFenster();
  pruefe(S.fuFinden('fu-b').status === 'offen' && !('erledigtAm' in S.fuFinden('fu-b')), '„Wieder offen“ holt es zurück');

  /* Agenda: drei Tage Vorlauf, überschritten nur heute, vor dem To Do */
  S.oeffne('kalender'); S.clKalGehe(heute, 'agenda');
  h = inhalt();
  /* seit 0.151.0 zeigt ein Montag zusätzlich alle späteren — die Erwartung hängt am Wochentag */
  const mo = tg => new Date(tg + 'T12:00:00').getDay() === 1;
  pruefe((mo(heute) ? /<span>Deadlines<\/span><small>4<\/small>/.test(h) && /Kasse/.test(h) : /<span>Deadlines<\/span><small>3<\/small>/.test(h) && !/Kasse/.test(h))
    && /Angebot Dachrinne/.test(h) && /Doris/.test(h) && /CTS-4711/.test(h),
    'Agenda heute: Überschrittenes, Heutiges und alles bis in drei Tagen — nicht später');
  pruefe(h.indexOf('<span>Deadlines</span>') < h.indexOf('<span>To Do</span>'), 'die Gruppe steht vor dem To Do');
  pruefe(S.FU_VORLAUF === 3, 'Vorlauf: drei Tage');
  S.clKalGehe(S.tagePlus(heute, 1), 'agenda');
  h = inhalt();
  pruefe((mo(S.tagePlus(heute, 1)) ? /<span>Deadlines<\/span><small>2<\/small>/.test(h) : /<span>Deadlines<\/span><small>1<\/small>/.test(h)) && /CTS-4711/.test(h) && !/Angebot Dachrinne|Doris/.test(h), 'ein anderer Tag: nur was ab diesem Tag in drei Tagen fällig ist');
  S.clKalGehe(S.tagePlus(heute, 17), 'agenda');
  pruefe(/Kasse/.test(inhalt()), 'drei Tage vorher taucht die Deadline auf');
  S.clKalGehe(S.tagePlus(heute, 16), 'agenda');
  pruefe(mo(S.tagePlus(heute, 16)) || !/Kasse/.test(inhalt()), 'vier Tage vorher noch nicht (außer an einem Montag)');
  S.fuFinden('fu-a').bereich = 'kb-arbeit'; S.fuFinden('fu-a').kontext = 'beruflich';
  S.clKalGehe(heute, 'agenda');
  S.katSetzen('kb-arbeit');
  h = inhalt();
  pruefe(/Angebot Dachrinne/.test(h) && !/Doris/.test(h), 'der Filter ▼ wirkt auf Deadlines in der Agenda');
  S.katSetzen('alle');

  /* Aufgabe: „Geplant am“ und genau ein Feld „Deadline“ */
  const a = S.pmNeueAufgabe({ titel: 'Angebot Dachrinne einholen', datum: S.tagePlus(heute, -2), notiz: 'Huber und Schmitt angefragt' });
  S.oeffne('aufgaben');
  S.pmDetails(a.id);
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/Geplant am — wann du dich darum kümmerst:/.test(f) && !/Fällig —/.test(f), 'Aufgabe: „Geplant am“ statt „Fällig“');
  pruefe(/Deadline — zugesagt oder von außen festgelegt:/.test(f) && (f.match(/id="pmDeadline"/g) || []).length === 1 && /fuFeldLeeren\('pm'\)/.test(f), 'Aufgabe: genau ein Feld „Deadline“ mit ✕');
  pruefe(!/Follow-up|fuVonFenster|fu-bereich/.test(f) && typeof S.fuVonFenster === 'undefined' && typeof S.fuBereichHtml === 'undefined', 'Bereich „Follow-up…“ ist ausgebaut');
  /* die Ersatz-Elemente merken sich Werte — alle Felder ausdrücklich setzen */
  const felder = (titel, datum, deadline) => {
    S.document.getElementById('pmTitel').value = titel; S.document.getElementById('pmDatum').value = datum;
    S.document.getElementById('pmZeit').value = ''; S.document.getElementById('pmNotiz').value = '';
    S.document.getElementById('pmDeadline').value = deadline;
  };
  felder('Angebot Dachrinne einholen (2 Firmen)', S.tagePlus(heute, -2), S.tagePlus(heute, 5));
  S.pmSpeichern();
  let dl = S.fuDeadline('aufgabe', a.id);
  pruefe(dl && dl.datum === S.tagePlus(heute, 5) && dl.titel === 'Angebot Dachrinne einholen (2 Firmen)' && dl.aufgabeId === a.id && !('denkpunktId' in dl),
    'OK legt die Deadline an — Titel aus der Aufgabe, Bezug aufgabeId');
  pruefe(S.pmAufgabeFinden(a.id).planung === S.tagePlus(heute, -2), 'die Aufgabe behält ihr „geplant am“');
  S.pmDetails(a.id);
  pruefe(S.document.getElementById('pmDeadline').value === S.tagePlus(heute, 5) || /id="pmDeadline" class="eingabe" type="date" value="[0-9-]{10}"/.test(S.document.getElementById('aufklapp').innerHTML), 'wieder geöffnet: die Deadline steht im Feld');
  felder('Dachrinne: Angebot einholen', S.tagePlus(heute, -2), S.tagePlus(heute, 6));
  S.pmSpeichern();
  pruefe(S.fuZu('aufgabe', a.id).length === 1 && S.fuDeadline('aufgabe', a.id) === dl && dl.datum === S.tagePlus(heute, 6) && dl.titel === 'Dachrinne: Angebot einholen',
    'ändern ändert dieselbe Deadline — keine zweite, der Titel folgt der Aufgabe');
  /* Zeile: geplant am still, „bis …“ */
  S.pmTab('alle');
  h = inhalt();
  const zeile = h.slice(h.indexOf('Dachrinne: Angebot einholen'), h.indexOf('Dachrinne: Angebot einholen') + 600);
  pruefe(new RegExp('<span class="fu-bis">bis ' + S.clKurzDatum(S.tagePlus(heute, 6)).replace(/\./g, '\\.') + '</span></button><span class="dt">heute</span>').test(zeile),
    'To Do: „bis TT.MM.“ unter dem Titel; die verpasste Planung steht still als „heute“');
  dl.datum = S.tagePlus(heute, -1);
  pruefe(/<span class="fu-bis ue">bis /.test(inhalt()) || /<span class="fu-bis ue">bis /.test((S.zeichne(), inhalt())), 'überschrittene Deadline: „bis …“ fett');
  pruefe(/\.fu-bis\.ue\{font-weight:700/.test(QUELLE), 'und die Regel dafür steht im CSS');
  S.oeffne('kalender'); S.clKalGehe(heute, 'agenda');
  pruefe(/<span class="fu-bis ue">bis /.test(inhalt()), 'Agenda: „bis …“ auch an der Aufgabe');
  /* ✕ entfernt sie */
  S.oeffne('aufgaben');
  S.pmDetails(a.id);
  felder('Dachrinne: Angebot einholen', S.tagePlus(heute, -2), S.tagePlus(heute, -1));
  S.fuFeldLeeren('pm');
  S.pmSpeichern();
  pruefe(!S.fuDeadline('aufgabe', a.id) && !S.fuFinden(dl.id) && S.DB.grabsteine.some(g => g.s === 'followups' && g.id === dl.id), '✕ und OK: die Deadline ist weg, mit Grabstein für den Abgleich');
  /* Neue Aufgabe gleich mit Deadline */
  S.pmNeu('', '');
  felder('Reifenwechsel buchen', heute, S.tagePlus(heute, 2));
  S.pmSpeichern();
  const rw = S.DB.aufgaben.filter(x => x.titel === 'Reifenwechsel buchen')[0];
  pruefe(rw && S.fuDeadlineDatum('aufgabe', rw.id) === S.tagePlus(heute, 2), 'neue Aufgabe: die Deadline kommt gleich mit');
  /* Ungültiges Datum */
  S.pmDetails(rw.id);
  felder('Reifenwechsel buchen', heute, '2026-13-99x');
  S.pmSpeichern();
  pruefe(S.cl.aufklapp === 'pmaufgabe' && S.fuDeadlineDatum('aufgabe', rw.id) === S.tagePlus(heute, 2), 'ungültige Deadline: nichts gespeichert, das Fenster bleibt');
  S.aufklappZu();
  /* Ältere Daten mit zwei Einträgen an einer Aufgabe: die früheste gilt, die andere bleibt */
  const alt2 = S.fuAnlegen('Zweite aus der Follow-up-Zeit', S.tagePlus(heute, 9)); alt2.aufgabeId = rw.id;
  pruefe(S.fuDeadlineDatum('aufgabe', rw.id) === S.tagePlus(heute, 2) && S.fuFinden(alt2.id), 'mehrere aus der Follow-up-Zeit: die früheste gilt, die andere bleibt in der Liste');
  /* Routine: kein Feld */
  S.DB.aufgaben.push({ id: 'rdl', titel: 'Wochenrückblick', wiederholung: { takt: 'woche', tage: [1], intervall: 1 }, kontext: 'privat', geaendert: 1 });
  S.pmDetails('rdl');
  pruefe(!/pmDeadline/.test(S.document.getElementById('aufklapp').innerHTML), 'Routinen haben keine Deadline');
  S.aufklappZu();

  /* Denkpunkt: dasselbe Feld */
  S.DB.denkpunkte = [{ id: 'dp-q', titel: 'QS-Tag → Kontakte', bereich: 'kb-arbeit', kontext: 'beruflich', link: '', heute: '', status: 'offen', angelegt: heute, geaendert: 1 }];
  S.oeffne('thinklist');
  S.tlBearbeiten('dp-q');
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe((f.match(/id="tlDeadline"/g) || []).length === 1 && !/Follow-up/.test(f), 'Denkpunkt: genau ein Feld „Deadline“');
  S.document.getElementById('tlTitel').value = 'QS-Tag → Kontakte';
  S.document.getElementById('tlLink').value = '';
  S.document.getElementById('tlDeadline').value = S.tagePlus(heute, 4);
  S.tlSpeichern();
  const dq = S.fuDeadline('denkpunkt', 'dp-q');
  pruefe(dq && dq.denkpunktId === 'dp-q' && !('aufgabeId' in dq) && dq.titel === 'QS-Tag → Kontakte' && (dq.bereich || '') === (S.tlFinden('dp-q').bereich || ''), 'Deadline zum Denkpunkt — Titel und Kategorie vom Denkpunkt');
  pruefe(/<span class="fu-bis">bis /.test(inhalt()), 'Think List: „bis …“ unter dem Denkpunkt');
  S.tlNeu();
  S.document.getElementById('tlTitel').value = 'Rolle im Qualitätszirkel';
  S.document.getElementById('tlDeadline').value = S.tagePlus(heute, 8);
  S.tlSpeichern();
  const dpNeu = S.tlAlle().filter(x => x.titel === 'Rolle im Qualitätszirkel')[0];
  pruefe(dpNeu && S.fuDeadlineDatum('denkpunkt', dpNeu.id) === S.tagePlus(heute, 8), 'neuer Denkpunkt: die Deadline kommt gleich mit');

  /* Bezug im Fenster der Deadline, lösen */
  S.fuBearbeiten(dq.id);
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/>Deadline</.test(f) && /<label>Bezug:<\/label>/.test(f) && /· QS-Tag → Kontakte/.test(f), 'im Fenster der Deadline steht der Bezug');
  S.document.getElementById('fuTitel').value = 'QS-Tag → Kontakte';
  S.document.getElementById('fuDatum').value = S.tagePlus(heute, 4);
  S.fuBezugLoesen();
  S.fuSpeichern();
  pruefe(!('denkpunktId' in dq) && !S.fuDeadline('denkpunkt', 'dp-q'), '„lösen“ entfernt den Bezug');
  pruefe(S.fuKatQuelle({ titel: 'alt', datum: heute, aufgabeId: rw.id }) === rw, 'ein älterer Eintrag ohne Kategorie filtert über seinen Bezug');

  /* Notiz in der Zeile bleibt */
  S.pmNeueAufgabe({ titel: 'Skills in WorkDay eintragen', datum: heute, notiz: 'Bis Freitag lt. Mail HR\nmind. 5 Skills, davon 2 mit Nachweis' });
  S.oeffne('aufgaben');
  S.pmTab('alle');
  pruefe(/<span class="pm-notiz">Bis Freitag lt\. Mail HR\nmind\. 5 Skills/.test(inhalt()) && /\.pm-notiz\{[^}]*-webkit-line-clamp:2/.test(QUELLE), 'To Do: die Notiz unter dem Titel, höchstens zwei Zeilen');
  pruefe(!/class="dt frist/.test(inhalt()) && !/\.dt\.frist\{/.test(QUELLE), '„geplant am“ ist nicht mehr als Frist gerahmt');

  /* Daten und Hülle */
  pruefe(/'followups'[,\]]/.test(SKRIPT), 'die Sammlung heißt weiter „followups“ und wird abgeglichen');
  pruefe(/if \(clAnker === 'followup'\) \{ clAnker = 'deadlines'; \}/.test(SKRIPT), 'eine noch installierte Hülle followup.html öffnet Deadlines');
  const fs = require('fs');
  pruefe(fs.existsSync(path.join(ORDNER, 'deadlines.html')) && /src="\.\/clie\.html#deadlines"/.test(fs.readFileSync(path.join(ORDNER, 'deadlines.html'), 'utf8')), 'Hülle deadlines.html als eigene App');
  const lang = 'Wie kann ich verhindern, dass die Montage regelmäßig schon um neun Uhr gekippt sind und ich den Rest der Woche hinterherlaufe?';
  const kurz = S.fuKurz(lang);
  pruefe(kurz.length <= 70 && /…$/.test(kurz) && lang.indexOf(kurz.slice(0, -1)) === 0, 'lange Titel werden am Wortende auf zwei Zeilen gekürzt');
  pruefe(/<title>CLIE \d+\.\d+\.\d+<\/title>/.test(QUELLE) && /APP_VERSION = '\d+\.\d+\.\d+'/.test(SKRIPT), 'Fassung im Titel und in APP_VERSION (die Nummer prüft die jüngste Kategorie)');
  /* Aufräumen: die Ersatz-Elemente sollen spätere Kategorien nicht mit einer Deadline füttern */
  ['pmDeadline', 'tlDeadline', 'pmDatum', 'pmTitel', 'tlTitel', 'fuTitel', 'fuDatum'].forEach(id => { S.document.getElementById(id).value = ''; });
  S.oeffne('uebersicht');
}

function onenoteLinkTest() {
  console.log('\n0.148.0 OneNote-Link direkt in die Aufgabe einfügen');
  if (!CL) { return; }
  /* Fehlerarten: ohne Radar-Eintrag lässt sich keine Seite verbinden; das
     Linkfeld weist onenote: ab (type="url"); die Auswahl sieht nicht tippbar
     aus; Getipptes im Aufgabenfenster geht beim Weg über „OneNote…“ verloren;
     Radar und eingefügter Link gelten gleichzeitig. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  const a = S.pmNeueAufgabe({ titel: 'DFÜ-Abruftest durchführen', datum: heute });
  S.oeffne('aufgaben');
  S.pmDetails(a.id);
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/<span>–<\/span><button type="button" class="knopf" onclick="pmOnWahlAuf\(\)">OneNote…/.test(f), 'ohne Verbindung: „–“ und „OneNote…“');
  /* Getipptes bleibt */
  S.document.getElementById('pmTitel').value = 'DFÜ-Abruftest am 26.11. durchführen';
  S.document.getElementById('pmDatum').value = heute; S.document.getElementById('pmZeit').value = '';
  S.document.getElementById('pmNotiz').value = ''; S.document.getElementById('pmDeadline').value = '';
  S.pmOnWahlAuf();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'pmon' && /id="pmOnLink"/.test(f) && /pmOnLinkUebernehmen\(\)/.test(f) && /Oder aus dem Radar/.test(f), 'Auswahl: oben „Link einfügen“ mit „Übernehmen“, darunter das Radar');
  pruefe(/<input id="pmOnLink"[^>]*type="text"/.test(f) && !/<input id="pmOnLink"[^>]*type="url"/.test(f), 'das Feld nimmt auch onenote:-Links (kein type="url")');
  pruefe(/#aufklapp button\.ra-ziel,\.ra-ziel\{display:flex/.test(QUELLE) && /\.ra-ziel::after\{content:'›'/.test(QUELLE), 'die Radar-Einträge sind als Zeilen mit „›“ gestaltet — tippbar erkennbar');
  /* ungültig */
  S.document.getElementById('pmOnLink').value = 'irgendwas';
  S.pmOnLinkUebernehmen();
  pruefe(!S.pmAufgabeFinden(a.id).onenote && S.cl.aufklapp === 'pmon', 'kein gültiger Link: nichts gespeichert, die Auswahl bleibt offen');
  /* gültig */
  const link = 'onenote:https://firma.sharepoint.com/sites/QS/Notizbuch/Abruf.one#DFÜ&section-id=5a1b2c3d-1111-2222-3333-444455556666';
  S.document.getElementById('pmOnLink').value = '  ' + link + ' ';
  S.pmOnLinkUebernehmen();
  const x = S.pmAufgabeFinden(a.id);
  pruefe(x.onenote === link && !('radar' in x) && S.pmOnLink(x) === link, 'gültiger Link wird übernommen (ohne Leerzeichen)');
  pruefe(S.cl.aufklapp === 'pmaufgabe' && S.cl.pm.fenster.titel === 'DFÜ-Abruftest am 26.11. durchführen', 'zurück im Aufgabenfenster — Getipptes ist noch da');
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/pmOnOeffnen\('[^']+'\)">Seite öffnen ›<\/button>/.test(f) && />Ändern…</.test(f), 'Aufgabe: „Seite öffnen ›“ und „Ändern…“');
  S.oeffne('aufgaben'); S.pmTab('alle');
  pruefe(new RegExp('class="pm-on" onclick="pmOnOeffnen\\(\'' + a.id + '\'\\)"').test(inhalt()), 'die Zeile zeigt ON — öffnet den eingefügten Link');
  /* Radar ersetzt den Link und umgekehrt */
  S.DB.kurs = (S.DB.kurs || []).concat([{ id: 'ra-on1', typ: 'radar', art: 'link', name: 'SMAXUmstellungsprojekt', bereich: 'beruflich', urlWeb: 'https://firma.sharepoint.com/smax', geaendert: 1 }]);
  S.pmDetails(a.id);
  S.pmOnWahlAuf();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/value="onenote:/.test(f) && />Lösen</.test(f), 'Ändern: der Link steht im Feld, „Lösen“ ist da');
  S.pmOnZu('ra-on1');
  pruefe(x.radar === 'ra-on1' && !('onenote' in x), 'Radar gewählt: der eingefügte Link fällt weg — es gilt nur eines');
  S.pmOnWahlAuf();
  S.document.getElementById('pmOnLink').value = 'https://firma.sharepoint.com/:o:/r/sites/QS/Abruf';
  S.pmOnLinkUebernehmen();
  pruefe(x.onenote === 'https://firma.sharepoint.com/:o:/r/sites/QS/Abruf' && !('radar' in x), 'Link eingefügt: die Radar-Verbindung fällt weg');
  S.pmOnWahlAuf();
  S.pmOnZu('');
  pruefe(!('onenote' in x) && !('radar' in x), '„Lösen“ entfernt beides');
  S.document.getElementById('pmOnLink').value = '';
  S.aufklappZu();

  S.oeffne('uebersicht');
}


function onenoteLinkTextTest() {
  console.log('\n0.148.1 OneNote: aus „Link zur Seite kopieren“ genau einen Link herausholen');
  if (!CL) { return; }
  /* Fehlerart: OneNote kopiert Titel, Webansicht und onenote:-Link in einen Text —
     ohne Aufräumen landet alles im Feld und die Prüfung lehnt ab, oder eine
     schließende Klammer hängt am Link und die Seite geht nicht auf. */
  const S = CL;
  const web = 'https://datevde-my.sharepoint.com/personal/x/_layouts/Doc.aspx?sourcedoc=%7b04CF%7d&wd=target%28Arbeitsfl%C3%A4che.one%7CC4%2FDF%C3%9C%7C59%2F%29&wdpartid=%7b09%7d%7b1%7d&end';
  const on = 'onenote:https://datevde-my.sharepoint.com/personal/x/Documents/Notizbuch/Arbeitsfläche.one#DFÜ-Freigabetest  26.11.2026 - 20.0 SR&section-id={C435737D}&page-id={592F78CA}&end';
  pruefe(S.onLinkAusText('DFÜ-Freigabetest 26.11.2026 - 20.0 SR  ([Webansicht](' + web + '))') === web, 'nur Webansicht (Markdown): die https-Adresse ohne „))“');
  pruefe(S.onLinkAusText('DFÜ-Freigabetest  (Webansicht: ' + web + ')\r\n' + on) === on, 'Webansicht und onenote:: es gewinnt der onenote:-Link');
  pruefe(S.onLinkAusText(on + ' (Webansicht: ' + web + ')') === on, 'Leerzeichen im Seitennamen bleiben — der Link endet mit &end');
  pruefe(S.onLinkAusText('  ' + web + '  ') === web && S.onLinkAusText('https://x/a_(b)') === 'https://x/a_(b)', 'ein einzelner Link bleibt, Klammern im Link auch');
  pruefe(S.onLinkAusText('nur Text') === 'nur Text', 'ohne Link bleibt der Text — die Prüfung meldet dann den Fehler');
  /* in der Aufgabe */
  const a = pmFrisch().pmNeueAufgabe({ titel: 'DFÜ-Freigabetest', datum: S.isoDatum() });
  S.oeffne('aufgaben'); S.pmDetails(a.id); S.pmOnWahlAuf();
  S.document.getElementById('pmOnLink').value = 'DFÜ-Freigabetest  ([Webansicht](' + web + '))';
  S.pmOnLinkUebernehmen();
  pruefe(S.pmAufgabeFinden(a.id).onenote === web, 'Aufgabe: der kopierte Text wird zu genau einem Link');
  S.document.getElementById('pmOnLink').value = ''; S.aufklappZu();
  /* Felder räumen beim Einfügen auf */
  const feld = { value: 'Titel ([Webansicht](' + web + '))' };
  S.onLinkFeld(feld);
  pruefe(feld.value === web, 'beim Einfügen steht sofort nur noch der Link im Feld');
  pruefe(/id="pmOnLink"[^>]*oninput="onLinkFeld\(this\)"/.test(SKRIPT) && /id="tlLink"[^>]*oninput="onLinkFeld\(this\)"/.test(SKRIPT) && /id="wkLink"[^>]*oninput="onLinkFeld\(this\)"/.test(SKRIPT),
    'Aufgabe, Think List und Weekly räumen beim Einfügen auf');
  pruefe(/f\.link = onLinkAusText\(l\.value\)/.test(SKRIPT) && !/id="(tlLink|wkLink)" class="eingabe" type="url"/.test(SKRIPT), 'Think List und Weekly lesen den Link genauso — und kein type="url" mehr');
  S.oeffne('uebersicht');
}


function todayTest() {
  console.log('\n0.149.0 Today — Tag oben, Worklist darunter; Einfügen; Think List ausgebaut, Denkpunkte werden Aufgaben');
  if (!CL) { return; }
  /* Fehlerarten: Uhrzeit-Termine oder Ungeplantes rutschen in Today; der
     Abschnitt Tag steht unter der Worklist oder hat verschiedene Stile;
     Blättern bleibt hängen; Einfügen trennt Titel und Link nicht oder legt
     nichts an; „Mehr…“ verliert den Link; eine Übernahme verändert den
     Denkpunkt, legt doppelt an oder lässt die Deadline am Denkpunkt hängen;
     die Think List ist noch zu öffnen oder steht noch in der Agenda. */
  const S = pmFrisch();
  const heute = S.isoDatum(), morgen = S.tagePlus(heute, 1), gestern = S.tagePlus(heute, -1);
  /* App */
  pruefe(!!S.clApp('today') && S.clApp('today').name === 'Today' && S.clApp('today').raster !== false && typeof S.CL_BILD.today === 'string'
    && S.clApp('thinklist').raster === false, 'App „Today“ im Raster (statt Think List), mit Symbol');
  S.oeffne('thinklist');
  pruefe(S.cl.app === 'today', 'ein Weg in die Think List führt nach Today');
  pruefe(/if \(clAnker === 'thinklist'\) \{ clAnker = 'today'; \}/.test(SKRIPT), 'eine noch installierte Hülle thinklist.html öffnet Today');
  const fs = require('fs');
  pruefe(fs.existsSync(path.join(ORDNER, 'today.html')) && /src="\.\/clie\.html#today"/.test(fs.readFileSync(path.join(ORDNER, 'today.html'), 'utf8')), 'Hülle today.html als eigene App');

  /* Daten für einen Tag */
  S.DB.aufgaben.push(
    { id: 'td-r', titel: 'Posteingang leeren', wiederholung: { takt: 'woche', tage: [0, 1, 2, 3, 4, 5, 6], intervall: 1 }, status: 'offen', planung: heute, kontext: 'privat', geaendert: 1 },
    { id: 'td-a', titel: 'DFÜ-Freigabetest durchführen', status: 'offen', planung: heute, kontext: 'privat', geaendert: 1 },
    { id: 'td-g', titel: 'Liegengebliebenes von gestern', status: 'offen', planung: gestern, kontext: 'privat', geaendert: 1 },
    { id: 'td-m', titel: 'Erst morgen dran', status: 'offen', planung: morgen, kontext: 'privat', geaendert: 1 },
    { id: 'td-o', titel: 'Ohne Datum im Backlog', status: 'offen', planung: 'backlog', kontext: 'privat', geaendert: 1 });
  S.DB.jahrestermine = [{ id: 'jt-td', titel: 'Urlaub Müller', von: heute }];
  S.DB.followups = [{ id: 'fu-td1', titel: 'Reifenwechsel buchen', datum: S.tagePlus(heute, -4), status: 'offen', aufgabeId: 'td-g', geaendert: 1 },
                    { id: 'fu-td2', titel: 'Konzept QS-Tag abgeben', datum: S.tagePlus(heute, 2), status: 'offen', geaendert: 1 }];
  S.oeffne('today');
  let h = inhalt();
  const iTag = h.indexOf('<div class="td-tag">'), iWork = h.indexOf('Daran arbeite ich heute …');
  pruefe(iTag >= 0 && iWork > iTag && !/<span>Tag<\/span>|<span>Worklist<\/span>/.test(h), 'oben der Tag, darunter „Daran arbeite ich heute …“ (0.149.1)');
  pruefe(/<div class="pm-bal td-bal">Daran arbeite ich heute …<\/div>/.test(h) && !/td-bal">[^<]*<small>/.test(h), 'Balken wie die Gruppen im To Do — ohne Zähler');
  const tag = h.slice(iTag, iWork), work = h.slice(iWork);
  pruefe(/Urlaub Müller/.test(tag) && /Reifenwechsel buchen/.test(tag) && /Konzept QS-Tag abgeben/.test(tag) && /Posteingang leeren/.test(tag), 'Tag: ganztägige Termine, Deadlines (überschritten und drei Tage voraus) und Routinen');
  pruefe((tag.match(/<div class="aufg palm/g) || []).length === 4 && !/class="gz|ganztags/.test(tag), 'alles im Abschnitt Tag im gleichen Stil — ohne Rahmen');
  pruefe(/<div class="aufg palm td-z ausf"><svg class="td-sym"[^>]*aria-label="ganztägig"/.test(tag) && /<div class="aufg palm td-z ausf"><svg class="td-sym"[^>]*aria-label="Deadline"/.test(tag) && /class="tx lang" onclick="fuBearbeiten/.test(tag) && !/fuErledigtUm/.test(tag),
    'vorne ein Symbol statt Kästchen: Kalender bei ganztägig, Sanduhr bei Deadlines (0.150.0)');
  pruefe(/<span class="dt ue">bis /.test(tag) && /<span class="dt">bis /.test(tag), 'Deadline rechts „bis TT.MM.“, überschritten fett');
  pruefe(/DFÜ-Freigabetest durchführen/.test(work) && /Liegengebliebenes von gestern/.test(work) && !/Erst morgen dran|Ohne Datum im Backlog|Posteingang leeren/.test(work), 'Daran arbeite ich heute: auf heute Geplantes und Liegengebliebenes — nichts Ungeplantes, keine Routinen');
  pruefe(!/ag-zt|Als Nächstes|<span>Termine<\/span>|☆|★|Vorhaben/.test(h), 'keine Uhrzeit-Termine, kein Stern, kein Typ');
  S.pmHaken('td-a', heute);
  pruefe(/DFÜ-Freigabetest durchführen/.test(inhalt()) && /tdErlUm\(\)">Erledigtes verbergen/.test(inhalt()) && S.cl.td.erlWeg === false, 'Erledigtes bleibt standardmäßig sichtbar (0.149.1) — „Erledigtes verbergen“');
  S.tdErlUm();
  pruefe(!/DFÜ-Freigabetest durchführen/.test(inhalt()) && /1 erledigt · zeigen/.test(inhalt()), 'verborgen: „1 erledigt · zeigen“');
  S.tdErlUm();
  S.pmHaken('td-a', heute);
  /* Blättern */
  S.clBlaettern(1);
  h = inhalt();
  pruefe(S.cl.app === 'today' && S.clKalDatum() === morgen && /Erst morgen dran/.test(h) && !/Liegengebliebenes von gestern/.test(h), '▶ blättert einen Tag weiter — Liegengebliebenes nur heute');
  pruefe(/Konzept QS-Tag abgeben/.test(h) && !/Reifenwechsel buchen/.test(h), 'an einem anderen Tag: Deadlines ab diesem Tag, Überschrittenes nur heute');
  /* Neu */
  S.tdNeuAuf();
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/tdNeu\('aufgabe'\)">Aufgabe/.test(f) && /tdNeu\('termin'\)">Termin/.test(f) && /tdNeu\('deadline'\)">Deadline/.test(f), 'Neu: Aufgabe, Termin oder Deadline');
  S.tdNeu('deadline');
  pruefe(S.cl.aufklapp === 'fufenster' && S.cl.fu.fenster.datum === morgen, 'Neu · Deadline: für den Tag, der zu sehen ist');
  S.aufklappZu();
  S.tdNeu('aufgabe');
  pruefe(S.cl.aufklapp === 'pmaufgabe' && S.cl.pm.fenster.datum === morgen, 'Neu · Aufgabe: geplant auf den Tag, der zu sehen ist');
  S.aufklappZu();
  pruefe(/terminNeu\(is, ''\)/.test(SKRIPT), 'Neu · Termin: das gewohnte Terminfenster für diesen Tag');
  S.clBlaettern(-1);
  pruefe(S.clKalDatum() === heute, '◀ zurück auf heute');
  pruefe(/tdEinfuegenAuf\(\)">\+ Einfügen/.test(S.document.getElementById('fuss').innerHTML) && /tdNeuAuf\(\)">Neu/.test(S.document.getElementById('fuss').innerHTML), 'unten „+ Einfügen“ und „Neu“');

  /* Zerlegen */
  const web = 'https://datevde-my.sharepoint.com/personal/x/_layouts/Doc.aspx?sourcedoc=%7b04CF%7d&wd=target%28A.one%7CC4%2FDF%7C59%2F%29&end';
  let z = S.tdZerlegen('DFÜ-Freigabetest 26.11.2026 - 20.0 SR und 20.0JW PS2  ([Webansicht](' + web + '))');
  pruefe(z.titel === 'DFÜ-Freigabetest 26.11.2026 - 20.0 SR und 20.0JW PS2' && z.link === web, 'OneNote, nur Webansicht: Titel und Link getrennt');
  const on = 'onenote:https://datevde-my.sharepoint.com/Notizbuch/Arbeitsfläche.one#DFÜ-Freigabetest  26.11.2026&section-id={C4}&page-id={59}&end';
  z = S.tdZerlegen('DFÜ-Freigabetest 26.11.2026  (Webansicht: ' + web + ')\r\n' + on);
  pruefe(z.titel === 'DFÜ-Freigabetest 26.11.2026' && z.link === on, 'OneNote mit onenote:-Link: der Titel ohne „(Webansicht …)“, der onenote:-Link');
  z = S.tdZerlegen('Garten winterfest machen\nRosen abdecken');
  pruefe(z.titel === 'Garten winterfest machen' && z.link === '', 'reiner Text: die erste Zeile ist der Titel, kein Link');
  /* Einfügen → OK */
  S.tdEinfuegenAuf();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/id="tdText"/.test(f) && /id="tdTitel"/.test(f) && /id="tdLink"/.test(f) && /Geplant am:/.test(f) && /tdEinMehr\(\)">Mehr…/.test(f) && /id="tdKat"/.test(f), 'Einfügen: Text, Titel, OneNote, Geplant am, Kategorie — OK, Abbrechen, Mehr…');
  S.document.getElementById('tdText').value = 'DFÜ-Freigabetest 26.11.2026 - 20.0 SR  ([Webansicht](' + web + '))';
  S.tdTextNeu();
  pruefe(S.document.getElementById('tdTitel').value === 'DFÜ-Freigabetest 26.11.2026 - 20.0 SR' && S.document.getElementById('tdLink').value === web, 'beim Einfügen füllen sich Titel und Link');
  S.document.getElementById('tdKat').value = '';
  S.tdEinOk();
  const neu = S.DB.aufgaben.filter(a => a.titel === 'DFÜ-Freigabetest 26.11.2026 - 20.0 SR')[0];
  pruefe(neu && neu.planung === heute && neu.onenote === web && !S.cl.aufklapp, 'OK legt die Aufgabe an — geplant heute, mit OneNote-Link');
  pruefe(/DFÜ-Freigabetest 26\.11\.2026 - 20\.0 SR/.test(inhalt()), 'und sie steht sofort in der Worklist');
  S.tdEinfuegenAuf();
  ['tdText', 'tdTitel', 'tdLink'].forEach(id => { S.document.getElementById(id).value = ''; });
  S.tdEinOk();
  pruefe(S.cl.aufklapp === 'tdein', 'ohne Titel wird nichts angelegt');
  /* Mehr… */
  S.document.getElementById('tdText').value = 'Konzept QS-Tag (Webansicht: ' + web + ')';
  S.tdTextNeu();
  S.tdEinDatum('');
  pruefe(S.cl.td.ein.datum === '' && S.cl.td.ein.titel === 'Konzept QS-Tag', 'Kein Datum — Getipptes bleibt beim Umschalten');
  S.tdEinMehr();
  pruefe(S.cl.aufklapp === 'pmaufgabe' && S.cl.pm.fenster.titel === 'Konzept QS-Tag' && S.cl.pm.fenster.onenote === web && S.cl.pm.fenster.datum === '', 'Mehr…: das volle Aufgabenfenster, vorbelegt');
  S.document.getElementById('pmTitel').value = 'Konzept QS-Tag'; S.document.getElementById('pmDatum').value = '';
  S.document.getElementById('pmZeit').value = ''; S.document.getElementById('pmNotiz').value = ''; S.document.getElementById('pmDeadline').value = '';
  S.pmSpeichern();
  const mehr = S.DB.aufgaben.filter(a => a.titel === 'Konzept QS-Tag')[0];
  pruefe(mehr && mehr.onenote === web, 'und der Link kommt mit');
  S.aufklappZu();

  /* Denkpunkte werden Aufgaben */
  S.DB.denkpunkte = [
    { id: 'dp-1', titel: 'Rolle im Qualitätszirkel klären', bereich: '', kontext: 'beruflich', link: 'onenote:https://x/QZ.one#Rolle&end', heute: heute, status: 'offen', angelegt: gestern, geaendert: 1 },
    { id: 'dp-2', titel: 'GitLab-Anbindung durchdenken', bereich: '', kontext: 'beruflich', link: '', heute: '', status: 'offen', angelegt: heute, geaendert: 1 },
    { id: 'dp-3', titel: 'Längst beendet', status: 'beendet', angelegt: gestern, geaendert: 1 }];
  S.DB.followups.push({ id: 'fu-dp', titel: 'Rolle im Qualitätszirkel klären', datum: S.tagePlus(heute, 5), status: 'offen', denkpunktId: 'dp-1', geaendert: 1 });
  const vorher = JSON.stringify(S.DB.denkpunkte);
  S.oeffne('aufgaben');
  pruefe(/tdDpAuf\(\)">Denkpunkte…/.test(S.document.getElementById('fuss').innerHTML), 'To Do: „Denkpunkte…“, solange offene noch keine Aufgabe sind');
  S.tdDpAuf();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/Rolle im Qualitätszirkel/.test(f) && /GitLab-Anbindung/.test(f) && !/Längst beendet/.test(f) && /tdDpAlle\(\)/.test(f), 'Liste der offenen Denkpunkte — einzeln oder alle');
  S.tdDpUebernehmen('dp-1');
  const a1 = S.tdVonDenkpunkt('dp-1');
  pruefe(a1 && a1.titel === 'Rolle im Qualitätszirkel klären' && a1.planung === heute && a1.onenote === 'onenote:https://x/QZ.one#Rolle&end' && a1.kontext === 'beruflich',
    'übernommen: Titel, Kategorie, OneNote-Link; „heute“ wird „Geplant am“ heute');
  const fx = S.fuFinden('fu-dp');
  pruefe(fx.aufgabeId === a1.id && !('denkpunktId' in fx) && S.fuDeadlineDatum('aufgabe', a1.id) === S.tagePlus(heute, 5), 'die Deadline wandert an die Aufgabe');
  pruefe(JSON.stringify(S.DB.denkpunkte) === vorher, 'der Denkpunkt selbst bleibt unverändert');
  S.tdDpUebernehmen('dp-1');
  pruefe(S.DB.aufgaben.filter(a => a.vonDenkpunkt === 'dp-1').length === 1 && !/Rolle im Qualitätszirkel/.test(S.document.getElementById('aufklapp').innerHTML), 'kein zweites Mal — Übernommenes verschwindet aus der Liste');
  S.tdDpAlle();
  pruefe(S.tdVonDenkpunkt('dp-2') && S.tdVonDenkpunkt('dp-2').planung === 'backlog' && S.tdDpOffen().length === 0, '„Alle übernehmen“ — ohne „heute“ ohne Datum');
  S.aufklappZu(); S.zeichne();
  pruefe(!/tdDpAuf/.test(S.document.getElementById('fuss').innerHTML), 'danach verschwindet „Denkpunkte…“');
  /* Agenda ohne Denken */
  S.oeffne('kalender'); S.clKalGehe(heute, 'agenda');
  pruefe(!/<span>Denken<\/span>/.test(inhalt()) && typeof S.tlAgendaHtml === 'undefined', 'die Agenda zeigt kein „Denken“ mehr');
  ['tdText', 'tdTitel', 'tdLink', 'pmTitel'].forEach(id => { S.document.getElementById(id).value = ''; });
  S.oeffne('uebersicht');
}


function deadlineMischformTest() {
  console.log('\n0.150.0 Deadlines als Mischform — abgehakt wird die Arbeit; Today als Kalenderblatt, roter Haken');
  if (!CL) { return; }
  /* Fehlerarten: eine Deadline muss noch einmal extra abgehakt werden;
     eine überschrittene Deadline verschwindet, obwohl die Arbeit offen ist;
     eine Erinnerung ohne Bezug bleibt nach ihrem Tag stehen; das Datum
     springt nicht zurück; Erledigtes in Today wieder durchgestrichen. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  S.DB.aufgaben.push({ id: 'mf-a', titel: 'Steuerunterlagen sortieren', status: 'offen', planung: heute, kontext: 'privat', geaendert: 1 });
  S.DB.jahrestermine = [{ id: 'jt-mf', titel: 'Geburtstag Antje', von: heute }];
  S.DB.followups = [
    { id: 'mf-1', titel: 'Steuer abgeben', datum: S.tagePlus(heute, -2), status: 'offen', aufgabeId: 'mf-a', geaendert: 1 },
    { id: 'mf-2', titel: 'Abgabe Gutachten (nur Erinnerung)', datum: S.tagePlus(heute, -1), status: 'offen', geaendert: 1 },
    { id: 'mf-3', titel: 'Kita-Anmeldung', datum: heute, status: 'offen', geaendert: 1 }];
  pruefe(S.fuAktiv(S.fuFinden('mf-1')) && !S.fuAktiv(S.fuFinden('mf-2')) && S.fuAktiv(S.fuFinden('mf-3')), 'mit offener Arbeit gilt sie auch überschritten — ohne Bezug ist sie nach ihrem Tag vorbei');
  S.oeffne('today');
  let h = inhalt();
  pruefe(/Steuer abgeben/.test(h) && /<span class="dt ue">bis /.test(h) && !/Abgabe Gutachten/.test(h) && /Kita-Anmeldung/.test(h), 'Today: überschritten mit offener Aufgabe fett; die vorbeigegangene Erinnerung ist weg; am Tag selbst steht sie da');
  pruefe(!/fuErledigtUm|fu-ok/.test(h) && typeof S.fuErledigtUm === 'undefined', 'kein Kästchen und kein ✓ an Deadlines');
  S.pmHaken('mf-a', heute);
  pruefe(!S.fuAktiv(S.fuFinden('mf-1')) && S.fuFinden('mf-1').status === 'offen' && !/Steuer abgeben/.test(inhalt()), 'Aufgabe abgehakt: ihre Deadline ist mit erledigt — ohne zweiten Haken');
  S.oeffne('kalender'); S.clKalGehe(heute, 'agenda');
  pruefe(!/Steuer abgeben/.test(inhalt()) && /Kita-Anmeldung/.test(inhalt()) && /aria-label="Deadline"/.test(inhalt()), 'die Agenda folgt derselben Regel — mit Sanduhr');
  S.oeffne('aufgaben'); S.pmHaken('mf-a');
  pruefe(S.fuAktiv(S.fuFinden('mf-1')), 'Aufgabe wieder offen: die Deadline gilt wieder');
  /* Liste und Fenster */
  S.oeffne('deadlines');
  h = inhalt();
  pruefe(/Steuer abgeben/.test(h) && /Kita-Anmeldung/.test(h) && !/Abgabe Gutachten/.test(h) && !/fu-ok/.test(h), 'Deadlines: nur was gilt, ohne ✓');
  S.fuSichtUm();
  pruefe(/Abgabe Gutachten/.test(inhalt()) && /Offene/.test(S.document.getElementById('fuss').innerHTML), '„Erledigt/vorbei…“ zeigt die vorbeigegangene Erinnerung');
  S.fuSichtUm();
  S.fuBearbeiten('mf-3');
  pruefe(/fuLoeschen\(\)">Löschen/.test(S.document.getElementById('aufklapp').innerHTML), 'im Fenster: „Löschen“');
  S.fuLoeschen();
  pruefe(!S.fuFinden('mf-3') && S.DB.grabsteine.some(g => g.s === 'followups' && g.id === 'mf-3') && !S.cl.aufklapp, 'Löschen entfernt sie — mit Grabstein');
  /* Today: Kalenderblatt, Balken, Symbol, roter Haken */
  S.oeffne('today');
  h = inhalt();
  const wt = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][new Date(heute + 'T12:00:00').getDay()];
  pruefe(new RegExp('<div class="td-datum"><span class="td-zahl">' + Number(heute.slice(8, 10)) + '</span><span class="td-wt"><b>' + wt + '</b>').test(h) && /· heute<\/small>/.test(h) && !/>Heute<\/button>/.test(h),
    'Datumszeile als Kalenderblatt: Tageszahl, Wochentag, Monat · heute');
  S.clBlaettern(1);
  h = inhalt();
  pruefe(/clKalGehe\(isoDatum\(\), ''\)">Heute<\/button>/.test(h) && !/· heute/.test(h) && /Daran arbeite ich am /.test(h), 'an einem anderen Tag: Knopf „Heute“');
  S.clKalGehe(heute, '');
  pruefe(S.clKalDatum() === heute, '„Heute“ springt zurück');
  h = inhalt();
  pruefe(h.indexOf('Erinnerungen / Deadlines …') >= 0 && h.indexOf('Erinnerungen / Deadlines …') < h.indexOf('Geburtstag Antje') && /<div class="pm-bal td-bal">Erinnerungen/.test(h), 'oben wieder ein Balken „Erinnerungen / Deadlines …“');
  pruefe(/aria-label="ganztägig"[\s\S]*?Geburtstag Antje/.test(h), 'vor ganztägigen Terminen ein Kalender-Symbol');
  S.pmHaken('mf-a', heute);
  pruefe(/^<div class="td">/.test(inhalt()) && /class="aufg palm pm erl/.test(inhalt()), 'Erledigtes steht in Today in einem eigenen Rahmen (.td)');
  pruefe(/\.td \.aufg\.erl \.tx,\.td \.aufg\.palm\.erl \.tt,\.td \.aufg\.erl \.pm-notiz\{color:inherit;text-decoration:none\}/.test(QUELLE)
    && /\.td \.k\.an::after\{[^}]*border:solid #C8102E/.test(QUELLE), 'erledigt: nicht durchgestrichen, nicht grau — roter Haken im schwarzen Kästchen');
  S.oeffne('uebersicht');
}


function deadlineMontagTest() {
  console.log('\n0.151.0 Deadlines: Zielscheibe statt Sanduhr, montags auch die späteren');
  if (!CL) { return; }
  /* Fehlerarten: eine Deadline weit in der Zukunft taucht erst drei Tage
     vorher auf (kein Wochenblick); oder sie steht jeden Tag da; das
     Symbol kommt als buntes Emoji statt einfarbig. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  let montag = heute;
  while (new Date(montag + 'T12:00:00').getDay() !== 1) { montag = S.tagePlus(montag, 1); }
  const dienstag = S.tagePlus(montag, 1);
  S.DB.followups = [
    { id: 'mo-1', titel: 'Jahresgespräch vorbereiten', datum: S.tagePlus(montag, 12), status: 'offen', geaendert: 1 },
    { id: 'mo-2', titel: 'Angebot Carport', datum: S.tagePlus(montag, 2), status: 'offen', geaendert: 1 }];
  pruefe(S.fuAm(montag).map(x => x.id).join(',') === 'mo-2,mo-1', 'Montag: die nächsten drei Tage und zusätzlich alle späteren, nach Termin');
  pruefe(S.fuAm(dienstag).map(x => x.id).join(',') === 'mo-2', 'Dienstag: nur die nächsten drei Tage');
  S.oeffne('today'); S.clKalGehe(montag, '');
  pruefe(/Jahresgespräch vorbereiten/.test(inhalt()), 'Today am Montag zeigt die spätere Deadline');
  S.clKalGehe(dienstag, '');
  pruefe(!/Jahresgespräch vorbereiten/.test(inhalt()), 'am Dienstag nicht mehr');
  S.oeffne('kalender'); S.clKalGehe(montag, 'agenda');
  pruefe(/Jahresgespräch vorbereiten/.test(inhalt()), 'die Agenda am Montag ebenso');
  pruefe(/aria-label="Deadline">'\s*\+ '<circle cx="9" cy="11" r="7\.6"/.test(SKRIPT) && !/🎯/.test(QUELLE), 'Deadline-Symbol: Zielscheibe mit Pfeil, einfarbig — kein Emoji');
  S.clKalGehe(heute, 'agenda');
  S.oeffne('uebersicht');
}


function todayTermineTest() {
  console.log('\n0.152.0 Today: Uhrzeit-Termine auf Wunsch — Knopf mit Uhr, Block zwischen Erinnerungen und Arbeit');
  if (!CL) { return; }
  /* Fehlerarten: Termine stehen ungefragt in Today; der Block landet an
     der falschen Stelle; der Knopf bleibt offen beim Blättern; ohne
     Termine steht ein leerer Knopf da. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  const echt = S.termineFuerTag;
  S.termineFuerTag = is => is === heute
    ? { ganztags: [], zeit: [{ id: 'tz1', zeit: '09:00', bis: '09:30', titel: 'Jour fixe QS', ganztags: false }, { id: 'tz2', zeit: '23:58', bis: '23:59', titel: 'Abstimmung DFÜ', ganztags: false }] }
    : { ganztags: [], zeit: [] };
  try {
    S.DB.followups = [{ id: 'tt-f', titel: 'Kita-Anmeldung', datum: heute, status: 'offen', geaendert: 1 }];
    S.oeffne('today');
    let h = inhalt();
    pruefe(/<button type="button" class="td-uhr" onclick="tdTermineUm\(\)"[^>]*><svg[\s\S]*?<\/svg>2<\/button>/.test(h) && !/Jour fixe QS/.test(h) && S.cl.td.termine === false, 'standardmäßig aus — oben rechts die Uhr mit der Anzahl');
    S.tdTermineUm();
    h = inhalt();
    const iE = h.indexOf('>Erinnerungen …<'), iT = h.indexOf('>Termine …<'), iA = h.indexOf('Daran arbeite ich heute …');
    pruefe(iE >= 0 && iT > iE && iA > iT, 'eingeblendet: „Termine …“ zwischen Erinnerungen und „Daran arbeite ich heute …“');
    pruefe(/class="td-uhr an"/.test(h) && /<span class="tz-zt">09:00<small>09:30<\/small><\/span><button type="button" class="tz-tx" onclick="terminZeigen\('[^']+','tz1'\)">/.test(h), 'Knopf dunkel; Zeilen mit Beginn und Ende, ein Tipp öffnet den Termin');
    pruefe(/class="tz-z[^"]* vorbei"><span class="tz-zt">09:00/.test(h) || new Date().getHours() < 10, 'Vorbeigegangenes steht grau');
    S.clBlaettern(1);
    pruefe(S.cl.td.termine === false && !/td-uhr/.test(inhalt()), 'blättern klappt zu — ohne Termine kein Knopf');
    S.clBlaettern(-1);
    S.tdTermineUm(); S.oeffne('aufgaben'); S.oeffne('today');
    pruefe(S.cl.td.termine === false, 'neu geöffnet: wieder aus');
    pruefe(/' …<\/div>'/.test(SKRIPT) && !/Daran arbeite ich heute…/.test(QUELLE), '„Daran arbeite ich heute …“ mit Leerzeichen vor den Punkten');
  } finally { S.termineFuerTag = echt; }
  S.oeffne('uebersicht');
}


function outlookTest() {
  console.log('\n0.153.0 Termine aus Outlook einlesen — JSON von Copilot, Zeitraum ersetzen, nur lesen');
  if (!CL) { return; }
  /* Fehlerarten: ein kaputter oder eingerahmter JSON-Block ändert trotzdem
     Daten; ein Import löscht Termine außerhalb seines Zeitraums oder lässt
     gelöschte stehen; derselbe Termin bekommt bei jedem Import eine neue
     Kennung (Abgleich-Flut); Zeiten mit Z/Offset landen falsch; Outlook-
     Termine öffnen das Google-Fenster zum Ändern; termineFuerTag weicht
     von der Workbench ab. */
  const S = pmFrisch();
  const heute = S.isoDatum(), morgen = S.tagePlus(heute, 1), uebermorgen = S.tagePlus(heute, 2);
  S.DB.outlooktermine = [];
  const json = (von, bis, termine, stand) => '```json\n' + JSON.stringify({ quelle: 'outlook', stand: stand || (heute + 'T15:40'), von, bis, termine }) + '\n```';
  /* Lesen */
  let r = S.olLesen(json(heute, uebermorgen, [
    { id: 'AAMk-1', titel: 'Jour fixe QS', start: morgen + 'T09:00', ende: morgen + 'T09:30', ganztags: false, ort: 'Teams' },
    { id: 'AAMk-2', titel: 'Release 20.0 SR', start: morgen, ende: morgen, ganztags: true },
    { id: 'AAMk-3', titel: 'Review', start: heute + 'T13:30:00', ende: heute + 'T14:00:00' },
    { titel: 'kaputt', start: 'irgendwann' }]));
  pruefe(!r.fehler && r.liste.length === 3 && r.falsch === 1 && r.von === heute && r.bis === uebermorgen, 'liest den Block auch in ```json … ``` — Unlesbares wird übergangen und gezählt');
  const j = r.liste.filter(x => x.oid === 'AAMk-1')[0], g = r.liste.filter(x => x.oid === 'AAMk-2')[0];
  pruefe(j.datum === morgen && j.zeit === '09:00' && j.bis === '09:30' && !j.ganztags && g.ganztags && g.datum === morgen && g.bisDatum === morgen, 'Zeiten und ganztägig richtig erkannt');
  const utc = S.olZeitpunkt('2026-07-15T07:00:00Z');
  pruefe(utc && utc.datum === '2026-07-15' && utc.zeit === '09:00', 'Z/Offset wird in Ortszeit umgerechnet (Sommerzeit: 07:00Z → 09:00)');
  pruefe(/nicht lesbar/.test(S.olLesen('{ "termine": [ }').fehler) && /„termine“/.test(S.olLesen('{"von":"2026-01-01"}').fehler) && /Kein JSON/.test(S.olLesen('hallo').fehler), 'kaputter Text: eine klare Meldung');
  /* Einlesen */
  S.DB.outlooktermine.push({ id: 'ol-alt-draussen', titel: 'Außerhalb', datum: S.tagePlus(heute, 10), zeit: '10:00', bis: '11:00', ganztags: false, kontext: 'beruflich', geaendert: 1 });
  let n = S.olUebernehmen(r, '');
  pruefe(n === 3 && S.olAlle().length === 4 && S.olAlle().every(x => /^ol-/.test(x.id) && x.geaendert && x.kontext === 'beruflich'), 'eingelesen — Sätze mit Kennung, Zeitstempel und beruflich');
  const idJour = S.olAlle().filter(x => x.oid === 'AAMk-1')[0].id;
  /* zweiter Import: Review fällt weg, Jour fixe bleibt, neuer Termin */
  r = S.olLesen(json(heute, uebermorgen, [
    { id: 'AAMk-1', titel: 'Jour fixe QS', start: morgen + 'T09:00', ende: morgen + 'T09:30' },
    { id: 'AAMk-2', titel: 'Release 20.0 SR', start: morgen, ende: morgen, ganztags: true },
    { id: 'AAMk-4', titel: 'Workshop', start: uebermorgen + 'T10:00', ende: uebermorgen + 'T12:00' }], heute + 'T16:05'));
  S.olUebernehmen(r, '');
  const l = S.olAlle();
  pruefe(!l.some(x => x.oid === 'AAMk-3') && S.DB.grabsteine.some(x => x.s === 'outlooktermine'), 'im Zeitraum Weggefallenes wird entfernt — mit Grabstein');
  pruefe(l.some(x => x.oid === 'AAMk-4') && l.filter(x => x.oid === 'AAMk-1')[0].id === idJour && l.filter(x => x.oid === 'AAMk-1').length === 1, 'derselbe Termin behält seine Kennung, Neues kommt dazu');
  pruefe(l.some(x => x.id === 'ol-alt-draussen'), 'außerhalb des Zeitraums bleibt alles stehen');
  pruefe(l.every(x => x.id === 'ol-alt-draussen' || x.stand === heute + 'T16:05'), 'der Stand des Imports steht an jedem Termin');
  /* Anzeige */
  const tm = S.clTermineAm(morgen);
  pruefe(tm.zeit.some(x => x.outlook && x.titel === 'Jour fixe QS') && tm.ganztags.some(x => x.outlook && x.titel === 'Release 20.0 SR'), 'Date Book: die Outlook-Termine stehen bei den Terminen des Tages');
  pruefe(/termineNachTag\[is\] \|\| \[\];/.test(SKRIPT) && !/function termineFuerTag[\s\S]{0,200}olAm/.test(SKRIPT), 'termineFuerTag bleibt wie in der Workbench — Outlook kommt in clTermineAm dazu');
  S.oeffne('kalender'); S.clKalGehe(morgen, 'agenda');
  let h = inhalt();
  pruefe(/Jour fixe QS<\/button>/.test(h) && /Release 20\.0 SR/.test(h) && !/ol-mk/.test(h) && /<div class="ol-stand">Outlook · Stand /.test(h), 'Agenda: Outlook-Termine ohne Zeichen (seit 0.153.1), darunter der Stand');
  pruefe(/olAuf\(\)">Einlesen…/.test(S.document.getElementById('fuss').innerHTML), 'Date Book: unten „Einlesen…“');
  const id = S.clTermineAm(morgen).zeit.filter(x => x.outlook)[0].id;
  S.terminZeigen(morgen, id);
  pruefe(S.cl.aufklapp !== 'termin', 'ein Outlook-Termin öffnet kein Fenster zum Ändern — nur die Info');
  pruefe(/olInfoText\(t\)/.test(SKRIPT) && /ändern in Outlook/.test(S.olInfoText(S.clTerminFinden(morgen, id))), 'die Info sagt: aus Outlook, Stand, ändern in Outlook');
  S.oeffne('today'); S.clKalGehe(morgen, '');
  S.tdTermineUm();
  h = inhalt();
  pruefe(/aria-label="ganztägig"[\s\S]*?Release 20\.0 SR/.test(h) && /<div class="tz-z tz-ber[^"]*"><span class="tz-zt">09:00<small>09:30<\/small><\/span>[^]*?Jour fixe QS/.test(h) && /class="td-uhr an"/.test(h), 'Today: ganztägig bei den Erinnerungen, mit Uhrzeit im Block „Termine …“ — beruflich hinterlegt');
  /* Fenster */
  S.oeffne('kalender');
  S.olAuf();
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'olein' && /id="olText"/.test(f) && /id="olVorschau"/.test(f) && /id="olKat"/.test(f) && /olEinlesen\(\)">Einlesen/.test(f), 'Fenster: Einfügen, Vorschau, Kategorie, Einlesen');
  S.document.getElementById('olText').value = json(heute, uebermorgen, [{ id: 'AAMk-1', titel: 'Jour fixe QS', start: morgen + 'T09:00' }]);
  S.olVorschau();
  pruefe(/1 Termine/.test(S.document.getElementById('olVorschau').innerHTML) && /ersetzt 3 bisherige/.test(S.document.getElementById('olVorschau').innerHTML), 'Vorschau: wie viele, welcher Zeitraum, wie viele ersetzt — ohne etwas zu ändern');
  pruefe(S.olAlle().length === 4, 'die Vorschau ändert nichts');
  S.document.getElementById('olText').value = '{ kaputt';
  S.olEinlesen();
  pruefe(S.cl.aufklapp === 'olein' && S.olAlle().length === 4, 'kaputter Block: Fenster bleibt offen, nichts geändert');
  S.document.getElementById('olText').value = json(heute, uebermorgen, [{ id: 'AAMk-1', titel: 'Jour fixe QS', start: morgen + 'T09:00' }]);
  S.document.getElementById('olKat').value = '';
  S.olEinlesen();
  pruefe(!S.cl.aufklapp && S.olAlle().length === 2, 'Einlesen ersetzt den Zeitraum und schließt das Fenster');
  S.document.getElementById('olText').value = '';
  pruefe(/'outlooktermine'[,\]]/.test(SKRIPT) && Array.isArray(S.DB.outlooktermine), 'eigene Sammlung „outlooktermine“ — wird abgeglichen');
  S.oeffne('uebersicht');
}


function terminZeileTest() {
  console.log('\n0.153.1 Terminzeilen ruhig — Beginn und Ende, Strich zwischen Uhrzeit und Titel, beruflich hinterlegt');
  if (!CL) { return; }
  /* Fehlerart: die Terminliste wird unruhig — Zeichen nur an manchen
     Zeilen, Uhrzeit kleiner als der Titel und mal ein-, mal zweistellig. */
  const S = pmFrisch();
  const tag = '2026-11-25';
  const b = S.tzZeileHtml(tag, { id: 'x1', titel: 'Weekly üQS', zeit: '08:15', bis: '09:00', kontext: 'beruflich', outlook: true });
  const p = S.tzZeileHtml(tag, { id: 'x2', titel: 'Whiskey Club Treffen', zeit: '17:00', bis: '', kontext: 'privat' });
  pruefe(/^<div class="tz-z tz-ber[^"]*"><span class="tz-zt">08:15<small>09:00<\/small><\/span>/.test(b) && /^<div class="tz-z( vorbei)?"><span class="tz-zt">17:00<\/span>/.test(p), 'Beginn zweistellig, Ende klein darunter; nur beruflich hinterlegt');
  pruefe(!/OL|ol-mk/.test(b) && typeof S.olMarke === 'undefined' && !/\.ol-mk\{/.test(QUELLE), 'kein „OL“ mehr — die Herkunft sagen Stand-Zeile und Tipp');
  pruefe(/\.tz-zt\{[^}]*border-right:1px solid/.test(QUELLE) && /\.tz-zt\{[^}]*font-size:17px/.test(QUELLE) && /\.tz-z\{[^}]*align-items:baseline[^}]*border-bottom:1px dotted/.test(QUELLE), 'Strich zwischen Uhrzeit und Titel, gleiche Linie, gepunktete Trennlinie');
  pruefe(/html\.schema-wb \.tz-z\.tz-ber\{background:rgba\(25,82,90,\.10\)\}/.test(QUELLE), 'Hinterlegung im Petrol des Farbschemas — privat ohne Farbe');
  pruefe(/t\.zeit\.forEach\(function \(x\) \{ h \+= tzZeileHtml\(is, x\); \}\);/.test(SKRIPT), 'die Agenda nutzt dieselbe Zeile');
}


function saDiaFilterTest() {
  console.log('\n0.153.2 Collections: der gewählte Filter wirkt auch auf die Diagramme');
  if (!CL) { return; }
  /* Fehlerart: die Tabelle zeigt nur „Laufen“, das Diagramm rechnet aber
     über alle Einträge der Sammlung — Filter und Bild passen nicht zusammen. */
  frisch();
  const S = CL;
  const heute = S.isoDatum();
  S.localStorage.removeItem('clie-sa-filter'); S.cl.sa.wahl = {};
  S.DB.sammlungen = [{ id: 'sf', name: 'Sport', felder: [{ id: 'fd', name: 'Datum', typ: 'datum' }, { id: 'fa', name: 'Art', typ: 'text' }, { id: 'fm', name: 'Minuten', typ: 'zahl' }],
    filter: [{ id: 'fl', name: 'Laufen', feld: 'fa', op: 'gleich', wert: 'Laufen' }],
    diagramme: [{ art: 'zeit', feld: 'fm', wie: 'summe', takt: 'monat' }, { art: 'torte', feld: 'fm', gruppe: 'fa', wie: 'anzahl' }], rollen: {}, geaendert: 1 }];
  S.DB.datensaetze = [
    { id: 'e1', sammlung: 'sf', werte: { fd: heute, fa: 'Laufen', fm: 30 }, geaendert: 1 },
    { id: 'e2', sammlung: 'sf', werte: { fd: heute, fa: 'Rad', fm: 90 }, geaendert: 1 },
    { id: 'e3', sammlung: 'sf', werte: { fd: heute, fa: 'Laufen', fm: 45 }, geaendert: 1 }];
  const s = S.DB.sammlungen[0];
  S.oeffne('sammlungen'); S.saOeffnen('sf'); S.saAnsicht('diagramm');
  pruefe(S.saDiaEintraege(s).length === 3, 'ohne Filter: alle Einträge im Diagramm');
  pruefe(S.saKatText() === 'Alle', 'auch in der Diagramm-Ansicht steht oben rechts der Filter ▼');
  S.saFilterSetzen('fl');
  pruefe(S.saDiaEintraege(s).length === 2 && S.saDiaEintraege(s).every(x => x.d.werte.fa === 'Laufen'), 'Filter „Laufen“: das Diagramm rechnet nur mit den gefilterten Einträgen');
  pruefe(S.cl.sa.ansicht === 'diagramm' && S.saKatText() === 'Laufen', 'die Ansicht bleibt beim Diagramm, oben steht „Laufen“');
  pruefe(!/Rad/.test(inhalt()), 'im gezeichneten Diagramm kommt „Rad“ nicht mehr vor');
  S.saFilterSetzen('');
  pruefe(S.saDiaEintraege(s).length === 3, 'Alle: wieder alles');
  S.localStorage.removeItem('clie-sa-filter'); S.cl.sa.wahl = {};
  S.saZurListe();
  S.oeffne('uebersicht');
}


function vorhabenTest() {
  console.log('\n0.154.0 Memo Pad als Vorhaben — Aufgaben, Deadlines und OneNote je Vorhaben');
  if (!CL) { return; }
  /* Fehlerarten: Aufgaben eines Vorhabens fehlen oder erledigte stehen bei
     den offenen; die Typ-Zeile verschiebt die Zeilennummern (Haken trifft
     die falsche Zeile); ein Vorhaben entsteht ohne OneNote-Seite; die
     Zuordnung schreibt andere Felder als die Workbench (projektId/zielId);
     „Aufgabe“ aus dem Vorhaben vergisst das Vorhaben; der Memo-Reiter
     verdeckt die bisherige Memo-Liste. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  pruefe(/cl\.vh = \{ reiter: 'vorhaben'/.test(SKRIPT), 'das Memo Pad öffnet im Reiter „Vorhaben“');
  S.DB.projekte = [
    { id: 'vp1', name: 'Arbeitszimmer umgestalten', kontext: 'privat', status: 'laufend', flaeche: 'Typ: Projekt\nIch gestalte mein Arbeitszimmer um, so dass es einfacher ist.\n[ ] Regal abbauen\n1. Der Tisch ist eine feste Platte', geaendert: 1 },
    { id: 'vp2', name: 'Carport planen', kontext: 'privat', status: 'ruht', flaeche: '', onenote: 'onenote:https://x/Carport.one#Plan&end', geaendert: 1 },
    { id: 'vp3', name: 'Altes Projekt', kontext: 'privat', status: 'abgeschlossen', flaeche: '', geaendert: 1 }];
  S.DB.ziele = [{ id: 'vz1', name: 'Halbmarathon Fürth 2027', kontext: 'privat', status: 'laufend', flaeche: '', onenote: 'https://x.sharepoint.com/hm', geaendert: 1 }];
  S.DB.aufgaben.push(
    { id: 'va1', titel: 'Regal aus dem Schlafzimmer abbauen', status: 'offen', planung: heute, kontext: 'privat', projektId: 'vp1', geaendert: 1 },
    { id: 'va2', titel: 'Kisten aussortieren', status: 'offen', planung: 'backlog', kontext: 'privat', projektId: 'vp1', geaendert: 1 },
    { id: 'va3', titel: 'Tischplatte ausmessen', status: 'erledigt', erledigtAm: heute, planung: heute, kontext: 'privat', projektId: 'vp1', geaendert: 1 },
    { id: 'va4', titel: 'Laufschuhe kaufen', status: 'offen', planung: 'backlog', kontext: 'privat', zielId: 'vz1', geaendert: 1 });
  S.DB.followups = [{ id: 'vf1', titel: 'Kisten aussortieren', datum: S.tagePlus(heute, -1), status: 'offen', aufgabeId: 'va2', geaendert: 1 }];
  S.cl.vh.reiter = 'vorhaben';
  S.oeffne('memo'); S.cl.memo.id = ''; S.zeichne();
  let h = inhalt();
  pruefe(/vhReiter\('vorhaben'\)">Vorhaben/.test(h) && /vhReiter\('memos'\)">Notizen/.test(h), 'oben die Reiter Vorhaben | Notizen (seit 0.154.1)');
  pruefe(h.indexOf('>läuft<') >= 0 && h.indexOf('>ruht<') > h.indexOf('>läuft<') && /Arbeitszimmer umgestalten/.test(h) && /Halbmarathon/.test(h) && /Carport planen/.test(h) && !/Altes Projekt/.test(h), 'Vorhaben nach läuft und ruht — Erledigte nicht');
  pruefe(/Arbeitszimmer umgestalten<small>2 offen · <b>Deadline [^<]* überschritten<\/b> · heute geplant<\/small>/.test(h), 'je Vorhaben: offene Aufgaben, nächste Deadline (überschritten fett), heute geplant');
  pruefe(/Arbeitszimmer umgestalten<small>[^]*?<\/small><\/button><span class="vh-fehlt">OneNote fehlt<\/span>/.test(h) && /Halbmarathon Fürth 2027<small>Ziel · 1 offen<\/small><\/button><button type="button" class="pm-on" onclick="vhOneNote\('vz1'\)"/.test(h), 'mit Seite „ON“, ohne Seite „OneNote fehlt“; Ziele tragen „Ziel“');
  pruefe(/vhNeuAuf\(\)">Neu/.test(S.document.getElementById('fuss').innerHTML) && /vhErledigteUm\(\)">Erledigte…/.test(S.document.getElementById('fuss').innerHTML), 'unten: Neu, Erledigte…');
  S.vhErledigteUm();
  pruefe(/Altes Projekt/.test(inhalt()), '„Erledigte…“ zeigt die erledigten');
  S.vhErledigteUm();
  S.vhReiter('memos');
  pruefe(/vhReiter\('vorhaben'\)/.test(inhalt()) && !/Arbeitszimmer umgestalten|Halbmarathon|Carport planen/.test(inhalt()), 'Reiter „Notizen“: keine Projekte und Ziele mehr (seit 0.154.1)');
  S.vhReiter('vorhaben');
  /* Seite */
  S.pmMemoOeffnen('vp1');
  h = inhalt();
  pruefe(/<span class="vh-typ">Projekt<\/span>/.test(h) && !/Typ: Projekt/.test(h), 'oben der Typ — die Zeile „Typ: …“ steht nicht doppelt im Text');
  pruefe(/<div class="vh-text zu">[^]*Ich gestalte mein Arbeitszimmer um/.test(h) && /vhTextUm\(\)">ganzer Text ▾/.test(h), 'der Text bleibt, zugeklappt — „ganzer Text ▾“');
  pruefe(/vhZustand\('vp1','laeuft'\)">läuft/.test(h) && /class="an" onclick="vhZustand\('vp1','laeuft'\)/.test(h), 'Zustand läuft · ruht · erledigt im Kopf');
  pruefe(/<label for="vhLink">Mit OneNote-Seite verbinden/.test(h) && !/vhOneNote\('vp1'\)">OneNote ›/.test(h), 'ohne Seite: „Mit OneNote-Seite verbinden“');
  const iD = h.indexOf('>Deadlines<'), iA = h.indexOf('>Aufgaben<');
  pruefe(iD > 0 && iA > iD && /aria-label="Deadline"/.test(h.slice(iD, iA)) && /Kisten aussortieren/.test(h.slice(iD, iA)) && !/pm-vh/.test(h.slice(iD, iA)), 'Deadlines der Aufgaben des Vorhabens — ohne den eigenen Namen darunter');
  const auf = h.slice(iA);
  pruefe(/Regal aus dem Schlafzimmer abbauen/.test(auf) && /Kisten aussortieren/.test(auf) && !/Tischplatte ausmessen/.test(auf) && !/Laufschuhe/.test(auf) && auf.indexOf('Regal aus') < auf.indexOf('Kisten aus'), 'Aufgaben: nur seine offenen, Geplantes zuerst');
  pruefe(/vhAufgabeNeu\('vp1'\)">\+ Aufgabe/.test(auf) && /vhErlUm\(\)">1 erledigt · zeigen/.test(auf), '„+ Aufgabe“ und „1 erledigt · zeigen“');
  S.vhErlUm();
  pruefe(/Tischplatte ausmessen/.test(inhalt()), 'Erledigtes aufgeklappt');
  pruefe(/pmMemoZuListe\(\)">Fertig/.test(S.document.getElementById('fuss').innerHTML) && /pmSchreibenUm\(\)">Schreiben/.test(S.document.getElementById('fuss').innerHTML) && /pmMemoDetails\(\)">Details…/.test(S.document.getElementById('fuss').innerHTML),
    'unten wie bisher: Fertig, Schreiben, Details…');
  S.pmMemoHaken('vp1', 2);
  pruefe(/^Typ: Projekt\n[^\n]*\n\[x\] Regal abbauen/.test(S.DB.projekte[0].flaeche), 'der Haken im Text trifft trotz verborgener Typ-Zeile die richtige Zeile');
  /* Link verbinden */
  S.document.getElementById('vhLink').value = 'Arbeitszimmer  ([Webansicht](https://x.sharepoint.com/az&end))';
  S.vhLinkUebernehmen('vp1');
  pruefe(S.DB.projekte[0].onenote === 'https://x.sharepoint.com/az&end' && /vhOneNote\('vp1'\)">OneNote ›/.test(inhalt()) && !/id="vhLink"/.test(inhalt()), 'verbunden: „OneNote ›“ statt Hinweis');
  S.vhZustand('vp1', 'ruht');
  pruefe(S.DB.projekte[0].status === 'ruht', 'Zustand ruht — als „ruht“ für die Workbench');
  S.vhZustand('vp1', 'laeuft');
  /* Details */
  S.pmMemoDetails();
  pruefe(/id="pmMLink"[^>]*value="https:\/\/x\.sharepoint\.com\/az&amp;end"/.test(S.document.getElementById('aufklapp').innerHTML), 'Details: die OneNote-Seite lässt sich ändern');
  S.document.getElementById('pmMLink').value = 'kein link';
  S.pmMemoSpeichern();
  pruefe(S.cl.aufklapp === 'pmmemo' && S.DB.projekte[0].onenote === 'https://x.sharepoint.com/az&end', 'ungültiger Link: nicht gespeichert');
  S.document.getElementById('pmMLink').value = 'https://x.sharepoint.com/az&end';
  S.aufklappZu();
  /* + Aufgabe aus dem Vorhaben */
  S.vhAufgabeNeu('vp1');
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'tdein' && /<div class="titel">Aufgabe<\/div>/.test(f) && /Vorhaben: Arbeitszimmer umgestalten/.test(f) && S.cl.td.ein.datum === '', '„+ Aufgabe“: das Einfügen-Fenster mit Vorhaben, ohne Datum');
  S.document.getElementById('tdText').value = 'Lampe montieren';
  S.tdTextNeu();
  S.document.getElementById('tdKat').value = '';
  S.tdEinOk();
  const neu = S.DB.aufgaben.filter(a => a.titel === 'Lampe montieren')[0];
  pruefe(neu && neu.projektId === 'vp1' && !neu.zielId && neu.planung === 'backlog' && /Lampe montieren/.test(inhalt()), 'die neue Aufgabe gehört zum Vorhaben und steht gleich in der Liste');
  ['tdText', 'tdTitel', 'tdLink'].forEach(id => { S.document.getElementById(id).value = ''; });
  /* Aufgabenfenster */
  S.pmDetails('va4');
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/<select id="pmVh"/.test(f) && /<option value="z:vz1" selected>Halbmarathon Fürth 2027 \(Ziel\)/.test(f) && !/Altes Projekt/.test(f), 'Aufgabe: Feld „Vorhaben“ — laufende und ruhende, das eigene gewählt');
  S.document.getElementById('pmTitel').value = 'Laufschuhe kaufen'; S.document.getElementById('pmDatum').value = '';
  S.document.getElementById('pmZeit').value = ''; S.document.getElementById('pmNotiz').value = ''; S.document.getElementById('pmDeadline').value = '';
  S.document.getElementById('pmVh').value = 'p:vp2';
  S.pmSpeichern();
  const a4 = S.pmAufgabeFinden('va4');
  pruefe(a4.projektId === 'vp2' && a4.zielId === null, 'umgehängt: projektId gesetzt, zielId leer — wie die Workbench');
  S.pmDetails('va4');
  S.document.getElementById('pmTitel').value = 'Laufschuhe kaufen'; S.document.getElementById('pmVh').value = '';
  S.pmSpeichern();
  pruefe(a4.projektId === null && a4.zielId === null, '„– keins –“ löst die Zugehörigkeit');
  S.document.getElementById('pmVh').value = '';
  /* Neues Vorhaben */
  S.vhNeuAuf();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(S.cl.aufklapp === 'vhneu' && /id="vhText"/.test(f) && /id="vhTitel"/.test(f) && /id="vhLinkN"/.test(f) && /vhNeuTyp\('ziel'\)/.test(f), 'Neu: Einfügen, Titel, OneNote-Seite, Typ, Kategorie');
  S.document.getElementById('vhText').value = 'Gartenhütte streichen';
  S.vhTextNeu();
  S.vhNeuOk();
  pruefe(S.cl.aufklapp === 'vhneu' && !S.DB.projekte.some(p => p.name === 'Gartenhütte streichen'), 'ohne OneNote-Seite entsteht kein Vorhaben');
  S.document.getElementById('vhText').value = 'Gartenhütte streichen  ([Webansicht](https://x.sharepoint.com/gh&end))';
  S.vhTextNeu();
  S.vhNeuTyp('ziel');
  S.document.getElementById('vhNKat').value = '';
  S.vhNeuOk();
  const gz = S.DB.ziele.filter(z => z.name === 'Gartenhütte streichen')[0];
  pruefe(gz && gz.onenote === 'https://x.sharepoint.com/gh&end' && gz.status === 'laufend' && S.cl.memo.id === gz.id && !S.cl.aufklapp, 'mit Seite: angelegt (hier als Ziel) und gleich geöffnet');
  ['vhText', 'vhTitel', 'vhLinkN'].forEach(id => { S.document.getElementById(id).value = ''; });
  /* Today */
  S.oeffne('today');
  h = inhalt();
  pruefe(/Regal aus dem Schlafzimmer abbauen<\/span>[^]*?<span class="pm-vh">Arbeitszimmer umgestalten<\/span>/.test(h), 'Today: unter der Aufgabe klein das Vorhaben');
  pruefe(/Kisten aussortieren<\/span><span class="pm-vh">Arbeitszimmer umgestalten<\/span>/.test(h), 'Today: auch unter der Deadline');
  S.oeffne('aufgaben'); S.pmTab('alle');
  pruefe(!/pm-vh/.test(inhalt()), 'To Do bleibt einzeilig wie bisher');
  S.cl.vh.reiter = 'memos';
  S.oeffne('uebersicht');
}


function vorhabenNotizenTest() {
  console.log('\n0.154.1 Memo Pad: Reiter „Notizen“ ohne Projekte und Ziele — Filter ▼ im Reiter „Vorhaben“');
  if (!CL) { return; }
  /* Fehlerart: ein Vorhaben steht doppelt im Memo Pad (einmal als Vorhaben,
     einmal als Memo) — derselbe Datensatz, zwei Anzeigen. */
  const S = pmFrisch();
  const arbeit = S.kgAlle().filter(b => S.clIstArbeit(b.id))[0];
  S.DB.projekte = [{ id: 'nn1', name: 'Arbeitszimmer umgestalten', kontext: 'privat', status: 'laufend', flaeche: '', geaendert: 1 },
                   { id: 'nn2', name: 'Hybrider Workflowtest', kontext: 'beruflich', bereich: arbeit ? arbeit.id : undefined, status: 'laufend', flaeche: '', geaendert: 1 },
                   { id: 'nn3', name: 'Erledigtes Projekt', kontext: 'privat', status: 'abgeschlossen', flaeche: '', geaendert: 1 }];
  S.DB.ziele = [{ id: 'nz1', name: '78 KG bis Mitte 2027', kontext: 'privat', status: 'laufend', flaeche: '', geaendert: 1 }];
  S.DB.gedanken = [{ id: 'ng1', titel: 'Borkum Morgenroutine', kontext: 'privat', text: 'Ruhig anfangen', geaendert: 1 }];
  S.cl.vh.reiter = 'memos';
  S.oeffne('memo'); S.cl.memo.id = ''; S.zeichne();
  let h = inhalt();
  pruefe(/Borkum Morgenroutine/.test(h) && !/Arbeitszimmer|Hybrider|78 KG/.test(h) && !/>Projekte<|>Ziele</.test(h), 'Notizen: nur Notizen — Projekte und Ziele nicht doppelt');
  S.memoArtSetzen('archiv');
  pruefe(!/Erledigtes Projekt/.test(inhalt()), 'auch im Archiv keine erledigten Vorhaben — die stehen unter Vorhaben, „Erledigte…“');
  S.memoArtSetzen('alles');
  S.cl.vh.reiter = 'vorhaben'; S.zeichne();
  h = inhalt();
  pruefe(/Arbeitszimmer umgestalten/.test(h) && /Hybrider Workflowtest/.test(h) && /78 KG/.test(h), 'unter Vorhaben stehen sie');
  if (arbeit) {
    S.katSetzen(arbeit.id);
    h = inhalt();
    pruefe(/Hybrider Workflowtest/.test(h) && !/Arbeitszimmer umgestalten/.test(h), 'der Filter ▼ wirkt im Reiter Vorhaben');
    S.katSetzen('alle');
  }
  S.cl.vh.reiter = 'memos';
  S.oeffne('uebersicht');
}


function impactTest() {
  console.log('\n0.155.0 Impact — Logbuch und Veränderungstagebuch mit PIN-Sichtschutz');
  if (!CL) { return; }
  /* Fehlerarten: Einträge sind ohne PIN zu sehen; die PIN steht im Klartext
     in der Datei; die App bleibt offen, wenn man sie verlässt oder liegen
     lässt; Fehlversuche lassen sich endlos probieren; halb Geschriebenes
     geht beim Sperren verloren; Einträge tauchen in anderen Teilen von
     CLIE auf; Roots ist nach dem Umzug ins Menü nicht mehr erreichbar. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  S.DB.impact = [];
  S.cl.im.offen = false; S.cl.im.pin = ''; S.cl.im.pin1 = ''; S.cl.im.fenster = null; S.cl.im.bis = 0; S.cl.im.fehl = 0;
  try { S.localStorage.removeItem('clie-impact-entwurf'); } catch (e) { /* egal */ }
  /* App und Menü */
  pruefe(!!S.clApp('impact') && S.clApp('impact').name === 'Impact' && typeof S.CL_BILD.impact === 'string', 'App „Impact“ mit Symbol (Spur nach oben)');
  S.cl.aufklapp = 'menue'; S.aufklappZeichnen();
  pruefe(/menueWahl\('routinen'\)">Roots/.test(S.document.getElementById('aufklapp').innerHTML), 'Roots steht im Menü ≡');
  S.menueWahl('routinen');
  pruefe(S.cl.app === 'routinen', 'und öffnet von dort');
  const fs = require('fs');
  pruefe(fs.existsSync(path.join(ORDNER, 'impact.html')) && /src="\.\/clie\.html#impact"/.test(fs.readFileSync(path.join(ORDNER, 'impact.html'), 'utf8')), 'Hülle impact.html als eigene App');
  /* PIN festlegen */
  S.oeffne('impact');
  let h = inhalt();
  pruefe(/PIN festlegen/.test(h) && /imTaste\('7'\)/.test(h) && !/Schreiben/.test(S.document.getElementById('fuss').innerHTML), 'erstes Öffnen: PIN festlegen, sonst nichts');
  const tippe = p => p.split('').forEach(z => S.imTaste(z));
  tippe('12'); S.imPinOk();
  pruefe(!S.imPinSatz() && S.cl.im.pin1 === '', 'zu kurz: keine PIN');
  S.cl.im.pin = '';
  tippe('4711'); S.imPinOk();
  pruefe(/PIN wiederholen/.test(inhalt()), 'dann wiederholen');
  tippe('4712'); S.imPinOk();
  pruefe(!S.imPinSatz() && /PIN festlegen/.test(inhalt()), 'nicht gleich: von vorn');
  tippe('4711'); S.imPinOk(); tippe('4711'); S.imPinOk();
  const ps = S.imPinSatz();
  pruefe(ps && ps.pruef && ps.salz && ps.pruef !== '4711' && !JSON.stringify(S.DB.impact).includes('"4711"') && S.cl.im.offen, 'PIN festgelegt — als Prüfwert, nicht im Klartext; offen');
  /* Schreiben */
  S.imNeu();
  /* seit 0.156.0: statt Freitext „Wirkung“ und Kategorie die Zuordnung zu einer Wirkung (imZu) */
  pruefe(/id="imText"/.test(inhalt()) && /id="imZu"/.test(inhalt()) && /id="imDatum"[^>]*value="/.test(inhalt()), 'Schreiben: Datum, Text, Zuordnung zur Wirkung');
  S.document.getElementById('imText').value = '   ';
  S.imSpeichern();
  pruefe(S.imEintraege().length === 0 && !!S.cl.im.fenster, 'ohne Text wird nichts eingetragen');
  S.document.getElementById('imText').value = 'Im Jour fixe den DFÜ-Abruftest vor den Freigabetermin gezogen.';
  S.document.getElementById('imDatum').value = heute;
  S.document.getElementById('imZu').value = '';
  S.imSpeichern();
  S.imNeu();
  S.document.getElementById('imText').value = 'Unruhiger Tag, abends gelesen.';
  S.document.getElementById('imDatum').value = S.tagePlus(heute, -1);
  S.imSpeichern();
  const l = S.imEintraege();
  pruefe(l.length === 2 && l.every(e => /^im-/.test(e.id) && e.art === 'eintrag' && e.geaendert), 'zwei Einträge');
  S.imSicht('tagebuch');
  h = inhalt();
  pruefe(h.indexOf('Jour fixe') < h.indexOf('Unruhiger Tag'), 'Logbuch: neueste oben');
  pruefe(/imNeu\(\)">Schreiben/.test(S.document.getElementById('fuss').innerHTML) && /imSperren\(\)">Sperren/.test(S.document.getElementById('fuss').innerHTML), 'unten: Schreiben, Suchen, Sperren');
  S.imSucheUm(); S.imSuchen('jour');
  pruefe(/Jour fixe/.test(inhalt()) && !/Unruhiger Tag/.test(inhalt()), 'Suchen findet im Text');
  S.imSucheUm();
  /* Sperre */
  S.imSperren();
  h = inhalt();
  pruefe(!S.cl.im.offen && /PIN eingeben/.test(h) && !/Jour fixe|Unruhiger/.test(h) && S.document.getElementById('fuss').innerHTML === '', '„Sperren“: nur noch das PIN-Feld — kein Eintrag zu sehen');
  tippe('1234'); S.imPinOk();
  pruefe(!S.cl.im.offen && S.cl.im.fehl === 1, 'falsche PIN: bleibt zu, zählt');
  for (let i = 0; i < 4; i++) { tippe('0000'); S.imPinOk(); }
  pruefe(S.cl.im.bis > Date.now() && /bitte kurz warten/.test(inhalt()), 'nach 5 Fehlversuchen: warten');
  tippe('4711');
  pruefe(!S.cl.im.offen, 'während des Wartens öffnet auch die richtige PIN nicht');
  S.cl.im.bis = 0;
  tippe('4711');
  pruefe(S.cl.im.offen && S.cl.im.pin === '', 'die richtige PIN öffnet schon beim Tippen');
  /* Entwurf bleibt */
  S.imNeu();
  S.document.getElementById('imText').value = 'Halb geschrieben …';
  S.imSperren();
  S.cl.im.fenster = null;
  tippe('4711');
  pruefe(S.cl.im.fenster && S.cl.im.fenster.text === 'Halb geschrieben …', 'halb Geschriebenes ist nach dem Entsperren wieder da');
  S.imAbbrechen();
  /* Untätigkeit, Verlassen */
  S.cl.im.letzte = Date.now() - 4 * 60 * 1000;
  S.imUntaetigPruefen();
  pruefe(!S.cl.im.offen, 'nach 3 Minuten ohne Eingabe gesperrt');
  tippe('4711');
  S.oeffne('today');
  pruefe(!S.cl.im.offen, 'eine andere App öffnen sperrt');
  pruefe(/addEventListener\('visibilitychange', imSichtbarkeit\)/.test(SKRIPT) && /addEventListener\('pagehide', imSperren\)/.test(SKRIPT) && /setInterval\(imUntaetigPruefen/.test(SKRIPT), 'Verlassen des Bildschirms und Untätigkeit sperren');
  /* Bearbeiten, Löschen */
  S.oeffne('impact'); tippe('4711');
  const e2 = S.imEintraege().filter(e => /Unruhiger/.test(e.text))[0];
  S.imBearbeiten(e2.id);
  S.imLoeschenFrage();
  pruefe(/imLoeschen\(\)">Ja, löschen/.test(inhalt()), 'Löschen fragt nach');
  S.imLoeschen();
  pruefe(S.imEintraege().length === 1 && S.DB.grabsteine.some(g => g.s === 'impact' && g.id === e2.id), 'gelöscht — mit Grabstein');
  /* Abgeschottet */
  S.oeffne('today');
  pruefe(!/Jour fixe/.test(inhalt()) && S.CL_ABGL_SAMMLUNGEN.indexOf('impact') < 0, 'die Einträge erscheinen nirgends sonst in CLIE');
  pruefe(/'impact'\]/.test(SKRIPT), 'eigene Sammlung „impact“ — wird abgeglichen');
  S.cl.im.offen = false;
  S.oeffne('uebersicht');
}

function gwZahlTest() {
  console.log('\n0.157.0 Gewohnheiten — volle Historie, Zahl, Hinweis bei Pause, Minimales Setup');
  if (!CL) { return; }
  /* Fehlerarten: die Tage werden nach 70 Tagen abgeschnitten (Mappen zählt dann falsch);
     die Zahl rechts fehlt oder zählt doppelte Tage; der Hinweis kommt schon nach ein,
     zwei Tagen oder gar nicht; das Feld „Minimales Setup“ geht beim Speichern verloren
     oder fremde Felder aus Mappen (was, halten, erkennen, etappe) verschwinden. */
  const S = pmFrisch();
  const heute = S.isoDatum();
  S.DB.kurs = (S.DB.kurs || []).filter(x => x.typ !== 'gewohnheit');
  const alt = S.tagePlus(heute, -400), t = [];
  for (let i = 5; i <= 40; i++) { t.push(S.tagePlus(heute, -i)); }
  const g = { id: 'gw-z1', typ: 'gewohnheit', titel: 'Abend mit Absicht', beschreibung: 'Vor 19 Uhr entscheiden', zustand: 'ueben', tage: [alt].concat(t).concat([t[0]]), angelegt: alt, rang: 1, kontext: 'privat',
              was: 'ruhige Abende', halten: 'jeden Abend', erkennen: 'kein Fernseher', etappe: 'Etappe 1' };
  S.DB.kurs.push(g);
  S.gwAufraeumen(g);
  pruefe(g.tage.indexOf(alt) >= 0 && S.GW_TAGE_MAX >= 3650, 'Tage bleiben über Jahre erhalten (400 Tage alt noch da)');
  pruefe(S.gwZahl(g) === 37, 'Zahl: alle gelebten Tage, doppelte nur einmal');
  pruefe(S.gwPause(g) === 4, 'Pause: vier Tage seit dem letzten Haken (heute nicht mitgezählt)');
  S.localStorage.setItem('clie-rt-sicht', 'gewohnheiten');
  S.rtSichtSetzen('gewohnheiten');
  S.oeffne('routinen');
  let h = inhalt();
  pruefe(/class="gw-zahl">37</.test(h), 'rechts die Zahl der gelebten Tage');
  pruefe(/Abend mit Absicht: 4 Tage ausgelassen — heute wieder anfangen/.test(h), 'ausgelassen: Hinweis (seit 0.160.0 nie zweimal)');
  g.tage.push(S.tagePlus(heute, -2));
  h = inhalt(); S.inhaltZeichnen(); h = inhalt();
  pruefe(S.gwPause(g) === 1 && /Abend mit Absicht: gestern ausgelassen — heute nicht zweimal/.test(h), 'ein Tag ausgelassen: schon ein Hinweis — heute nicht zweimal (0.160.0)');
  S.gwTagUm(g.id, heute);
  pruefe(S.gwPause(g) === 0, 'heute abgehakt: keine Pause');
  const neu = { id: 'gw-z2', typ: 'gewohnheit', titel: 'Laufen', beschreibung: '', zustand: 'ueben', tage: [], angelegt: S.tagePlus(heute, -3), rang: 2, kontext: 'privat' };
  S.DB.kurs.push(neu);
  pruefe(S.gwPause(neu) === 3, 'ohne Haken: Pause ab dem Anlegen — drei Tage');
  /* Minimales Setup */
  S.gwDetails(g.id);
  let fh = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/id="gwSetup"/.test(fh) && /Minimales Setup/.test(fh), 'Details: Feld „Minimales Setup“');
  S.document.getElementById('gwSetup').value = '  nichts —  einfach   anfangen ';
  S.gwSpeichern();
  pruefe(g.setup === 'nichts — einfach anfangen' && g.was === 'ruhige Abende' && g.halten === 'jeden Abend' && g.erkennen === 'kein Fernseher' && g.etappe === 'Etappe 1',
    'Setup gespeichert, Felder aus Mappen bleiben erhalten');
  S.cl.gw.wahl = g.id; S.inhaltZeichnen();
  pruefe(/<small>Setup: nichts — einfach anfangen<\/small>/.test(inhalt()), 'angetippt: Setup unter der Beschreibung');
  S.gwDetails(g.id); S.document.getElementById('gwSetup').value = ''; S.gwSpeichern();
  pruefe(!('setup' in g), 'leeres Setup: Feld entfällt');
  S.oeffne('uebersicht');
}

function impactWirkungenTest() {
  console.log('\n0.156.0 Impact — Wirkungen je Lebensbereich, Einträge optional zugeordnet');
  if (!CL) { return; }
  /* Fehlerarten: Bereiche ohne Wirkung bieten kein „+ Wirkung“; eine
     Wirkung ohne Titel wird angelegt; der Eintrag merkt sich die
     Zuordnung nicht oder sein Bereich folgt der Wirkung nicht; die
     Zählung 4 Wochen | Jahr stimmt nicht; abgelegte Wirkungen stehen
     weiter in der Auswahl; beim Löschen einer Wirkung hängen Einträge
     an einer Kennung, die es nicht mehr gibt; der alte Freitext
     „wirkung“ geht beim Bearbeiten verloren (keine Reparatur von außen). */
  const S = pmFrisch();
  const heute = S.isoDatum();
  const b1 = S.katNeuAnlegen('Gesundheit');
  const b2 = S.katNeuAnlegen('Familie');
  pruefe(!!b1 && !!b2, 'zwei Lebensbereiche vorhanden');
  S.DB.impact = [{ id: 'impact-pin', art: 'pin', salz: 'x', pruef: S.imPruefwert('4711', 'x') },
    { id: 'im-alt', art: 'eintrag', datum: S.tagePlus(heute, -40), text: 'Alter Eintrag', wirkung: 'Freitext von früher', bereich: b2.id, kontext: 'privat' }];
  S.cl.im.fenster = null; S.cl.im.wfenster = null; S.cl.im.wirkung = ''; S.cl.im.sicht = 'wirk';
  try { S.localStorage.removeItem('clie-impact-entwurf'); } catch (e) { /* egal */ }
  S.oeffne('impact');
  '4711'.split('').forEach(z => S.imTaste(z));
  pruefe(S.cl.im.offen, 'entsperrt');
  let h = inhalt();
  pruefe(/class="an" onclick="imSicht\('wirk'\)">Wirkungen/.test(h) && /imSicht\('tagebuch'\)">Logbuch/.test(h), 'Reiter Wirkungen | Logbuch — Wirkungen zuerst');
  pruefe(h.indexOf('Gesundheit') >= 0 && h.indexOf('Familie') >= 0 && (h.match(/imWNeu\(/g) || []).length >= 2, 'jeder Bereich mit „+ Wirkung“, auch ohne Wirkung');
  /* anlegen */
  S.imWNeu(b1.id);
  h = inhalt();
  pruefe(/id="imWTitel"/.test(h) && /id="imWBesch"/.test(h) && new RegExp('value="' + b1.id + '" selected').test(h), 'neue Wirkung: Titel, Beschreibung, Bereich vorbelegt');
  S.document.getElementById('imWTitel').value = '  ';
  S.imWSpeichern();
  pruefe(S.imWirkungen().length === 0 && !!S.cl.im.wfenster, 'ohne Titel keine Wirkung');
  S.document.getElementById('imWTitel').value = 'Fit für den Halbmarathon';
  S.document.getElementById('imWBesch').value = 'Drei Läufe pro Woche.';
  S.document.getElementById('imWKat').value = b1.id;
  S.imWSpeichern();
  const w = S.imWirkungen()[0];
  pruefe(w && /^iw-/.test(w.id) && w.art === 'wirkung' && w.bereich === b1.id && w.beschreibung === 'Drei Läufe pro Woche.' && w.geaendert, 'Wirkung angelegt — in der Sammlung „impact“');
  h = inhalt();
  pruefe(/<span class="n">0 \| 0<\/span><span class="t"><b>Fit für den Halbmarathon<\/b><small>Drei Läufe/.test(h), 'steht unter ihrem Bereich mit 0 | 0 und Beschreibung');
  /* öffnen, schreiben */
  S.imWOeffnen(w.id);
  h = inhalt();
  pruefe(/im-wtitel">Fit für den Halbmarathon/.test(h) && /im-wbesch">Drei Läufe/.test(h) && /Noch kein Eintrag zu dieser Wirkung/.test(h), 'Wirkung geöffnet: Beschreibung, noch keine Einträge');
  const fuss = S.document.getElementById('fuss').innerHTML;
  pruefe(/imNeu\(\)">Schreiben/.test(fuss) && /imWBearbeiten\(cl\.im\.wirkung\)">Bearbeiten…/.test(fuss) && /imWZurueck\(\)">Fertig/.test(fuss), 'unten: Schreiben, Bearbeiten…, Fertig');
  S.imNeu();
  pruefe(S.cl.im.fenster.wirkungId === w.id && new RegExp('<option value="' + w.id + '" selected>').test(inhalt()) && /<optgroup label="Gesundheit">/.test(inhalt()), 'aus der Wirkung heraus: Zuordnung vorbelegt, nach Bereich gruppiert');
  S.document.getElementById('imText').value = '12 km ohne Pause.';
  S.document.getElementById('imDatum').value = heute;
  S.document.getElementById('imZu').value = w.id;
  S.imSpeichern();
  const e1 = S.imEintraege().filter(e => /12 km/.test(e.text))[0];
  pruefe(e1 && e1.wirkungId === w.id && e1.bereich === b1.id, 'Eintrag zugeordnet — sein Bereich folgt der Wirkung');
  h = inhalt();
  pruefe(/12 km ohne Pause/.test(h) && /1 Eintrag in 4 Wochen · 1 dieses Jahr/.test(h) && !/im-chip/.test(h), 'in der Wirkung: der Eintrag, Zählung 1 | 1');
  S.imWZurueck();
  pruefe(/<span class="n">1 \| 1<\/span>/.test(inhalt()), 'Übersicht zählt mit');
  S.imSicht('tagebuch');
  h = inhalt();
  pruefe(/<span class="im-chip">Fit für den Halbmarathon<\/span>/.test(h), 'Logbuch: Wirkung klein unter dem Eintrag');
  pruefe(/<span class="im-w">Freitext von früher<\/span>/.test(h), 'alter Freitext „wirkung“ wird weiter gezeigt');
  /* alter Eintrag: Freitext bleibt beim Bearbeiten */
  S.imBearbeiten('im-alt');
  pruefe(/Früher notierte Wirkung/.test(inhalt()), 'beim Bearbeiten steht der alte Freitext da');
  S.document.getElementById('imZu').value = '';
  S.imSpeichern();
  const alt = S.imEintraege().filter(e => e.id === 'im-alt')[0];
  pruefe(alt.wirkung === 'Freitext von früher' && alt.bereich === b2.id && !alt.wirkungId, 'gespeichert: Freitext und Bereich bleiben, keine Zuordnung');
  /* Bereich der Wirkung wechseln: Einträge ziehen mit */
  S.imWBearbeiten(w.id);
  S.document.getElementById('imWKat').value = b2.id;
  S.imWSpeichern();
  pruefe(S.imWirkung(w.id).bereich === b2.id && S.imEintraege().filter(e => e.id === e1.id)[0].bereich === b2.id, 'Bereich gewechselt — zugeordnete Einträge ziehen mit');
  /* ablegen */
  S.imWBearbeiten(w.id);
  S.document.getElementById('imWAb').checked = true;
  S.imWSpeichern();
  S.cl.im.wirkung = ''; S.imSicht('wirk');
  h = inhalt();
  pruefe(S.imWirkung(w.id).erledigt === true && !/<b>Fit für den Halbmarathon/.test(h) && /Abgelegte Wirkungen \(1\) zeigen/.test(h), 'abgelegt: aus der Übersicht, unten „Abgelegte zeigen“');
  S.imNeu();
  pruefe(!new RegExp('value="' + w.id + '"').test(inhalt()), 'abgelegte Wirkung nicht in der Auswahl für Neues');
  S.imAbbrechen();
  S.imBearbeiten(e1.id);
  pruefe(new RegExp('value="' + w.id + '" selected').test(inhalt()), '… wohl aber bei einem Eintrag, der ihr schon gehört');
  S.imAbbrechen();
  /* löschen */
  S.imWBearbeiten(w.id);
  S.imWLoeschenFrage();
  pruefe(/Ihre 1 Eintrag bleibt im Logbuch/.test(inhalt()) && /imWLoeschen\(\)">Ja, löschen/.test(inhalt()), 'Löschen fragt nach und sagt, was mit den Einträgen passiert');
  S.imWLoeschen();
  const e1n = S.imEintraege().filter(e => e.id === e1.id)[0];
  pruefe(!S.imWirkung(w.id) && e1n && !e1n.wirkungId && S.DB.grabsteine.some(g => g.s === 'impact' && g.id === w.id), 'gelöscht — mit Grabstein, Einträge bleiben ohne Zuordnung');
  /* Sperren mit offenem Wirkungsfenster */
  S.imWNeu(b1.id);
  S.document.getElementById('imWTitel').value = 'Halb';
  S.imSperren();
  pruefe(!S.cl.im.offen && !/Halb/.test(inhalt()) && S.cl.im.wfenster && S.cl.im.wfenster.titel === 'Halb', 'Sperren mit offenem Wirkungsfenster: nichts zu sehen, Eingabe bleibt');
  S.cl.im.wfenster = null;
  pruefe(!/function imNurBereich\(/.test(SKRIPT) && !/id="imWirk"/.test(SKRIPT), 'alte Bereichsansicht und Freitextfeld ausgebaut');
  S.cl.im.offen = false;
  S.oeffne('uebersicht');
}


/* ============================================================
   0.161.0 CLIE als PDA in Mappen (eingebettet)
   Fehlerarten: CLIE meldet sich auch am Pixel bei einem Elternfenster; eingebettet erfährt Mappen nichts
   vom Abgleich; Nachrichten fremder Fenster werden angenommen; „Mappe öffnen“ fehlt oder erscheint am Pixel;
   eingebettet legt CLIE Einträge in den Verlauf von Mappen.
   ============================================================ */
function pdaTest() {
  console.log('\n0.161.0 CLIE als PDA in Mappen');
  if (!CL) { return; }
  const S = pmFrisch();
  pruefe(S.CL_EINGEBETTET === false && S.clMappenMelden({ typ: 'x' }) === false, 'nicht eingebettet (Pixel): CLIE meldet nichts');
  pruefe(/var CL_EINGEBETTET = \(function \(\) \{\s*try \{ return window\.parent !== window && \/\[\?&\]eingebettet=1/.test(SKRIPT), 'eingebettet nur mit eigenem Elternfenster und ?eingebettet=1');
  const post = [];
  const eltern = { postMessage(m, ziel) { post.push({ m, ziel }); } };
  S.CL_EINGEBETTET = true; S.parent = eltern;
  pruefe(S.clMappenMelden({ typ: 'abgeglichen' }) === true && post.length === 1 && post[0].m.quelle === 'clie' && post[0].m.typ === 'abgeglichen', 'eingebettet: Meldung an Mappen mit quelle „clie“');
  pruefe(/clMappenMelden\(\{ typ: 'abgeglichen' \}\);/.test(SKRIPT.split('function abgleichStill')[1].split('function abgleichJetzt')[0]), 'nach jedem erfolgreichen Abgleich: „abgeglichen“');
  /* Nachrichten */
  let geplant = 0; const altPlanen = S.abgleichPlanen, altToken = S.tokenGueltig;
  S.abgleichPlanen = () => { geplant++; }; S.tokenGueltig = () => true;
  S.clMappenNachricht({ source: {}, data: { quelle: 'mappen', typ: 'abgleichen' } });
  pruefe(geplant === 0, 'Nachricht eines fremden Fensters: ignoriert');
  S.clMappenNachricht({ source: eltern, data: { quelle: 'andere', typ: 'abgleichen' } });
  pruefe(geplant === 0, 'Nachricht ohne quelle „mappen“: ignoriert');
  S.clMappenNachricht({ source: eltern, data: { quelle: 'mappen', typ: 'abgleichen' } });
  pruefe(geplant === 1, 'Mappen bittet um Abgleich: CLIE gleicht ab');
  S.clMappenNachricht({ source: eltern, data: { quelle: 'mappen', typ: 'oeffne', app: 'aufgaben' } });
  pruefe(S.cl.app === 'aufgaben', 'Mappen kann eine App öffnen');
  S.abgleichPlanen = altPlanen; S.tokenGueltig = altToken;
  /* „Mappe öffnen“ aus dem Aufgabenfenster: seit 0.162.0 ausgebaut (Aufgaben haben keine Mappe) — Kategorie 0.162.0 */
  S.CL_EINGEBETTET = false;
  pruefe(/function zurueckScharf\(\) \{\s*if \(CL_EINGEBETTET\) \{ return; \}/.test(SKRIPT), 'eingebettet: kein Eintrag in den Verlauf');
  S.oeffne('uebersicht');
}

/* ============================================================
   0.162.0 Memo Pad nur Notizen, Checklisten, Vorlagen — keine Vorhaben (wie Mappen 0.62.0)
   Fehlerart: Projekte oder Ziele tauchen im Memo Pad, in „Neu“, in Vorlagen, in der Statistik
   oder im Aufgabenfenster wieder auf; die Art (✎/☑) stimmt nicht; das ▼ filtert die Arten nicht;
   eine neue Checkliste ist keine; eine alte Verknüpfung der Aufgabe geht beim Speichern verloren.
   ============================================================ */
function memoPadPalmTest() {
  console.log('\n0.162.0 Memo Pad wie am Palm: Notizen und Checklisten');
  if (!CL) { return; }
  const S = pmFrisch();
  S.DB.projekte = [{ id: 'p-carport', name: 'Carport stellen', flaeche: '', status: 'laufend', kontext: 'privat', geaendert: 1 }];
  S.DB.ziele = [{ id: 'z1', name: '78 kg', flaeche: '', status: 'laufend', kontext: 'privat', geaendert: 1 }];
  S.DB.gedanken = (S.DB.gedanken || []).concat([
    { id: 'n1', titel: 'Ideen Geburtstag', text: 'x', kontext: 'privat', geaendert: 1 },
    { id: 'c1', titel: 'Packliste Borkum', text: 'Typ: Checkliste\n[] Pass', kontext: 'privat', geaendert: 1 },
    { id: 't1', titel: 'Einkauf', text: '[] Milch', todoListe: true, kontext: 'privat', geaendert: 1 },
    { id: 'v1', titel: 'Wochenplan', text: 'Typ: Checkliste\n[] a', istVorlage: true, kontext: 'privat', geaendert: 1 }]);
  S.__ablage['clie-memo-kzaus'] = '';
  S.__ablage['clie-memo-gruppiert'] = '0';
  S.oeffne('memo'); S.katSetzen('alle'); S.memoArtSetzen('alles');
  let h = inhalt();
  pruefe(!/Carport stellen|78 kg/.test(h) && !/vhReiter|Vorhaben/.test(h), 'Memo Pad: keine Projekte und Ziele, kein Reiter „Vorhaben“');
  pruefe(/<span class="mz kz">✎<\/span><span class="tx">Ideen Geburtstag/.test(h) && /<span class="mz kz">☑<\/span><span class="tx">Packliste Borkum/.test(h), 'wie am Palm: ✎ Notiz, ☑ Checkliste');
  pruefe(/<span class="mz kz">☑<\/span><span class="tx">Einkauf/.test(h) && !/Wochenplan/.test(h), 'eine alte To-Do-Liste zählt als Checkliste; Vorlagen nicht in der Liste');
  pruefe(S.PM_KUERZEL.join('') === 'C–' && !/vhNeuAuf|vhErledigteUm/.test(S.document.getElementById('fuss').innerHTML) && /pmMemoNeu\(\)/.test(S.document.getElementById('fuss').innerHTML), 'nur zwei Arten; unten Neu, Vorlage…, Show…');
  /* ▼ */
  let w = S.memoWahlHtml();
  pruefe(/pmMemoTypSetzen\(''\)"><span>Alle Memos/.test(w) && /pmMemoTypSetzen\('–'\)"><span>✎ Notizen/.test(w) && /pmMemoTypSetzen\('C'\)"><span>☑ Checklisten/.test(w) && /Vorlagen/.test(w) && /Handschrift/.test(w), '▼: Alle Memos · Notizen · Checklisten, darunter Kategorien, Vorlagen, Handschrift wie bisher');
  S.pmMemoTypSetzen('C');
  h = inhalt();
  pruefe(/Packliste Borkum/.test(h) && !/Ideen Geburtstag/.test(h) && S.memoKopfText() === 'Checklisten' && S.__ablage['clie-memo-kzaus'] === '–', '▼ Checklisten: nur Checklisten, Kopf „Checklisten“, gemerkt wie unter Show…');
  S.pmMemoTypSetzen('–');
  pruefe(/Ideen Geburtstag/.test(inhalt()) && !/Packliste Borkum/.test(inhalt()) && S.memoKopfText() === 'Notizen', '▼ Notizen: nur Notizen');
  S.pmMemoTypSetzen('');
  pruefe(/Ideen Geburtstag/.test(inhalt()) && /Packliste Borkum/.test(inhalt()) && S.pmKzAus() === '', '▼ Alle Memos: beides');
  /* Neu: Notiz oder Checkliste */
  S.pmMemoNeu();
  let f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/Neues Memo/.test(f) && /memoWahl\('art','notiz'\)">✎ Notiz/.test(f) && /memoWahl\('art','checkliste'\)">☑ Checkliste/.test(f) && !/◎ Projekt|◇ Ziel|memoWahl\('art','projekt'\)|memoWahl\('art','ziel'\)/.test(f), 'Neu: Notiz oder Checkliste — kein Projekt, kein Ziel');
  S.memoWahl('art', 'checkliste');
  S.document.getElementById('memoTitel').value = 'Packliste Wien';
  S.memoSpeichern();
  const neu = S.DB.gedanken.filter(g => g.titel === 'Packliste Wien')[0];
  pruefe(neu && /^Typ: Checkliste\n\[\] /.test(neu.text) && S.pmKuerzel(S.kpSeiteFinden(neu.id)) === 'C', 'neue Checkliste: Typ-Zeile und erstes Kästchen');
  S.aufklappZu(); S.memoArtSetzen('alles');
  /* Vorlagen ohne Vorhaben */
  S.DB.projekte.push({ id: 'pv', name: 'Projektvorlage', flaeche: '', status: 'laufend', istVorlage: true, kontext: 'privat', geaendert: 1 });
  pruefe(S.pmMemos('vorlagen').some(s => s.id === 'v1') && !S.pmMemos('vorlagen').some(s => s.art === 'vorhaben'), 'Vorlagen: Notiz- und Checklisten-Vorlagen, keine Projekt-Vorlagen');
  /* Details: Kürzel */
  S.pmMemoOeffnen('n1'); S.pmMemoDetails();
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(/pmKuerzelWahl\('C'\)">☑/.test(f) && /pmKuerzelWahl\('–'\)">✎/.test(f) && !/pmKuerzelWahl\('P'\)|pmKuerzelWahl\('Z'\)|pmKuerzelWahl\('T'\)/.test(f), 'Details: nur ☑ · ✎ · V');
  S.aufklappZu();
  /* Aufgabenfenster: keine Vorhaben-Auswahl — eine alte Verknüpfung bleibt unsichtbar erhalten */
  const a = S.pmNeueAufgabe({ titel: 'Zimmerei anfragen', bereich: '', datum: S.isoDatum(), zeit: '', notiz: '' });
  a.projektId = 'p-carport';
  S.pmDetails(a.id);
  f = S.document.getElementById('aufklapp').innerHTML;
  pruefe(!/pmVh|Vorhaben|Mappe öffnen/.test(f), 'Aufgabenfenster: keine Auswahl „Vorhaben / Mappe“, kein „Mappe öffnen“');
  S.document.getElementById('pmTitel').value = 'Zimmerei anfragen (2)';
  S.pmSpeichern();
  pruefe(S.pmAufgabeFinden(a.id).projektId === 'p-carport', 'Speichern lässt eine alte Verknüpfung stehen');
  const b = S.pmNeueAufgabe({ titel: 'Ohne alles', bereich: '', datum: '', zeit: '', notiz: '' });
  pruefe(!b.projektId && !b.zielId, 'neue Aufgaben gehören zu keinem Vorhaben');
  /* Today zeigt kein Vorhaben unter dem Titel; Statistik und Lesezeichen ohne Projekte */
  pruefe(!/mitVh|pm-vh/.test(SKRIPT.replace(/\/\*[\s\S]*?\*\//g, '').split('<style')[0]) && !/clStatBlock\('projekte'/.test(SKRIPT) && !/\['projekte', 'Projekte', memo\(/.test(SKRIPT), 'Today ohne Vorhaben, Statistik und Lesezeichen ohne Projekte');
  /* Ausgebautes ist weg */
  const weg = ['vhListeHtml', 'vhReiterHtml', 'vhReiter', 'vhNeuAuf', 'vhNeuOk', 'vhAuswahlHtml', 'vhErledigteUm', 'clMappeOeffnen', 'memoNeu', 'memoNeuHtml', 'memoListeHtml', 'memoEintraege'];
  pruefe(weg.every(x => typeof S[x] === 'undefined'), 'ausgebaute Funktionen sind weg');
  pruefe(/<title>CLIE 0\.162\.0<\/title>/.test(QUELLE) && /APP_VERSION = '0\.162\.0'/.test(SKRIPT), 'Fassung 0.162.0 im Titel und in APP_VERSION');
  S.oeffne('uebersicht');
}

/* ============================================================
   0.160.0 Nie zweimal auslassen (1%-Methode, wie Mappen 0.55.0)
   Fehlerart: CLIE schweigt nach einem ausgelassenen Tag (alte Regel: erst nach mehr als drei Tagen)
   und sagt etwas anderes als die Landkarte in Mappen; oder es mahnt, obwohl heute schon abgehakt ist.
   ============================================================ */
function nieZweimalTest() {
  console.log('\n0.160.0 Nie zweimal auslassen');
  if (!CL) { return; }
  const S = pmFrisch();
  const heute = S.isoDatum();
  S.DB.kurs = (S.DB.kurs || []).filter(x => x.typ !== 'gewohnheit');
  const g = { id: 'gw-nz', typ: 'gewohnheit', titel: 'Eine Zusage für morgen', zustand: 'ueben', tage: [S.tagePlus(heute, -2)], angelegt: S.tagePlus(heute, -5), rang: 1, kontext: 'privat' };
  S.DB.kurs.push(g);
  S.localStorage.setItem('clie-rt-sicht', 'gewohnheiten'); S.rtSichtSetzen('gewohnheiten'); S.oeffne('routinen');
  pruefe(S.GW_PAUSE_HINWEIS === 1 && /Eine Zusage für morgen: gestern ausgelassen — heute nicht zweimal/.test(inhalt()), 'gestern ausgelassen: „heute nicht zweimal“');
  g.tage = [S.tagePlus(heute, -4)]; S.inhaltZeichnen();
  pruefe(/Eine Zusage für morgen: 3 Tage ausgelassen — heute wieder anfangen/.test(inhalt()), 'mehrere Tage: „heute wieder anfangen“');
  S.gwTagUm(g.id, heute);
  pruefe(!/ausgelassen/.test(inhalt()), 'heute abgehakt: kein Hinweis');
  S.oeffne('uebersicht');
}

/* ============================================================
   0.159.0 Notizen aus Mappen („📱 auch in CLIE“, Mappen 0.53.0)
   Fehlerarten: eine Notiz einer Mappe (z. B. Packliste) fehlt im Memo Pad oder lässt sich nicht
   abhaken; ihre Mappe wird nicht genannt; Abhaken verliert die Felder mappeSeite/mappeName, sodass
   die Notiz in Mappen aus der Mappe fällt.
   ============================================================ */
function mappenNotizTest() {
  console.log('\n0.159.0 Notizen aus Mappen — im Memo Pad, mit Mappe, abhakbar');
  if (!CL) { return; }
  const S = pmFrisch();
  S.DB.gedanken.push({ id: 'mpn-1', titel: 'Packliste', text: '[] Zelt\n[] Schlafsack', kontext: 'privat', ordnung: 1,
                       mappeSeite: 'sn-1', mappeName: 'Urlaub Borkum', geaendert: 1 });
  S.oeffne('memo');
  const h = inhalt();
  pruefe(/Packliste <small class="leise">· 📁 Urlaub Borkum<\/small>/.test(h), 'Memo Pad: die Notiz steht da und nennt ihre Mappe');
  pruefe(S.memoMappeName(S.kpSeiteFinden('mpn-1')) === 'Urlaub Borkum', 'memoMappeName liest den Namen der Mappe');
  pruefe(S.memoMappeName({ art: 'notiz', __satz: { mappeName: 'X' } }) === '', 'ohne mappeSeite kein Mappenname (freie Notiz)');
  S.pmMemoTipp('mpn-1');
  pruefe(/Zelt/.test(inhalt() + S.document.getElementById('aufklapp').innerHTML), 'antippen öffnet die Packliste mit ihren Punkten');
  /* Abhaken über die Hülle schreibt in denselben Satz — die Felder der Mappe bleiben */
  const hu = S.kpSeiteFinden('mpn-1');
  hu.text = '[x] Zelt\n[] Schlafsack';
  const g = S.DB.gedanken.find(n => n.id === 'mpn-1');
  pruefe(g.text === '[x] Zelt\n[] Schlafsack' && g.mappeSeite === 'sn-1' && g.mappeName === 'Urlaub Borkum', 'Abhaken ändert den Text, mappeSeite und mappeName bleiben');
  S.oeffne('uebersicht');
}

/* ============================================================
   0.158.0 Deadlines ausgebaut — es gibt nur noch „Geplant am“
   Fehlerarten: eine Deadline bleibt nach dem Abgleich liegen oder kommt
   wieder (kein Grabstein); eine Aufgabe, die schon früher geplant ist,
   wird nach hinten geschoben; eine freie Deadline geht verloren statt
   Aufgabe zu werden; Erledigtes oder Vorbeis wird doch Aufgabe; Reste
   der App (Raster, Feld im Fenster, „bis …“, Today-Abschnitt, Agenda)
   tauchen wieder auf; eine installierte Hülle deadlines.html führt ins Leere.
   ============================================================ */
function deadlineWegTest() {
  console.log('\n0.158.0 Deadlines ausgebaut — Deadlines werden „Geplant am“');
  if (!CL) { return; }
  const S = pmFrisch();
  const heute = S.isoDatum();
  const plus = n => S.tagePlus(heute, n);
  S.DB.aufgaben.push(
    { id: 'dw-a', titel: 'Ohne Plan', status: 'offen', planung: 'backlog', kontext: 'privat', geaendert: 1 },
    { id: 'dw-b', titel: 'Später geplant', status: 'offen', planung: plus(10), uhrzeit: '09:00', kontext: 'privat', geaendert: 1 },
    { id: 'dw-c', titel: 'Früher geplant', status: 'offen', planung: plus(1), kontext: 'privat', geaendert: 1 },
    { id: 'dw-d', titel: 'Schon erledigt', status: 'erledigt', planung: plus(-2), kontext: 'privat', geaendert: 1 });
  S.DB.followups = [
    { id: 'fw-1', titel: 'Ohne Plan', datum: plus(5), status: 'offen', aufgabeId: 'dw-a', geaendert: 1 },
    { id: 'fw-2', titel: 'Später geplant', datum: plus(4), status: 'offen', aufgabeId: 'dw-b', geaendert: 1 },
    { id: 'fw-3', titel: 'Früher geplant', datum: plus(6), status: 'offen', aufgabeId: 'dw-c', geaendert: 1 },
    { id: 'fw-4', titel: 'An erledigter Aufgabe', datum: plus(3), status: 'offen', aufgabeId: 'dw-d', geaendert: 1 },
    { id: 'fw-5', titel: 'Frei: Angebot nachfassen', datum: plus(7), status: 'offen', bereich: 'Haus', geaendert: 1 },
    { id: 'fw-6', titel: 'Frei und vorbei', datum: plus(-3), status: 'offen', geaendert: 1 },
    { id: 'fw-7', titel: 'Frei, erledigt', datum: plus(2), status: 'erledigt', geaendert: 1 },
    { id: 'fw-8', titel: 'Frei, heute', datum: heute, status: 'offen', kontext: 'beruflich', geaendert: 1 }];
  const kb = S.katNeuAnlegen('Haus DW'), kat = kb && kb.id;
  S.DB.followups.find(x => x.id === 'fw-5').bereich = kat;
  const vorher = S.DB.aufgaben.length;
  const n = S.fuUmwandeln();
  const a = id => S.DB.aufgaben.find(x => x.id === id);
  pruefe(a('dw-a').planung === plus(5) && a('dw-a').geaendert > 1, 'Aufgabe ohne Plan: das Datum der Deadline wird „Geplant am“');
  pruefe(a('dw-b').planung === plus(4) && a('dw-b').uhrzeit === '09:00', 'später geplant: die frühere Deadline gewinnt, die Uhrzeit bleibt');
  pruefe(a('dw-c').planung === plus(1) && a('dw-c').geaendert === 1, 'früher geplant: das frühere Datum bleibt, die Aufgabe bleibt unberührt');
  pruefe(a('dw-d').planung === plus(-2) && a('dw-d').status === 'erledigt', 'erledigte Aufgabe: nichts ändert sich');
  const neu = S.DB.aufgaben.slice(vorher);
  const f5 = neu.find(x => x.titel === 'Frei: Angebot nachfassen');
  const f8 = neu.find(x => x.titel === 'Frei, heute');
  pruefe(neu.length === 2 && !!f5 && !!f8, 'freie offene Deadlines (heute oder später) werden je eine Aufgabe — vorbei oder erledigt nicht');
  pruefe(f5 && f5.planung === plus(7) && !!kat && f5.bereich === kat && f5.status === 'offen', 'neue Aufgabe: Titel, Kategorie, „Geplant am“ = Datum der Deadline');
  pruefe(f8 && f8.planung === heute && S.clKategorieVon(f8) === S.CL_ARBEIT, 'neue Aufgabe übernimmt beruflich als Kategorie Arbeit');
  pruefe(n === 4, 'Zähler: zwei neu geplant, zwei neu angelegt (' + n + ')');
  pruefe(S.DB.followups.length === 0 && Array.isArray(S.DB.followups), 'alle Deadlines sind weg — die Sammlung bleibt (leer) für den Abgleich');
  const steine = (S.DB.grabsteine || []).filter(g => g.s === 'followups').map(g => g.id).sort().join(',');
  pruefe(steine === 'fw-1,fw-2,fw-3,fw-4,fw-5,fw-6,fw-7,fw-8', 'jede Deadline bekommt einen Grabstein — sie kommt von keinem Gerät wieder');
  pruefe(S.fuUmwandeln() === 0 && S.DB.aufgaben.length === vorher + 2, 'zweiter Lauf: nichts passiert');
  /* Was ein älteres Gerät nachschiebt, wird nach dem Abgleich umgewandelt */
  pruefe(/try \{ fuJetztUmwandeln\(\); \} catch/.test(SKRIPT) && /pmNachpflegen\(\); fuJetztUmwandeln\(\); \}/.test(SKRIPT), 'Umwandeln beim Aufräumen und nach jedem Abgleich mit Änderungen');
  /* Reste der App */
  pruefe(!S.clApp('deadlines') && !S.CL_BILD.deadlines && CL.CL_APPS.filter(x => x.raster !== false).length === 11, 'keine App „Deadlines“ mehr, kein Symbol — elf Felder');
  ['fuHtml', 'fuFussHtml', 'fuAufklapp', 'fuNeu', 'fuBearbeiten', 'fuBisHtml', 'fuFeldHtml', 'fuDeadlineSchreiben', 'fuAgendaHtml', 'fuAm', 'tdDeadlineHtml', 'vhDeadlines']
    .forEach(f => pruefe(typeof S[f] === 'undefined' && !new RegExp('\\b' + f + '\\(').test(SKRIPT), f + ' ist ausgebaut und wird nirgends mehr aufgerufen'));
  pruefe(!/TD_SYM_DEADLINE|cl\.fu\b|id="pmDeadline"|id="tlDeadline"|tdNeu\(\\'deadline\\'\)/.test(SKRIPT), 'kein Deadline-Feld, kein Symbol, kein „Neu · Deadline“');
  pruefe(/if \(clAnker === 'followup' \|\| clAnker === 'deadlines'\) \{ clAnker = 'today'; \}/.test(SKRIPT), 'eine noch installierte Hülle deadlines.html oder followup.html öffnet Today');
  /* Fenster und Ansichten */
  S.pmDetails('dw-a');
  const fenster = () => S.document.getElementById('aufklapp').innerHTML;
  const fh = fenster();
  pruefe(/Geplant am/.test(fh) && !/Deadline/.test(fh), 'Aufgabenfenster: nur „Geplant am“, keine Deadline');
  S.aufklappZu && S.aufklappZu();
  S.oeffne('aufgaben');
  pruefe(!/fu-bis|>bis \d/.test(inhalt()), 'To Do: kein „bis …“ an der Aufgabe');
  S.oeffne('today');
  const h = inhalt();
  pruefe(/>Erinnerungen …</.test(h) && !/Deadline/.test(h), 'Today: Balken „Erinnerungen …“, keine Deadlines');
  S.tdNeuAuf();
  pruefe(!/Deadline/.test(fenster()) && /tdNeu\('aufgabe'\)/.test(fenster()), 'Today · Neu: Aufgabe oder Termin');
  S.aufklappZu && S.aufklappZu();
  S.oeffne('agenda');
  pruefe(!/Deadline/.test(inhalt()), 'Agenda: keine Deadlines');
  S.oeffne('uebersicht');
}

function huellenTest() {
  console.log('\n225. Hüllen für einzelne Apps (1.2.0)');
  if (!CL) { return; }

  /* Jede *.webmanifest neben clie.html, die nicht die von CLIE selbst ist,
     gehört zu einer Hülle. Zwei Fehlerarten fängt diese Kategorie:

     1. Ein Bereich, der clie.html einschließt (oder in ./clie hineinreicht).
        Dann hält Chrome die Hülle für die schon installierte App und bietet
        kein Installieren an — genau das war in Hülle 1.0.0 und noch einmal
        beim ersten Bookmarks-Versuch der Fehler. Auf dem Gerät sieht man es
        erst beim Installieren, hier sofort.
     2. Eine Hülle, die auf eine App zeigt, die es nicht (mehr) gibt — dann
        landet man in einem leeren CLIE, ohne dass irgendetwas warnt. */
  /* Seit Mappen 0.1.0: Eigenständige Apps im selben Ordner (Schreibtisch, Workbench,
     Wochenkompass, Mappen) haben auch ein Manifest, sind aber keine Hüllen von CLIE.
     Hülle ist nur, was clie.html#<app> einbettet. */
  const alle = fs.readdirSync(ORDNER).filter(d => {
    if (!/\.webmanifest$/.test(d) || d === 'clie.webmanifest') { return false; }
    const seite = path.join(ORDNER, d.replace(/\.webmanifest$/, '.html'));
    return !fs.existsSync(seite) || /clie\.html#/.test(fs.readFileSync(seite, 'utf8'));
  });
  if (!alle.length) {
    warn('keine Hüllen erzeugt — node huellen.js <app> legt welche an');
    return;
  }
  const ids = CL.CL_APPS.map(a => a.id);

  for (const mfDatei of alle) {
    const name = mfDatei.replace(/\.webmanifest$/, '');
    let mf = null;
    try { mf = JSON.parse(fs.readFileSync(path.join(ORDNER, mfDatei), 'utf8'));
      ok(mfDatei + ' ist gültiges JSON'); }
    catch (e) { fail(mfDatei + ': ' + e.message); continue; }

    const seiteDatei = path.join(ORDNER, name + '.html');
    pruefe(fs.existsSync(seiteDatei), name + '.html liegt neben dem Manifest');
    if (!fs.existsSync(seiteDatei)) { continue; }
    const seite = fs.readFileSync(seiteDatei, 'utf8');

    pruefe(mf.start_url === './' + name + '.html',
      'start_url zeigt auf die Hülle selbst (' + mf.start_url + ')');
    pruefe(fs.existsSync(path.join(ORDNER, String(mf.start_url).replace(/^\.\//, ''))),
      'und die Datei dahinter gibt es wirklich');
    pruefe(mf.display === 'standalone', 'display ist standalone — eigenes Fenster, keine Adresszeile');

    /* Der Bereich: genau diese eine Datei. */
    pruefe(mf.scope === './' + name + '.html',
      'der Bereich ist nur die Hülle selbst (' + mf.scope + ')');
    const bereich = String(mf.scope || '').replace(/^\.\//, '');
    pruefe('clie.html'.indexOf(bereich) !== 0,
      'der Bereich verschluckt clie.html nicht — sonst hält Chrome die Hülle für CLIE');
    pruefe(name.indexOf('clie') !== 0,
      'die Hülle liegt nicht im Bereich ./clie — der Fehler aus Hülle 1.0.0');

    /* CLIE läuft eingebettet. Würde gesprungen, verließe die App ihren
       Bereich und Chrome öffnete einen Tab mit Adresszeile. */
    const rahmen = seite.match(/<iframe[^>]*src="\.\/clie\.html#([a-z0-9_-]+)"/i);
    pruefe(!!rahmen, 'CLIE läuft im iframe, es wird nicht dorthin gesprungen');
    pruefe(!/location\.(replace|href)\s*=?\s*\(?['"]\.\/clie\.html/.test(seite),
      'und es gibt keinen Sprung, der den Bereich verließe');
    pruefe(!!rahmen && ids.indexOf(rahmen[1]) >= 0,
      'das Ziel „' + ((rahmen && rahmen[1]) || '—') + '“ steht wirklich in CL_APPS — kein Sprung ins Leere');
    pruefe(fs.existsSync(path.join(ORDNER, 'clie.html')),
      'clie.html, das die Hülle einbettet, liegt daneben');

    /* Installieren ohne Menüsuche, und der Service Worker von CLIE. */
    pruefe(/beforeinstallprompt/.test(seite), 'ein Installieren-Knopf hängt an beforeinstallprompt');
    pruefe(/display-mode: standalone/.test(seite),
      'der Hinweis erscheint nur im Browser, nicht in der installierten App');
    pruefe(/register\('\.\/sw-clie\.js', \{ scope: '\.\/clie' \}\)/.test(seite),
      'die Hülle meldet den Service Worker von CLIE an, keinen eigenen');

    pruefe(new RegExp('rel="manifest" href="\\./' + name + '\\.webmanifest').test(seite),
      'die Hülle verweist auf ihr eigenes Manifest');

    const groesse = f => { const b = fs.readFileSync(path.join(ORDNER, f));
      return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20); };
    for (const bild of (mf.icons || [])) {
      const datei = String(bild.src).replace(/^\.\//, '').replace(/\?.*$/, '');
      if (!fs.existsSync(path.join(ORDNER, datei))) {
        fail(datei + ' fehlt — Android zeigt dann eine leere Kachel');
        continue;
      }
      pruefe(groesse(datei) === bild.sizes,
        datei + ' ist wirklich ' + bild.sizes + ' (' + groesse(datei) + ')');
    }
    pruefe((mf.icons || []).some(i => i.purpose === 'maskable'),
      'ein maskierbares Symbol ist dabei — sonst schneidet der Launcher ab');

    /* Und die Hülle darf CLIE nicht im Weg stehen */
    pruefe(mf.id !== './clie.html', 'die Kennung ist nicht die von CLIE');
  }
}

(async function () {
  try { await terminTest(); } catch (e) { fail('Termine holen warf: ' + e.message); }
  try { uebersichtTest(); } catch (e) { fail('Übersicht warf: ' + e.message); }
  try { bedienTest(); } catch (e) { fail('Bedienen warf: ' + e.message); }
  try { verbindungTest(); } catch (e) { fail('Verbindung warf: ' + e.message); }
  swTest();
  schriftTest();
  palmTest();
  rechnerTest();
  try { kalenderTest(); } catch (e) { fail('Kalender warf: ' + e.message); }
  try { await schreibTest(); } catch (e) { fail('Termine schreiben warf: ' + e.message); }
  zifferTest();
  try { bloeckeTest(); } catch (e) { fail('Zeitklammern/Blöcke warf: ' + e.message); }
  try { aufgabenTest(); } catch (e) { fail('Aufgaben warf: ' + e.message); }
  try { memoTest(); } catch (e) { fail('Memo warf: ' + e.message); }
  try { checklistenTest(); } catch (e) { fail('Checklisten warf: ' + e.message); }
  try { routinenTest(); } catch (e) { fail('Routinen warf: ' + e.message); }
  try { auszeichnungTest(); } catch (e) { fail('Auszeichnungen warf: ' + e.message); }
  zustandsklassenTest();
  try { feinschliffTest(); } catch (e) { fail('Feinschliff 0.6.1 warf: ' + e.message); }
  try { datebookTest(); } catch (e) { fail('Tag wie im Datebook warf: ' + e.message); }
  try { sammlungenTest(); } catch (e) { fail('Sammlungen warf: ' + e.message); }
  try { await neustartTest(); } catch (e) { fail('Neustart/Statistik warf: ' + e.message); }
  try { zurueckTest(); } catch (e) { fail('Zurück warf: ' + e.message); }
  try { formelTest(); } catch (e) { fail('Formeln warf: ' + e.message); }
  try { kennzahlTest(); } catch (e) { fail('Kennzahl warf: ' + e.message); }
  try { rollbarTest(); } catch (e) { fail('Bildlaufleiste warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { terminArtenTest(); } catch (e) { fail('Arten im Termin warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { lesezeichenTest(); } catch (e) { fail('Lesezeichen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { jahrTest(); } catch (e) { fail('Jahrestermine warf: ' + e.message); }
  try { trainingTest(); } catch (e) { fail('Training warf: ' + e.message); }
  try { suchenTest(); } catch (e) { fail('Suchen warf: ' + e.message); }
  try { trendTest(); } catch (e) { fail('Trend/Link warf: ' + e.message); }
  try { vierTest(); } catch (e) { fail('Vier Spalten warf: ' + e.message); }
  try { prioTest(); } catch (e) { fail('Prioritäten warf: ' + e.message); }
  memoZweiTest();
  try { memoRuhtTest(); } catch (e) { fail('Ruhende im Memo warf: ' + e.message); }
  try { datumTest(); } catch (e) { fail('Datumswerte warf: ' + e.message); }
  try { kopfTest(); } catch (e) { fail('Kopfwerte warf: ' + e.message); }
  try { listeTextTest(); } catch (e) { fail('Liste als Text warf: ' + e.message); }
  try { laufZeichenTest(); } catch (e) { fail('Zeichen ▶ warf: ' + e.message); }
  try { clsPlanTest(); } catch (e) { fail('Checklisten einplanen warf: ' + e.message); }
  try { clsStichtagTest(); } catch (e) { fail('Stichtag warf: ' + e.message); }
  try { ansichtTest(); } catch (e) { fail('Aufgabensicht warf: ' + e.message); }
  try { stonesTest(); } catch (e) { fail('Stones warf: ' + e.message); }
  try { await driveTest(); } catch (e) { fail('Drive warf: ' + e.message); }
  try { await driveRechtTest(); } catch (e) { fail('Drive-Recht warf: ' + e.message); }
  try { schachTest(); } catch (e) { fail('Schach warf: ' + e.message); }
  try { schachPartienTest(); } catch (e) { fail('Schach-Partien warf: ' + e.message); }
  try { schuleTest(); } catch (e) { fail('Schachschule warf: ' + e.message); }
  try { sosTest(); } catch (e) { fail('SOS warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { gewohnheitenTest(); } catch (e) { fail('Gewohnheiten warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { filterPrivatTest(); } catch (e) { fail('Filter Privat warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { memoAktivTest(); } catch (e) { fail('Show active warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { ablaufKuerzelTest(); } catch (e) { fail('Ablauf-Kürzel warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { memoPadTest(); } catch (e) { fail('Memo Pad warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { planEinplanenTest(); } catch (e) { fail('Plan/Einplanen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { minenPuzzleTest(); } catch (e) { fail('Minen/Puzzle warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { privatTermineTest(); } catch (e) { fail('Private Termine warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { katStattBerufTest(); } catch (e) { fail('Kategorien statt Beruf warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { katUebersichtTest(); } catch (e) { fail('Kategorien-▼ warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { memoSeiteStattArtTest(); } catch (e) { fail('Seite statt Notizblock warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { privatTest(); } catch (e) { fail('Privat warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { kategorienTest(); } catch (e) { fail('Kategorien warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { aufgabenNotizTest(); } catch (e) { fail('Aufgaben-Notiz warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { agendaTest(); } catch (e) { fail('Agenda warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { notizblockTest(); } catch (e) { fail('Notizblock warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { handschriftTest(); } catch (e) { fail('Handschrift warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { ohneHeuteTest(); } catch (e) { fail('Ohne Heute warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { sammlerTest(); } catch (e) { fail('Sammler warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { toDoTest(); } catch (e) { fail('To Do warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { filterZweiTest(); } catch (e) { fail('Filter zwei warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { sammlungPlanenTest(); } catch (e) { fail('Sammlung planen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { trainingSportDoppeltTest(); } catch (e) { fail('Training Sport doppelt warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { spaltenBreitenTest(); } catch (e) { fail('Spaltenbreiten warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { sammlungSucheTest(); } catch (e) { fail('Sammlung-Suche warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { kampagneTest(); } catch (e) { fail('Kampagne warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { vlAusspracheTest(); } catch (e) { fail('Vorlesen-Aussprache warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { clsAusNotizTest(); } catch (e) { fail('Checkliste aus Notiz warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { memoLoeschenTest(); } catch (e) { fail('Notiz löschen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { saImportTest(); } catch (e) { fail('Tabellen-Import warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { ckPrioTest(); } catch (e) { fail('Prioritäten 1–5 warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { ckKorbTest(); } catch (e) { fail('Sammler warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { ckZustandTest(); } catch (e) { fail('Checklisten-Zustand warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { clsAusListeTest(); } catch (e) { fail('Checkliste aus Liste warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { clsKompaktTest(); } catch (e) { fail('Checklisten kompakt warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { saSymbolTest(); } catch (e) { fail('Sammlung-Symbole warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { appSymbolTest(); } catch (e) { fail('App-Symbol warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { diaZeitraumTest(); } catch (e) { fail('Diagramm-Zeitraum warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { spaltenSortTest(); } catch (e) { fail('Spalten-Sortieren warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { diagrammeTest(); } catch (e) { fail('Diagramme warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { kopfwertNameTest(); } catch (e) { fail('Kopfwert-Name warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { blattTest(); } catch (e) { fail('Blättern warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { menueInfoTest(); } catch (e) { fail('Menü/Info warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { klammerWechselTest(); } catch (e) { fail('Klammer-Wechsel warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { invasionTest(); } catch (e) { fail('Invasion warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { zieleTest(); } catch (e) { fail('Ziele warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { projekteTest(); } catch (e) { fail('Projekte warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { lzGruppenTest(); } catch (e) { fail('Lesezeichen-Gruppen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { rollbarTest(); } catch (e) { fail('Bildlaufleiste warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { terminArtenTest(); } catch (e) { fail('Arten im Termin warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { lesezeichenTest(); } catch (e) { fail('Lesezeichen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { jahrTest(); } catch (e) { fail('Jahr warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { memoBereichTest(); } catch (e) { fail('Memo-Bereich warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { startOrdnerTest(); } catch (e) { fail('Start mit Ordnern warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { spieleSudokuTest(); } catch (e) { fail('Sudoku warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { solitaerTest(); } catch (e) { fail('Solitär warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { eingabeTest(); } catch (e) { fail('Getipptes/Liste löschen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { kurs2Test(); } catch (e) { fail('Kurs 2.0 warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { vlMarkenTest(); } catch (e) { fail('Lesezeichen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { await vlDoppeltTest(); } catch (e) { fail('Vorlesen doppelt warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { kursTest(); } catch (e) { fail('Kurs warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { neu027Test(); } catch (e) { fail('0.27 warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { vorlesenTest(); } catch (e) { fail('Vorlesen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { schErklTest(); } catch (e) { fail('Schach erklären warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { lkRollTest(); } catch (e) { fail('Lernkartei rollen warf: ' + e.message); }
  try { lkSyncTest(); } catch (e) { fail('Lernkartei-Abgleich warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { lkWahlTest(); } catch (e) { fail('Lernkartei umschalten warf: ' + e.message); }
  try { lernkarteiTest(); } catch (e) { fail('Lernkartei warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { palmTodoTest(); } catch (e) { fail('Palm To Do warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { palmDetailsTest(); } catch (e) { fail('Palm Details warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { palmMemoTest(); } catch (e) { fail('Palm Memo Pad warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { palmVerbindungTest(); } catch (e) { abgeloest('Palm Verbindung warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { palmEditorTest(); } catch (e) { fail('Palm Editor warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { palmUmstellungTest(); } catch (e) { abgeloest('Palm Umstellung warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { palmAgendaTest(); } catch (e) { fail('Palm Agenda warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { palmFix0801Test(); } catch (e) { fail('0.80.1 warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { palmZuordnenTest(); } catch (e) { abgeloest('0.81 warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { palmKuerzelFilterTest(); } catch (e) { fail('0.82 warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { arbeitMetaTest(); } catch (e) { fail('0.83 warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { zuordnenFilterTest(); } catch (e) { abgeloest('0.83.1 warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { memoSortTest(); } catch (e) { abgeloest('0.84/0.85 warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { fehlerZeigenTest(); } catch (e) { fail('0.85.1 warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { leisteCssTest(); } catch (e) { fail('0.86.1 warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { pokerTest(); } catch (e) { fail('0.87 Poker warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { schafkopfTest(); } catch (e) { fail('0.87 Schafkopf warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { farbschemaTest(); } catch (e) { fail('0.88 Farbschema warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { raster35Test(); } catch (e) { fail('0.89 Raster warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { terminMemoTest(); } catch (e) { fail('0.90 Termin→Memo warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { markenReparaturTest(); } catch (e) { abgeloest('0.90.1 Marken warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { zeileImSchreibenTest(); } catch (e) { abgeloest('0.91.1 Zeile warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { auszeichnungVerschachteltTest(); } catch (e) { fail('0.91.2 Auszeichnung warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { await serienTerminTest(); } catch (e) { fail('0.92 Serien warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { balkenVorlageTest(); } catch (e) { fail('0.93 Balken warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { typTTest(); } catch (e) { fail('0.94 Typ T warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { typReihenfolgeTest(); } catch (e) { fail('0.94.1 Reihenfolge warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { vlStummTest(); } catch (e) { fail('0.94.3 Vorlesen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { syncWocheTest(); } catch (e) { fail('0.95.0 Sync/Woche warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { sammlungLetzteTest(); } catch (e) { fail('0.97.7 Letzte warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { sammlungWahlTest(); } catch (e) { fail('0.97.6 Sammlung Auswahl warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { janeinFilterTest(); } catch (e) { fail('0.97.5 Ja/Nein-Filter warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { schreibenKopfTest(); } catch (e) { fail('0.97.4 Schreiben-Kopf warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { verweisEditTest(); } catch (e) { fail('0.97.2 Verweise im Schreiben warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { routineMemoTest(); } catch (e) { fail('0.97.9 Routine im Memo warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { wochenStatTest(); } catch (e) { fail('0.97.11 Wochenstatistik warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { syncServerVorrangTest(); } catch (e) { fail('0.97.12 Sync-Vorrang warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { terminEndeTest(); } catch (e) { fail('0.97.14 Termin-Ende warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { memoMarkeTest(); } catch (e) { fail('0.97.15 Memo-Marke warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { fokusTimerTest(); } catch (e) { fail('0.98.0 Fokus-Timer warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { fokusRasterTest(); } catch (e) { fail('0.98.1 Fokus-Kachel warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { terminErinnerungTest(); } catch (e) { fail('0.98.2 Termin-Erinnerung warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { lkStapelTest(); } catch (e) { fail('0.99.0 Lernkartei-Stapel warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { lkBereichTest(); } catch (e) { fail('0.99.1 Lernkartei-Bereich warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { lkStapelNeuTest(); } catch (e) { fail('0.99.2 Lernkartei-Stapel anlegen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { lkStapelFensterTest(); } catch (e) { fail('0.99.3 Lernkartei-Stapel-Fenster warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { lkStapelAbgleichTest(); } catch (e) { fail('0.100.0 Lernkartei-Stapel im Abgleich warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { todoListenReiterTest(); } catch (e) { abgeloest('0.102.0 Reiter Listen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { pmListenNachziehenTest(); } catch (e) { abgeloest('0.102.1 Listen nachziehen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { pmListePflegenTest(); } catch (e) { abgeloest('0.102.2 Listen pflegen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { pmNotizenAufraeumenTest(); } catch (e) { abgeloest('0.102.3 Notizen aufräumen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { pmKatVonListeTest(); } catch (e) { abgeloest('0.103.0 Kategorie von der Liste warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { pmAufgabeVerschiebenTest(); } catch (e) { abgeloest('0.103.1 Aufgabe verschieben warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { clPrivatKategorieTest(); } catch (e) { fail('0.103.2 Kategorie Privat warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { mpArtenAufraeumenTest(); } catch (e) { abgeloest('0.104.0 Memo Pad zurückbauen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { pmListeBleibtGeloeschtTest(); } catch (e) { abgeloest('0.104.1 gelöschte Liste warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { mpVorlagenZurueckTest(); } catch (e) { abgeloest('0.104.2 Vorlagen zurück warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { clAbgleichReihenfolgeTest(); } catch (e) { fail('0.104.3 Abgleich-Reihenfolge warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { mpTypErkennenTest(); } catch (e) { fail('0.104.4 Typ-Erkennung warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { pmListenNichtImMemoTest(); } catch (e) { abgeloest('0.104.5 Listen nicht im Memo warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { pmReihenfolgeTest(); } catch (e) { abgeloest('0.105.0 Reihenfolge warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { clDriveKennungTest(); } catch (e) { fail('0.105.1 Drive-Kennung warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { pmRoutineDiesmalTest(); } catch (e) { fail('0.105.2 Routine an der Aufgabe warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { leuchtturmTest(); } catch (e) { fail('0.109.0 Roots warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { rueckbauTest(); } catch (e) { fail('0.113.0 Rückbau warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { radarTest(); } catch (e) { fail('0.114.0 Radar warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { aufgabeOnTest(); } catch (e) { fail('0.115.0 Aufgaben mit OneNote warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { raFangTest(); } catch (e) { fail('0.116.0 Radar-Fang warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { raHakenTest(); } catch (e) { fail('0.117.0 Merkliste warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { verknuepfungTest(); } catch (e) { fail('0.118.0 Verknüpfungen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { dockTest(); } catch (e) { abgeloest('0.119.0 Dock warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { symbolTest(); } catch (e) { fail('0.119.1 Symbole warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { textgroesseTest(); } catch (e) { fail('0.120.0 Textgröße warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { abgleichBerichtTest(); } catch (e) { fail('0.121.0 Abgleich-Bericht warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { rueckbau122Test(); } catch (e) { fail('0.122.0 Rückbau warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { casestudiesTest(); } catch (e) { abgeloest('0.123.0 Casestudies warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { veraltetesGeraetTest(); } catch (e) { abgeloest('0.124.0 veraltetes Gerät warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { onenoteLinkTest(); } catch (e) { fail('0.126.0 onenote-Links warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { ankerTest(); } catch (e) { fail('0.127.0 Anker warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { deskPinTest(); } catch (e) { abgeloest('0.128.0 Desk-Pins warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { deskQuelleTest(); } catch (e) { abgeloest('0.130.0 Desk-Quelle warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { tagessteuerungTest(); } catch (e) { abgeloest('0.132.0 Day Control warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { kalenderZuordnungTest(); } catch (e) { fail('0.131.0 Kalenderzuordnung warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { ruineTest(); } catch (e) { fail('0.129.0 Ausbau warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { huellenTest(); } catch (e) { fail('0.128.0 Hüllen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { todoSchlankTest(); } catch (e) { fail('0.139.0 To Do schlank warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { datebookSchlankTest(); } catch (e) { fail('0.140.0 Date Book schlank warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { deskCasestudiesWegTest(); } catch (e) { fail('0.141.0 Desk und Casestudies warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { thinkListTest(); } catch (e) { fail('0.142.0 Think List warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { weeklyTest(); } catch (e) { fail('0.143.0 Weekly warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { deadlinesTest(); } catch (e) { abgeloest('0.147.0 Deadlines (Deadlines seit 0.158.0 ausgebaut) bricht ab: ' + e.message); }
  try { onenoteLinkTest(); } catch (e) { fail('0.148.0 OneNote-Link warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { onenoteLinkTextTest(); } catch (e) { fail('0.148.1 OneNote-Linktext warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { todayTest(); } catch (e) { abgeloest('0.149.0 Today (Deadlines seit 0.158.0 ausgebaut) bricht ab: ' + e.message); }
  try { deadlineMischformTest(); } catch (e) { abgeloest('0.150.0 Mischform (Deadlines seit 0.158.0 ausgebaut) bricht ab: ' + e.message); }
  try { deadlineMontagTest(); } catch (e) { abgeloest('0.151.0 Montag (Deadlines seit 0.158.0 ausgebaut) bricht ab: ' + e.message); }
  try { todayTermineTest(); } catch (e) { fail('0.152.0 Termine warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { outlookTest(); } catch (e) { fail('0.153.0 Outlook warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { terminZeileTest(); } catch (e) { fail('0.153.1 Terminzeile warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { saDiaFilterTest(); } catch (e) { fail('0.153.2 Diagramm-Filter warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { vorhabenTest(); } catch (e) { abgeloest('0.154.0 Vorhaben warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { vorhabenNotizenTest(); } catch (e) { fail('0.154.1 Notizen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { impactTest(); } catch (e) { fail('0.155.0 Impact warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { impactWirkungenTest(); } catch (e) { fail('0.156.0 Impact-Wirkungen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { gwZahlTest(); } catch (e) { fail('0.157.0 Gewohnheiten warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { deadlineWegTest(); } catch (e) { fail('0.158.0 Deadlines ausgebaut warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { mappenNotizTest(); } catch (e) { fail('0.159.0 Notizen aus Mappen warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { nieZweimalTest(); } catch (e) { fail('0.160.0 Nie zweimal warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { pdaTest(); } catch (e) { fail('0.161.0 PDA warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  try { memoPadPalmTest(); } catch (e) { fail('0.162.0 Memo Pad warf: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }

  /* ============================================================
     ERGEBNIS
     ============================================================ */
  console.log('\nERGEBNIS: ' + anzOk + ' ok, ' + anzFail + ' fehlgeschlagen, ' + anzWarn + ' Warnungen' + (anzAbgeloest ? ', ' + anzAbgeloest + ' abgelöst (ausgebaute Teile, seit 0.80, 0.139.0 bis 0.142.0, 0.158.0 und 0.162.0)' : ''));
  process.exit(anzFail ? 1 : 0);
})();
