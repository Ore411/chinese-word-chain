# MandoMino Lexicon 1.0.0

Alle Listen sind UTF-8-JSON-Arrays. Pro Liste ein Eintrag je vereinfachtem Schlüssel. Jeder Datensatz braucht word und source mit Entscheider, Datum und Beleg. Keine Geheimnisse oder Spielernamen. Abgeleitete Wörterbuchdaten unter CC BY-SA 4.0, siehe [Quellen](../docs/lexicon/DICTIONARY_AUDIT.md).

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
