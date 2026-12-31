# 1.0.0 · LANG-02 · 26.12.2026 · lokal getestet

Basis 606b203. Redaktion über CC-CEDICT, getrennte Lern- und Prüfdaten, gemeinsame Ablehnungsgründe für lokal und online, Start- und Computerfilter. Neu 我的, entfernt 喝茶 und 打球. Sieben weitere explizite Sperren ohne bisherigen Treffer. 14 vorhandene Freigaben abgesichert. 79 offene Prüfeinträge, zwei bestätigte Entscheidungen in der [Übersicht](EDITORIAL_REVIEW.md). Ein Lernbeispiel zu 墙上 ohne Änderung der Zulassung. Korrigierte Darstellung großgeschriebener Pinyin-Vokale. Keine Änderung an Phonetik, Boni oder Zeitregeln.

[Messwerte und Quellen](DICTIONARY_AUDIT.md) · [Architektur](LEXICON_ARCHITECTURE.md) · [Pflege](../../lexicon/README.md) · [Maßstab](VOCABULARY_ACCEPTANCE_POLICY.md) · [Meldungen](REJECTION_MESSAGES.md) · [Feedback-Entwurf](COMMUNITY_FEEDBACK_PLAN.md)

Abnahme lokal mit 663 Tests, TypeScript, Worker-Check, Lint (eine bekannte Warnung), Build. WebKit und Chromium mit fünf Größen, simulierte Tastaturhöhen im Solo-Test, zwei WebSocket-Clients am lokalen Worker. Keine physische Geräteprüfung, keine Veröffentlichung.

## 1.1.0 · LANG-11 · 26.12.2026

Erste kuratierte Ergänzung mit 36 modernen Alltagswörtern und 14 Netzslang-Begriffen. 瑜伽垫 fehlte bereits in der installierten CC-CEDICT-Quelle. 106.968 Einträge, davon 106.965 spielbar. Alle bisherigen Einträge und die Core-10K-Auswahl bleiben erhalten. Kategorien in My Vocabulary filtern die gekennzeichnete Sammlung. Keine automatische Anerkennung beliebiger Wortgruppen, keine erfundenen Ränge oder HSK-Stufen.

## 1.2.0 · LANG-12 · 26.12.2026

Bis acht Zeichen, weiterhin +3 ab fünf Zeichen. 971 längere CC-CEDICT-Einträge und 240 neue redaktionelle Wörter. 108.179 Einträge, 108.176 spielbar. [Acht Sammlungen und Quellen](COLLECTIONS.md). Bestehende Sperren, Spielverlauf und gespeicherte Lernstände bleiben erhalten.

Korrektur nach Entscheidung von Horst: 东西 zeigt jetzt dōngxi „thing; stuff“ statt dōngxī „east and west“ (lexicon/overrides.json). Ebenso 重点 zhòngdiǎn „main point; focus“, 告诉 gàosu „to tell; to inform“ und 生意 shēngyi „business“. 孙子, 大夫, 地道, 人家 und 柚木 bleiben auf seinen Wunsch unverändert. Die Lernbeispiele von 孙子 (Sūnzǐ, „Sun Tzu“) und 大夫 (dàfū, „senior official“) folgen nun ebenfalls dem Wörterbuch, 大夫 steht nicht mehr in der Sammlung Health. Die Lesarten sūnzi „grandson“ und dàifu „doctor“ bleiben unter alternateSenses in lexicon/core/review.json erhalten.

## 1.3.0 · LANG-14 · 30.12.2026

Horst Rieder hat sechs [Radar-Funde](../../lexicon/radar/2026-12-30/review.json) für menschliche Züge und My Vocabulary freigegeben. Die 27 übrigen Datensätze des ersten Laufs blieben unverändert. Die Felder `exists`, `dictionarySize`, `dictionary` und `fingerprint` beschreiben den ursprünglichen Fundzeitpunkt. `links` verweist auf die unveränderte Quellenliste desselben Laufs. `integration`, `qa` und `deployment` dokumentieren Einbau, Prüfung und Veröffentlichung.

- Intermediate (geschätzter Bereich 4–6) umfasst 夯爆了, 夯 und 奔县游. Advanced (geschätzter Bereich 7–9) umfasst 智能经济新形态, 谷子经济 und 韬定律. Die Gruppen sind unabhängige Lernschätzungen. Kein offizieller HSK-Eintrag, kein Chengyu-Bonus, keine automatische Auswahl als Startwort oder Computerzug.
- 夯 wird mit hāng auf der Einzeichenliste geführt. Die vorhandenen CC-CEDICT-Lesungen und Bedeutungen bleiben in den Quelldaten erhalten. 谷子 bleibt eigenständig bestehen. 夯爆了 und 智能经济新形态 sind exakte Ausnahmen. Das Limit bleibt bei acht Zeichen.
- 108.179 → 108.185 Wörter, 1.120 → 1.121 Einzelzeichen, 108.176 → 108.182 spielbare Einträge. Die drei bisherigen Sperren im Export bleiben bestehen. Der Katalog wächst um fünf auf 119.428 Schreibweisen, da 夯 bereits in der Quelle enthalten war. Die 10.000 Lernränge, bestehende Beispiele und alle bisherigen Spielwörter bleiben gleich.
- Für 奔县游 steht bèn für eine Reise mit einem Ziel. Siehe [汉典](https://zdic.net/hans/%E5%A5%94) und [Verwendung im Tourismus](https://sc.people.com.cn/n2/2026/1116/c345167-41751577.html). 韬定律 bezeichnet das vorgeschlagene [Tau Scaling Law](https://www.huawei.com/en/news/2026/9/hc-intelligent-world-2035). 了 und 子 bleiben hier tonlos, 律 erscheint als lǜ.
- Bestand und Neuaufbau lokal geprüft. Änderungen an Wörterbuch, Policy und Stufendaten betreffen Browser und Cloudflare Worker. Horst hat die Veröffentlichung beider Teile am 30.12.2026 freigegeben. In der Prüfakte nennt `deployment` die zugehörige Veröffentlichung LANG-14. `qa` hält den Prüfschritt vor der Veröffentlichung fest. Der Live-Nachweis steht im Projektbericht zu LANG-14. Keine automatische Aktualisierung eingerichtet.

## 1.4.0 · LANG-15 · 30.12.2026

Horst hat acht weitere [Radar-Funde](../../lexicon/radar/2026-12-30/review.json) für menschliche Spielzüge und Lernkarten freigegeben. 短剧, 手搓, 微短剧, 吃谷, 漫剧 und 一人公司 sind als Intermediate eingestuft, 反内卷 und 词元 als Advanced. Es sind Schätzungen ohne einzelne HSK-Stufe. Alle acht bleiben von automatischen Starts, Computerzügen, Übungsvorschlägen und dem Chengyu-Bonus ausgeschlossen.

- Die [Kurzdramen](https://nlp.ccnu.edu.cn/news/157) umfassen auch das [Comicformat 漫剧](https://www.nrta.gov.cn/art/2026/3/26/art_3731_72968.html). 一人公司 steht mit dem Grundton yī im Spiel und mit dem gesprochenen yì vor rén im Beispiel. [Wortbelege](https://nlp.ccnu.edu.cn/news/154)
- 谷子 behält „Hirse“ und erhält den Fanjargon „Fanartikel“. 吃谷 heißt in diesem Kontext „Fanartikel kaufen“. [Belege für beide Ausdrücke](https://finance.people.com.cn/n1/2024/1213/c1004-40381688.html)
- 烧心 enthält „Sodbrennen haben“, „sich sorgen“ und die umgangssprachliche Bedeutung, sich übervorteilt zu fühlen. [汉典](https://www.zdic.net/hans/%E7%83%A7%E5%BF%83) · [Netzgebrauch](https://www.thepaper.cn/newsDetail_forward_34667476)
- 结果 verwendet jetzt jiéguǒ „Ergebnis“ für Eingabe, Spiel und Karte. In der Vokabelansicht stehen die zwei CC-CEDICT-Lesungen mit eigenen Beispielen. jiēguǒ „Früchte tragen“ ist weiterhin als alternative Lesung erfasst. Alte, unveränderte Standardkarten zeigen die korrigierten Einträge beim Lesen. Der gespeicherte Lernverlauf und individuelle Texte bleiben erhalten.
- 108.193 Wörterbucheinträge, davon 108.190 spielbar. Die drei bisherigen Sperren, 1.121 Einzelzeichen, 4.172 verifizierte Chengyu und sämtliche bisherigen Einstufungen bleiben erhalten. 119.436 Schreibweisen mit Lernstufe und 10.593 Lerneinträge. 17 offene Radar-Datensätze einschließlich des schon vorhandenen Kontrolltreffers 智能体 bleiben unverändert.

## 1.5.0 · LANG-16 · 31.12.2026

Horst hat 经济实力 (經濟實力, jīngjì shílì, „economic strength“, Wirtschaftskraft) als festen Ausdruck für die Stufe Advanced freigegeben. Die Einstufung ist redaktionell und hat keine HSK-Nummer. In My Vocabulary erscheint ein Beispiel unter Work & business. Wie bei den neuen Einträgen von LANG-15 können Spieler den Ausdruck selbst spielen und lernen. Die automatische Auswahl für Startwörter, Computerzüge und Übungsvorschläge bleibt aus.

Bei 已经 → 经济实力 → 力量 bringt der mittlere Zug 4 Anschlusspunkte, 1 Punkt für die Länge und 2 für Advanced. Je nach Zeitbonus ergibt das 7 bis 9 Punkte. Die bisherigen Einträge 经济 und 实力 bleiben eigenständig. Das Wörterbuch umfasst 108.194 Einträge, davon 108.191 spielbar.
