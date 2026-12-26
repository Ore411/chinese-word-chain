# Rückmeldungen im laufenden Zug

|Interner Grund|Text im Spiel|
|---|---|
|multiple-words|Please enter a single word.|
|not-found|Word not found in our dictionary.|
|no-connection|This word doesn’t match the previous tile.|
|already-used|This word has already been played.|
|too-long|Maximum word length is 6 characters.|
|invalid-characters|Please enter Chinese characters only.|
|single-not-allowed|This character cannot be played alone.|
|copied-character|Don’t repeat the last character alone.|
|blocked|Word not allowed: no possible follow-up|

lookupSubmission prüft Han-Schrift, maximal sechs Zeichen, ausdrückliche MULTIPLE_WORDS-Entscheidung, Einzeichenliste und Fundstelle. evaluateMove prüft die bisherigen Sperren, verbrauchte Wörter und Verbindung. Beispiel 林 ist kein zugelassenes Einzelwort. Nach 我的 ist das sonst erlaubte 的 als bloße Wiederholung gesperrt. 墙上 ist unbekannt, keine vermutete Worttrennung.

MOVE_ERROR_TEXT dient beiden Wegen. Der Worker übermittelt weiterhin lastMoveError als Text. MoveFeedback kennt ältere Nachrichten. Das vorhandene Teahouse-Feedback hat Platz oberhalb des Timers. Eingabe bleibt erreichbar, ohne Timer-Neustart, Modal, Erklärung oder geänderte Strafe. Die kuratierten Komponenten bleiben für spätere Auswertung reserviert.
