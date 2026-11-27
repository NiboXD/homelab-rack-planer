# Dein Homelab im Detail

Entpacke die ZIP und öffne `index.html` im Browser. Die Ansicht funktioniert offline per Doppelklick. Für GitHub Pages lege den Inhalt dieses Ordners in den gewählten Veröffentlichungsordner. Alle Pfade sind relativ. Diese Lieferung enthält eine leere Preisdatei.

`products.json` ist die Produktliste mit Original-Direktlinks und Planungsbeträgen in Cent. Nach einer Änderung daran lässt sich der eingebettete Stand mit `node prepare.mjs` aktualisieren. Die Chat-Vorschau wird aus denselben Dateien erzeugt und zeigt den eingebetteten Planungsstand.

## Preisquellen

- **Amazon DE** · Die Creators API setzt ein zugelassenes PartnerNet-Konto voraus. Laut Einführung sind mindestens zehn qualifizierende Verkäufe in den vergangenen 30 Tagen nötig. Verlangte Partnerlinks und Anzeigehinweise müssen vor einer Anbindung mit den festen Original-Direktlinks und dem Zweck der Website abgeglichen werden. Der öffentliche Git-Verlauf ist für Inhalte mit einer Cachefrist von höchstens 24 Stunden ungeeignet. Amazon bleibt deaktiviert. Falls zulässig, käme ein serverseitiger, stündlicher Abruf mit kurzer Cachefrist und Preis-/Verfügbarkeitshinweis infrage. [API-Einführung](https://partnernet.amazon.de/creatorsapi/docs/en-us/introduction) · [Programmbedingungen](https://partnernet.amazon.de/help/operating/policies) · [Partnerlinks](https://partnernet.amazon.de/creatorsapi/docs/en-us/concepts/best-programming-practices)
- **Reichelt** · Das eigene Awin-Partnerprogramm bietet einen Produktfeed. Vor einer Anbindung sind Feedzugang, Anzeige- und Speicherrechte, Linkvorgaben sowie die exakten Feed-Einträge für 263082 und 191362 zu bestätigen. Awin stellt Änderungszeiten bereit. Nach Freigabe bietet sich eine tägliche Prüfung auf einen neuen Feed an, sofern Aktualität und Bedingungen das erlauben. [Reichelt-Partnerprogramm](https://ui.awin.com/merchant-profile/14954) · [Awin-Produktfeed](https://help.awin.com/developers/docs/downloading-a-list-of-your-product-feeds)
- **yournextit** · Eine erlaubte Preis-API oder ein Produktfeed für die konkrete generalüberholte 16-GB-/256-GB-Ausführung ließ sich öffentlich nicht bestätigen. Eine Anbindung benötigt eine Händlerfreigabe und eine eindeutig zuordenbare Artikelkennung. [Händlerkatalog](https://www.yournextit.de/PC)

## Schnittstelle für einen späteren Abruf

`prices.json` ist ein Objekt mit den IDs aus `products.json` als Schlüsseln. Pro Eintrag erwartet die Seite:

- `productUrl` entspricht exakt dem Original-Direktlink. Vor Erstellung des Eintrags muss der Abruf die Variante anhand einer festen Händlerkennung prüfen.
- `currency` ist `EUR`, `cents` der ganzzahlige bestätigte Artikelpreis. Versand ist derzeit separat als offen gekennzeichnet.
- `status` ist `ok`, `missing` oder `failed`. `availability` ist `in_stock`, `out_of_stock` oder `unknown`. Nur ein erfolgreich bestätigter Ausverkauf bekommt die Anzeige „Ausverkauft“.
- `checkedAt` und `expiresAt` sind ISO-8601-Zeitpunkte mit Zeitzone. `checkedAt` bezeichnet die letzte erfolgreiche Prüfung. Beim fehlgeschlagenen Abruf dürfen Datum, Preis und Ablaufzeit nur vom letzten bestätigten Stand übernommen werden. Gibt es keinen, werden sie weggelassen. Nach Ablauf wird der letzte Preis ausgeblendet.

Ein späterer Abruf läuft serverseitig mit Zugangsdaten aus Secrets. Ein GitHub-Actions-Zeitplan kommt infrage, sobald die jeweilige Quelle Veröffentlichung, Speicherung und Git-Verlauf gestattet. Der Abruf muss abgelaufene Einträge aus dem bereitgestellten Preisstand entfernen und darf fehlgeschlagene Abrufe nicht als neue Bestätigung ausgeben. Versand bleibt offen, bis ein Abruf die tatsächlichen Versandkosten für den gesamten Warenkorb bestätigen kann. Die Planungsrechnung enthält weiterhin den ursprünglichen Reichelt-Versand.
