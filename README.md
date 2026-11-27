# Dein Homelab im Detail

Entpacke die ZIP und öffne `index.html` per Doppelklick. Für GitHub Pages lade die Dateien aus der ZIP direkt in den Veröffentlichungsordner. Der Planer startet mit T1. Der Bestand wird im Browser gespeichert, sofern Browserspeicher verfügbar ist. Im Produktdetail kannst du Bauteile als **Vorhanden** markieren. TP-Link und HDD sind anfangs vorhanden. Wenn du sie abwählst, erscheint „Preis offen“.

## Planungspreise pflegen

Für Amazon DE, Reichelt und yournextit werden die Planungspreise manuell gepflegt. Die Direktlinks führen zur jeweiligen Produktseite. Die Website funktioniert ohne Partnerprogramm, API und Preisabo.

1. Öffne den jeweiligen Direktlink. Prüfe das genaue Angebot und den Preis ohne Versand.
2. Trage in `products.json` am passenden Artikel den Betrag in Cent unter `planningCents` ein. 84,99 € entsprechen beispielsweise dem Wert `8499`. Du kannst `checkedOn` im Format `YYYY-MM-DD` ergänzen, sobald du den Preis tatsächlich geprüft hast. Das Datum erscheint im Produktdetail.
3. Führe im Website-Ordner `node prepare.mjs` aus, damit auch die eingebettete Produktliste in `index.html` aktualisiert wird. Lade anschließend `index.html` und `products.json` hoch. Mit `node prepare.mjs --preview` wird zusätzlich die Chat-Vorschau aktualisiert.

Für Reichelt sind die IDs `pi` (Raspberry-Pi-Bundle 263082) und `icy` (ICY BOX 191362). Der geplante Reichelt-Versand fällt nur an, wenn noch mindestens einer dieser Artikel fehlt. Aktuelle Versandkosten siehst du beim Händler.

Die alte leere `prices.json` aus früheren Versionen wird nicht mehr verwendet.

## Rack drehen

Ziehe das Modell mit Maus oder Finger. Zoome mit dem Mausrad über dem Rack, mit zwei Fingern auf dem Modell oder mit **−** und **+**. Du kannst es auch fokussieren und mit den Pfeiltasten drehen. Unter **Ansicht** findest du feste Positionen für vorne, hinten, links, rechts, oben und unten. Das Modell ist eine frei drehbare Illustration der geplanten Anordnung. Details der Montage und Rückverkabelung sind vereinfacht.

## Aktualisierung auf GitHub Pages

Lade `index.html`, `styles.css`, `rack-model.js` und `app.js` gemeinsam in denselben Veröffentlichungsordner hoch. Die Startseite verweist auf versionierte CSS- und JavaScript-Adressen, damit der Browser bei einem Update die passenden Dateien anfordert. Öffne nach erfolgreichem Pages-Deployment die veröffentlichte Seite.


