# Fahrtspur 1.1.0

**Fahrtenbuch und Kilometerberichte für den Browser** · Stand 24. Dezember 2026

## Sofort starten

1. [index.html](index.html) herunterladen und im Browser öffnen. Die HTML-Datei enthält das gesamte Werkzeug. Ohne Installation, Anmeldung, externe Schriften oder Karten.
2. **Fahrt eintragen** führt beim ersten Mal durch Fahrzeug, Kilometerstand und Person. Danach Start, Ziel, Fahrtart und Tachostände erfassen. Bei Geschäftsfahrten auch den Zweck angeben. Bei Bedarf Orte, Zweck oder die ganze Strecke als Vorschlag merken.
3. **GPS starten** vor der Abfahrt oder **GPX laden** für einen vorhandenen Track. Bei GPS den Tab sichtbar und das Gerät wach halten. Nur im Stand bedienen. Nach der Fahrt stoppen, Tacho prüfen und speichern. Die orange Markierung bezeichnet den letzten gemessenen Punkt.
4. **Berichte** öffnen, Zeitraum, Person und Fahrzeug wählen und den Kilometersatz prüfen. Über **CSV laden** oder **Druck / PDF** exportieren. Für eine PDF-Datei im Systemdruckdialog die entsprechende Ausgabe wählen, sofern vorhanden.
5. Über die Regler oben rechts regelmäßig **Sicherung laden**. Sicherungen separat und geschützt aufbewahren. Im neuen Browser oder nach einem Dateiumzug über **Einlesen** zurückholen.

Die echte Sammlung startet leer. **Mit Beispieldaten ausprobieren** öffnet einen getrennten Bereich mit erfundenen Daten. Über den gelben Hinweis zurückwechseln. Die Einstellungen erlauben das Zurücksetzen des jeweils geöffneten Bereichs. Eine Beispielsicherung lässt sich nur im Beispielbereich einlesen.

## Bedienung

- Der Monatsname öffnet einen Datumssprung. Pfeile wechseln den Monat. **Filter** beschränkt Liste und Summen. Unter **Berichte** kann der Zeitraum unabhängig gewählt werden.
- Unter **Fuhrpark** Fahrzeuge, Kürzel, Teamnamen und Vorschläge pflegen. Die Vorauswahl ist an das lokale Buch gebunden und kann bei jeder Eingabe geändert werden. Ohne Zuordnung kommt das erste Fahrzeug zum Einsatz. Es gibt keine Bluetooth- oder Beacon-Erkennung.
- Den Eintrag antippen, um ihn zu ändern oder zu löschen. Die höchste Zahl aus Basisstand und Endständen bestimmt die Anzeige am Fahrzeug. Das Entfernen der letzten Fahrt kann diese Anzeige senken. Einträge dürfen rückwirkend ergänzt werden. Abweichungen vom vorgeschlagenen Startstand, Messkorrekturen und nachträgliche Tacho- oder Fahrzeugänderungen brauchen einen Grund. Historische Nachbarfahrten werden dabei nicht verschoben. Auf Überlappungen selbst prüfen.
- Als regelmäßig markierte Fahrten erscheinen oben als Vorlagen. Sie übernehmen Orte, Person, Fahrzeug, Zweck, Art und Länge. Datum und Tachostände werden für die neue Eingabe vorgeschlagen. Das Löschen der Vorlage entfernt auch den Favoriten.
- Bei GPS ist **Automatik** optional. Sie verlangt zwei aufeinanderfolgende Bewegungen mit mindestens 3 m/s und zusammen mindestens 50 m. Nach vier Minuten gemessenem Stillstand legt sie einen Entwurf ab und wartet auf weitere Bewegung. Ein langer Stau kann eine Fahrt teilen. Auch Bahnfahrten können als Bewegung gelten. Erst die eigene Prüfung macht aus einem Entwurf einen Eintrag. Neue Fahrten beginnen als privat.
- Die Automatik endet durch **Stoppen**. **Pause** beendet die Standortbeobachtung bis **Weiter**. Unbestätigte bzw. nicht messbare Bewegungen werden nicht als Fahrten gespeichert. Bei verweigertem Standort bleiben manuelle Eingabe und GPX möglich.
- CSV ist UTF-8 mit BOM und Semikolon als Feldtrenner. Die App setzt vor potenziellen Tabellenformeln ein Apostroph. Der aktuelle Satz gilt rückwirkend für neue Auswertungen. Voreinstellung 0,30 €/km als frei änderbarer Rechenwert. Meter und Tausendstel Euro sind ganze Zahlen. Die Erstattung wird einmal pro Auswahl auf Basis der gesamten Geschäftsstrecke kaufmännisch auf Cent gerundet. Privatfahrten und Arbeitswege erhalten keine Erstattung. Keine Zusage zur steuerlichen Anerkennung oder Revisionssicherheit.
- Per Tabulator navigieren, mit Eingabe bestätigen, Escape schließt Dialoge. Darstellung folgt dem System oder der Wahl **Hell** bzw. **Dunkel**.

## Abrechnung im Team

1. Der Person unter **Fuhrpark** optional einen Teamnamen geben. Unter **Berichte** eine einzelne Person, einen Zeitraum und gegebenenfalls ein Fahrzeug auswählen. **Teamdatei** zeigt vor dem Download die Angaben. Diese JSON-Datei manuell geschützt an die prüfende Stelle geben.
2. Auf dem zweiten Gerät oder Browserprofil unter **Team → Datei einlesen** importieren und den Eingang öffnen. Eine **Rückfrage** mit Text stellen oder **Bestätigt** auswählen. Die Antwort herunterladen und auf dem vereinbarten Weg zurückgeben.
3. In der ursprünglichen Sammlung unter **Team** die Antwort einlesen und bestätigen. Die Kennung ordnet sie genau einem offenen Vorgang zu. Für eine Korrektur die Fahrt bearbeiten und eine neue Abrechnung erzeugen. Eine frühere Momentaufnahme bleibt unverändert. Ein erneuter Download ist aus der Teamliste möglich.

Der Dateiaustausch sendet nichts selbstständig. Die Kennung schützt vor Verwechslung und mehrfacher Übernahme derselben Antwort. Sie beweist weder Absender noch Echtheit. Nur Dateien aus vertrauenswürdigen Quellen verwenden. Es gibt keine Konten, Rechteverwaltung oder Zahlungsauslösung.

## Verschlüsselter Austausch (freiwillig)

Teamdateien und Antworten sind ab Werk lesbares JSON. Wer möchte, verschlüsselt sie für einen Kontakt und unterschreibt sie. Beide Seiten richten das einmal unter **Team → Verschlüsselter Austausch** ein.

1. **Schlüsseldatei anlegen** wählen und ein Kennwort mit mindestens 12 Zeichen vergeben. Der Browser lädt eine Datei herunter, deren Name auf `geheim.age` endet. Nachsehen, ob sie angekommen ist, bevor der Dialog zugeht. Danach gibt es sie in der App nicht mehr.
2. Mit **Öffentlichen Teil laden** entsteht die Datei mit der Endung `oeffentlich.txt`. Nur diese weitergeben, und zwar unverändert. Den Fingerabdruck und den öffentlichen Teil zeigt die App später jederzeit wieder unter **Fingerabdruck und öffentlicher Teil**. Dafür braucht sie die Schlüsseldatei und das Kennwort.
3. Die andere Person wählt **Kontakt hinterlegen**, liest den öffentlichen Teil ein und vergleicht den Fingerabdruck über einen zweiten Weg, etwa am Telefon. Den Namen des Kontakts vergibt sie selbst.
4. Beim Laden einer Teamdatei oder Antwort unter **Verschlüsselt und unterschrieben für** den Kontakt wählen, dazu die eigene Schlüsseldatei und das Kennwort. Es entsteht eine Datei mit der Endung `.age`. Ohne Auswahl bleibt es bei der lesbaren JSON-Datei.
5. **Datei einlesen** erkennt eine verschlüsselte Datei selbst und verlangt die eigene Schlüsseldatei. Danach läuft dieselbe Prüfung wie bei jeder anderen Datei. Die Herkunft steht über dem Inhalt, bevor du ihn übernimmst. Wird der Inhalt abgewiesen, steht der Grund unter der Herkunft.

| Datei | Folge beim Einlesen |
| --- | --- |
| Unterschrift gültig, Schlüssel hinterlegt | Der selbst vergebene Name des Kontakts steht über dem Inhalt. |
| Unterschrift gültig, Schlüssel unbekannt | Fingerabdruck und Hinweis. Die Übernahme bleibt möglich, der Absender ist nicht belegt. |
| Unterschrift ungültig oder entfernt, Datei beschädigt oder für jemand anderen bestimmt | Abgewiesen, nichts wird übernommen. |
| Unterschrift und mitgeschickter öffentlicher Teil stammen von verschiedenen Personen, eine davon ist als Kontakt hinterlegt | Abgewiesen mit dem Hinweis „Falscher Absender“. |
| Gültig unterschrieben, aber unter derselben Kennung liegt schon ein anderer Inhalt oder eine andere Antwort | Abgewiesen mit eigenem Hinweis. Die Unterschrift gilt nur für die eingelesene Datei, nicht für das schon Gespeicherte. |
| Lesbare JSON-Datei | Weiter möglich. Sobald ein Kontakt hinterlegt ist oder eine verschlüsselte Abrechnung im Bestand liegt, steht „Ohne Unterschrift“ darüber. |

Nennt eine Datei den Namen eines Kontakts, ohne dessen Schlüssel zu tragen, warnt die App eigens. Das klappt nur, wenn der Kontakt so heißt wie die Person in der Abrechnung.

**Schlüssel verloren** heißt, damit verschlüsselte Dateien sind nicht mehr lesbar. Bereits eingelesene Abrechnungen bleiben. Bei Verlust oder Verdacht auf Missbrauch einen neuen Schlüssel anlegen und alle Kontakte bitten, den alten zu entfernen.

Unterschrieben werden der vollständige Inhalt, der Zeitpunkt nach der Uhr des Absenders und der Empfänger. Eine Antwort enthält außerdem eine SHA-256-Prüfsumme der geprüften Abrechnung. Die App vergleicht sie mit der eigenen Abrechnung und weist die Antwort bei einer Abweichung ab. Einen Namen der prüfenden Person enthält die Antwort nicht, es zählt der Schlüssel.

Die Verschlüsselung für Kontakte verbindet ML-KEM-768 mit X25519, die Unterschrift ML-DSA-65 mit Ed25519. Sie soll damit auch Angriffen mit Quantencomputern standhalten. Die Schlüsseldatei selbst schützt nur das Kennwort. Eine Unterschrift belegt den Schlüssel, nicht die Person, und ist keine qualifizierte elektronische Signatur. Auf einem befallenen Gerät schützt das Verfahren nicht.

Nach dem Einlesen liegt eine Abrechnung lesbar im Browser und in der Vollsicherung. Die Herkunft wird nur beim Einlesen angezeigt und nicht gespeichert. Angaben aus Teamdateien und Antworten stehen beschriftet in einem eigenen Rahmen, sobald ein Kontakt hinterlegt ist oder eine verschlüsselte Abrechnung im Bestand liegt. Ein Kommentar sieht so nicht wie ein Prüfvermerk der App aus. Dass eine Datei verschlüsselt war, hält ein Eintrag mit der Kennung der Abrechnung unter **Änderungen** fest. Über den Absender sagt er nichts. Er steht auch in der Sicherung und verschwindet mit der Abrechnung.

Kontakte gehören zum jeweiligen Datenbereich und stehen absichtlich nicht in der Sicherung, sonst könnte eine fremde Datei einen Schlüssel vertrauenswürdig machen. Nach einem Umzug neu hinterlegen und wieder vergleichen. Ältere Fassungen der App lesen `.age` nicht und zeigen keine Kontakte. Im Browser bleiben die Kontakte trotzdem erhalten, auch wenn eine ältere Fassung in einem noch offenen Tab speichert oder dort die eigenen Daten gelöscht werden. Entfernen lassen sie sich nur in dieser Fassung.

Während der Kennwortrechnung sind alle Felder gesperrt, nur **Schließen** bleibt frei. Schließen oder Escape bricht auch das Dateilesen und die Rechnung ab, dann entsteht keine Datei. Hat ein anderes Fenster inzwischen gespeichert, etwa einen Kontakt entfernt, bricht der Vorgang mit einem Hinweis ab. Der Ablauf braucht Web Crypto. Direkt geöffnet, über https oder localhost ist es vorhanden, über http im lokalen Netz nicht.

## Datenschutz und Speicher

Die Skizze entsteht aus GPS-Punkten im Browser. Fahrtspur fragt keine Kartenserver oder Geocoder ab. Die Standortermittlung des Betriebssystems kann eigene Dienste einsetzen. Nur der bewusste Klick auf das GitHub-Symbol öffnet die vorgesehene private Projektadresse in einem neuen Tab.

**Optionaler WebMCP-Rechner** · Unter **Einstellungen und Hilfe → Browsercheck und WebMCP → Rechner freigeben** lässt sich `fahrtspur_rechner` für den aktuellen Tab einschalten. Das Werkzeug rechnet ausschließlich mit den übergebenen Zahlen. Es liest weder das Fahrtenbuch noch den eingestellten Kilometersatz. Für `{"meter":1000,"milliEuroJeKm":305}` gibt es `{"cent":31}` zurück. Das entspricht einem Kilometer zu 0,305 €/km. Über **Rechner deaktivieren** oder durch Neuladen endet die Freigabe. Ohne WebMCP bleibt die Berechnung unter **Berichte** verfügbar.

**CSV, Druck und Teamdatei** zeigen Privat- und Arbeitswegkilometer ausschließlich als Summen. Einzelzeilen enthalten Geschäftsdatum, Person, Fahrzeug, Orte, Zweck und Distanz. Keine Tachostände, GPS-Punkte, Änderungsgründe oder privaten Einzelzeilen. Auswahl und Summen können trotzdem Rückschlüsse erlauben. Keine vertraulichen Angaben in geschäftliche Freitexte schreiben.

**Vollsicherungen** enthalten private Daten, Orte, Routen, Verlauf, offene Entwürfe und Teamvorgänge im Klartext. Zusätzlich bleiben bis zu drei frühere Bearbeitungsstände automatisch im Browser. Der lokale Verlauf enthält bis zu 20.000 Ereignisse. Dort oder in Teamdateien und früheren Ständen können gelöschte Angaben weiter vorhanden sein. **Aufzeichnung verwerfen** entfernt den offenen Entwurf auch aus den automatischen Sicherungen. **Eigene Daten löschen** setzt das ganze eigene Buch samt Sicherungsständen und Kontakten zurück. In einer älteren Fassung ausgeführt lässt es die Kontakte stehen. Exportierte Dateien und der getrennte Beispielbereich bleiben bestehen.

IndexedDB speichert unter `fahrtspur.v1`. Bei fehlender Unterstützung versucht die App localStorage, dann eine flüchtige Sitzung mit Warnhinweis. Bei knappem Speicher vor weiteren Änderungen sichern. Ist er ganz voll, weist der Browser auch das Löschen ab, dann erst außerhalb der App Platz schaffen. Verschiedene Browser, Profile, Ports und lokale Dateipfade können verschiedene Speicher verwenden. Browserdaten können gelöscht werden. Nur auf einem eigenen vertrauenswürdigen Ursprung betreiben. Ein gemeinsamer Ursprung erlaubt anderen Seiten desselben Ursprungs grundsätzlich Zugriff auf den Browser-Speicher.

Ein Versionsvergleich vor dem Speichern verhindert veraltete Überschreibungen. In IndexedDB erfolgt er innerhalb einer Schreibtransaktion. Im Ausweichspeicher localStorage ist er trotz Sperre nicht ganz sicher, dort nur einen Tab verwenden. Welcher Speicher benutzt wird, steht im Browsercheck. Die sichtbare Seite prüft im Abstand von zwei Sekunden auf Änderungen. Bei Konflikten bleibt das Eingabeformular lesbar. Eingaben sichern und den Dialog erneut öffnen. Während einer GPS-Aufnahme nur in diesem Tab arbeiten. Eine konkurrierende Änderung kann die Aufzeichnung anhalten. Nach einem Abbruch werden nur bereits gespeicherte Abschnitte wieder angeboten. Nicht gespeicherte Formularfelder sind flüchtig.

## Technische Grenzen

- Standortzugriff hängt von Browser, Freigabe und sicherem Kontext ab. Auf dem Rechner bei Bedarf die HTML-Datei allein in einen eigenen Ordner legen und dort etwa mit `python3 -m http.server 8765 --bind 127.0.0.1` auf einem freien Port bereitstellen. Auf demselben Gerät `http://127.0.0.1:8765/` im Browser öffnen. Für ein Mobiltelefon die Datei lokal im Browser öffnen, sofern das Gerät HTML mit JavaScript ausführt. Eine Dateivorschau kann Scripting sperren. Alternativ einen eigenen vertrauenswürdigen HTTPS-Ursprung nutzen. Keine Weiterleitung oder Veröffentlichung durch die App.
- Zeitstempel müssen steigen. GPS prüft ein Fenster von 30 Sekunden in die Vergangenheit und 5 Sekunden in die Zukunft, Genauigkeit bis 45 m und Geschwindigkeit bis 70 m/s. Kleine Bewegungen unter der Genauigkeitsschwelle werden unterdrückt. Eine Skizze zeigt Luftlinien zwischen akzeptierten Messungen. Kurven, Driften und Tunnel können Abweichungen verursachen. Die Berechnung verwendet die Haversine-Formel mit 6.371 km Erdradius.
- Ausblenden, Pause, Standortfehler, getrennte GPX-Segmente und Zeitabstände über 60 Sekunden unterbrechen die Linie. Kein Hintergrundbetrieb im geschlossenen Browser. Ohne regelmäßige Positionsmeldungen ist auch die Halterkennung eingeschränkt.
- GPX verlangt Tracksegmente und Trackpunkte mit Zeit und Zeitzone. Keine reine Wegpunktliste. Maximal 8 MB und 30.000 Punkte, GPS ebenfalls bis 30.000 Punkte pro Aufzeichnung. Große Dateien können die Verarbeitung verlangsamen.
- Sicherungsimport bis 64 MB, Teamimport bis 32 MB. Format, Werte, Referenzen, Kennungen und Streckensummen werden geprüft. Import ersetzt das Buch nach Bestätigung. Teamdateien landen separat. JSON wird nicht als Code ausgeführt.

## Herkunft und Lizenzen

Eigenständige Implementierung. Eigene SVG-Illustration, App-Zeichen und Linienicons. Keine Fremdschriften, Kartendaten oder anderen übernommenen Medien. Für den verschlüsselten Austausch sind @noble/ciphers 2.5.0, @noble/curves 2.5.0, @noble/hashes 2.5.0, @noble/post-quantum 0.8.0, @scure/base 2.5.1 (alle MIT) und age-encryption 0.4.0 (BSD-3-Clause) eingebettet. Die vollständigen Lizenztexte stehen in index.html am Anfang dieses Blocks. Die Oberflächen nutzen Systemschriften des Browsers. Für diese private Ausgabe wird keine öffentliche Nutzungslizenz erteilt.

- [Wispr Flow, Eintrag 6](https://wisprflow.ai/notetaker/best-productivity-apps-for-entrepreneurs) als Funktionsreferenz für automatische Erfassung, Zuordnung, Einteilung, Berichte und Teamabläufe.
- [W3C Geolocation](https://www.w3.org/TR/geolocation/) für Freigabe, watchPosition, clearWatch und Sichtbarkeit.
- [Topografix GPX 1.1](https://www.topografix.com/GPX/1/1/) für Trackpunkte und Segmentgrenzen.
- [Chrome WebMCP Imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api) für `document.modelContext.registerTool` und den Widerruf per AbortSignal. Falls diese Schnittstelle fehlt, unterstützt Fahrtspur auch den [ToolManager aus dem WebMCP-Entwurf](https://webmachinelearning.github.io/webmcp/).
- [age](https://age-encryption.org/v1) für das Dateiformat, [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) für ML-KEM-768 und [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) für ML-DSA-65, dazu die Bibliotheken [noble](https://github.com/paulmillr/noble-post-quantum) und [typage](https://github.com/FiloSottile/typage).
- [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) als gestalterische Orientierung für Bedienziele, Kontrast, Systemdarstellung und datensparsame Freigaben.

Die lokale Testumgebung verwendet [Playwright](https://github.com/microsoft/playwright/blob/main/LICENSE) unter Apache-2.0 und das separat installierte Werkzeug pdftotext aus Poppler. Beide sind ausschließlich Prüfwerkzeuge und kein Bestandteil der HTML-Ausgabe. Siehe [Prüfprotokoll](PRUEFUNG.md).
