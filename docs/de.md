# easyEnergy

Dynamische Strom- und Gaspreise in den Niederlanden (easyEnergy), stündlich.

Die Integration liest die öffentlichen easyEnergy-Tarife (Cloud, ohne Konto und ohne API-Schlüssel). Sie ist für niederländische dynamische Verträge gedacht.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **easyEnergy** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration**:

- **Preise**: mit oder ohne die niederländische MwSt. von 21 % (standardmäßig mit).
- **Aktualisierungsintervall**: wie oft easyEnergy abgefragt wird (standardmäßig 15 Minuten, mindestens 5 Minuten).
- **Verbindung testen**: fragt easyEnergy ab und zeigt den aktuellen Preis.

## Verwendung

Fügen Sie im Tab Erkennung die beiden Geräte hinzu:

- **easyEnergy electricity**: aktueller Preis, Preis der nächsten Stunde, Durchschnitt, Tiefst- und Höchstpreis des Tages sowie Einspeisepreis, in EUR/kWh.
- **easyEnergy gas**: aktueller Preis, Preis der nächsten Stunde und Tagesdurchschnitt, in EUR/m³.

Die Werte werden jede Minute aus den Tarifen aktualisiert, die gemäß Ihrem Intervall abgerufen werden, und im Verlauf gespeichert. Die Strompreise für morgen werden meist am Nachmittag veröffentlicht.

## Szenen und Dashboards

**Szenen-Auslöser**

- _Strompreisniveau geändert_: Die aktuelle Stunde ist günstig, normal oder teuer im Vergleich zum Tagesdurchschnitt (±10 %). Filter nach Niveau; Variablen: `level`, `price`, `average_price`.
- _Preise für morgen veröffentlicht_: Variablen `date`, `min_price`, `max_price`, `average_price`.

**Szenen-Aktionen**

- _Preise aktualisieren_: fragt easyEnergy jetzt ab (Strom oder Gas); Ausgaben `price`, `average_price`, `level`.
- _Günstigste Strom-Stunde finden_: heute oder morgen; Ausgaben `hour` (HH:MM, Amsterdamer Zeit), `price`, `average_price`.

**Widget**: _Energiepreise_ zeigt die Stundenkurve von heute und morgen, die aktuellen Strom- und Gaspreise, das Preisniveau, die günstigste Stunde und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-easyenergy/issues).
