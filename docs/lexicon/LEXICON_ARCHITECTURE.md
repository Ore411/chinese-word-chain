# Architektur · 1.0.0

CC-CEDICT → generateBase → resolveDictionary → Browser-JSON, kompakte Policy, HSK-Index, Chengyu-Index und Worker-TSV. Ein Einstieg über npm run dictionary. Originaldaten bleiben erhalten. Die vollständigen Listen werden nur von den Erzeugerskripten importiert. [Pflegeanleitung](../../lexicon/README.md) und [Bestandsaudit](DICTIONARY_AUDIT.md).

## Auflösung

scripts/editorial.ts entfernt explizite Ausschlüsse. approved sichert bereits vorhandene Schlüssel, additions ergänzt fehlende. Danach folgen Metadaten und Korrekturen. Fehlt der Schlüssel weiterhin, bleibt er unbekannt. Widersprüche werden abgebrochen, nicht still nach Reihenfolge entschieden. Prüfungen umfassen Dubletten, Quelle, Länge, Teile, Tokenzahl und Tonnummern, widersprüchliche Felder, fehlendes Override-Ziel, Sperren oder Lesungsänderungen verifizierter Chengyu. Eine gültige Tokensyntax ersetzt keine Prüfung der tatsächlichen Aussprache.

overrides und learning-data können Zusatzfelder enthalten. hskLevel (1–9 oder null) gelangt in den Spielbestand. computer und start (boolesch, standardmäßig erlaubt) steuern die Auswahl über die generierte Policy. category und difficulty sind redaktionelle Bezeichnungen, frequency ist eine nichtnegative Zahl mit Messbasis im Quellenvermerk. learningSuitable, alternativePinyin (Liste nummerierter Lesungen), audio (Referenz) und examples (Liste aus hanzi, pinyin, english) bleiben für Lernansichten reserviert. Eine alternative Lesung erzeugt keine zusätzliche Anschlussmöglichkeit. Die primäre Lesung ist pinyin. Kein Rückschluss von einem Beispiel oder Review auf Spielfreigabe. Zukünftige Lernansichten sollten separat nach Schlüssel laden. Keine Beispielsätze in Runden.

## Laufzeit

Solo, Pass & Play und menschliche Züge gegen den Computer verwenden useGameState, den Browser-Cache mit Map aus /dictionary.json und lookupSubmission. Online prüft der Worker denselben Ablauf mit parseDictionary aus dem gecachten Asset /dictionary.tsv, nachdem Spieler, Zugnummer und Frist geprüft sind. Die Eingabeprüfung und evaluateMove sind gemeinsam. Unterschiedlich bleiben Zuständigkeit und Transport. Nur der Worker bestimmt das Online-Ergebnis. Bei Versionsversatz können alte Räume oder offene Tabs veraltete Daten haben. Es gibt keine neue Protokollversion.

Vor der Suche greifen Eingabeformat, Länge, Policy und Einzelzeichenliste. Die erneute Sperrprüfung in isPlayableWord und evaluateMove schützt auch bei älteren Einträgen. Die bestehenden Sonderregeln, Lautgruppen, ME, Wiederholungen, Wortbonus und Zeitfaktoren bleiben wirksam. Die Lautsteine erklären phonetische Muster und garantieren keinen Wörterbucheintrag.

Der Computer zieht zufällig aus findValidMoves nach Eignungsfilter, bevorzugt bei vorgegebener Stufe einen passenden HSK-Pool und fällt sonst auf erlaubte Züge zurück. Bisher sind keine zusätzlichen Eignungssperren gesetzt. Vor einem künftigen computer:false den Fall ohne geeigneten Bot-Zug testen. Ein Start bevorzugt zweistellige Wörter mit HSK 1–4 und mindestens einem Anschluss. Neustarts bewerten bekannte und gesamte unbenutzte Anschlüsse, erweitern die Suche auf Mehrzeichenwörter und schließlich alle erlaubten Schlüssel. start:false sperrt nur die Startrolle. Vollständige Erschöpfung bleibt ein kontrolliertes Spielende.

Für einen Versionswechsel LEXICON_VERSION, Changelog und Vergleichsbasis dokumentieren. Der Audit vergleicht stets die aktuelle Basis ohne und mit Redaktion, keine beliebigen historischen Releases. Für spätere Versionsvergleiche Messberichte archivieren.
