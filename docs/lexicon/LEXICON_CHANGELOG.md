# 1.0.0 · LANG-02 · 26.12.2026 · lokal getestet

Basis 606b203. Redaktion über CC-CEDICT, getrennte Lern- und Prüfdaten, gemeinsame Ablehnungsgründe für lokal und online, Start- und Computerfilter. Neu 我的, entfernt 喝茶 und 打球. Sieben weitere explizite Sperren ohne bisherigen Treffer. 14 vorhandene Freigaben abgesichert. 79 offene Prüfeinträge, zwei bestätigte Entscheidungen in der [Übersicht](EDITORIAL_REVIEW.md). Ein Lernbeispiel zu 墙上 ohne Änderung der Zulassung. Korrigierte Darstellung großgeschriebener Pinyin-Vokale. Keine Änderung an Phonetik, Boni oder Zeitregeln.

[Messwerte und Quellen](DICTIONARY_AUDIT.md) · [Architektur](LEXICON_ARCHITECTURE.md) · [Pflege](../../lexicon/README.md) · [Maßstab](VOCABULARY_ACCEPTANCE_POLICY.md) · [Meldungen](REJECTION_MESSAGES.md) · [Feedback-Entwurf](COMMUNITY_FEEDBACK_PLAN.md)

Abnahme lokal mit 663 Tests, TypeScript, Worker-Check, Lint (eine bekannte Warnung), Build. WebKit und Chromium mit fünf Größen, simulierte Tastaturhöhen im Solo-Test, zwei WebSocket-Clients am lokalen Worker. Keine physische Geräteprüfung, keine Veröffentlichung.

## 1.1.0 · LANG-11 · 26.12.2026

Erste kuratierte Ergänzung mit 36 modernen Alltagswörtern und 14 Netzslang-Begriffen. 瑜伽垫 fehlte bereits in der installierten CC-CEDICT-Quelle. 106.968 Einträge, davon 106.965 spielbar. Alle bisherigen Einträge und die Core-10K-Auswahl bleiben erhalten. Kategorien in My Vocabulary filtern die gekennzeichnete Sammlung. Keine automatische Anerkennung beliebiger Wortgruppen, keine erfundenen Ränge oder HSK-Stufen.

## 1.2.0 · LANG-12 · 26.12.2026

Bis acht Zeichen, weiterhin +3 ab fünf Zeichen. 971 längere CC-CEDICT-Einträge und 240 neue redaktionelle Wörter. 108.179 Einträge, 108.176 spielbar. [Acht Sammlungen und Quellen](COLLECTIONS.md). Bestehende Sperren, Spielverlauf und gespeicherte Lernstände bleiben erhalten.

Korrektur nach Entscheidung von Horst: 东西 zeigt jetzt dōngxi „thing; stuff“ statt dōngxī „east and west“ (lexicon/overrides.json). Ebenso 重点 zhòngdiǎn „main point; focus“, 告诉 gàosu „to tell; to inform“ und 生意 shēngyi „business“. 孙子, 大夫, 地道, 人家 und 柚木 bleiben auf seinen Wunsch unverändert. Die Lernbeispiele von 孙子 (Sūnzǐ, „Sun Tzu“) und 大夫 (dàfū, „senior official“) folgen nun ebenfalls dem Wörterbuch, 大夫 steht nicht mehr in der Sammlung Health. Die Lesarten sūnzi „grandson“ und dàifu „doctor“ bleiben unter alternateSenses in lexicon/core/review.json erhalten.
