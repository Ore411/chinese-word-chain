# MandoMino Lexicon 1.3.0

Die redaktionellen Wortlisten sind UTF-8-JSON-Arrays. Pro Liste ein Eintrag je vereinfachtem Schlüssel. Jeder Datensatz braucht word und source mit Entscheider, Datum und Beleg. Keine Geheimnisse oder Spielernamen. Abgeleitete Wörterbuchdaten unter CC BY-SA 4.0, siehe [Quellen](../docs/lexicon/DICTIONARY_AUDIT.md).

1. Erst den [Entscheidungsmaßstab](../docs/lexicon/VOCABULARY_ACCEPTANCE_POLICY.md) und die [Prüfliste](../docs/lexicon/EDITORIAL_REVIEW.md) lesen. Ungeklärtes mit word, source und Begründung in pending-review.json eintragen. Das ändert keine Spielregeln. Nach Freigabe die offene Zeile in die passende Liste überführen und die Prüfliste fortschreiben.
2. Bereits enthaltenes Wort in approved.json festhalten. Fehlt ein genehmigtes Wort im Import, stattdessen additions.json verwenden, etwa `{"word":"我的","pinyin":"wo3 de5","english":"mine; my","source":"Horst 2026-12-26"}`. Kein zweiter Eintrag bei einer späteren Aufnahme in die Basis. Dann auf approved umstellen und nötige Korrekturen separat übertragen.
3. Sperre in exclusions.json nach Muster 喝水 mit reason MULTIPLE_WORDS und parts als Liste von Tripeln aus Zeichen, Tonzeichen-Pinyin und englischer Bedeutung. Die Teile müssen exakt den Schlüssel ergeben. Keine automatische Zerlegung. Für andere Gründe zuerst Code, Nachricht und Tests erweitern.
4. Bestehende Lesung oder Übersetzung gezielt in overrides.json korrigieren. Schema-Beispiel `{"word":"看书","pinyin":"kan4 shu1","english":"to read","source":"Beleg und Freigabe"}`. Nur zu ändernde Felder setzen. Pro Zeichen eine nummerierte Silbe mit Leerzeichen, Neutralton 5, ü als u:. Lesungen fachlich prüfen. isChengyu ist der Kandidatenhinweis. Verifizierte Boni ausschließlich im etablierten Chengyu-Verfahren pflegen.
5. Lernmaterial in learning-data.json nach Muster 墙上 ergänzen. Beispiele brauchen hanzi, pinyin und english. Keine Freischaltung durch Lerneinträge. Details im [Datenmodell](../docs/lexicon/LEXICON_ARCHITECTURE.md).
6. Vom Repository-Stamm einzeln ausführen

```sh
npm run dictionary
npm run audit:dictionary
node --import tsx --test tests/lexicon.test.ts
npm test
npx tsc --noEmit
npm run server:check
npx eslint
npm run build
```

Änderungen an Anzahl, Differenzlisten, HSK-Abdeckung, Anschlusszahlen und Quellen prüfen. Tests und Changelog pro Freigabe ergänzen. Tests mit historischen Beispielzahlen nur nach Vergleich anpassen. Browser und Worker aus derselben Generation bereitstellen, erst nach Freigabe.

## Moderne Wörter und Netzslang · 1.1.0

lexicon/modern.psv ist eine zusätzliche Quelle für die bestehenden additions. Eine Zeile pro etabliertem Begriff, ohne Kopfzeile. Kurzzeichen | nummeriertes Pinyin | englische Bedeutung | modern oder slang | englisches Thema | eigener Beispielsatz | Satzpinyin | englische Übersetzung. Keine Leerzeichen am Feldrand. Erste Sammlung von Claude Code und Codex, redaktionelle Eigenleistung vom 26.12.2026 (LANG-11), inklusive der Spielermeldung 瑜伽垫. Register und Thema beziehen sich auf den gezeigten Sinn. Bei künftigen Chargen die Herkunft und das Datum getrennt in scripts/modern.ts erfassen. Bei einem späteren Treffer in CC-CEDICT den Konflikt manuell klären. Keine Dubletten in additions.json anlegen.

Nach Änderungen npm run dictionary und node --import tsx scripts/lexicon/learning.ts ausführen, dann npm test. Die Web-App liest das erzeugte Wörterbuch und den Lernindex, der Worker erhält die kompakten TSV-Daten. Bei Veröffentlichung beide aktualisieren.

## Acht Sammlungen · 1.2.0

Seit LANG-12 gilt die zentrale Grenze in src/lib/wordLength.ts. Für vorhandene Wörter die Zuordnung in collection-tags.json ergänzen. Neue Einträge kommen mit Beispiel in collections/<id>.psv. [Quellen und Pflege](../docs/lexicon/COLLECTIONS.md).

### Freigaben aus dem Lexicon Radar

Der datierte Lauf unter `radar/` dokumentiert Quellen und Entscheidungen. Es gibt keinen automatischen Import. Für jede Freigabe zuerst den aktuellen CC-CEDICT-Import samt Einzeichenliste prüfen. Anschließend `approved.json` oder `additions.json` ergänzen. In `learning-data.json` verknüpft `collection` einen freigegebenen Beispielsatz mit dem bestehenden Filter. `category` enthält die genauere Bezeichnung. Die Lesung in `displayPinyin` muss einschließlich der Töne zum Spielwörterbuch passen. Die Langzeichen und die deutsche Erklärung bleiben in den Quelldaten.

Die sechs Freigaben vom 30.12.2026 haben `computer: false` und `start: false`. Ihre Lernstufe steht als Gruppe ohne einzelne HSK-Stufe mit `practice: false` in `difficulty/reviews.json`. Für einen vollständigen Neuaufbau nach dem Wörterbuch die Lernprojektion, die Einstufungen und die kompakte Tabelle in dieser Reihenfolge erzeugen.

```sh
npm run dictionary
npm run audit:dictionary
node --import tsx scripts/lexicon/learning.ts
node --import tsx scripts/lexicon/classify.ts
node --import tsx scripts/build-word-levels.ts
node --import tsx scripts/lexicon/audit-examples.ts
node --import tsx --test tests/radar*.test.ts
```

Die zweite Freigabe (LANG-15) umfasst acht neue Wörter mit demselben Auswahlfilter und die ergänzten Bedeutungen von 谷子 und 烧心. Die bestehenden Wörter behalten ihre bisherigen Stufen und Auswahlregeln. Ein optionales `reading` im Beispiel gibt die Lesung im Satz an, etwa für 一 vor 人 in 一人公司. Das Stichwort behält den Grundton. In `core/review.json` werden nur die mit `showInVocabulary` markierten alternativen Bedeutungen zusammen mit ihrem eigenen Beispiel angezeigt. Für 结果 wird jiéguǒ als Standard und jiēguǒ als Alternative gezeigt.
