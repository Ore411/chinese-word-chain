# LANG-02 · Wörterbuchprüfung vom 26.12.2026

Grundlage ist main 606b203. „Vorher“ bezeichnet den unveränderten Import mit BUG-06, „nachher“ die gleiche Datenquelle mit der neuen Redaktion. Reproduktion im Repo mit `npm run dictionary` und `npm run --silent audit:dictionary > /tmp/mando-audit.json`. Das Skript vergleicht JSON, Policy und jedes Feld aller Worker-Einträge. Es bricht bei neuen isolierten Wörtern ab.

## Spielerfall 墙上

Weder 墙上 im vereinfachten Feld noch 牆上 im traditionellen Feld kommt im installierten cedict-json 1.2.0 vor. Der Import hat diesen Eintrag folglich nicht entfernt. Die lokale Browserdatei und der Worker-Export haben beide keinen Treffer. Die Suche verwendet Zeichen, keine Pinyin-Eingabe. Ohne Treffer erreicht der Versuch weder die Lesung qiáng shàng noch den Lautvergleich. Im untersuchten Stand ist damit „Word not found in our dictionary.“ reproduzierbar. Der Bericht beweist weder die Version des damaligen Spiels noch einen bestimmten Kettenfehler. Vorgänger, bereits verbrauchte Wörter und der zweite Ausdruck fehlen. Kein Rückschluss auf alle heutigen CC-CEDICT-Ausgaben. Der Eintrag bleibt offen, sein Satz ist nur Lernmaterial.

## Import und Bestand

|Messgröße|Anzahl|
|---|---:|
|Quellzeilen / eindeutige vereinfachte Schlüssel vor Filtern|122.674 / 119.093|
|Übersprungene Zeilen insgesamt|15.755|
|Basis nach Import / Ausgabe nach Redaktion|106.919 / 106.918|
|Spielbar vorher / nachher|106.916 / 106.915|
|Spielbar mit 1 / 2 / 3 Zeichen|1.120 / 58.850 / 23.821|
|Spielbar mit 4 / 5 / 6 Zeichen|18.974 / 2.949 / 1.201|
|Quellschlüssel mit mehreren Lesungen / davon spielbar|1.177 / 533|
|Wiederholte Definitionen beim selben Schlüssel|143|
|Vierzeichen-Kandidaten / verifizierte spielbare Chengyu|4.692 / 4.172|

Erster zutreffender Ausschluss je Zeile in scripts/preprocess-dictionary.ts, in tatsächlicher Reihenfolge

- 1.272 außerhalb U+4E00–U+9FFF, auch Mischschreibungen. 1.220 länger als sechs Zeichen.
- 11.888 Einzeichenzeilen außerhalb der Liste oder mit anderer Lesung. Ein expliziter Lesungsfilter verwirft die Ortslesung von 成功.
- 1.176 Dubletten nach einem brauchbaren Treffer. 198 Zeilen mit abweichender Silbenzahl. Ein unbrauchbarer Ersttreffer blockiert spätere passende Zeilen nicht.
- Die erste passende vereinfachte Form gewinnt. Keine generelle Umwandlung traditioneller Eingaben. 302 geprüfte Lernbedeutungen wählen die kleingeschriebene Lesung mit identischen Tonnummern. Pro Wort bleibt eine Spiellesung. Die Statistik gruppiert nummeriertes Pinyin ohne Großschreibung und mit vereinheitlichten Leerzeichen. Dubletten der Glossare sind weitere exakt gleiche englische Arrays beim selben Schlüssel.
- Die Redaktion ergänzt 我的 und entnimmt 喝茶 und 打球. Die anderen sieben Sperren sind im Paket bereits abwesend. Die drei bisherigen YO-Sperren 哎唷, 哎哟, 啊哟 bleiben im Export, aber außerhalb der spielbaren Menge.

**Unbeabsichtigte Lücken.** 196 Quellzeilen zu 195 komplett fehlenden Schlüsseln hätten nach Weglassen separater Bindestrich-Tokens eine passende Silbenzahl, darunter 一如既往, 一刻千金 und 一展身手. Die vollständige Liste steht unter separatorWords im Audit. Das ist ein Kandidatenfilter, kein hinreichender Nachweis der Lesung oder Bonusberechtigung. Keine stillschweigende Aufnahme.

## Lokale HSK-Tags

|Stufe|Liste|Spielbar|Fehlt|
|---|---:|---:|---|
|1|144|143|们|
|2|149|148|踢足球|
|3|223|222|坐飞机|
|4|357|355|长时间, 续|
|5|242|242|–|
|6|196|193|的当, 更好, 控制力|

1.303 von 1.311 lokalen Tags. 们 und 续 stehen in der Quelle, sind aber nicht als Einzelwörter freigegeben. Die anderen sechs fehlen schon im Paket. Die Liste ist laut historischem PROJECT_STATUS.md eine unvollständige Rekonstruktion. Keine Aussage zur Abdeckung einer offiziellen HSK-Ausgabe.

## Qualität und Ketten

Überlappende Wortmuster in den angezeigten englischen Glossen liefern Prüfhinweise. Darunter sind 918 seltene, literarische oder historische Hinweise, 634 Personenhinweise, 7.010 Ortsangaben, 874 Entlehnungen, 1.486 Fachbegriffe, 1.851 mit Verweis beginnende Glossen und 213 Hinweise auf feste Ausdrücke. Fehlalarme sind zu erwarten. 5.990 Glossen enden auf … (Import kürzt über 100 Zeichen auf 97 plus …). Wasser-Ortsname 水里 und Familienname 山下 illustrieren die Lernproblematik. Nicht pauschal löschen. Zuerst gebräuchliche Sinne prüfen, danach Eignung für Lernmodus, Computer und Start getrennt entscheiden.

967 Anzeigeabweichungen beim Vergleich mit kleingeschriebenem Pinyin im neuen Bestand vor der Anzeigekorrektur, etwa Ai4 → Aì. Danach keine Abweichungen und keine übrig gebliebenen Ziffern oder Doppelpunkte. Dieser Test bestätigt die Darstellung, nicht jede lexikalische Lesung.

Der unveränderte Anschlussindex zählt gültige gerichtete Folgewörter ohne Selbstwiederholung bei sonst leerer Historie. 226.997.981 → 226.994.607, Minimum jeweils eins, null Sackgassen. Je 1.124 Wörter haben keinen Anschluss mit lokalem HSK-Tag 1–4. Kein Beleg für unbegrenzte Ketten nach Verbrauch von Wörtern. New Chain bleibt erforderlich.

## Messprobe

Node 24.15.0, lokaler Einzelmesspunkt. Generierung im Speicher 119 ms ohne Imports, Dateiausgabe und Folgeskripte. 1.069.150 erfolgreiche Map.has-Aufrufe in 49,9 ms. Heap-Differenz beim Aufbau des Testindex rund 15 MB einschließlich temporärer Arrays, keine isolierte Messung der Gerätebelegung.

|Browser-JSON in Bytes|Vorher|Nachher|
|---|---:|---:|
|Roh|20.027.080|20.026.813|
|gzip|3.904.322|3.904.266|
|Brotli Stufe 5|3.246.824|3.246.704|

Kompression lokal simuliert, kein gemessener CDN-Transfer. Die Policy umfasst zusätzlich 140 Bytes JSON im Build. Keine Auslieferung der Review-Datei oder Beispiele als Spielbestand.

## Quellen und Rechte

- [CC-CEDICT contributors via MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), npm cedict-json 1.2.0 laut installiertem Paket. Genauer upstream-Stichtag nicht gesichert. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) erlaubt kommerzielle Nutzung mit Namensnennung, Lizenzlink, Änderungsvermerk und Weitergabe der Bearbeitung zu gleichen Bedingungen. Auswahl, Kürzung, Lesungswahl, Ergänzungen und Ausschlüsse durch MandoMino. Für das abgeleitete Wörterbuch CC BY-SA 4.0 beibehalten, auch beim Worker-Export. Bestehende Hinweise erhalten.
- data/chengyu-lexicon.json 1.2.0, CC BY-SA 4.0. Enthält Einzelnachweise und Attribution. Abgleich mit Wiktionary (CC BY-SA 4.0), PWXCOO chinese-xinhua und 码谱 (MIT, data/chinese-xinhua-LICENSE.txt und data/mapull-LICENSE.txt erhalten), taiwanischem Bildungsministerium, THUOCL und Einzelquellen. Siehe MANDOMINO_CHENGYU_LEXICON_SPEC.md. Gegenprüfung ist keine Freigabe zur Übernahme fremder Definitionen.
- Lokale Listen scripts/single-words.json, learner-senses.json und hsk-vocab.json im Stand 606b203 ohne separate Versionsnummer. Erste beiden sind Projektredaktion auf Grundlage der Basis. Herkunft und separate Lizenz der HSK-Rekonstruktion sind nicht verlässlich dokumentiert. Vor eigenständiger Weitergabe klären.
- Neue Inhalte stammen aus Horsts Vorgaben und eigener redaktioneller Prüfung. Herkunft pro Datensatz. Keine neue Fremddatenbank. Vor jeder späteren Ergänzung Anbieter, Version, kommerzielle Weitergabe, Bearbeitung, Attribution und Share-Alike belegen.
