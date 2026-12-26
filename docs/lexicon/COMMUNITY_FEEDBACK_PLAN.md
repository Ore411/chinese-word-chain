# Entwurf für Wortmeldungen

Noch kein Backend, keine Speicherung und keine Telemetrie. Nach dem Spiel könnte „Report word“ eine freiwillige Vorschau mit Korrektur und Abbrechen anbieten. Keine Unterbrechung im Zug. Übermittlung nur bei ausdrücklichem Senden.

Vorgeschlagenes POST /vocabulary-reports mit kind (missing, rejection, translation, pronunciation, classification), word, previousWord optional, reason optional (stabiler interner Grund), mode (solo, computer, local, online), dictionaryVersion einschließlich Datenrevision, timestamp (UTC) und comment optional. Bei fehlendem Kontext null zulassen. Keine Kontonamen, Raumcodes, Gerätekennungen, komplette Historien oder Audioaufnahmen. Auf personenbezogene Angaben im Kommentar hinweisen.

Serverseitig Typen, Modus, Inhaltsgröße, erlaubte Werte und Zeitstempel prüfen. Auch abgewiesene lange Eingaben bis zu einer separaten Grenze zulassen, z. B. 32 Zeichen und 300 Zeichen Kommentar. Text ausschließlich escaped ausgeben. Gleiche Meldungen nach Schlüssel, Grund und Version gruppieren. Kurzlebige Ratenlimits, Herkunftsprüfung, Spam-Quarantäne und Zugriff nur für die Redaktion. Vor Inbetriebnahme Datenschutz, Löschfristen und Moderation festlegen, etwa Rohmeldungen nach 30 Tagen löschen und nur anonymisierte Fallzahlen behalten.

Getrennte Datenbank mit Fallnummer, Eingangszeit und Status offen, geprüft, verworfen oder zur Entscheidung. Kein direkter Schreibweg ins Lexikon. Redaktion prüft Quellen und Rechte, überträgt bereinigte Kandidaten manuell in pending-review, dokumentiert Entscheidung und testet eine gesonderte Freigabe. Häufige Meldungen priorisieren die Prüfung und schalten kein Wort frei.
