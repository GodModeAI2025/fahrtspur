# Prüfung · Fahrtspur 1.0.1

Stand 21.12.2026 auf macOS. HTML-SHA-256 `50d7a8a5089d1e9b079f565a28fa4af7203c673510a97353c748fb2b667d3383`. Die Prüfsumme bindet die Ergebnisse an die jeweilige App-Datei.

## Verfahren

Playwright 1.66.0 und Node 24.19.0, Chromium 160.0.8195.19 und WebKit 27.2 im Testprofil, nacheinander. Direkt über file und über einen nur lokal erreichbaren HTTP-Server auf 127.0.0.1 mit automatisch vergebenem Port. Der Server liefert nur die App. Alle Testinhalte sind synthetisch. Kein Standort einer Person abgefragt. Für native Positionsproben war vor der Freigabe eine Emulation im isolierten Kontext eingerichtet.

## WebMCP mit nativer Browser-API

Im Stand `52999a93` fehlte der Freigabeknopf in allen drei Browsern trotz verfügbarer `document.modelContext.registerTool`-Methode. Die neue Fassung verwendet diese Methode vorrangig und gibt ein `AbortSignal` zur Abmeldung mit. Das bisherige `window.toolManager` bleibt ein Ausweichweg.

Die folgenden Tests liefen in isolierten Profilen sowohl direkt aus der entpackten HTML-Datei bei ausgeschaltetem Netz als auch auf dem lokalen Testserver. Sie verwenden echte Browsermethoden und synthetische Rechenwerte.

| Browser | Aktivierung | Ergebnis |
| --- | --- | --- |
| Chromium 158.0.8127.18 | `--enable-blink-features=WebMCP` | Freigabe, Aufruf und Widerruf bestanden |
| Chrome 159.0.8154.113 | `--enable-features=WebMCP` | Freigabe, Aufruf und Widerruf bestanden |
| Chromium 160.0.8195.19 | `--enable-blink-features=WebMCP` | Freigabe, Aufruf und Widerruf bestanden |
| Chromium 160.0.8195.19 | Standard ohne Flag | Keine API und kein Freigabeknopf, Hinweis sichtbar und Berichte erreichbar |

- Vor der Freigabe ergab `document.modelContext.getTools()` eine leere Liste. Auch das Öffnen der Einstellungen und ein programmatischer Klick änderten daran nichts.
- Nach dem Browserklick enthielt die Liste genau `fahrtspur_rechner`. Der Aufruf `document.modelContext.executeTool(tool, {meter:1000, milliEuroJeKm:305})` ergab in diesen Versionen den JSON-Text `{"cent":31}`. Weitere Proben ergaben 400 Cent bei 12.500 m und 320 Tausendstel Euro/km sowie 0 Cent bei 0 m. Negative Meter und zusätzliche Felder wurden abgewiesen.
- Nach **Rechner deaktivieren** war die Liste leer. Der alte Verweis blieb auch nach erneuter Freigabe ungültig. Nach Neuladen war die Liste wieder leer.

## Funktionsbelege

| Ziel | Beobachtung und Prüfmethode |
| --- | --- |
| Direkt starten und Beispieldaten trennen | Leerer Erststart, Beispielbuch mit fünf Fahrten und 175,4 km, Rücksetzen und Wechsel in die leere Sammlung. |
| Mobile Bedienung | Sichtprüfung der gerenderten Ansichten bei 320 × 650, 390 × 844, 690 × 320 und 1250 × 840 CSS-Pixeln. Überlauf in Hauptansicht, Navigation und offenem Fahrtdialog maschinell geprüft. Nachtmodus, Systemwahl, Tabulatorfokus und Escape geprüft. |
| Manuelles Fahrtenbuch | Erstes Fahrzeug und Kürzel über den Einstieg, weiteres Fahrzeug mit Vorauswahl und zweite Person. Basis und Ziel korrigiert, fehlenden Grund und rückläufigen Zähler abgewiesen. Korrektur im Verlauf, Vorschläge und Wiederholung mit fortgeschriebenem Stand geprüft. Löschen abgebrochen, danach bestätigt. Unbenutzte Personen und Fahrzeuge entfernt. |
| Lokale Strecke | GPX mit zwei Segmenten, Sprung und zeitlicher Lücke durch den Dateidialog. 445 m, zwei Unterbrechungen, ein verworfener Punkt. Änderung auf 450 m erst nach Eingabe des Grundes. Leere oder fehlerhafte GPX-, DTD- und Koordinatenfälle abgewiesen. |
| Browser-Geolocation | Auf dem lokalen HTTP-Ursprung die native watchPosition mit emulierten Positionen von (0, 0) nach (0, 0,00015) verwendet. WebKit lieferte 17 m. Chromium meldete beim Wechsel zusätzlich POSITION_UNAVAILABLE, daher zwei getrennte Punkte und 0 m. Native Ablehnung in Chromium über Browserberechtigung. |
| Automatik mit simuliertem Empfänger | Deterministische Callback-Folge im Seitenkontext, getrennt von obiger Browserprobe. Zwei Bewegungen starteten die Fahrt. Sprung, 80 m Unsicherheit, 105 m/s und rückläufige Zeit ergaben vier verworfene Positionen. Kurzer Stau beendete die Fahrt nicht. Ein Stillstand über vier Minuten führte zum zweiten Entwurf. 85 Sekunden Pause im Signal, Fehlercode 2 und Bedienpause erzeugten drei Lücken ohne Überbrückung. Zweite Fahrt 222 m. Stopp, Ablehnung, Verwerfen und Neuöffnung geprüft. |
| Berichtsfilter und Rechnung | Vier Fahrten über zwei Fahrzeuge und Personen ergaben 7 km. Auswahl Wagen 1 und Person 1 ergab 1 km geschäftlich, 2,5 km privat und 0,5 km Arbeitsweg. Aus 1 km × 0,305 €/km wurden 0,31 €. Ungültige Zeitraumauswahl abgewiesen. |
| Export und Vertraulichkeit | Reale CSV- und JSON-Downloads eingelesen. Prüfwerte für private Orte und Zwecke, Arbeitsweg, Korrekturtext und Geodaten fehlten außerhalb der Vollsicherung. CSV entschärfte einen formelartigen Startnamen. Zeichenfolge mit HTML-Tag als Text dargestellt. Beide Druckansichten per Print-Medium und abgefangenem Druckaufruf geprüft. Zusätzlich PDF aus Chromium mit page.pdf erzeugt und mit pdftotext ausgelesen. |
| Teamrücklauf | Eine Teamdatei aus dem ersten Kontext in einem getrennten Browserprofil derselben Engine eingelesen, Duplikat abgewiesen. Leere Rückfrage beanstandet, Bestätigung mit Kommentar heruntergeladen, erneut heruntergeladen und auf Gleichheit geprüft. Import der Antwort im ersten Profil, zweiter Import abgewiesen. |
| Sicherung und Wiederanlauf | Vollsicherung in leerem Profil eingelesen und mit den Quelldaten verglichen. Falsche IDs, negative Werte, nicht existente Daten, zusätzliche Schlüssel, falscher Bereich und manipulierte Streckensumme abgewiesen. Zwei frühere Stände wiederhergestellt, Bereich samt automatischen Sicherungen zurückgesetzt. |
| Parallel geöffnete Tabs | Tab B behält seine Eingabe, während Tab A den Kilometersatz ändert. Veraltetes Speichern in B abgewiesen. Rückänderung in B ohne Neuladen in A sichtbar. |
| Unterbrechung | Nach Schließen und Wiederöffnen des Aufnahmetabs blieb der letzte gespeicherte Entwurf von 222 m mit drei Punkten erhalten. Keine automatische neue Standortfreigabe. Zusätzlich in Chromium ein eigener Test-Renderer mit Page.crash beendet und der gesicherte Stand in einem neuen Tab gelesen. |
| Offline | Lokale Datei bei deaktiviertem Netz gestartet, manuelle Fahrt von 22 bis 30 km gespeichert und vollständigen Browserprozess beendet. Dasselbe isolierte Profil offline neu gestartet und Zielstand 30 km verifiziert. |
| Ausweichwege | Ein eigener Touch-Testkontext am lokalen HTTP-Ursprung simuliert fehlendes IndexedDB, fehlende Standort-API und den ToolManager-Ausweichweg. Prüft Wechsel ins Beispielbuch, manuellen Ausweg, Rechnerfreigabe, 31 Cent und Widerruf. |

## Im Nachtest berücksichtigt

- Bei 320 Pixeln war der erste Navigationstext zu lang, und die Illustration beeinträchtigte die Lesbarkeit. Text gekürzt und den Bildübergang für schmale Geräte geändert. Der Abfahrtszeitpunkt hat auf dem Telefon eine eigene Zeile.
- Gleiche Abfahrtsminuten werden mit dem zuletzt erfassten Eintrag zuerst gezeigt.
- Die WebKit-Testumgebung lieferte Mikrosekunden. Die App rechnet solche Werte vor der Frischeprüfung in Millisekunden um.
- Speicherprobe und Beispielbuch verwenden bei localStorage getrennte Schlüssel. Verworfene GPS-Entwürfe werden auch aus früheren automatischen Ständen entfernt. Bei eingelesenen Routen wird die Summe aus den Abschnitten erneut berechnet.

## Testgrenzen

Keine Fahrt auf der Straße, kein physischer Sensor oder Beacon, keine Messung von Akkuverbrauch oder Empfang. Keine Aussage über die Hintergrundausführung, andere Safari-Versionen oder das Öffnen aus mobilen Dateivorschauen. Eine Freigabe im Testprofil ersetzt keine Hardwareprüfung. Die WebMCP-Tests betreffen die Browser-API. Kein externer Agent oder KI-Dienst war angebunden. Keine Prüfung einer Identität, einer Zustellung, einer Steuerbehörde, eines physischen Druckers oder eines nativen PDF-Speicherdialogs. Die Interaktions- und Layoutproben sind keine vollständige Prüfung der Barrierefreiheit. Speicherkontingente, Langzeitbetrieb am Punktlimit und alle denkbaren Kombinationen von Eingaben wurden nicht ausgetestet.

## Reproduktion im Quellprojekt

Im Projektordner die Verzeichnisse `.work` und `Ausgabe` anlegen. Node, die passenden Playwright-Browser und pdftotext müssen lokal verfügbar sein. Keine Laufzeitabhängigkeit der App.

```sh
mkdir -p .work Ausgabe
npm install --prefix .work --cache .work/npm playwright@1.66.0 --no-audit --no-fund --ignore-scripts
export NODE_PATH="$PWD/.work/node_modules"
export TMPDIR="$PWD/.work/"
node tests/webmcp.cjs
node tests/browser.cjs
node tests/offline.cjs
```

Der WebMCP-Test startet das zu Playwright gehörende Chromium ohne und mit Flag. Für das separat installierte Chrome zusätzlich `TEST_CHROME=1` setzen. Über `OTHER_CHROMIUM` den Pfad zur ausführbaren Datei eines weiteren lokalen Chromium-Browsers angeben.

Die Tests wählen ihren eigenen Port und legen separate Profile und Downloadordner an. Mit der Umgebungsvariable APP lässt sich die entpackte HTML-Datei als Ziel vorgeben. Die ZIP-Datei für Endanwender enthält die App und die beiden deutschen Begleittexte, keine Testprofile oder Entwicklungsabhängigkeiten.
