import { GrammarConcept } from "../types";

type ChapterDetails = Pick<
  GrammarConcept,
  | "chapterNumber"
  | "chapterOverview"
  | "sections"
  | "tables"
  | "triggerWords"
  | "commonMistakes"
  | "builtInChecks"
> & {
  extraExamples?: GrammarConcept["examples"];
};

export const GRAMMAR_CHAPTERS: Record<string, ChapterDetails> = {
  nominative: {
    chapterNumber: 1,
    chapterOverview:
      "The nominative case (der Nominativ) is the foundation of every German sentence. It answers the question Wer oder was? (Who or what?) and identifies the subject — the person, animal, or thing performing the action or simply existing. Every noun you look up in a dictionary appears in its nominative singular form together with its gender article (der, die, or das).",
    sections: [
      {
        heading: "1. When to use the nominative",
        body: "Use the nominative in two essential situations: for the subject of any verb, and for nouns placed on both sides of linking verbs that rename or describe the subject.",
        points: [
          "Subject of the sentence: Der Zug fährt pünktlich ab. (Who departs? → Der Zug.)",
          "After sein (to be): Meine Mutter ist Ärztin. / Das ist ein guter Plan.",
          "After werden (to become): Er wird ein toller Ingenieur.",
          "After bleiben (to stay): Das bleibt mein Lieblingsort.",
        ],
      },
      {
        heading: "2. Why gender comes first",
        body: "German has three grammatical genders: masculine (der), feminine (die), and neuter (das), plus one shared plural article (die). Because accusative, dative, and genitive all modify these base forms, learning every noun with its nominative article (e.g., der Tisch, not just Tisch) is the single highest-leverage habit in German.",
      },
    ],
    tables: [
      {
        title: "Nominative Articles & Possessives",
        headers: ["Gender", "Definite", "Indefinite", "Negative", "Possessive (my)"],
        rows: [
          ["Masculine", "der", "ein", "kein", "mein"],
          ["Feminine", "die", "eine", "keine", "meine"],
          ["Neuter", "das", "ein", "kein", "mein"],
          ["Plural", "die", "–", "keine", "meine"],
        ],
      },
    ],
    triggerWords: ["sein (ist, war)", "werden (wird)", "bleiben (bleibt)", "heißen"],
    commonMistakes: [
      { wrong: "Das ist einen guten Kaffee.", right: "Das ist ein guter Kaffee.", why: "sein always takes nominative on both sides, never accusative." },
      { wrong: "Die Kaffee schmeckt gut.", right: "Der Kaffee schmeckt gut.", why: "Kaffee is masculine (der). Check gender early." },
    ],
    extraExamples: [
      { sentence: "Ein kleiner Park liegt direkt neben dem Haus.", translation: "A small park lies right next to the house.", explanation: "Ein kleiner Park is the nominative subject performing liegt." },
      { sentence: "Die Studenten bleiben noch eine Stunde.", translation: "The students are staying another hour.", explanation: "Die Studenten is plural nominative subject." },
    ],
    builtInChecks: [
      { id: "nom-1", prompt: "Das ist ___ neues Fahrrad. (das Fahrrad)", options: ["ein", "einen", "einem"], correctAnswer: "ein", explanation: "After sein, neuter nouns take nominative ein." },
      { id: "nom-2", prompt: "___ Lehrerin erklärt die Aufgabe klar. (die Lehrerin)", options: ["Die", "Der", "Den"], correctAnswer: "Die", explanation: "Feminine subject uses nominative Die." },
    ],
  },

  accusative: {
    chapterNumber: 2,
    chapterOverview:
      "The accusative case (der Akkusativ) marks the direct object — the person or thing directly affected by the verb's action. It answers Wen oder was? (Whom or what?). Good news for beginners: ONLY masculine singular changes compared to nominative (der → den, ein → einen, kein → keinen). Feminine, neuter, and plural stay completely identical!",
    sections: [
      {
        heading: "1. The golden rule: Only masculine changes",
        body: "Whenever you learn a verb that acts on something — haben, kaufen, trinken, essen, sehen, nehmen, brauchen, suchen, finden — check if the direct object is masculine. If it is, add -n/-en to its article and possessive.",
        points: [
          "der Kaffee → Ich trinke den Kaffee.",
          "ein Freund → Ich besuche einen Freund.",
          "mein Schlüssel → Ich suche meinen Schlüssel.",
          "die Milch / das Brot / die Äpfel stay unchanged in accusative!",
        ],
      },
      {
        heading: "2. Always-accusative prepositions",
        body: "Five everyday prepositions ALWAYS force the noun after them into the accusative case, regardless of verb meaning. Memorize them as the handy acronym DOGFU (durch, ohne, gegen, für, um).",
      },
    ],
    tables: [
      {
        title: "Accusative vs. Nominative Side-by-Side",
        headers: ["Gender", "Nominative", "Accusative", "Change?"],
        rows: [
          ["Masculine", "der / ein / mein", "den / einen / meinen", "YES (-en)"],
          ["Feminine", "die / eine / meine", "die / eine / meine", "No"],
          ["Neuter", "das / ein / mein", "das / ein / mein", "No"],
          ["Plural", "die / keine / meine", "die / keine / meine", "No"],
        ],
      },
    ],
    triggerWords: ["für", "ohne", "durch", "gegen", "um", "haben", "es gibt", "brauchen", "kaufen", "nehmen"],
    commonMistakes: [
      { wrong: "Ich habe ein Hund.", right: "Ich habe einen Hund.", why: "Hund is masculine and direct object of haben → einen." },
      { wrong: "Das Geschenk ist für mein Vater.", right: "Das Geschenk ist für meinen Vater.", why: "für always triggers accusative → meinen Vater." },
      { wrong: "Es gibt ein kleiner Park.", right: "Es gibt einen kleinen Park.", why: "es gibt ALWAYS takes the accusative case." },
    ],
    extraExamples: [
      { sentence: "Wir laufen morgens durch den ruhigen Park.", translation: "We walk through the quiet park in the morning.", explanation: "durch always requires accusative → den ruhigen Park." },
      { sentence: "Ich hätte gern einen Tee ohne Zucker.", translation: "I would like a tea without sugar.", explanation: "Tee is masculine object (einen); ohne takes accusative." },
    ],
    builtInChecks: [
      { id: "akk-1", prompt: "Ich kaufe heute ___ Mantel. (der Mantel)", options: ["einen", "ein", "einem"], correctAnswer: "einen", explanation: "Mantel is masculine direct object → einen." },
      { id: "akk-2", prompt: "Das Ticket ist für ___ Bruder. (mein Bruder)", options: ["meinen", "mein", "meinem"], correctAnswer: "meinen", explanation: "für always triggers accusative masculine → meinen." },
    ],
  },

  dative: {
    chapterNumber: 3,
    chapterOverview:
      "The dative case (der Dativ) identifies the indirect object — typically the recipient or beneficiary of an action (Wem? — To whom?) — as well as static locations (Wo? — Where?). It also follows a core group of high-frequency prepositions (mit, nach, bei, seit, von, zu, aus, gegenüber) and special dative verbs like helfen, danken, gefallen, schmecken, and passen.",
    sections: [
      {
        heading: "1. Indirect object (recipient) + direct object",
        body: "When a sentence has both a recipient and a thing being transferred (like giving, showing, writing, or explaining), the person is usually dative and the thing is accusative: Ich schreibe meinem Freund (Dat) eine Nachricht (Akk).",
      },
      {
        heading: "2. Always-dative prepositions",
        body: "Learn this high-frequency cluster — aus, bei, mit, nach, seit, von, zu (and gegenüber). Whenever you see one, the following noun phrase shifts into dative immediately.",
        points: [
          "mit dem Zug (masculine: der → dem)",
          "bei der Bäckerei (feminine: die → der)",
          "zu dem / zum Bahnhof (contracted zum, zur, beim, vom)",
          "mit meinen Eltern (plural adds -n to the noun when possible!)",
        ],
      },
      {
        heading: "3. Verbs that demand dative directly",
        body: "Some common German verbs take a dative object even when English uses a plain direct object: helfen (help), danken (thank), gefallen (please/like), schmecken (taste good to), gehören (belong to), passen (suit/fit).",
      },
    ],
    tables: [
      {
        title: "Dative Articles & Possessives",
        headers: ["Gender", "Definite", "Indefinite", "Possessive (my)", "Noun Ending"],
        rows: [
          ["Masculine", "dem", "einem", "meinem", "–"],
          ["Feminine", "der", "einer", "meiner", "–"],
          ["Neuter", "dem", "einem", "meinem", "–"],
          ["Plural", "den", "– (keinen)", "meinen", "+ n (if not -n/-s)"],
        ],
      },
    ],
    triggerWords: ["mit", "nach", "bei", "seit", "von", "zu", "aus", "gegenüber", "helfen", "danken", "passen", "gefallen"],
    commonMistakes: [
      { wrong: "Ich fahre mit den Bus.", right: "Ich fahre mit dem Bus.", why: "mit always requires dative masculine (dem), not accusative (den)." },
      { wrong: "Können Sie mich helfen?", right: "Können Sie mir helfen?", why: "helfen is a dative verb → mir / Ihnen, never mich." },
    ],
    extraExamples: [
      { sentence: "Der Termin passt mir am Freitag sehr gut.", translation: "Friday's appointment suits me very well.", explanation: "passen takes dative pronoun mir." },
      { sentence: "Ich spreche mit den neuen Kollegen.", translation: "I am speaking with the new colleagues.", explanation: "Plural dative adds -n to Kollegen after den." },
    ],
    builtInChecks: [
      { id: "dat-1", prompt: "Ich fahre jeden Tag mit ___ Fahrrad zur Uni. (das Fahrrad)", options: ["dem", "das", "den"], correctAnswer: "dem", explanation: "mit always triggers dative → dem Fahrrad." },
      { id: "dat-2", prompt: "Kannst du ___ bitte kurz helfen?", options: ["mir", "mich", "ich"], correctAnswer: "mir", explanation: "helfen always takes a dative object → mir." },
    ],
  },

  genitive: {
    chapterNumber: 4,
    chapterOverview:
      "The genitive case (der Genitiv) expresses possession, authorship, or formal relationship ('of the...'). While casual spoken German often substitutes von + dative, genitive remains essential in B1/B2 journalism, university papers, and formal prepositions like wegen, trotz, während, and innerhalb.",
    sections: [
      {
        heading: "1. Forming the genitive",
        body: "Masculine and neuter nouns add -s (or -es for one-syllable nouns) on top of changing their article to des. Feminine and plural nouns change their article to der with no noun ending.",
        points: [
          "das Ende des Semesters (neuter adds -s)",
          "die Farbe des Hauses (short neuter adds -es)",
          "die Ergebnisse der Studie (feminine stays Studie)",
          "trotz des Regens / wegen der Verspätung",
        ],
      },
      {
        heading: "2. High-value B1/B2 genitive prepositions",
        body: "Four prepositions instantly elevate your German: wegen (because of), trotz (despite), während (during), and innerhalb (within). Practice using them directly in university emails and summaries.",
      },
    ],
    tables: [
      {
        title: "Genitive Articles & Noun Endings",
        headers: ["Gender", "Definite", "Indefinite", "Noun Suffix"],
        rows: [
          ["Masculine", "des", "eines", "+ s / + es"],
          ["Feminine", "der", "einer", "–"],
          ["Neuter", "des", "eines", "+ s / + es"],
          ["Plural", "der", "– (keiner)", "–"],
        ],
      },
    ],
    triggerWords: ["wegen", "trotz", "während", "innerhalb", "außerhalb", "statt / anstatt"],
    commonMistakes: [
      { wrong: "Die Ergebnisse des Experiment sind gut.", right: "Die Ergebnisse des Experiments sind gut.", why: "Neuter/masculine nouns take -s in genitive singular." },
    ],
    extraExamples: [
      { sentence: "Trotz des schlechten Wetters gehen wir spazieren.", translation: "Despite the bad weather we go for a walk.", explanation: "trotz triggers genitive → des schlechten Wetters." },
    ],
    builtInChecks: [
      { id: "gen-1", prompt: "Wegen ___ Staus komme ich zehn Minuten später. (der Stau)", options: ["des", "dem", "den"], correctAnswer: "des", explanation: "wegen takes genitive masculine → des Staus." },
      { id: "gen-2", prompt: "Während ___ Prüfung darf man kein Handy benutzen. (die Prüfung)", options: ["der", "die", "den"], correctAnswer: "der", explanation: "Feminine genitive article is der." },
    ],
  },

  articles: {
    chapterNumber: 5,
    chapterOverview:
      "Every German noun carries one of three grammatical genders: masculine (der), feminine (die), or neuter (das). While biological gender matches people (der Vater, die Mutter), most objects follow sound or suffix patterns — NOT physical qualities. Learning reliable suffix rules lets you guess 70–80% of noun genders accurately on sight.",
    sections: [
      {
        heading: "1. Reliable suffix shortcuts",
        body: "Whenever you encounter a compound noun, ONLY the final word determines the article: die Haustür (die Tür), das Wohnzimmer (das Zimmer), der Hauptbahnhof (der Bahnhof).",
        points: [
          "Always der: -ling, -ismus, -ig, -or, plus days, months, seasons, weather, and most alcoholic drinks (except das Bier).",
          "Always die: -ung, -heit, -keit, -schaft, -tion, -tät, -ik, -ei (die Wohnung, die Freiheit, die Universität, die Bäckerei).",
          "Always das: -chen, -lein, -ment, -um, -ma, plus nominalized verbs (das Essen, das Lesen, das Studium).",
        ],
      },
      {
        heading: "2. Definite vs. indefinite vs. kein",
        body: "Use der/die/das for specific known things, ein/eine for unspecific singular things, and kein/keine to negate nouns (never 'nicht ein').",
      },
    ],
    tables: [
      {
        title: "High-Confidence Noun Gender Endings",
        headers: ["Article", "Key Endings", "Examples"],
        rows: [
          ["der (masculine)", "-er (people/tools), -ling, -ismus, -or", "der Lehrer, der Motor, der Frühling"],
          ["die (feminine)", "-ung, -heit, -keit, -schaft, -ei, -tät", "die Zeitung, die Bäckerei, die Universität"],
          ["das (neuter)", "-chen, -lein, -ment, -um, verb nouns", "das Brötchen, das Zentrum, das Lernen"],
        ],
      },
    ],
    commonMistakes: [
      { wrong: "Ich habe nicht ein Auto.", right: "Ich habe kein Auto.", why: "Negate indefinite nouns with kein/keine/keinen, never nicht ein." },
      { wrong: "Der Universität ist groß.", right: "Die Universität ist groß.", why: "Nouns ending in -tät are always feminine (die)." },
    ],
    extraExamples: [
      { sentence: "Die Anmeldung dauert nur fünf Minuten.", translation: "Registration takes only five minutes.", explanation: "Ends in -ung → always die." },
      { sentence: "Das Brötchen ist noch warm.", translation: "The bread roll is still warm.", explanation: "Diminutive -chen → always das." },
    ],
    builtInChecks: [
      { id: "art-1", prompt: "___ Wohnung hat einen Balkon. (-ung ending)", options: ["Die", "Der", "Das"], correctAnswer: "Die", explanation: "All nouns ending in -ung are feminine (die)." },
      { id: "art-2", prompt: "Ich trinke heute ___ Kaffee. (negating a noun)", options: ["keinen", "nicht ein", "kein"], correctAnswer: "keinen", explanation: "Use keinen to negate masculine accusative Kaffee." },
    ],
  },

  "personal-pronouns": {
    chapterNumber: 6,
    chapterOverview:
      "German personal pronouns replace nouns and shift shape depending on whether they act as the subject (Nominativ), direct object (Akkusativ), or indirect object (Dativ). German also distinguishes informal du/ihr (friends, family, children, fellow students) from formal Sie (strangers, staff, landlords, professors).",
    sections: [
      {
        heading: "1. du vs. Sie in real life in Germany",
        body: "Always start with capitalized Sie (with third-person plural verb endings: Sie gehen, Sie sind) when speaking to professors, university staff, doctors, clerks, or older strangers. Wait for the other person to offer du ('Wir können uns gern duzen').",
      },
      {
        heading: "2. Matching pronouns to noun gender, not English 'it'",
        body: "In German, even objects carry masculine/feminine/neuter pronouns: Der Tisch ist neu. Er (he = it) ist aus Holz. Die Tasche ist schön. Sie ist groß.",
      },
    ],
    tables: [
      {
        title: "Full Personal Pronoun Matrix",
        headers: ["Nominativ", "Akkusativ", "Dativ", "English"],
        rows: [
          ["ich", "mich", "mir", "I / me"],
          ["du", "dich", "dir", "you (informal)"],
          ["er / es / sie", "ihn / es / sie", "ihm / ihm / ihr", "he / it / she"],
          ["wir", "uns", "uns", "we / us"],
          ["ihr", "euch", "euch", "you all"],
          ["sie / Sie", "sie / Sie", "ihnen / Ihnen", "they / you (formal)"],
        ],
      },
    ],
    commonMistakes: [
      { wrong: "Wie geht es dich?", right: "Wie geht es dir?", why: "Wie geht es ...? always requires dative (dir / Ihnen)." },
      { wrong: "Wo ist mein Schlüssel? Ich finde es nicht.", right: "Wo ist mein Schlüssel? Ich finde ihn nicht.", why: "Schlüssel is masculine (der), so the accusative pronoun is ihn." },
    ],
    extraExamples: [
      { sentence: "Können Sie mir bitte den Weg erklären?", translation: "Could you please explain the way to me?", explanation: "Formal Sie (subject) + mir (dative recipient)." },
    ],
    builtInChecks: [
      { id: "pp-1", prompt: "Wie geht es ___? (formal)", options: ["Ihnen", "Sie", "Ihr"], correctAnswer: "Ihnen", explanation: "geht es always requires dative → Ihnen." },
      { id: "pp-2", prompt: "Der Film ist gut. Ich sehe ___ gern.", options: ["ihn", "es", "ihm"], correctAnswer: "ihn", explanation: "Film is masculine direct object → ihn." },
    ],
  },

  "possessive-pronouns": {
    chapterNumber: 7,
    chapterOverview:
      "Possessive articles (mein, dein, sein, ihr, unser, euer, ihr, Ihr) tell who owns a noun — and take the exact same endings as ein/eine/kein based on the possessed noun's gender and case, NOT the owner's gender.",
    sections: [
      {
        heading: "1. Two-step decision process",
        body: "Step 1: pick the owner stem (ich → mein, wir → unser, Sie → Ihr). Step 2: add the case/gender ending of the noun being possessed (e.g., eine Wohnung is feminine → meine Wohnung; einen Bruder is masculine accusative → meinen Bruder).",
      },
    ],
    tables: [
      {
        title: "Possessive Stems & Endings",
        headers: ["Owner", "Stem", "Nom Masc/Neut", "Nom/Akk Fem/Pl", "Akk Masc", "Dat Masc/Neut"],
        rows: [
          ["ich", "mein-", "mein", "meine", "meinen", "meinem"],
          ["du", "dein-", "dein", "deine", "deinen", "deinem"],
          ["er / es", "sein-", "sein", "seine", "seinen", "seinem"],
          ["sie (she/they)", "ihr-", "ihr", "ihre", "ihren", "ihrem"],
          ["wir", "unser-", "unser", "unsere", "unseren", "unserem"],
          ["Sie (formal)", "Ihr-", "Ihr", "Ihre", "Ihren", "Ihrem"],
        ],
      },
    ],
    commonMistakes: [
      { wrong: "Ich besuche mein Schwester.", right: "Ich besuche meine Schwester.", why: "Schwester is feminine → meine." },
    ],
    builtInChecks: [
      { id: "pos-1", prompt: "Ich bringe ___ Pass mit. (der Pass, formal)", options: ["Ihren", "Ihr", "Ihrem"], correctAnswer: "Ihren", explanation: "Formal stem Ihr- + masculine accusative -en." },
    ],
  },

  "verb-conjugation": {
    chapterNumber: 8,
    chapterOverview:
      "German verbs adjust their ending to match the subject (E-S-T-EN-T-EN). Nearly all verbs follow this clean pattern, while about 50 high-frequency 'strong' verbs also change their stem vowel inside the du and er/sie/es forms (e.g., fahren → du fährst, sprechen → du sprichst, lesen → du liest).",
    sections: [
      {
        heading: "1. Regular conjugation in 10 seconds",
        body: "Drop -en from the infinitive (lernen → lern-) and attach the subject ending. Notice wir, sie (they), and Sie (formal) almost always match the infinitive!",
      },
      {
        heading: "2. Core vowel-changing verbs",
        body: "Memorize the er/sie/es form together with every common strong verb: fahren → fährt, schlafen → schläft, laufen → läuft, sprechen → spricht, nehmen → nimmt, geben → gibt, essen → isst, lesen → liest, sehen → sieht.",
      },
    ],
    tables: [
      {
        title: "Regular vs. Irregular & Core Auxiliaries",
        headers: ["Subject", "Ending", "lernen", "sein", "haben", "fahren"],
        rows: [
          ["ich", "-e", "lerne", "bin", "habe", "fahre"],
          ["du", "-st", "lernst", "bist", "hast", "fährst"],
          ["er / sie / es", "-t", "lernt", "ist", "hat", "fährt"],
          ["wir", "-en", "lernen", "sind", "haben", "fahren"],
          ["ihr", "-t", "lernt", "seid", "habt", "fahrt"],
          ["sie / Sie", "-en", "lernen", "sind", "haben", "fahren"],
        ],
      },
    ],
    commonMistakes: [
      { wrong: "Er fahrt nach Berlin.", right: "Er fährt nach Berlin.", why: "fahren takes an umlaut (ä) in du and er/sie/es." },
      { wrong: "Sie sprecht gut Deutsch.", right: "Sie spricht gut Deutsch.", why: "sprechen (she) shifts e → i (spricht). Capital Sie = spricht? No, Sie sprechen!" },
    ],
    builtInChecks: [
      { id: "vc-1", prompt: "Mein Bruder ___ jeden Tag ein Buch. (lesen)", options: ["liest", "lest", "lese"], correctAnswer: "liest", explanation: "lesen shifts e → ie in third-person singular." },
      { id: "vc-2", prompt: "___ du morgen nach Heidelberg? (fahren)", options: ["Fährst", "Fahrst", "Fahrt"], correctAnswer: "Fährst", explanation: "fahren shifts a → ä with du." },
    ],
  },

  "modal-verbs": {
    chapterNumber: 9,
    chapterOverview:
      "Modal verbs (können, müssen, wollen, dürfen, sollen, möchten) express ability, obligation, desire, permission, or advice. They create the classic German 'sentence bracket' (Satzklammer): the conjugated modal sits in position 2, while the main verb sits untouched as an infinitive at the very end.",
    sections: [
      {
        heading: "1. The Sentence Bracket Pattern",
        body: "Subject + Modal (position 2) + ...everything else (time, objects, place)... + Infinitive (very end). Example: Ich muss heute um acht Uhr in der Bibliothek lernen.",
      },
      {
        heading: "2. Singular symmetry",
        body: "Notice ich and er/sie/es share the exact same form for every modal verb (no -e or -t ending): ich kann / er kann, ich muss / er muss, ich will / er will!",
      },
    ],
    tables: [
      {
        title: "All 6 Essential Modal Verbs",
        headers: ["Infinitive", "Meaning", "ich / er / sie / es", "wir / sie / Sie"],
        rows: [
          ["können", "can / able to", "kann", "können"],
          ["müssen", "must / have to", "muss", "müssen"],
          ["wollen", "want to", "will", "wollen"],
          ["möchten", "would like (polite)", "möchte", "möchten"],
          ["dürfen", "may / allowed to", "darf", "dürfen"],
          ["sollen", "should / supposed to", "soll", "sollen"],
        ],
      },
    ],
    commonMistakes: [
      { wrong: "Ich muss lerne heute.", right: "Ich muss heute lernen.", why: "Main verb goes to the very end as an unconjugated infinitive." },
      { wrong: "Er kanns schwimmen.", right: "Er kann schwimmen.", why: "er/sie/es modal forms never take -t or -s." },
    ],
    builtInChecks: [
      { id: "mv-1", prompt: "Wir ___ heute nicht lange bleiben. (müssen)", options: ["müssen", "muss", "müsst"], correctAnswer: "müssen", explanation: "wir always takes the infinitive ending -en." },
      { id: "mv-2", prompt: "Darf ich hier ein Foto ___?", options: ["machen", "mache", "gemacht"], correctAnswer: "machen", explanation: "Infinitive goes to the end after a modal verb." },
    ],
  },

  "separable-verbs": {
    chapterNumber: 10,
    chapterOverview:
      "Many everyday German verbs carry a stressed prefix (an-, auf-, aus-, ein-, mit-, ab-, um-, zurück-, vor-). In simple main clauses, that prefix breaks off and jumps to the very end of the sentence, framing everything between the action verb and its direction.",
    sections: [
      {
        heading: "1. Main clause vs. modal / Perfekt",
        body: "Main clause: Der Zug fährt um neun Uhr ab. With a modal verb, the verb stays glued together at the end: Der Zug muss pünktlich abfahren. In Perfekt past tense, -ge- slips right between prefix and stem: Der Zug ist abgefahren.",
      },
      {
        heading: "2. Inseparable prefixes (never split!)",
        body: "Prefixes be-, emp-, ent-, er-, ge-, miss-, ver-, zer- are unstressed and NEVER split — and they take no ge- in Perfekt (e.g., verstehen → verstanden, besuchen → besucht, erklären → erklärt).",
      },
    ],
    tables: [
      {
        title: "Common Separable Verbs in Daily German",
        headers: ["Infinitive", "Meaning", "Present Sentence", "Perfekt Participle"],
        rows: [
          ["aufstehen", "to get up", "Ich stehe um 7 Uhr auf.", "ist aufgestanden"],
          ["einkaufen", "to shop", "Wir kaufen Obst ein.", "hat eingekauft"],
          ["umsteigen", "to transfer", "Sie steigen in Mannheim um.", "ist umgestiegen"],
          ["anmelden", "to register", "Er meldet sich heute an.", "hat angemeldet"],
          ["abfahren", "to depart", "Der Zug fährt von Gleis 7 ab.", "ist abgefahren"],
          ["mitbringen", "to bring along", "Bringst du Wasser mit?", "hat mitgebracht"],
        ],
      },
    ],
    triggerWords: ["ab-", "an-", "auf-", "aus-", "ein-", "mit-", "um-", "vor-", "zurück-"],
    commonMistakes: [
      { wrong: "Ich aufstehe um sieben Uhr.", right: "Ich stehe um sieben Uhr auf.", why: "Detach the prefix and move it to the end of the main clause." },
    ],
    builtInChecks: [
      { id: "sv-1", prompt: "Der Zug kommt in zehn Minuten ___.", options: ["an", "ab", "mit"], correctAnswer: "an", explanation: "ankommen means 'to arrive' → kommt ... an." },
      { id: "sv-2", prompt: "Wir müssen in Mannheim ___.", options: ["umsteigen", "steigen um", "umgestiegen"], correctAnswer: "umsteigen", explanation: "After a modal verb (müssen), the separable verb stays joined at the end." },
    ],
  },

  "word-order": {
    chapterNumber: 11,
    chapterOverview:
      "German word order is famously disciplined: in any declarative statement, the conjugated verb ALWAYS occupies Position 2 (not necessarily the second word, but the second grammatical element!). Everything else rearranges smoothly for emphasis, following TeKaMoLo (Time → Cause → Manner → Place).",
    sections: [
      {
        heading: "1. The V2 Rule (Inversion)",
        body: "When you place a time expression or place at the beginning for emphasis, the subject simply steps right behind the verb: Ich gehe heute in die Uni. → Heute gehe ich in die Uni.",
      },
      {
        heading: "2. TeKaMoLo for natural phrasing",
        body: "When multiple details sit in the middle field, stack them in order: Temporal (when) → Kausal (why) → Modal (how) → Lokal (where). Example: Ich fahre morgen (T) wegen des Kurses (K) mit dem Bus (M) in die Stadt (L).",
      },
    ],
    tables: [
      {
        title: "Position-2 Blueprint",
        headers: ["Position 1", "Position 2 (VERB)", "Middle (Subj · Time · Manner · Place)", "End (Verb 2 / Prefix)"],
        rows: [
          ["Ich", "fahre", "morgen mit dem Zug", "nach Heidelberg."],
          ["Morgen", "fahre", "ich mit dem Zug", "nach Heidelberg."],
          ["Heute", "muss", "ich im Büro lange", "arbeiten."],
          ["Der Zug", "fährt", "um 9:15 Uhr von Gleis 4", "ab."],
        ],
      },
    ],
    commonMistakes: [
      { wrong: "Morgens ich trinke Kaffee.", right: "Morgens trinke ich Kaffee.", why: "Morgens takes Position 1, so the conjugated verb trinke must stay in Position 2." },
    ],
    builtInChecks: [
      { id: "wo-1", prompt: "Choose the natural word order:", options: ["Heute gehe ich zur Bibliothek.", "Heute ich gehe zur Bibliothek.", "Gehe heute ich zur Bibliothek."], correctAnswer: "Heute gehe ich zur Bibliothek.", explanation: "Verb stays strictly in Position 2." },
    ],
  },

  "subordinate-clauses": {
    chapterNumber: 12,
    chapterOverview:
      "Subordinate clauses (Nebensätze) add reason, contrast, time, or reported thought — and flip German word order so the conjugated verb goes to the VERY END of the clause, separated by a comma from the main clause.",
    sections: [
      {
        heading: "1. Verb kicks to the end",
        body: "Main clause: Ich lerne Deutsch. With weil: ... , weil ich in Deutschland studieren möchte. Notice the verb cluster ends with the conjugated verb.",
      },
      {
        heading: "2. Starting with the subordinate clause",
        body: "If the subordinate clause comes FIRST, the entire clause counts as Position 1 — so the main clause starts immediately with its verb! Example: Weil ich studiere, wohne ich in München. (Verb meets verb across the comma!)",
      },
    ],
    tables: [
      {
        title: "Top Subordinate Conjunctions",
        headers: ["Conjunction", "Meaning", "Example"],
        rows: [
          ["weil", "because", "..., weil ich die Frist nicht verpassen will."],
          ["dass", "that", "Ich hoffe, dass alles gut klappt."],
          ["obwohl", "although", "..., obwohl es draußen regnet."],
          ["wenn", "when / if", "Wenn ich Zeit habe, lese ich."],
          ["ob", "whether / if", "Können Sie sagen, ob der Kurs frei ist?"],
          ["damit", "so that", "..., damit Sie Ihre Credits erhalten."],
        ],
      },
    ],
    triggerWords: ["weil", "dass", "obwohl", "wenn", "als", "ob", "damit", "sodass", "bevor", "nachdem", "während", "falls"],
    commonMistakes: [
      { wrong: "Ich lerne Deutsch, weil ich will arbeiten hier.", right: "Ich lerne Deutsch, weil ich hier arbeiten will.", why: "weil kicks the conjugated verb (will) to the very end." },
    ],
    builtInChecks: [
      { id: "sc-1", prompt: "Er bleibt zu Hause, weil er krank ___.", options: ["ist", "sei", "sind"], correctAnswer: "ist", explanation: "Conjugated verb moves to the very end of the weil-clause." },
      { id: "sc-2", prompt: "Ich weiß nicht, ___ der Laden noch offen ist.", options: ["ob", "dass", "weil"], correctAnswer: "ob", explanation: "ob introduces indirect yes/no questions ('whether')." },
    ],
  },

  "present-tense": {
    chapterNumber: 13,
    chapterOverview:
      "German has only ONE present tense (Präsens) — there is no '-ing' continuous form! Ich lese means both 'I read' and 'I am reading'. Even better, Präsens also covers scheduled near-future plans (Morgen fliege ich nach Wien) and actions started in the past that continue now (seit).",
    sections: [
      {
        heading: "1. Three jobs handled by Präsens",
        body: "Use Präsens for current habits, ongoing actions right now, ongoing durations with seit, and concrete near-future plans paired with a time word.",
        points: [
          "Current action: Ich trinke gerade Kaffee. (gerade adds 'right now'.)",
          "Ongoing since past: Ich wohne seit zwei Jahren hier. (English uses 'have lived'.)",
          "Near future: Nächste Woche schreibe ich eine Prüfung.",
        ],
      },
    ],
    commonMistakes: [
      { wrong: "Ich bin lerne Deutsch.", right: "Ich lerne Deutsch.", why: "Never translate English 'am + -ing' word for word with bin." },
    ],
    builtInChecks: [
      { id: "pt-1", prompt: "How do you say 'I have been living here since Monday'?", options: ["Ich wohne seit Montag hier.", "Ich habe seit Montag hier gewohnt.", "Ich bin wohnen seit Montag."], correctAnswer: "Ich wohne seit Montag hier.", explanation: "Use Präsens + seit for situations continuing into the present." },
    ],
  },

  "perfect-tense": {
    chapterNumber: 14,
    chapterOverview:
      "Perfekt is the standard everyday spoken past tense across Germany, Austria, and Switzerland. It pairs an auxiliary verb in position 2 (haben or sein) with a past participle (Partizip II) at the very end: Ich habe gestern einen Film gesehen.",
    sections: [
      {
        heading: "1. Choosing haben vs. sein",
        body: "About 80% of verbs use haben. Choose sein ONLY for intransitive verbs describing movement from A to B (gehen, fahren, fliegen, kommen, umsteigen), a change of state (aufstehen, einschlafen, sterben), plus sein, bleiben, and passieren.",
      },
      {
        heading: "2. Building the past participle",
        body: "Regular verbs: ge- + stem + -t (machen → gemacht, kaufen → gekauft). Verbs ending in -ieren or starting with be-/er-/ver- take NO ge- (studieren → studiert, besichtigen → besichtigt, bezahlen → bezahlt). Irregular verbs often end in -en (sehen → gesehen, schreiben → geschrieben, trinken → getrunken).",
      },
    ],
    tables: [
      {
        title: "Perfekt Quick Reference",
        headers: ["Type", "Auxiliary", "Example", "Participle"],
        rows: [
          ["Regular", "haben", "Ich habe Brot gekauft.", "gekauft"],
          ["-ieren / be-", "haben", "Er hat die Wohnung besichtigt.", "besichtigt"],
          ["Irregular", "haben", "Wir haben Tee getrunken.", "getrunken"],
          ["Movement A→B", "sein", "Sie ist nach Berlin gefahren.", "gefahren"],
          ["State change", "sein", "Ich bin früh aufgestanden.", "aufgestanden"],
        ],
      },
    ],
    commonMistakes: [
      { wrong: "Ich habe nach München gefahren.", right: "Ich bin nach München gefahren.", why: "fahren expresses movement from A to B → use sein." },
      { wrong: "Ich habe Informatik gestudiert.", right: "Ich habe Informatik studiert.", why: "Verbs ending in -ieren never take ge-." },
    ],
    builtInChecks: [
      { id: "pf-1", prompt: "Gestern ___ wir ins Kino gegangen.", options: ["sind", "haben", "wurden"], correctAnswer: "sind", explanation: "gehen (movement) forms Perfekt with sein." },
      { id: "pf-2", prompt: "Hast du meine Nachricht schon ___?", options: ["gelesen", "geleset", "lesen"], correctAnswer: "gelesen", explanation: "lesen has irregular participle gelesen." },
    ],
  },

  "simple-past": {
    chapterNumber: 15,
    chapterOverview:
      "Präteritum (simple past) is Germany's written storytelling past — used in novels, essays, and journalism. Even in everyday spoken German, however, speakers overwhelmingly prefer Präteritum for sein (war), haben (hatte), and all modal verbs (konnte, musste, wollte, durfte, sollte).",
    sections: [
      {
        heading: "1. Always learn these spoken Präteritum stars",
        body: "Saying 'Ich war müde' or 'Ich konnte nicht kommen' sounds far more natural in spoken German than Perfekt equivalents.",
      },
    ],
    tables: [
      {
        title: "Essential Präteritum Forms",
        headers: ["Verb", "ich / er / sie / es", "du", "wir / sie / Sie"],
        rows: [
          ["sein", "war", "warst", "waren"],
          ["haben", "hatte", "hattest", "hatten"],
          ["können", "konnte", "konntest", "konnten"],
          ["müssen", "musste", "musstest", "mussten"],
          ["wollen", "wollte", "wolltest", "wollten"],
          ["gehen (lit.)", "ging", "gingst", "gingen"],
        ],
      },
    ],
    commonMistakes: [
      { wrong: "Gestern ich bin gewesen zu Hause.", right: "Gestern war ich zu Hause.", why: "Always use simple past war instead of bin gewesen, and keep verb in position 2." },
    ],
    builtInChecks: [
      { id: "sp-1", prompt: "Anfangs ___ alles noch etwas ungewohnt. (sein)", options: ["war", "ist", "wurde"], correctAnswer: "war", explanation: "Natural German uses war for past states." },
    ],
  },

  "adjective-endings": {
    chapterNumber: 16,
    chapterOverview:
      "Adjectives standing AFTER a noun never change (Der Park ist klein). Only adjectives placed BEFORE a noun receive an ending (-e, -en, -er, -es, -em). Think of it as the 'signal principle': the noun phrase wants its gender/case clearly signaled once — if the article already signals it clearly, the adjective relaxes to -e or -en!",
    sections: [
      {
        heading: "1. The effortless shortcut (85% accuracy fast)",
        body: "After ANY definite article (der/die/das): nominative singular & fem/neut accusative take -e; literally EVERY other slot (including ALL plurals, ALL datives, ALL genitives, and masculine accusative) takes -en!",
      },
    ],
    tables: [
      {
        title: "Adjective Endings After Definite Articles (der / die / das)",
        headers: ["Case", "Masculine", "Feminine", "Neuter", "Plural"],
        rows: [
          ["Nominativ", "der alte -e", "die alte -e", "das alte -e", "die alten -en"],
          ["Akkusativ", "den alten -en", "die alte -e", "das alte -e", "die alten -en"],
          ["Dativ", "dem alten -en", "der alten -en", "dem alten -en", "den alten -en"],
          ["Genitiv", "des alten -en", "der alten -en", "des alten -en", "der alten -en"],
        ],
      },
    ],
    commonMistakes: [
      { wrong: "Ich kaufe ein neu Fahrrad.", right: "Ich kaufe ein neues Fahrrad.", why: "ein gives no neuter signal, so the adjective picks up -es (from das)." },
    ],
    builtInChecks: [
      { id: "ae-1", prompt: "Ich laufe durch den ___ Park.", options: ["kleinen", "kleiner", "kleine"], correctAnswer: "kleinen", explanation: "Accusative masculine after den always takes -en." },
    ],
  },

  prepositions: {
    chapterNumber: 17,
    chapterOverview:
      "German prepositions tell you where, when, and how nouns relate — and dictate the case of the noun that follows. Grouping them into three families (Accusative, Dative, and Two-Way Wechselpräpositionen) turns a confusing chart into a clear mental map.",
    sections: [
      {
        heading: "1. Two-way prepositions (Wo? vs. Wohin?)",
        body: "Nine crucial prepositions (an, auf, hinter, in, neben, über, unter, vor, zwischen) switch cases based on meaning: movement toward a destination (Wohin?) takes Accusative; static location (Wo?) takes Dative.",
        points: [
          "Wohin? (Accusative): Ich gehe in die Bibliothek. (motion inside)",
          "Wo? (Dative): Ich lerne in der Bibliothek. (staying there)",
          "Stelle die Tasse auf den Tisch (Akk) → Die Tasse steht auf dem Tisch (Dat).",
        ],
      },
    ],
    tables: [
      {
        title: "The Three Preposition Families",
        headers: ["Family", "Case", "Prepositions"],
        rows: [
          ["DOGFU", "Always Accusative", "durch, ohne, gegen, für, um"],
          ["Classic 8", "Always Dative", "aus, bei, mit, nach, seit, von, zu, gegenüber"],
          ["Two-way 9", "Akk (motion) / Dat (location)", "an, auf, hinter, in, neben, über, unter, vor, zwischen"],
        ],
      },
    ],
    commonMistakes: [
      { wrong: "Ich bin in die Universität.", right: "Ich bin in der Universität.", why: "Being at the university is static location (Wo?) → dative der." },
    ],
    builtInChecks: [
      { id: "pr-1", prompt: "Wir lernen heute in ___ Bibliothek. (static location)", options: ["der", "die", "den"], correctAnswer: "der", explanation: "Static location takes dative feminine → der Bibliothek." },
    ],
  },

  conjunctions: {
    chapterNumber: 18,
    chapterOverview:
      "Coordinating conjunctions connect two independent main clauses without pushing the verb to the end. Memorize ADUSO (aber, denn, und, sondern, oder) — they sit in 'Position 0' so normal V2 word order continues directly after them.",
    sections: [
      {
        heading: "1. aber vs. sondern",
        body: "Use aber for general contrast ('expensive, but nice'). Use sondern specifically after a negation to replace/correct an idea ('not tea, but rather coffee').",
      },
      {
        heading: "2. denn vs. weil",
        body: "Both mean 'because' — denn keeps normal V2 order (..., denn ich bin müde), while weil pushes the verb to the end (..., weil ich müde bin).",
      },
    ],
    tables: [
      {
        title: "ADUSO (Position 0 — No Word Order Change)",
        headers: ["Word", "Meaning", "Example"],
        rows: [
          ["und", "and", "Ich lese und du hörst Musik."],
          ["aber", "but / however", "Der Kurs ist schwer, aber er macht Spaß."],
          ["denn", "because", "Ich gehe früh, denn ich bin müde."],
          ["oder", "or", "Möchten Sie Kaffee oder Tee?"],
          ["sondern", "but rather", "Ich trinke keinen Kaffee, sondern Tee."],
        ],
      },
    ],
    builtInChecks: [
      { id: "cj-1", prompt: "Ich nehme keinen Bus, ___ ich fahre Fahrrad.", options: ["sondern", "weil", "denn"], correctAnswer: "sondern", explanation: "After a negation (keinen Bus), sondern replaces the alternative." },
    ],
  },

  "passive-voice": {
    chapterNumber: 19,
    chapterOverview:
      "The passive voice (Passiv) highlights WHAT happens rather than WHO performs the action — ubiquitous in B2 news, science labs, recipes, and manuals. Process passive uses a conjugated form of werden plus the past participle at the end: Der Greifarm wird kalibriert.",
    sections: [
      {
        heading: "1. Building Passive Across Tenses",
        body: "Present: wird + Partizip II. Past (Präteritum): wurde + Partizip II. With modals: muss/kann/soll + Partizip II + werden (Der Antrag muss online eingereicht werden).",
      },
    ],
    tables: [
      {
        title: "Process Passive Blueprint (werden + Partizip II)",
        headers: ["Tense", "Structure", "Example"],
        rows: [
          ["Present", "wird/werden + P.II", "Der Sensor wird neu kalibriert."],
          ["Simple past", "wurde/wurden + P.II", "Das Projekt wurde 2025 gestartet."],
          ["With modal", "modal + P.II + werden", "Die Datei soll hochgeladen werden."],
        ],
      },
    ],
    builtInChecks: [
      { id: "pa-1", prompt: "Vor dem Test ___ alle Gelenke geprüft.", options: ["werden", "wurde", "sind"], correctAnswer: "werden", explanation: "Plural subject alle Gelenke takes werden in present passive." },
    ],
  },

  "relative-clauses": {
    chapterNumber: 20,
    chapterOverview:
      "Relative clauses attach crisp descriptions directly after a noun — replacing 'who', 'which', or 'that' in English. The relative pronoun takes its GENDER & NUMBER from the noun it describes, its CASE from its role inside the relative clause, and kicks the clause verb to the end.",
    sections: [
      {
        heading: "1. Two-part rule to nail every relative clause",
        body: "Example: Der Student, den ich gestern getroffen habe, wohnt in Köln. Why den? Student = masculine singular; inside the clause 'ich habe [ihn] getroffen' → masculine accusative = den!",
      },
    ],
    tables: [
      {
        title: "Relative Pronouns (Differences from der/die/das marked*)",
        headers: ["Case", "Masculine", "Feminine", "Neuter", "Plural"],
        rows: [
          ["Nominativ", "der", "die", "das", "die"],
          ["Akkusativ", "den", "die", "das", "die"],
          ["Dativ", "dem", "der", "dem", "denen*"],
          ["Genitiv", "dessen*", "deren*", "dessen*", "deren*"],
        ],
      },
    ],
    builtInChecks: [
      { id: "rc-1", prompt: "Das Buch, ___ ich gerade lese, ist sehr spannend.", options: ["das", "der", "den"], correctAnswer: "das", explanation: "Buch is neuter singular, accusative inside the clause → das." },
    ],
  },

  "konjunktiv-2": {
    chapterNumber: 21,
    chapterOverview:
      "Konjunktiv II handles two vital situations in real-world German: polite requests (Ich hätte gern..., Könnten Sie...?) and hypothetical wishes/conditionals (Wenn ich mehr Zeit hätte, würde ich...). In everyday speech, learners only need a handful of core forms plus würde + infinitive.",
    sections: [
      {
        heading: "1. Polite requests that sound instantly native",
        body: "Switch direct questions into softer Konjunktiv II when talking to staff, baristas, landlords, or professors: Könnten Sie das bitte wiederholen? · Hätten Sie morgen Zeit?",
      },
      {
        heading: "2. Hypothetical sentences",
        body: "Wenn ich in Berlin wohnen würde, würde ich jeden Tag ins Café gehen. With haben, sein, and modals, use the crisp one-word forms (hätte, wäre, könnte, müsste, sollte).",
      },
    ],
    tables: [
      {
        title: "Most Useful Konjunktiv II Forms",
        headers: ["Base Verb", "ich / er / sie / es", "Sie (formal)", "Typical Use"],
        rows: [
          ["haben", "hätte", "hätten", "Ich hätte gern einen Kaffee."],
          ["sein", "wäre", "wären", "Das wäre wunderbar!"],
          ["können", "könnte", "könnten", "Könnten Sie mir kurz helfen?"],
          ["werden", "würde (+ Inf.)", "würden (+ Inf.)", "Ich würde gern mitkommen."],
        ],
      },
    ],
    builtInChecks: [
      { id: "k2-1", prompt: "___ Sie mir bitte den Termin bestätigen? (polite)", options: ["Könnten", "Können", "Konnten"], correctAnswer: "Könnten", explanation: "Könnten expresses a warm, polite formal request." },
      { id: "k2-2", prompt: "Ich ___ gern eine Wohnung mit Balkon. (haben)", options: ["hätte", "habe", "hatte"], correctAnswer: "hätte", explanation: "hätte gern is the classic polite way to express a wish." },
    ],
  },
};
