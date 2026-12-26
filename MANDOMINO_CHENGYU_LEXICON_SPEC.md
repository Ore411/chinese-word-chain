# MandoMino Chengyu Lexicon – 成语词典

LEX-02 · Version 1.2.0 · 25.12.2026 · lokal getestet · Basis 33983fc

## Punkte im Spiel

Nur ein angenommener Zug erzielt **(Anschlusspunkte + höchster Wortbonus) × Zeitfaktor**. Die bisherigen Anschlussstufen 4, 3, 2 und 1, die Einzeichenliste, das Kopierverbot und die Aufteilung in Zeitdrittel bleiben erhalten. Ungültige Züge und automatische Starts erhalten null Punkte. Die Ergebnisse sind ganzzahlig. Es gibt keine zusätzliche Rundung.

| Beispiel mit vier Anschlusspunkten | Bonus | ×1 | ×2 | ×3 |
|---|---:|---:|---:|---:|
| 朋友 | 0 | 4 | 8 | 12 |
| 图书馆 | 1 | 5 | 10 | 15 |
| 公共汽车 | 1 | 5 | 10 | 15 |
| 一举两得 | 2 | 6 | 12 | 18 |
| 电子计算机 | 3 | 7 | 14 | 21 |
| 不可再生资源 | 3 | 7 | 14 | 21 |

Ein bis zwei Han-Zeichen bringen keinen Bonus. Bei drei oder vier gibt es +1, bei einem bestätigten Chengyu stattdessen +2. Ab fünf Zeichen gewinnt immer +3, auch bei 百闻不如一见. Maximal sind 21 Punkte möglich. Die Funktion zählt Unicode-Ideogramme mit `Unified_Ideograph`. Sie erlaubt keine neuen Wörter.

`evaluateMove` in `src/lib/gameRules.ts` wird in allen vier Modi verwendet. Der Worker bewertet online selbst anhand von Wörterbuch, aktuellem Zug und Restzeit. Die Einträge halten den Gesamtwert sowie Bonusbetrag und Bonusart fest. Die Anzeige addiert nichts nachträglich. Alte Züge ohne Bonusfelder behalten ihre gespeicherte Wertung. Die bisherige HSK-Auswahl des Computers bleibt unverändert.

## Redaktion und Datenmodell

CC-CEDICT liefert die zulässigen Schreibweisen, Pinyin und Bedeutungen im bestehenden Verfahren. Das alte Feld `isChengyu` ist nur ein Kandidatenhinweis. Die separate Datei `data/chengyu-lexicon.json` enthält Version, Lizenz, Attribution und Einträge. Pro Eintrag werden `hanzi`, `traditional`, `pinyin`, `type`, `verificationStatus`, `themes` und `sources` geführt. Die sechs redaktionellen Themen umfassen Lernen, Entscheidungen, Beziehungen, Gefühle, Veränderung und Beschreibung.

Für spätere Erweiterungen sind optionale Felder `difficulty`, `frequencyBand`, `hskLevel` mit HSK-Ausgabe, `exampleSentences`, `literalMeaning`, `figurativeMeaning` und `historicalBackground` vorgesehen. Fehlende Werte bedeuten unbekannt. Quellen und Nutzungsrechte pro Ergänzung dokumentieren. Keine unbelegten Lernstufen oder Frequenzen. Keine zusätzlichen Lernmodi.

| Prüfung | Anzahl |
|---|---:|
| Wortschatz im Spielwörterbuch | 106.919 |
| Bisherige Heuristik, eindeutige Schreibweisen | 4.692 |
| Daraus für die Startauswahl bestätigt | 61 |
| Eindeutig falsche Treffer ausgeschlossen | 5 |
| In LEX-01 geprüft | 4.626 |
| Neu bestätigt | 3.957 |
| Ohne Zusatzbeleg | 660 |
| Lesung offen | 9 |
| Zusätzlich bestätigt, bisher ohne Markierung | 5 |
| Bestand 1.1.0 | 4.023 |
| LEX-02 zusätzlich bestätigt | 149 |
| Noch offen nach LEX-02 | 520 |
| Bestätigt und mit dem Spiel kompatibel | **4.172** |

Die erste Auswahl entstand durch Sichtung von Lesung und Bedeutung für konkrete, im Unterricht gut erklärbare Wendungen. Bildhafte Geschichten, wiederkehrende Gesprächssituationen und leicht erkennbare Muster hatten Vorrang. Die Einstufung ist eine redaktionelle KI-Erstprüfung. Eine unabhängige Prüfung durch Mandarin-Lehrkräfte steht aus. Keine automatische Übernahme allein wegen der Länge oder eines englischen Stichworts.

固定词组, 外来成语, 成语接龙, 习惯用法 und 习惯用语 bezeichnen sprachliche Kategorien oder ein Spiel. Sie bleiben reguläre Wörter. 自相矛盾, 恍然大悟, 七上八下, 一心一意 und 百闻不如一见 wurden zusätzlich anhand der verlinkten Wörterbucheinträge geprüft. 65 der 66 erhalten +2, ein sechs Zeichen langer Eintrag +3. Ausstehende Kandidaten erhalten bis zur Prüfung den normalen Wortlängenbonus.

## Abgleich 1.2.0

Alle 669 Rückstellungen aus 1.1.0 wurden erneut abgeglichen. 149 sind jetzt bestätigt, darunter 与日俱进 und 破茧成蝶. 4.171 erhalten +2. 百闻不如一见 bleibt bei +3. Weitere 520 bleiben beim regulären Bonus. 482 Tests, TypeScript für Web und Worker, Produktionsbuild und lokaler Wertungsvergleich aller 669 Fälle bestanden.

Zusätzliche Quellen sind [成語典](https://dict.idioms.moe.edu.tw/), [码谱](https://github.com/mapull/chinese-dictionary/tree/e804ada333b68afddfdccbe8dcc938a72da157a7/idiom) mit Lizenzhinweis in `data/mapull-LICENSE.txt`, [THUOCL](https://github.com/thunlp/THUOCL) sowie Einzelbelege im Datensatz. Exakter Abgleich mit den Spielzeichen und Lesungen, bei abweichenden Lesungen gezielte Einzelrecherche. Der Anhang des 成語典 und THUOCL genügen jeweils allein nicht. Keine Übernahme fremder Artikel oder Frequenzen. Kriterien und Einzelfälle im iCloud-Prüfbericht LEX-02.

## Historischer Abgleich 1.1.0

4.022 Einträge erhalten +2, 百闻不如一见 weiterhin +3. Die 669 ungeklärten Fälle bleiben bei +1. Alle 4.626 Kandidaten wurden automatisiert abgeglichen, strittige Fälle zusätzlich gezielt geprüft. Kurzform und Spiel-Pinyin müssen exakt passen. Die Chengyu-Kategorie muss extern für die Kurz- oder Langform belegt sein. Bei chinese-xinhua als einziger Gegenquelle wurden die Silben ohne Ton verglichen. Keine Übernahme externer Glossare, Lernstufen oder Themen. Die Quellenprüfung beim Build verlangt ab 1.1.0 zusätzlich zu CC-CEDICT einen HTTPS-Link. Sie ersetzt keine redaktionelle Prüfung. Das Audit führt ungeklärte Fälle weiter unter pending. Einzelentscheidungen im iCloud-Bericht LEX-01.

## Quellen und Rechte

- Wiktionary-Mitwirkende, [Mandarin chengyu](https://en.wiktionary.org/wiki/Category:Mandarin_chengyu) und [漢語成語](https://zh.wiktionary.org/wiki/Category:漢語成語). Abgleich der Kategoriezugehörigkeit, Auswahl und Verknüpfung durch MandoMino unter CC BY-SA 4.0. Einzelnachweise im Lexikon.
- [PWXCOO chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua), Stichwortvergleich, MIT, siehe `data/chinese-xinhua-LICENSE.txt`. Ergänzende Einzelvergleiche bei 漢典, Baidu und dem Bildungsministerium. Keine Artikeltexte übernommen.

- [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), Beiträge der CC-CEDICT-Community im installierten Paket `cedict-json` 1.2.0. Vereinfachte und traditionelle Schreibweisen und nummeriertes Pinyin wurden ausgewählt und um redaktionelle Klassifikation und Themen ergänzt. Die abgeleiteten Lexikondaten und Prüflisten stehen unter [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Quellenhinweis im Datensatz und in den Spieleinstellungen.
- [Taiwanisches Bildungsministerium, 成語典](https://dict.idioms.moe.edu.tw/), darunter [一舉兩得](https://dict.idioms.moe.edu.tw/idiomView.jsp?ID=423&la=1&q=1&webMd=2) und [百聞不如一見](https://dict.idioms.moe.edu.tw/idiomView.jsp?ID=1389&la=0&webMd=2). Die [Downloadbedingungen](https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/dict_idiomsdict_download.html) nennen CC BY-ND 3.0 Taiwan. Nur punktuelle Gegenprüfung und Quellenverweise. Keine Übernahme oder Umarbeitung von Artikeln oder Datensätzen.
- [Cambridge Dictionary, 一举两得](https://dictionary.cambridge.org/dictionary/chinese-simplified-english/一举两得) als Lernwörterbuch zum Vergleich. Keine offene Übernahmelizenz zugrunde gelegt, keine Inhalte importiert.
- [Complete HSK Vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) nennt MIT und mehrere Ausgangsquellen. [wordfreq](https://github.com/rspeer/wordfreq) unterscheidet Code und Daten einschließlich CC BY-SA 4.0. Für beide wären Herkunft, Fassung und Eignung der konkreten Teilbestände vor einer Nutzung zu prüfen. Keine Übernahme, die HSK-Daten des Spiels bleiben unverändert.

## Wörter mit mehr als sechs Zeichen

Im installierten CC-CEDICT haben 1.779 Datensätze mehr als sechs Unicode-Codepunkte im vereinfachten Feld. Davon enthalten 1.660 mehr als sechs Han-Ideogramme. 1.220 Datensätze bestehen ausschließlich aus mehr als sechs Zeichen des bisherigen Spielalphabets. Das sind 1.219 unterschiedliche Schreibweisen und nach der bisherigen Silbenprüfung 1.218. Die Zahlen beschreiben das Rohmaterial, keine zugelassenen Ergänzungen.

**Seit LANG-12 sind bis zu acht Zeichen zulässig.** 醉翁之意不在酒 ist jetzt als Siebenzeichner spielbar. Für sieben und acht Zeichen gilt der bestehende Längenbonus von drei Punkten. Die bisherige Silbenprüfung bleibt erhalten. 不可思议, 九牛一毛 und 一成不变 sind in diesem Datenstand unspielbar. Ihre Pinyin-Felder enthalten ein separates Bindestrich-Token, wodurch die Zahl der Tokens von der Zeichenzahl abweicht. Die Prüfung dieser Beispiele ist keine vollständige Erhebung aller unspielbaren Chengyu.

Empfehlung für einen gesonderten Auftrag ist eine Positivliste etablierter Wendungen mit geprüfter Lesung, verständlicher Bedeutung und geeigneten Anschlüssen. Zuerst Silbentrenner separat prüfen. Für Wörter jenseits der Acht-Zeichen-Grenze vor Freigabe Darstellung, Eingabezeit und Spielbalance testen. Keine automatische Freigabe beliebiger Sätze, Institutionsnamen oder aller langen Einträge.

## Pflege und Auslieferung

1. Mit `node --import tsx scripts/audit-chengyu.ts` die Zählung erneuern. Ein zusätzlicher neuer Ausgabepfad erzeugt eine JSON-Prüfliste mit Quellenhinweis. Doppelte Schreibweisen werden zusammengeführt. Die Liste bleibt außerhalb des Spiels.
2. Aufnahme nach Prüfung von Bedeutung, Quelle, Rechten und exakter Lesung. Nur geprüfte Einträge als `verified` speichern. Versionsänderungen mit dem Versionscheck in `scripts/verified-words.ts` koordinieren.
3. `npm run lexicon` erzeugt `src/lib/chengyu-index.json`. Die Spielseite und der Worker verwenden denselben schlanken Index. Entwicklungsstart, Webbuild und Erzeugung des Serverwörterbuchs aktualisieren ihn. Bei fehlender oder unlesbarer Quelldatei fällt die Wertung auf Länge zurück. Doppelte Datensätze, fehlende Belege, falsche Lesung und unbekannte Version erhalten keine Chengyu-Freigabe. Vor Veröffentlichung Index und Anzahl mit dem geprüften Stand vergleichen.
4. Tests und Produktionsbuild getrennt prüfen. Erst nach Horsts Freigabe den Worker und danach die Webversion aus demselben Stand veröffentlichen. Keine Änderung der Wortzulassung. Bei laufenden Online-Partien die Umstellung abstimmen, da frühere Züge ihren gespeicherten Wert behalten.

## Prüfung 1.1.0

478 Tests, Web- und Worker-Typprüfung und Produktionsbuild bestanden. Alle 4.626 Kandidaten mit Web- und Serverdaten bei drei Zeitfaktoren und gesperrter Wiederholung geprüft.

## Historische Prüfung und Dateien 1.0.0

471 automatisierte Tests bestanden. TypeScript für Web und Worker sowie Produktionsbuild erfolgreich. ESLint ohne Fehler, zwei bestehende Warnungen zu `_private` und `activeMode`. Bestehender Build-Hinweis zu `metadataBase`. Separater Produktionsbuild ohne Lexikon erfolgreich, anschließend Index mit 66 Einträgen wiederhergestellt. Fehlerhafte Daten, Dubletten, alle 18 Tabellenwerte, Einzeichenregeln, ungültige und wiederholte Züge, sieben und acht Zeichen, Zeitgrenzen und Ergebnisse geprüft.

Browser mit vorgegebenem Startwort in einer Testkopie. Solo und Vokabelübersicht bestätigten 18 Punkte. Pass & Play, Computerantwort und kompakte Anzeige mit simulierter Tastatur geprüft. Zwei lokale WebSocket-Clients gegen den echten lokalen Wrangler-Worker erhielten übereinstimmende Wertungen für alle Bonusarten, auch bei doppelt gesendeten Zügen. Kein Test auf physischem iPad oder iPhone, kein Produktionstest.

Geänderte Dateien im Spielrepository einschließlich dieser Spezifikation

- `DESIGN-SYSTEM.md`
- `PINYIN-RULES.md`
- `package.json`
- `party/src/game.ts`
- `src/components/GameBoard.tsx`
- `src/components/MoveFeedback.tsx`
- `src/components/MultiplayerBoard.tsx`
- `src/components/NewChainNotice.tsx`
- `src/components/menu/HowToPlayDialog.tsx`
- `src/components/menu/SettingsDialog.tsx`
- `src/components/teahouse/teahouseNotification.module.css`
- `src/hooks/useGameState.ts`
- `src/hooks/useMultiplayerGame.ts`
- `src/lib/gameRules.ts`
- `src/lib/howToPlay.ts`
- `src/lib/results.ts`
- `tests/features.test.ts`
- `tests/game-table.test.ts`
- `tests/menu-help-settings.test.ts`
- `tests/new-scoring.test.ts`
- `tests/scoring.test.ts`
- `tests/single-words.test.ts`
- `tests/viewport.test.ts`
- `MANDOMINO_CHENGYU_LEXICON_SPEC.md`
- `data/chengyu-lexicon.json`
- `scripts/audit-chengyu.ts`
- `scripts/build-chengyu.ts`
- `scripts/verified-words.ts`
- `src/lib/chengyu-index.json`
- `src/lib/chengyu.ts`
- `tests/chengyu-lexicon.test.ts`
- `tests/word-bonus.test.ts`
