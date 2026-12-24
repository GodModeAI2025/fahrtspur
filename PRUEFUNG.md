# Prüfung · Fahrtspur 1.1.0

Die folgenden Abschnitte beschreiben die Fassung vom 21. Dezember ohne verschlüsselten Austausch. Die Prüfung der heutigen Fassung steht unter „Ergänzung vom 22. bis 24. Dezember 2026“.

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

## Ergänzung vom 22. bis 24. Dezember 2026, verschlüsselter Austausch

Fassung 1.1.0, HTML-SHA-256 `32cfd8b60a079885b0dc2a729bfd8fb1b6c6421245d445d6513f21a64fd52e3a`, 249.209 Bytes. Eine ZIP-Datei gibt es dazu nicht.

Der Block mit den Bibliotheken ist wortgleich aus `umschlag+signatur+ausweis.min.js` übernommen, SHA-256 `80ceb29aa6eb79ba206e00521c148af1ee4e7a5eaa321ef67b6736d7f5d4d6a4`. Gegenüber dem Block vom 22. Dezember (`6c9ac44c…`) meldet er auch fehlendes Web Crypto auf Deutsch. Er nimmt Leerzeichen und Tabulatoren am Zeilenende öffentlicher Teile an und meldet eine fehlende Unterschrift nicht mehr als Beschädigung. Die Testdatei vergleicht die Prüfsumme und die unveränderte Content-Security-Policy. Die HTML-Datei wuchs von 71 auf 249 KB.

Geprüft am 24. Dezember mit Playwright 1.66.1, Node 24.19.0, Chromium 160.0.8195.19, WebKit 27.2 und Firefox 162.0, webmcp.cjs zusätzlich mit Chrome 159.0.8154.113. webmcp.cjs, browser.cjs, offline.cjs und austausch.cjs liefen ohne Fehler, austausch.cjs in allen drei Browsern über file und über HTTP auf 127.0.0.1. Personen und Fahrten sind erfunden.

| Ziel | Beobachtung im Test |
| --- | --- |
| Ohne Kontakte wie bisher | Derselbe Ablauf in der Fassung vom 21. Dezember und in der neuen ergab gleiche Dateinamen, Dateiinhalte, Bestätigungsdialoge und Speicherinhalte, dazu denselben Text in der Teamliste und in der geöffneten Abrechnung. Kennungen und Uhrzeiten sind dabei ersetzt. Alte und neue Fassung tauschten Teamdatei und Antwort in beide Richtungen aus. |
| Schlüsseldatei | Kurzes, eintöniges und abweichendes Kennwort abgewiesen. Der Browserspeicher blieb beim Anlegen gleich. Die Datei beginnt als age-Datei mit Kennwort, der geheime Schlüssel steht nicht lesbar darin. Fingerabdruck und öffentlicher Teil ließen sich daraus später erneut anzeigen und laden, Byte für Byte gleich mit der ersten Datei. |
| Kontakte | Geheime Datei, fehlende zweite Zeile, gekürzter Schlüssel, zwei Schlüssel und leere Datei abgewiesen. Eine Datei mit Leerzeichen und Tabulator am Zeilenende ergab denselben Fingerabdruck, gespeichert wurde der reine Schlüssel. Eine abgebrochene Dateiauswahl, nachgestellt mit einem aufsteigenden `cancel`, lässt den Dialog offen. Ohne bestätigten Vergleich, bei doppeltem Schlüssel und bei verwechselbarem Namen kein Eintrag. Entfernen und Neuladen geprüft. Bei vollem Speicher blieb der Kontakt im Fenster und im Speicher stehen. |
| Vollständiger Weg | Teamdatei verschlüsselt geladen, im zweiten Profil geöffnet, Herkunft angezeigt, übernommen, beantwortet und im ersten Profil eingelesen. Erneutes Laden wahlweise verschlüsselt oder lesbar. Der Name der Person, Orte, Kennung und Prüfschlüssel stehen nicht lesbar in der Datei. |
| Abbruch | Escape und Schließen vor und während der Kennwortrechnung, zweimal Escape währenddessen, beim Erzeugen, Öffnen, Anlegen und Anzeigen des eigenen Schlüssels. Kein Download, keine Änderung, der Dialog danach leer. Escape während eines künstlich verzögerten Dateilesens: Der Dialog blieb zu, der danach geöffnete behielt seine Eingabe. |
| Doppelklick | Auf 390 × 780 Pixeln direkt nach dem Erscheinen der Rückfrage erneut an dieselbe Stelle geklickt, bei Teamdatei, Antwort und lesbarer Datei mit hinterlegten Kontakten. Nichts wurde übernommen. Auf 390 × 560 Pixeln ebenso bei **Entfernen** eines Kontakts, er blieb stehen. Auf 390 × 667 Pixeln bei **Eigene Daten löschen** mit hinterlegtem Kontakt: Fahrten, Teamdateien und Kontakt blieben, und die Rückfrage nennt die Kontakte. Beim Vergleich des Fingerabdrucks setzte ein Klick direkt nach dem Erscheinen den Haken nicht. |
| Zweiter Klick beim Dateilesen | **Datei prüfen** ohne Kontakt zweimal ausgelöst, während die Datei künstlich verzögert gelesen wurde. Eine Rückfrage, kein Hinweis „Abgebrochen.“ |
| Gesperrte Felder | Während der Kennwortrechnung in der geöffneten Abrechnung war nur **Schließen** bedienbar. Nach einem falschen Kennwort waren alle Felder wieder frei, und der Fokus stand im Kennwortfeld. Während der Rechnung lag er auf dem Dialog, damit die Tabulatortaste auch in WebKit **Schließen** erreicht. Auch in den Dialogen zum Schlüssel, zum Kontakt und nach der Rechnung lag er auf dem Dialog und nicht auf der Seite dahinter. |
| Gelöschte Datei | Datei nach der Auswahl von der Festplatte gelöscht. WebKit und Firefox melden „Datei nicht lesbar. Bitte erneut auswählen.“, Chrome meldet eine fehlende oder leere Datei. |
| Veränderte Dateien | Inhalt, beide Teile der Unterschrift, Schlüssel und Zweck einzeln verändert, Unterschrift gekürzt, geleert und entfernt, das Entfernen auch bei einer Antwort. Jede Datei abgewiesen, Fenster und Speicher unverändert. Fehlt die Unterschrift, lautet der Grund „Diese Datei trägt keine Unterschrift.“, bei einer gekürzten bleibt es bei der Meldung über eine beschädigte Datei. |
| Falsche Empfänger | Vom Empfänger neu verschlüsselt und weitergereicht, für einen anderen Schlüssel bestimmt, falsches Kennwort, falsche Schlüsseldatei, beschädigte und gekürzte Datei abgewiesen. |
| Fremder Schlüssel | Unbekannter Schlüssel mit seinem Fingerabdruck angezeigt. Nennt die Datei den Namen eines Kontakts, erscheint eine Warnung, auch wenn der Schlüssel zu einem anderen Kontakt gehört. |
| Falscher Absender | Mit dem Schlüssel des Kontakts unterschrieben, aber den öffentlichen Teil einer anderen Person mitgeschickt, und umgekehrt. Beide Dateien mit eigener Meldung abgewiesen. Steht an der Stelle des öffentlichen Teils ein Objekt oder eine Liste statt eines Textes, lautet die Meldung „Datenformat ungültig. Bitte die Datei prüfen.“ |
| Nachgeahmter Vermerk | Lesbare Teamdatei, in der jeder Freitext „Unterschrift gültig“ behauptet, und eine Antwort mit solchem Kommentar, beide mit echten und mit nur ähnlich aussehenden Anführungszeichen. Im Einlesedialog, in der Teamliste, in der geöffneten Abrechnung und vor dem erneuten Laden stand der Text nur in einem Rahmen mit Beschriftung davor. In den ersten drei Ansichten kam der eigene Hinweis der App zuerst. |
| Richtungszeichen | Person mit U+200F und einem falschen Betrag. Nach der Lage der Zeichen auf dem Bildschirm blieb der falsche Betrag im Rahmen und der Betrag der App am Ende der Zeile. |
| Verschlüsselt ohne Kontakt | Teamdatei und Antwort eines unbekannten Schlüssels, eingelesen ohne einen einzigen Kontakt. Der Rahmen erschien in der Rückfrage, in der Liste und geöffnet, auch nach dem Neuladen. Er blieb erhalten, nachdem die Fassung vom 21. Dezember die Sicherung eingelesen, ein Fahrzeug ergänzt und wieder gesichert hatte. Über HTTP öffnete sie auch denselben Browserspeicher. Eine lesbare Datei daneben war ebenso gerahmt und beim Einlesen mit „Ohne Unterschrift“ gekennzeichnet. Nach dem Löschen der verschlüsselten Abrechnung sah sie wieder aus wie bisher. Bei 320 Pixeln und 120 Zeichen ohne Leerraum kein Überlauf. |
| Gleiche Kennung, anderer Inhalt | Zuerst eine lesbare Teamdatei mit verändertem Satz eingelesen, danach die echte unterschriebene mit derselben Kennung. Ebenso eine unterschriebene Antwort, die von der schon gespeicherten abweicht. Beide abgewiesen. Neben dem Vermerk zur Unterschrift steht, dass das Gespeicherte nicht aus dieser Datei stammt. |
| Antwort | Anderer Vorgang, andere oder fehlende Prüfsumme und doppelte Übernahme abgewiesen. Eine unterschriebene Antwort auf eine unterwegs veränderte Teamdatei ebenfalls. |
| Zweites Fenster | Kontakt im zweiten Fenster entfernt, während das erste die Herkunft zeigt. Die Übernahme scheiterte mit Hinweis, danach galt der Schlüssel als unbekannt. Dasselbe, bevor das erste Fenster davon wusste: Beim erneuten Laden entstand keine Datei, und beim Einlesen erschien kein „Unterschrift gültig“. |
| Speicher und Sicherung | Weder Kennwort noch geheimer Schlüssel im Browserspeicher. Kontakte fehlen in der Sicherung, überstehen Einlesen, GPS-Aufnahme und Neuladen und verschwinden mit **Eigene Daten löschen**. Im Beispielbereich sind sie nicht sichtbar. |
| Offener Tab mit der älteren Fassung | Die Fassung vom 21. Dezember blieb in einem Tab offen, während dieselbe Adresse schon die neue lieferte. Im neuen Tab einen Kontakt hinterlegt, im alten danach ein Fahrzeug gespeichert. Der Kontakt blieb sichtbar, auch nach dem Neuladen. Nach dem Zurücksetzen im alten Tab war das Buch leer, der Kontakt noch da und in der neuen Fassung zu entfernen. Geprüft mit IndexedDB und mit localStorage als Ausweichspeicher. Dort scheiterte das Schreiben des Buches einmal künstlich, die Kontakte blieben unverändert. |
| Fehlendes Web Crypto | Deutsche Meldung statt Browserfehler. In Chrome über einen echten unsicheren HTTP-Ursprung, sonst durch Entfernen der Schnittstelle. |

Gegenproben vom 22. Dezember: Die neuen Fälle liefen einzeln gegen den Stand vor der letzten Korrekturrunde. Rahmen, Richtungszeichen, Verschlüsselt ohne Kontakt, falscher Absender, gesperrte Felder, zweiter Klick und Entfernen schlugen dort in allen drei Browsern an, die gelöschte Datei in Firefox. In Chrome und WebKit war deren Meldung schon vorher richtig. Dazu kamen 18 Fassungen der korrigierten App, denen je eine Vorkehrung fehlte, 17 in Chrome und die zur gelöschten Datei in Firefox. Der passende Fall schlug jedes Mal an. Aus früheren Runden stammen neun weitere Fassungen in Chrome, die nicht wiederholt wurden: Prüfsumme der Antwort, Dateiart zum Zweck, Abbruch nach der Rechnung, Abbruch beim Dateilesen, Leeren des Dialogs, Namenswarnung, Kontakte bei der GPS-Aufnahme, Sperre gegen den Doppelklick, Schaltfläche für den Fingerabdruck. Auch dort schlug der Test an. Gegen den alten Block schlugen die Fälle für das Zeilenende und für die entfernte Unterschrift in Chrome ebenfalls an.

Gegenproben vom 23. Dezember: Sieben Fassungen der HTML-Datei in Chromium, gebaut aus dem Stand `1a92a779…`, dem nur noch der Fokus beim Öffnen von drei Dialogen fehlte, jede mit einem absichtlichen Fehler. Es fehlten die Sperre des Hakens, der Fokus im nächsten Dialog, der Vergleich mit der gespeicherten Abrechnung, der Vergleich mit der gespeicherten Antwort und der frische Blick in den Speicher, einmal beim Laden und einmal beim Einlesen. In der siebten schloss `cancel` den Dialog. Der passende Fall schlug jedes Mal an, der zum Fokus erst nach der ergänzten Prüfung. Nach der letzten Korrektur kamen zwei Gegenproben in Chromium über file dazu. Gegen `f3b438ef…` schlug der Fall mit dem Objekt an. Gegen eine Fassung, der nur Hinweis und Sperre beim Zurücksetzen fehlten, schlug der Doppelklick auf **Eigene Daten löschen** an.

Gegenprobe vom 24. Dezember: Der Fall mit dem offenen Tab lief einzeln gegen einen unveröffentlichten Zwischenstand und schlug in allen drei Browsern über file und HTTP an. Dort standen die Kontakte noch im Buch, und die ältere Fassung schrieb es ohne sie zurück. Jetzt liegen sie unter einem eigenen Schlüssel im selben Speicher. IndexedDB schreibt beides in einer Transaktion. In localStorage sind es zwei Einträge, und scheitert der zweite, kommt der erste zurück. Kontakte aus einem Bestand des Zwischenstands zeigt die neue sofort und legt sie beim ersten Speichern um. Danach blieb der Kontakt im Versuch auch beim Speichern durch die ältere Fassung erhalten. Der Test prüft außerdem, dass Fehlermeldungen im Dialog nicht unter der festen Schaltflächenleiste liegen. Ohne die Korrektur schlug er in Chromium beim falschen Kennwort an, mit zu kleinem Abstand bei 360 Pixeln Breite in der geöffneten Abrechnung.

Bewusste Abweichungen, die auch ohne Kontakte gelten:

- Fehlertexte beim Einlesen sind deutsch. Bei einer Datei, die kein JSON enthält oder nur `null`, stand vorher eine englische Meldung des Browsers wie „Unexpected token“ oder „Cannot read properties of null“. Jetzt steht dort „Datenformat ungültig. Bitte die Datei prüfen.“, auch beim Einlesen einer Sicherung. Lässt sich eine Datei nicht mehr lesen, heißt es „Datei nicht lesbar. Bitte erneut auswählen.“
- Kann der Browser einen Vorgang nicht ausführen, rät die Meldung jetzt, zuerst die Eingaben zu sichern und dann neu zu laden. Vorher stand dort nur der Rat zum Neuladen.
- Fehlermeldungen in langen Dialogen rücken über die feste Schaltflächenleiste. Vorher lagen sie bei **Fahrt eintragen** und in der Abrechnung darunter.
- Wer einen Dialog schließt, während eine Datei gelesen wird, sieht ihn nicht wieder aufspringen und erhält den Hinweis „Abgebrochen.“
- Die Dateiauswahl unter **Datei einlesen** lässt zusätzlich `.age` zu, und im Bereich Team gibt es die Schaltfläche **Verschlüsselter Austausch**.

Das Kennzeichen für verschlüsselt empfangene Inhalte ist eine Zeile im Änderungsverlauf und kein Feld am Vorgang. Die Fassung vom 21. Dezember prüft die Felder streng. Mit einem Zusatzfeld am Vorgang wies sie im Versuch die Sicherung ab und meldete das ganze Fahrtenbuch als nicht lesbar. Neben dem Buch wie die Kontakte ginge das Kennzeichen mit jeder Sicherung verloren. Der Verlauf fasst 20.000 Einträge. Nach so vielen weiteren Änderungen fällt die Zeile heraus, und ohne Kontakt fehlt dann der Rahmen. Wird eine Abrechnung entfernt, bleibt die Zeile in den automatischen früheren Ständen. Entfernt sie die ältere Fassung, bleibt die Zeile ganz stehen. Bei 1.000 Abrechnungen und 20.000 Einträgen brauchte Chrome 232 ms für die Teamliste.

Die Felder sperrt eine Schleife über das Formular statt eines `fieldset`. So bleibt der Aufbau aller Dialoge ohne Verschlüsselung unverändert.

Bekannte Grenzen: Setzt jemand das Buch in einer älteren Fassung zurück, bleiben die Kontakte im Browser stehen, bis sie in der neuen entfernt werden. Die ältere kennt sie nicht. Ohne hinterlegte Kontakte übernimmt ein Doppelklick auf die rechte Hälfte von **Datei prüfen** auf Telefonbreite eine lesbare Datei, bevor ihr Inhalt zu sehen war. Das ist in der Fassung vom 21. Dezember genauso und blieb unverändert, weil sich ohne Kontakte nichts ändern soll. Aus demselben Grund nimmt die Rückfrage beim Löschen einer Abrechnung weiterhin sofort einen Klick an, ebenso ohne Kontakt die beim Zurücksetzen des Bereichs, und der Fokus wird nur in den Dialogen des verschlüsselten Austauschs nachgeführt. Öffentliche Teile in UTF-16, mit Leerzeichen am Zeilenanfang oder mit geschützten Leerzeichen am Zeilenende weist der eingebettete Baustein ab, obwohl der Schlüssel stimmt. Windows-Zeilenenden und UTF-8 mit BOM nimmt er an. Dass eine Datei für eine andere Person bestimmt war, erkennt die App am Wortlaut „andere Person“ in der Meldung des Bausteins. Ändert er sich, meldet der Test das.

Eine unabhängige Prüfung hat die Ablage der Kontakte am 24. Dezember in drei Browsern nachgestellt, mit einem vollen Bestand aus der Fassung vom 21. Dezember, offenem alten Tab, vollem Speicher und abgebrochenen Schreibvorgängen. In IndexedDB ging nichts verloren, und kein entfernter Kontakt kam zurück. In Firefox ohne IndexedDB verlieren zwei Tabs einen Eintrag, wenn sie in derselben Millisekunde speichern, wie schon in der Fassung vom 21. Dezember.

Nicht geprüft sind Safari auf iPhone und iPad, die native Dateiauswahl mit `.age`, Dateien nahe der Grenze von 32 MB und die eingebetteten Verfahren selbst. Volle Speicher sind durch einen Fehler in der Schreibfunktion nachgestellt.

## Testgrenzen

Keine Fahrt auf der Straße, kein physischer Sensor oder Beacon, keine Messung von Akkuverbrauch oder Empfang. Keine Aussage über die Hintergrundausführung, andere Safari-Versionen oder das Öffnen aus mobilen Dateivorschauen. Eine Freigabe im Testprofil ersetzt keine Hardwareprüfung. Die WebMCP-Tests betreffen die Browser-API. Kein externer Agent oder KI-Dienst war angebunden. Keine Prüfung einer Identität, einer Zustellung, einer Steuerbehörde, eines physischen Druckers oder eines nativen PDF-Speicherdialogs. Die Interaktions- und Layoutproben sind keine vollständige Prüfung der Barrierefreiheit. Speicherkontingente, Langzeitbetrieb am Punktlimit und alle denkbaren Kombinationen von Eingaben wurden nicht ausgetestet.

## Reproduktion im Quellprojekt

Im Projektordner die Verzeichnisse `.work` und `Ausgabe` anlegen. Node, die passenden Playwright-Browser und pdftotext müssen lokal verfügbar sein. Keine Laufzeitabhängigkeit der App.

```sh
mkdir -p .work Ausgabe
npm install --prefix .work --cache .work/npm playwright@1.66.1 --no-audit --no-fund --ignore-scripts
export NODE_PATH="$PWD/.work/node_modules"
export TMPDIR="$PWD/.work/"
node tests/webmcp.cjs
node tests/browser.cjs
node tests/offline.cjs
node tests/austausch.cjs
```

Der Test austausch.cjs braucht zusätzlich Firefox und die Git-Historie, aus der er die Fassung `30efcae` zum Vergleich holt. Mit `ONLY=webkitfile` läuft er nur in einem Browser und auf einem Weg.

Der WebMCP-Test startet das zu Playwright gehörende Chromium ohne und mit Flag. Für das separat installierte Chrome zusätzlich `TEST_CHROME=1` setzen. Über `OTHER_CHROMIUM` den Pfad zur ausführbaren Datei eines weiteren lokalen Chromium-Browsers angeben.

Die Tests wählen ihren eigenen Port und legen separate Profile und Downloadordner an. Mit der Umgebungsvariable APP lässt sich eine andere HTML-Datei als Ziel vorgeben.
