# ismailsswed2.github.io

## 🏠 WohnungsFinder (`/wohnungen/`)

Wohnungssuche über alle großen Portale – mit Filtern und Merkliste.

- **Wohnungen**: alle Inserate (Feed + selbst hinzugefügte) in einer Liste, filterbar nach Stadt, Miete, Zimmer, Fläche, Art, Ausstattung und Quelle; sortierbar.
- **Portale durchsuchen**: übergibt deine Filter direkt an ImmoScout24, Immowelt, Kleinanzeigen, WG-Gesucht u. a.
- **Gespeichert**: Merkliste mit Status (Gemerkt → Angefragt → Besichtigung → Beworben → Zusage/Absage) und Notizen. Export/Import als JSON.
- **Suchprofile**: Filterkombinationen speichern und mit einem Klick laden.
- **+ Hinzufügen**: Link eines beliebigen Inserats einfügen – die Quelle wird automatisch erkannt.

Alle Daten werden lokal im Browser (`localStorage`) gespeichert.
Weitere Inserate für alle Besucher können in `wohnungen/data/wohnungen.json` eingetragen werden.
