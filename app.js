/* Love All: player names + court numbers + rounds -> printable schedule.
   Plain JavaScript, no dependencies, no build step. */

var App = {};

// Stamped into <meta name="version"> by hooks/pre-commit; 'dev' outside a browser.
App.VERSION = (function() {
  var meta = typeof document !== 'undefined' ? document.querySelector('meta[name="version"]') : null;
  return (meta && meta.content) || 'dev';
})();
// Printed under the schedule so a paper copy leads back to the app.
App.URL = 'https://alexey-bass.github.io/love-all/';

App.LIMITS = { maxPlayers: 60, maxCourts: 20, maxRounds: 30 };
// What the form shows on a first visit and after Reset. index.html carries the same values.
App.DEFAULTS = { names: '', courts: '1-4', rounds: '10', swapNames: false, trimLastName: true };
App.STORAGE_KEY = 'loveall_state';
App.LANG_KEY = 'loveall_lang';

// ============================================================
// I18N: Polish (default) + English
// ============================================================
App.i18n = {
  lang: 'pl',

  // Array values are plural forms: [one, few, many] in Polish, [one, other] in English.
  translations: {
    pl: {
      namesLabel: 'Gracze',
      namesHint: 'Jeden gracz w linii albo po przecinku. Ranking #X,',
      helpLink: 'pomoc',
      swapNames: 'Zamień imię i nazwisko miejscami',
      trimLastName: 'Skróć nazwisko do jednej litery',
      courtsLabel: 'Numery kortów',
      courtsHint: 'Np. 1-4 albo 3 4 7',
      roundsLabel: 'Liczba rund',
      generate: 'Losuj',
      generating: 'Losowanie…',
      print: 'Drukuj',
      reset: 'Resetuj',
      resetConfirm: 'Wyczyścić graczy i harmonogram i przywrócić ustawienia domyślne?',
      progressLabel: 'Postęp losowania',
      players: ['gracz', 'gracze', 'graczy'],
      playersFor: ['gracza', 'graczy', 'graczy'],
      courts: ['kort', 'korty', 'kortów'],
      gamesPerRound: ['gra na rundę', 'gry na rundę', 'gier na rundę'],
      benchPerRound: 'na pauzie: ',
      duplicates: 'Powtórzone imiona: ',
      rated: 'z rankingiem: ',
      scheduleTitle: 'Harmonogram gier',
      forPrefix: 'dla',
      colCourt: 'Kort',
      colTeam: 'Zespół',
      colScore: 'Wynik',
      colBench: 'Pauza',
      roundPrefix: 'R',
      courtPrefix: 'K',
      gamesPerPlayer: 'Gier na gracza: ',
      errPlayers: 'Podaj co najmniej 2 graczy.',
      errTooManyPlayers: 'Maksymalnie {n} graczy.',
      errCourts: 'Podaj numery kortów, np. 1-4 albo 3 4 7.',
      errTooManyCourts: 'Maksymalnie {n} kortów.',
      errRounds: 'Liczba rund: od 1 do {n}.',
      infoTooltip: 'Informacje',
      infoTitle: 'Jak to działa',
      infoNames: 'Wpisz albo wklej graczy: jeden w linii albo po przecinku. Numeracja z listy (1., 2), #3) znika, a powtórzone imię dostaje numer, np. Ola (2).',
      infoNameOptions: 'Zamień imię i nazwisko miejscami jest dla list w kolejności Nazwisko Imię. Skróć nazwisko do jednej litery zostawia imię i pierwszą literę nazwiska, np. Ola K.',
      infoRatings: 'Ranking gracza: dopisz po imieniu # i liczbę, np. Ola K #2 albo Kuba #7.5. Skala jest dowolna, np. od #1 (najlepszy) do #10 (najsłabszy). Na jednym korcie spotykają się wtedy gracze o zbliżonym rankingu, a obie pary mają podobną sumę rankingów. Gracz bez liczby dostaje środkowy ranking z listy. Rankingu nie ma w harmonogramie ani na wydruku.',
      infoFriends: 'Chcecie częściej grać razem? Dopiszcie ten sam numer, np. #1, tylko przy swoich imionach. Harmonogram będzie częściej stawiał was na jednym korcie, zwykle po przeciwnych stronach siatki.',
      infoCourts: 'Podaj numery kortów z hali, np. 1-4 albo 3 4 7. Sama liczba 4 to jeden kort o numerze 4.',
      infoRounds: 'Podaj liczbę rund. W jednej rundzie każdy gra najwyżej raz, a kto się nie zmieścił, pauzuje.',
      infoShuffle: 'Losuj układa harmonogram. Każde naciśnięcie daje nowy.',
      infoFair: 'Algorytm unika powtórek partnerów i przeciwników, tego samego partnera w dwóch rundach z rzędu oraz równo rozkłada gry i pauzy.',
      infoFormats: 'Gra się 2 na 2. Gdy zostaje 2 albo 3 graczy i jest wolny kort, grają 1 na 1 albo 2 na 1.',
      infoPrint: 'Drukuj drukuje samą tabelę na A4, z pustą kolumną na wynik.',
      infoReset: 'Resetuj czyści graczy i harmonogram i przywraca ustawienia domyślne.',
      infoStorage: 'Lista graczy i harmonogram zostają tylko na tym urządzeniu.',
      close: 'Zamknij'
    },
    en: {
      namesLabel: 'Players',
      namesHint: 'One player per line, or separated by commas. Rating #X,',
      helpLink: 'help',
      swapNames: 'Swap first and last name',
      trimLastName: 'Trim last name to one letter',
      courtsLabel: 'Court numbers',
      courtsHint: 'E.g. 1-4 or 3 4 7',
      roundsLabel: 'Number of rounds',
      generate: 'Shuffle',
      generating: 'Shuffling…',
      print: 'Print',
      reset: 'Reset',
      resetConfirm: 'Clear the players and the schedule and restore the default settings?',
      progressLabel: 'Shuffle progress',
      players: ['player', 'players'],
      playersFor: ['player', 'players'],
      courts: ['court', 'courts'],
      gamesPerRound: ['game per round', 'games per round'],
      benchPerRound: 'on the bench: ',
      duplicates: 'Repeated names: ',
      rated: 'rated: ',
      scheduleTitle: 'Game schedule',
      forPrefix: 'for',
      colCourt: 'Court',
      colTeam: 'Team',
      colScore: 'Score',
      colBench: 'Bench',
      roundPrefix: 'R',
      courtPrefix: 'C',
      gamesPerPlayer: 'Games per player: ',
      errPlayers: 'Enter at least 2 players.',
      errTooManyPlayers: 'At most {n} players.',
      errCourts: 'Enter court numbers, e.g. 1-4 or 3 4 7.',
      errTooManyCourts: 'At most {n} courts.',
      errRounds: 'Number of rounds: 1 to {n}.',
      infoTooltip: 'Info',
      infoTitle: 'How it works',
      infoNames: 'Type or paste the players: one per line, or separated by commas. List numbering (1., 2), #3) is removed, and a repeated name gets a number, e.g. Ola (2).',
      infoNameOptions: 'Swap first and last name is for lists written as Surname Firstname. Trim last name to one letter keeps the first name and the first letter of the surname, e.g. Ola K.',
      infoRatings: 'Player rating: add # and a number after the name, e.g. Ola K #2 or Kuba #7.5. Any scale works, e.g. from #1 (the best) to #10 (the weakest). Players with similar ratings then meet on one court, and the two pairs get a similar rating sum. A player without a number gets the middle rating of the list. Ratings are not shown in the schedule or on the printout.',
      infoFriends: 'Want to play together more often? Add the same number, e.g. #1, to your names only. The schedule will put you on one court more often, usually on opposite sides of the net.',
      infoCourts: 'Enter the court numbers the hall gave you, e.g. 1-4 or 3 4 7. A single 4 means one court, number 4.',
      infoRounds: 'Enter the number of rounds. In one round everyone plays at most once, and whoever does not fit sits out.',
      infoShuffle: 'Shuffle builds the schedule. Every press gives a new one.',
      infoFair: 'The algorithm avoids repeated partners and opponents and the same partner two rounds in a row, and spreads games and breaks evenly.',
      infoFormats: 'Games are 2 v 2. When 2 or 3 players are left over and a court is free, they play 1 v 1 or 2 v 1.',
      infoPrint: 'Print prints only the table on A4, with an empty column for the score.',
      infoReset: 'Reset clears the players and the schedule and restores the default settings.',
      infoStorage: 'The player list and the schedule stay on this device only.',
      close: 'Close'
    }
  },

  t: function(key) {
    var dict = this.translations[this.lang] || this.translations.pl;
    return dict[key] === undefined ? key : dict[key];
  },

  // "1 gracz", "3 gracze", "13 graczy" / "1 player", "3 players"
  plural: function(n, key) {
    var forms = this.t(key);
    if (n === 1) return n + ' ' + forms[0];
    if (this.lang !== 'pl') return n + ' ' + forms[forms.length - 1];
    var lastDigit = n % 10;
    var lastTwo = n % 100;
    if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return n + ' ' + forms[1];
    return n + ' ' + forms[2];
  }
};

App.t = function(key) { return App.i18n.t(key); };

// ============================================================
// USAGE STATISTICS (Google Analytics through the Google tag in index.html)
// Button presses and the numbers of a draw. Never a name: every value sent
// is a count, a yes/no flag, a language code or one of the fixed words below.
// Without the tag (tests, a blocked script) track() does nothing; index.html
// loads the tag only on the published https site.
//   schedule_generate  see drawParams
//   generate_error     error: errPlayers | errTooManyPlayers | errCourts | errTooManyCourts | errRounds
//   schedule_print     players, rounds
//   schedule_reset     had_schedule: yes | no
//   help_open          opened_from: header | hint
// No parameter is called source, medium or campaign: Google Analytics keeps
// the traffic source of an event under those names.
//   language_change    lang: pl | en
// ============================================================
App.track = function(name, params) {
  var w = typeof window !== 'undefined' ? window : null;
  if (!w || typeof w.gtag !== 'function') return;
  try { w.gtag('event', name, params || {}); } catch (e) { /* statistics must never break the page */ }
};

function yesNo(v) { return v ? 'yes' : 'no'; }

// What a draw reports. `input` comes from readInput, `opts` is { swap, trim }.
// rating_mode: none, levels (ratings as player levels) or group (one number
// on a few players, see ratingMap).
App.drawParams = function(input, opts) {
  opts = opts || {};
  var n = input.names.length;
  var rated = (input.ratings || []).filter(function(v) { return v != null; });
  var distinct = {};
  rated.forEach(function(v) { distinct[v] = true; });
  var fmt = App.roundFormat(n, input.courts.length);
  return {
    players: n,
    courts: input.courts.length,
    rounds: input.rounds,
    games_per_round: fmt.games,
    bench: fmt.bench,
    has_ratings: yesNo(rated.length > 0),
    rated_players: rated.length,
    rating_mode: rated.length === 0 ? 'none' : (Object.keys(distinct).length === 1 && rated.length < n ? 'group' : 'levels'),
    swap_names: yesNo(opts.swap),
    trim_last_name: yesNo(opts.trim),
    lang: App.i18n.lang
  };
};

App.esc = function(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

// ============================================================
// INPUT PARSING
// ============================================================

// One entered name with the two name options applied.
// A "word" here is a token with a letter in it, so an emoji or "(2)" after a
// name is never taken for a surname. Names of one word are left alone.
//   swap: the first word moves behind the last one      ("Lis Aleks" -> "Aleks Lis")
//   trim: the last word is cut to its first letter      ("Aleks Lis" -> "Aleks L.")
// With both, swap runs first, so "Lis Aleks" -> "Aleks L.".
App.formatName = function(name, opts) {
  opts = opts || {};
  var toks = name.split(' ');
  var words = [];
  toks.forEach(function(tok, i) { if (/\p{L}/u.test(tok)) words.push(i); });
  if (words.length >= 2) {
    var lastIdx = words[words.length - 1];
    if (opts.swap) toks.splice(lastIdx, 0, toks.splice(words[0], 1)[0]);
    if (opts.trim) toks[lastIdx] = toks[lastIdx].match(/\p{L}/u)[0].toUpperCase() + '.';
  }
  return toks.join(' ');
};

// Names split on new lines, commas and semicolons. List markers pasted from
// chats ("1. Ola", "2) Kuba", "#3 Aleks", "- Ania") are stripped.
// opts: { swap, trim }, see formatName. A name that repeats after that gets a
// counter ("Ola K.", "Ola K. (2)") so the schedule stays readable.
// A rating is the last token of an entry: # and a number with up to two
// decimals ("Ola K #2", "Kuba #2.5", "Ania #1,75").
// # is the prefix for per-player tags: a digit after it means a rating, and
// letters are kept free for later tags (e.g. #T for a wished team).
// `ratings` runs parallel to `names`: a number, or null for an unrated player.
App.RATING_RE = /^(.*\S) #(\d{1,2}(?:\.\d{1,2})?)$/;
// "#1,5" at the end of an entry is a decimal comma, not a separator.
App.RATING_COMMA_RE = /([ \t]#\d{1,2}),(\d{1,2})(?=[ \t\r]*(?:[\n,;]|$))/g;
App.parseNames = function(text, opts) {
  var names = [];
  var ratings = [];
  var duplicates = [];
  var count = {};
  var used = {};
  var src = String(text == null ? '' : text).replace(App.RATING_COMMA_RE, '$1.$2');
  src.split(/[\n,;]+/).forEach(function(raw) {
    var name = raw.replace(/\s+/g, ' ').trim()
      .replace(/^(?:#\d+|\d+[.)]|[-*•–])\s*/, '').trim();
    if (!name) return;
    var rating = null;
    var rm = App.RATING_RE.exec(name);
    if (rm) { name = rm[1]; rating = parseFloat(rm[2]); }
    name = App.formatName(name, opts);
    var key = name.toLowerCase();
    count[key] = (count[key] || 0) + 1;
    var final = name;
    if (count[key] > 1) {
      if (duplicates.indexOf(name) === -1) duplicates.push(name);
      var n = count[key];
      do { final = name + ' (' + n + ')'; n++; } while (used[final.toLowerCase()]);
    }
    used[final.toLowerCase()] = true;
    names.push(final);
    ratings.push(rating);
  });
  return { names: names, ratings: ratings, duplicates: duplicates };
};

// Court numbers as the hall gave them: "1-4", "3 4 7", "3,4,7". Returned
// sorted and without repeats.
App.parseCourts = function(text) {
  var str = String(text == null ? '' : text)
    .replace(/[–—]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .trim();
  var set = {};
  var ok = true;
  str.split(/[\s,;]+/).forEach(function(tok) {
    if (!tok) return;
    var m = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(tok);
    if (!m) { ok = false; return; }
    var a = parseInt(m[1], 10);
    var b = m[2] === undefined ? a : parseInt(m[2], 10);
    if (a > b) { var tmp = a; a = b; b = tmp; }
    if (a < 1) { ok = false; return; }
    for (var n = a; n <= b; n++) set[n] = true;
  });
  var courts = Object.keys(set).map(Number).sort(function(x, y) { return x - y; });
  if (!ok || courts.length === 0) return { courts: [], error: 'errCourts' };
  if (courts.length > App.LIMITS.maxCourts) return { courts: [], error: 'errTooManyCourts' };
  return { courts: courts, error: null };
};

// Parse and validate the three form fields. `error` is a translation key or null.
App.readInput = function(namesText, courtsText, roundsText, nameOpts) {
  var parsed = App.parseNames(namesText, nameOpts);
  var c = App.parseCourts(courtsText);
  var rounds = /^\s*\d+\s*$/.test(String(roundsText)) ? parseInt(roundsText, 10) : NaN;
  var error = null;
  if (parsed.names.length < 2) error = 'errPlayers';
  else if (parsed.names.length > App.LIMITS.maxPlayers) error = 'errTooManyPlayers';
  else if (c.error) error = c.error;
  else if (!(rounds >= 1 && rounds <= App.LIMITS.maxRounds)) error = 'errRounds';
  return {
    names: parsed.names,
    ratings: parsed.ratings,
    duplicates: parsed.duplicates,
    courts: c.courts,
    courtsError: c.error,
    rounds: rounds,
    error: error
  };
};

// Games and benched players in one round, e.g. 13 players on 4 courts =
// 3 games + 1 on the bench.
App.roundFormat = function(playerCount, courtCount) {
  var sizes = App.Gen._computeRoundFormat(playerCount, courtCount);
  var playing = sizes.reduce(function(a, b) { return a + b; }, 0);
  return { games: sizes.length, bench: playerCount - playing };
};

// ============================================================
// GENERATOR: seeded random schedule improved by stochastic hill-climbing
// over a lexicographic objective (partner repeats, opponent repeats, fair
// bench and games distribution).
// Copied from Badmixton Flow, assets/js/app.js (App.Shuffle), commit 75b0f6c.
// Only _computeSeed differs. Keep the rest identical so a fix there can be
// carried over with a diff.
// ============================================================
App.Gen = {
  // Stable integer hash of the inputs: same names, courts, rounds and salt
  // give the same schedule.
  _computeSeed: function(names, courts, rounds, salt) {
    var h = 2166136261 >>> 0;
    function mix(str) {
      for (var i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
    }
    mix('r' + rounds);
    mix('|c' + courts.join(','));
    names.forEach(function(n) { mix('|' + n); });
    if (salt) mix('|x' + salt);
    return h;
  },

  // Decide how many games fit per round and each game's size (player count).
  // Matches the old greedy behavior: prefer 2v2, use 2v1/1v1 for leftovers.
  _computeRoundFormat: function(N, C) {
    var games = [];
    var rem = N;
    var cLeft = C;
    while (cLeft > 0 && rem >= 2) {
      if (rem >= 4) { games.push(4); rem -= 4; }
      else if (rem === 3) { games.push(3); rem -= 3; }
      else { games.push(2); rem -= 2; }
      cLeft--;
    }
    return games;
  },

  // Xorshift32 PRNG — tiny, deterministic, no dependencies.
  _seededRandom: function(seed) {
    var s = (seed | 0) || 0x9E3779B9;
    return function() {
      s ^= s << 13; s |= 0;
      s ^= s >>> 17; s |= 0;
      s ^= s << 5;  s |= 0;
      return ((s >>> 0) / 4294967296);
    };
  },

  // Build a randomized initial schedule of `rounds` rounds.
  // Each round: shuffle player IDs, assign first playersPerRound to games,
  // rest to bench. SA will optimize from here.
  _seedSchedule: function(present, gameSizes, rounds, rng) {
    var playerIds = present.map(function(p) { return p.id; });
    var allGames = [];
    var allBench = [];
    var playersPerRound = gameSizes.reduce(function(a, b) { return a + b; }, 0);

    for (var r = 0; r < rounds; r++) {
      var shuffled = playerIds.slice();
      for (var i = shuffled.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var tmp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = tmp;
      }
      var playing = shuffled.slice(0, playersPerRound);
      var bench = shuffled.slice(playersPerRound);
      var roundGames = [];
      var offset = 0;
      for (var g = 0; g < gameSizes.length; g++) {
        var sz = gameSizes[g];
        var slice = playing.slice(offset, offset + sz);
        offset += sz;
        if (sz === 4) {
          roundGames.push({ teamA: [slice[0], slice[1]], teamB: [slice[2], slice[3]] });
        } else if (sz === 3) {
          roundGames.push({ teamA: [slice[0], slice[1]], teamB: [slice[2]] });
        } else if (sz === 2) {
          roundGames.push({ teamA: [slice[0]], teamB: [slice[1]] });
        }
      }
      allGames.push(roundGames);
      allBench.push(bench);
    }
    return { games: allGames, bench: allBench };
  },

  // Split game size into [teamA size, teamB size].
  _splitGameSize: function(sz) {
    if (sz === 4) return [2, 2];
    if (sz === 3) return [2, 1];
    if (sz === 2) return [1, 1];
    return [0, 0];
  },

  // Initialize the mutable SA state from the seed schedule.
  _initSAState: function(seedData, basePartner, baseOpponent, present, gameSizes, rounds) {
    var self = this;
    var N = present.length;
    var playerIds = present.map(function(p) { return p.id; });
    var gamesPerRound = gameSizes.length;
    var playersPerRound = gameSizes.reduce(function(a, b) { return a + b; }, 0);
    var benchSize = N - playersPerRound;

    var state = {
      present: present,
      playerIds: playerIds,
      N: N,
      rounds: rounds,
      gameSizes: gameSizes,
      gamesPerRound: gamesPerRound,
      benchSize: benchSize,
      games: [],
      benchByRound: [],
      positions: [],
      partnerCount: {},
      opponentCount: {},
      benchCount: {},
      roundSlotList: null
    };

    // Seed counts from base (committed/pending history)
    playerIds.forEach(function(id) {
      state.partnerCount[id] = {};
      state.opponentCount[id] = {};
      state.benchCount[id] = 0;
      playerIds.forEach(function(other) {
        if (id === other) return;
        state.partnerCount[id][other] = (basePartner[id] && basePartner[id][other]) || 0;
        state.opponentCount[id][other] = (baseOpponent[id] && baseOpponent[id][other]) || 0;
      });
    });

    // Place seed games and update counts
    for (var r = 0; r < rounds; r++) {
      state.positions.push({});
      var roundGames = seedData.games[r];
      for (var g = 0; g < gamesPerRound; g++) {
        var sg = roundGames[g];
        var gameObj = { round: r, teamA: sg.teamA.slice(), teamB: sg.teamB.slice() };
        state.games.push(gameObj);
        self._applyGameCountDelta(state, gameObj.teamA, gameObj.teamB, +1);
        gameObj.teamA.forEach(function(pid, pos) {
          state.positions[r][pid] = { game: g, team: 'A', pos: pos };
        });
        gameObj.teamB.forEach(function(pid, pos) {
          state.positions[r][pid] = { game: g, team: 'B', pos: pos };
        });
      }
      state.benchByRound.push(seedData.bench[r].slice());
      seedData.bench[r].forEach(function(pid, pos) {
        state.positions[r][pid] = { bench: true, pos: pos };
        state.benchCount[pid]++;
      });
    }

    // Precompute slot list per round for fast move proposal
    state.roundSlotList = [];
    for (var rr = 0; rr < rounds; rr++) {
      var list = [];
      for (var gg = 0; gg < gamesPerRound; gg++) {
        var split = self._splitGameSize(gameSizes[gg]);
        for (var pa = 0; pa < split[0]; pa++) list.push({ game: gg, team: 'A', pos: pa });
        for (var pb = 0; pb < split[1]; pb++) list.push({ game: gg, team: 'B', pos: pb });
      }
      for (var bb = 0; bb < benchSize; bb++) list.push({ bench: true, pos: bb });
      state.roundSlotList.push(list);
    }

    return state;
  },

  // Apply a ±1 delta to partner/opponent counts for a game's players.
  _applyGameCountDelta: function(state, teamA, teamB, delta) {
    for (var i = 0; i < teamA.length; i++) {
      for (var j = i + 1; j < teamA.length; j++) {
        var a = teamA[i], b = teamA[j];
        if (a == null || b == null) continue;
        state.partnerCount[a][b] += delta;
        state.partnerCount[b][a] += delta;
      }
    }
    for (var i = 0; i < teamB.length; i++) {
      for (var j = i + 1; j < teamB.length; j++) {
        var a = teamB[i], b = teamB[j];
        if (a == null || b == null) continue;
        state.partnerCount[a][b] += delta;
        state.partnerCount[b][a] += delta;
      }
    }
    for (var i = 0; i < teamA.length; i++) {
      for (var j = 0; j < teamB.length; j++) {
        var a = teamA[i], b = teamB[j];
        if (a == null || b == null) continue;
        state.opponentCount[a][b] += delta;
        state.opponentCount[b][a] += delta;
      }
    }
  },

  // Read the player at a given (round, slot).
  _getPlayerAtSlot: function(state, r, slot) {
    if (slot.bench) return state.benchByRound[r][slot.pos];
    var game = state.games[r * state.gamesPerRound + slot.game];
    if (slot.team === 'A') return game.teamA[slot.pos];
    return game.teamB[slot.pos];
  },

  // Remove a player from a slot, updating counts and positions.
  _removeFromSlot: function(state, r, pid, slot) {
    if (slot.bench) {
      state.benchByRound[r][slot.pos] = null;
      state.benchCount[pid]--;
      delete state.positions[r][pid];
      return;
    }
    var game = state.games[r * state.gamesPerRound + slot.game];
    var myTeam = slot.team === 'A' ? game.teamA : game.teamB;
    var otherTeam = slot.team === 'A' ? game.teamB : game.teamA;
    for (var i = 0; i < myTeam.length; i++) {
      if (i === slot.pos) continue;
      var tm = myTeam[i];
      if (tm == null) continue;
      state.partnerCount[pid][tm]--;
      state.partnerCount[tm][pid]--;
    }
    for (var j = 0; j < otherTeam.length; j++) {
      var op = otherTeam[j];
      if (op == null) continue;
      state.opponentCount[pid][op]--;
      state.opponentCount[op][pid]--;
    }
    myTeam[slot.pos] = null;
    delete state.positions[r][pid];
  },

  // Add a player to a slot, updating counts and positions.
  _addToSlot: function(state, r, pid, slot) {
    if (slot.bench) {
      state.benchByRound[r][slot.pos] = pid;
      state.benchCount[pid]++;
      state.positions[r][pid] = { bench: true, pos: slot.pos };
      return;
    }
    var game = state.games[r * state.gamesPerRound + slot.game];
    var myTeam = slot.team === 'A' ? game.teamA : game.teamB;
    var otherTeam = slot.team === 'A' ? game.teamB : game.teamA;
    myTeam[slot.pos] = pid;
    state.positions[r][pid] = { game: slot.game, team: slot.team, pos: slot.pos };
    for (var i = 0; i < myTeam.length; i++) {
      if (i === slot.pos) continue;
      var tm = myTeam[i];
      if (tm == null) continue;
      state.partnerCount[pid][tm]++;
      state.partnerCount[tm][pid]++;
    }
    for (var j = 0; j < otherTeam.length; j++) {
      var op = otherTeam[j];
      if (op == null) continue;
      state.opponentCount[pid][op]++;
      state.opponentCount[op][pid]++;
    }
  },

  // Apply a within-round swap. `move` is its own inverse, so re-apply to undo.
  _applySwap: function(state, move) {
    var r = move.round;
    var pA = this._getPlayerAtSlot(state, r, move.slotA);
    var pB = this._getPlayerAtSlot(state, r, move.slotB);
    if (pA === pB) return;
    this._removeFromSlot(state, r, pA, move.slotA);
    this._removeFromSlot(state, r, pB, move.slotB);
    this._addToSlot(state, r, pA, move.slotB);
    this._addToSlot(state, r, pB, move.slotA);
  },

  // Propose a within-round swap of two distinct slots. Filters no-ops
  // (same slot, or both in the same team of the same game).
  _proposeMove: function(state, rng) {
    var r = Math.floor(rng() * state.rounds);
    var slots = state.roundSlotList[r];
    if (slots.length < 2) return null;
    var iA = Math.floor(rng() * slots.length);
    var iB = Math.floor(rng() * (slots.length - 1));
    if (iB >= iA) iB++;
    var slotA = slots[iA];
    var slotB = slots[iB];
    // Same-team swap inside one game does nothing.
    if (!slotA.bench && !slotB.bench && slotA.game === slotB.game && slotA.team === slotB.team) {
      return null;
    }
    return { round: r, slotA: slotA, slotB: slotB };
  },

  // Compute the lexicographic objective tuple.
  // Lower is better on the first differing component.
  _lexTuple: function(state) {
    var ids = state.playerIds;
    var N = state.N;

    var maxPartner = 0, totalPartnerRepeats = 0;
    var maxOpp = 0, totalOppRepeats = 0;
    for (var i = 0; i < N; i++) {
      var a = ids[i];
      for (var j = i + 1; j < N; j++) {
        var b = ids[j];
        var pc = state.partnerCount[a][b] || 0;
        if (pc > maxPartner) maxPartner = pc;
        if (pc > 1) totalPartnerRepeats += pc - 1;
        var oc = state.opponentCount[a][b] || 0;
        if (oc > maxOpp) maxOpp = oc;
        if (oc > 1) totalOppRepeats += oc - 1;
      }
    }

    // Games-played spread = (base + new games) max − min. New games per player
    // = rounds − benchCount (everyone is in every round, playing or benching).
    var minG = Infinity, maxG = -Infinity;
    var baseG = state.baseGamesPlayed || {};
    for (var k = 0; k < N; k++) {
      var id = ids[k];
      var newGames = state.rounds - (state.benchCount[id] || 0);
      var totalG = (baseG[id] || 0) + newGames;
      if (totalG < minG) minG = totalG;
      if (totalG > maxG) maxG = totalG;
    }
    var spread = maxG - minG;

    var maxConsec = 0;
    for (var p = 0; p < N; p++) {
      var id = ids[p];
      var streak = 0;
      for (var rr = 0; rr < state.rounds; rr++) {
        var pos = state.positions[rr][id];
        if (pos && pos.bench) {
          streak++;
          if (streak > maxConsec) maxConsec = streak;
        } else {
          streak = 0;
        }
      }
    }

    // Solo (1-vs-2) fairness — in 2v1 games one player plays alone against
    // two. With tight configs (e.g. 15 players on 4 courts = 3×2v2 + 1×2v1
    // per round) there's a solo slot every round and it MUST be spread
    // evenly, otherwise the same few players keep getting the short end.
    var maxSolo = 0, totalSoloRepeats = 0;
    var baseSolo = state.baseSolo || {};
    var soloCount = {};
    for (var si = 0; si < ids.length; si++) soloCount[ids[si]] = baseSolo[ids[si]] || 0;
    // 1v1 fairness — mirrors solo tracking. At configs like 14p/4c (one 1v1
    // per round) SA must spread the short format evenly and avoid placing
    // the same player in 1v1 in back-to-back rounds.
    var max1v1 = 0, total1v1Repeats = 0, maxConsec1v1 = 0;
    var base1v1 = state.baseOneVOne || {};
    var count1v1 = {};
    var rounds1v1 = {}; // pid -> { round -> true } for this SA state's new games
    for (var oi = 0; oi < ids.length; oi++) {
      count1v1[ids[oi]] = base1v1[ids[oi]] || 0;
      rounds1v1[ids[oi]] = {};
    }
    for (var sgi = 0; sgi < state.games.length; sgi++) {
      var sgm = state.games[sgi];
      var aLen = 0, bLen = 0, aSolo = null, bSolo = null;
      for (var sk = 0; sk < sgm.teamA.length; sk++) if (sgm.teamA[sk] != null) { aLen++; aSolo = sgm.teamA[sk]; }
      for (var sk2 = 0; sk2 < sgm.teamB.length; sk2++) if (sgm.teamB[sk2] != null) { bLen++; bSolo = sgm.teamB[sk2]; }
      if (aLen === 1 && bLen === 2 && aSolo != null) soloCount[aSolo]++;
      else if (bLen === 1 && aLen === 2 && bSolo != null) soloCount[bSolo]++;
      else if (aLen === 1 && bLen === 1 && aSolo != null && bSolo != null) {
        count1v1[aSolo]++;
        count1v1[bSolo]++;
        var rIdx1 = Math.floor(sgi / state.gamesPerRound);
        rounds1v1[aSolo][rIdx1] = true;
        rounds1v1[bSolo][rIdx1] = true;
      }
    }
    for (var spi = 0; spi < ids.length; spi++) {
      var sc = soloCount[ids[spi]];
      if (sc > maxSolo) maxSolo = sc;
      if (sc > 1) totalSoloRepeats += sc - 1;
    }
    // Aggregate 1v1 distribution (max, spread vs min) and consecutive streaks.
    var min1v1 = Infinity;
    for (var oci = 0; oci < ids.length; oci++) {
      var occ = count1v1[ids[oci]];
      if (occ > max1v1) max1v1 = occ;
      if (occ < min1v1) min1v1 = occ;
      if (occ > 1) total1v1Repeats += occ - 1;
    }
    if (min1v1 === Infinity) min1v1 = 0;
    var spread1v1 = max1v1 - min1v1;
    for (var pci = 0; pci < ids.length; pci++) {
      var id1v1 = ids[pci];
      var streak1v1 = 0;
      for (var rc = 0; rc < state.rounds; rc++) {
        if (rounds1v1[id1v1][rc]) {
          streak1v1++;
          if (streak1v1 > maxConsec1v1) maxConsec1v1 = streak1v1;
        } else {
          streak1v1 = 0;
        }
      }
    }

    // Group regrouping — same 4 players play together again (possibly with a
    // different team split). Penalize against committed history and within
    // the current schedule. This is bad UX even when partnerships don't repeat.
    var groupRepeats = 0;
    var seenGroups = {};
    var baseGroups = state.baseGroups || {};
    for (var gi = 0; gi < state.games.length; gi++) {
      var gm = state.games[gi];
      var all4 = gm.teamA.concat(gm.teamB);
      if (all4.length !== 4) continue;
      // Skip games with nulls (incomplete) — shouldn't happen at tuple-compute time
      var hasNull = false;
      for (var kk = 0; kk < all4.length; kk++) if (all4[kk] == null) { hasNull = true; break; }
      if (hasNull) continue;
      var gkey = all4.slice().sort().join(',');
      if (baseGroups[gkey]) groupRepeats++;
      if (seenGroups[gkey]) groupRepeats++;
      seenGroups[gkey] = true;
    }

    // Auto-assign "stuck" count: for every possible "first finisher" in round
    // r-1, does at least one game in round r exist that's disjoint from the
    // other round-r-1 games (still playing)? Count failures. For the test
    // case of one court finishing mid-round, we need this specific coverage —
    // not just "some game fits some scenario" but "every scenario has a fit".
    var stuck = 0;
    var gpr = state.gamesPerRound;
    for (var r = 1; r < state.rounds; r++) {
      var prevBase = (r - 1) * gpr;
      var currBase = r * gpr;
      for (var prev = 0; prev < gpr; prev++) {
        // Players still playing if game `prev` finishes first
        var stillPlaying = {};
        for (var o = 0; o < gpr; o++) {
          if (o === prev) continue;
          var og = state.games[prevBase + o];
          for (var k = 0; k < og.teamA.length; k++) {
            if (og.teamA[k] != null) stillPlaying[og.teamA[k]] = true;
          }
          for (var k2 = 0; k2 < og.teamB.length; k2++) {
            if (og.teamB[k2] != null) stillPlaying[og.teamB[k2]] = true;
          }
        }
        // Look for any round-r game that can be assigned now (disjoint from stillPlaying)
        var foundFit = false;
        for (var g = 0; g < gpr; g++) {
          var curr = state.games[currBase + g];
          var currPids = curr.teamA.concat(curr.teamB);
          var conflict = false;
          for (var cp = 0; cp < currPids.length; cp++) {
            if (currPids[cp] == null) continue;
            if (stillPlaying[currPids[cp]]) { conflict = true; break; }
          }
          if (!conflict) { foundFit = true; break; }
        }
        if (!foundFit) stuck++;
      }
    }

    var unfulfilled = 0;
    for (var q = 0; q < N; q++) {
      var pl = state.present[q];
      if (!Array.isArray(pl.wishedPartners)) continue;
      for (var w = 0; w < pl.wishedPartners.length; w++) {
        var wid = pl.wishedPartners[w];
        if (pl.wishesFulfilled && pl.wishesFulfilled.indexOf(wid) !== -1) continue;
        if (!state.partnerCount[pl.id] || !(wid in state.partnerCount[pl.id])) continue;
        if ((state.partnerCount[pl.id][wid] || 0) === 0) unfulfilled++;
      }
    }

    // Solo / 1v1 fairness lead the tuple. In tight configs (e.g. 15p/4c = one
    // 2v1 per round, or 14p/4c = one 1v1 per round) a player stuck in the
    // odd format repeatedly is far more visible than a partner repeat among
    // 60+ partnerships, so format-fairness outweighs partner/opponent repeats.
    //
    // For 1v1: minimize max count first, then spread (max − min), then
    // consecutive streaks. This gets the fair distribution (every player
    // within 1 slot of each other) without forcing same-player back-to-back.
    //
    // Group repeats (same 4 players in a game again) rank above opponent
    // repeats — "we're all on this court again" is very noticeable, while
    // "that same person is across the net" barely registers if the partners
    // keep changing.
    return [maxSolo, totalSoloRepeats, max1v1, spread1v1, total1v1Repeats, maxConsec1v1, maxPartner, totalPartnerRepeats, groupRepeats, maxOpp, totalOppRepeats, spread, maxConsec, stuck, unfulfilled];
  },

  _lexCmp: function(a, b) {
    for (var i = 0; i < a.length; i++) {
      if (a[i] < b[i]) return -1;
      if (a[i] > b[i]) return 1;
    }
    return 0;
  },

  // Snapshot the mutable parts of state so we can restore after a rejected move.
  _snapshotState: function(state) {
    var snap = {
      games: state.games.map(function(g) {
        return { round: g.round, teamA: g.teamA.slice(), teamB: g.teamB.slice() };
      }),
      benchByRound: state.benchByRound.map(function(b) { return b.slice(); }),
      positions: state.positions.map(function(p) {
        var c = {};
        Object.keys(p).forEach(function(k) {
          var v = p[k];
          c[k] = { game: v.game, team: v.team, pos: v.pos, bench: v.bench };
        });
        return c;
      }),
      partnerCount: {},
      opponentCount: {},
      benchCount: {}
    };
    Object.keys(state.partnerCount).forEach(function(id) {
      snap.partnerCount[id] = Object.assign({}, state.partnerCount[id]);
      snap.opponentCount[id] = Object.assign({}, state.opponentCount[id]);
      snap.benchCount[id] = state.benchCount[id];
    });
    return snap;
  },

  _restoreState: function(state, snap) {
    state.games = snap.games.map(function(g) {
      return { round: g.round, teamA: g.teamA.slice(), teamB: g.teamB.slice() };
    });
    state.benchByRound = snap.benchByRound.map(function(b) { return b.slice(); });
    state.positions = snap.positions.map(function(p) {
      var c = {};
      Object.keys(p).forEach(function(k) {
        var v = p[k];
        c[k] = { game: v.game, team: v.team, pos: v.pos, bench: v.bench };
      });
      return c;
    });
    state.partnerCount = {};
    state.opponentCount = {};
    state.benchCount = {};
    Object.keys(snap.partnerCount).forEach(function(id) {
      state.partnerCount[id] = Object.assign({}, snap.partnerCount[id]);
      state.opponentCount[id] = Object.assign({}, snap.opponentCount[id]);
      state.benchCount[id] = snap.benchCount[id];
    });
  },

  // SA main loop: stochastic hill-climb with lateral moves and stagnation restarts.
  // The annealing loop is split into begin / step / finish so the UI can run
  // it in time-boxed slices and keep painting (#96). _runSA() runs it in one
  // go for tests and scripts; both paths consume the RNG identically, so the
  // result is the same for the same inputs.
  _saBegin: function(state, rng, maxIters) {
    var currentTuple = this._lexTuple(state);
    return {
      state: state,
      rng: rng,
      maxIters: maxIters,
      iter: 0,
      currentTuple: currentTuple,
      bestTuple: currentTuple.slice(),
      bestSnap: this._snapshotState(state),
      stagnant: 0,
      stagnantLimit: Math.max(500, Math.floor(maxIters / 10))
    };
  },

  // Run up to `n` iterations, stopping early once `deadline` (ms timestamp)
  // has passed. Returns true when all iterations are done.
  _saStep: function(ctx, n, deadline) {
    var state = ctx.state;
    var rng = ctx.rng;
    var end = Math.min(ctx.maxIters, ctx.iter + (n || ctx.maxIters));
    for (; ctx.iter < end; ctx.iter++) {
      if (deadline && (ctx.iter & 63) === 0 && Date.now() > deadline) break;
      var move = this._proposeMove(state, rng);
      if (!move) continue;
      this._applySwap(state, move);
      var newTuple = this._lexTuple(state);
      var cmp = this._lexCmp(newTuple, ctx.currentTuple);
      if (cmp < 0) {
        ctx.currentTuple = newTuple;
        ctx.stagnant = 0;
        if (this._lexCmp(newTuple, ctx.bestTuple) < 0) {
          ctx.bestTuple = newTuple.slice();
          ctx.bestSnap = this._snapshotState(state);
        }
      } else if (cmp === 0) {
        // Lateral move — accept with 50% probability to escape plateaus.
        if (rng() < 0.5) {
          ctx.currentTuple = newTuple;
        } else {
          this._applySwap(state, move);
        }
        ctx.stagnant++;
      } else {
        this._applySwap(state, move);
        ctx.stagnant++;
      }

      if (ctx.stagnant >= ctx.stagnantLimit) {
        // Restart from best seen, perturb with a few random swaps.
        this._restoreState(state, ctx.bestSnap);
        ctx.currentTuple = ctx.bestTuple.slice();
        for (var p = 0; p < 3; p++) {
          var pm = this._proposeMove(state, rng);
          if (pm) this._applySwap(state, pm);
        }
        ctx.currentTuple = this._lexTuple(state);
        ctx.stagnant = 0;
      }
    }
    return ctx.iter >= ctx.maxIters;
  },

  // Always return the best state seen.
  _saFinish: function(ctx) {
    if (this._lexCmp(ctx.currentTuple, ctx.bestTuple) > 0) {
      this._restoreState(ctx.state, ctx.bestSnap);
    }
  },

  _runSA: function(state, rng, maxIters) {
    var ctx = this._saBegin(state, rng, maxIters);
    this._saStep(ctx);
    this._saFinish(ctx);
  }
};

// ============================================================
// RATINGS: Love All only, not in Badmixton Flow. Kept outside the copied
// block above so that block still diffs clean against its source.
//
// With state.rating (player id -> integer rating) set, the objective gets two
// more criteria, both lower-is-better and both blind to which end of the
// scale is the strong one:
//   level    sum over games of (highest rating - lowest rating) squared
//            plus, for a 2v2 game, (team A rating sum - team B rating sum)
//            squared. One number, so a court of close levels and two even
//            teams trade against each other; ranked one after the other,
//            the team sums only broke ties and stayed uneven. Squared, so
//            one 5-vs-1 court costs more than two 3-vs-1 courts.
//   balance  sum over 2v2 games of |team A rating sum - team B rating sum|,
//            a tie-break.
// They rank below partner repeats, group repeats and equal games per player,
// and above opponent repeats: close levels on a court mean the same people
// face each other more often. OPP_CAP bounds that: meeting one opponent more
// than OPP_CAP times still loses to any schedule that avoids it.
//
// Without ratings the tuple is the copied one, so a schedule for a given
// input and salt is the same as before ratings existed.
// ============================================================
App.Gen.OPP_CAP = 4;
App.Gen._baseLexTuple = App.Gen._lexTuple;

App.Gen._ratingTerms = function(state) {
  var rating = state.rating;
  var level = 0, balance = 0;
  for (var i = 0; i < state.games.length; i++) {
    var g = state.games[i];
    var lo = Infinity, hi = -Infinity, sumA = 0, sumB = 0, nA = 0, nB = 0, v, k;
    for (k = 0; k < g.teamA.length; k++) {
      if (g.teamA[k] == null) continue;
      v = rating[g.teamA[k]]; sumA += v; nA++;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    for (k = 0; k < g.teamB.length; k++) {
      if (g.teamB[k] == null) continue;
      v = rating[g.teamB[k]]; sumB += v; nB++;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    if (hi > lo) level += (hi - lo) * (hi - lo);
    if (nA === 2 && nB === 2) {
      var diff = Math.abs(sumA - sumB);
      level += diff * diff;
      balance += diff;
    }
  }
  return [level, balance];
};

// Times a pair stays partners in two rounds in a row. Love All only, with or
// without ratings. The copied objective counts how often a pair partners but
// not when, so with 8 players it left the same pair together back-to-back
// two or three times a session.
App.Gen._backToBack = function(state) {
  var count = 0;
  var gpr = state.gamesPerRound;
  for (var r = 1; r < state.rounds; r++) {
    var prev = state.positions[r - 1];
    for (var g = 0; g < gpr; g++) {
      var gm = state.games[r * gpr + g];
      for (var side = 0; side < 2; side++) {
        var team = side === 0 ? gm.teamA : gm.teamB;
        if (team.length !== 2 || team[0] == null || team[1] == null) continue;
        var pa = prev[team[0]], pb = prev[team[1]];
        if (pa && pb && !pa.bench && !pb.bench && pa.game === pb.game && pa.team === pb.team) count++;
      }
    }
  }
  return count;
};
// How many criteria of the copied tuple rank above back-to-back partners:
// the six about 2v1 and 1v1 slots. It sits above the partner-repeat counts on
// purpose. Right below them it cleared 8 and more players but not 4 players
// on 12 rounds, where every way out of a back-to-back pair first makes one
// pairing more frequent than the others; in the draws measured, ranking it
// first cost no extra partner repeats.
App.Gen.BACK_TO_BACK_AT = 6;

App.Gen._lexTuple = function(state) {
  var base = this._baseLexTuple(state);
  var at = this.BACK_TO_BACK_AT;
  var b2b = [this._backToBack(state)];
  if (!state.rating) return base.slice(0, at).concat(b2b, base.slice(at));
  var t = base;
  // t: 0-5 solo and 1v1 fairness, 6 maxPartner, 7 partner repeats, 8 group
  // repeats, 9 maxOpp, 10 opponent repeats, 11 games spread, 12 consecutive
  // benches, 13 stuck, 14 unfulfilled wishes.
  // Games spread (max - min) moves above the rating terms, followed by the
  // sum of squared bench counts: max - min alone changes too rarely to pull
  // the climb back once the finer-grained gap term sits right under it.
  var benchSq = 0;
  for (var i = 0; i < state.N; i++) {
    var bc = state.benchCount[state.playerIds[i]] || 0;
    benchSq += bc * bc;
  }
  var r = this._ratingTerms(state);
  return t.slice(0, at).concat(b2b, t.slice(at, 9),
    [t[11], benchSq, t[12], Math.max(t[9], this.OPP_CAP), r[0], r[1], t[9], t[10], t[13], t[14]]);
};

// Player id -> integer rating (hundredths, so sums stay exact) for the
// annealing, or null when nobody is rated. An unrated player gets the median
// of the entered ratings.
// One exception: when every entered rating is the same number, it says
// nothing about level and marks a group instead ("Ola #1", "Kuba #1" and
// nobody else rated: two friends who want to share a court). The unrated
// players then get a different value, so the group is drawn together. How
// far apart the two values are makes no difference to the schedule.
App.ratingMap = function(players, ratings) {
  var known = (ratings || []).filter(function(v) { return typeof v === 'number' && isFinite(v); })
    .map(function(v) { return Math.round(v * 100); })
    .sort(function(a, b) { return a - b; });
  if (known.length === 0) return null;
  var mid = known.length >> 1;
  var median = known.length % 2 ? known[mid] : Math.round((known[mid - 1] + known[mid]) / 2);
  if (known[0] === known[known.length - 1]) median += 100;
  var map = {};
  players.forEach(function(p, i) {
    var v = ratings[i];
    map[p.id] = typeof v === 'number' && isFinite(v) ? Math.round(v * 100) : median;
  });
  return map;
};

// ============================================================
// SCHEDULE
// ============================================================

// Everything the annealing needs, or null when no game can be formed.
// `input` is { names, courts, rounds } plus an optional `ratings` array
// parallel to `names` (number or null), see App.ratingMap.
App._prepare = function(input, salt) {
  var players = input.names.map(function(name, i) {
    return { id: 'p' + (i + 1), number: i + 1, name: name };
  });
  var gameSizes = App.Gen._computeRoundFormat(players.length, input.courts.length);
  if (gameSizes.length === 0 || !(input.rounds >= 1)) return null;

  var rng = App.Gen._seededRandom(App.Gen._computeSeed(input.names, input.courts, input.rounds, salt));
  var seedData = App.Gen._seedSchedule(players, gameSizes, input.rounds, rng);
  var state = App.Gen._initSAState(seedData, {}, {}, players, gameSizes, input.rounds);
  state.rating = App.ratingMap(players, input.ratings);
  var iterations = Math.max(2000, Math.min(20000, gameSizes.length * input.rounds * 400));
  return { state: state, rng: rng, iterations: iterations, players: players, courts: input.courts.slice() };
};

// Turn the optimized state into the schedule object the page renders:
// { players: [{ id, number, name }], courts: [n], rounds: [{ games: [{ court, teamA, teamB }], bench }] }
// Games take courts by position within the round.
App._build = function(prep) {
  var st = prep.state;
  var gpr = st.gamesPerRound;
  var order = {};
  prep.players.forEach(function(p) { order[p.id] = p.number; });
  function clean(arr) { return arr.filter(function(x) { return x != null; }); }
  var rounds = [];
  for (var r = 0; r < st.rounds; r++) {
    var games = [];
    for (var g = 0; g < gpr; g++) {
      var gm = st.games[r * gpr + g];
      games.push({ court: prep.courts[g], teamA: clean(gm.teamA), teamB: clean(gm.teamB) });
    }
    var bench = clean(st.benchByRound[r]).sort(function(a, b) { return order[a] - order[b]; });
    rounds.push({ games: games, bench: bench });
  }
  return { players: prep.players, courts: prep.courts, rounds: rounds };
};

// Synchronous generation (tests, scripts). Same input and salt give the same schedule.
App.generate = function(input, salt) {
  var prep = App._prepare(input, salt);
  if (!prep) return null;
  App.Gen._runSA(prep.state, prep.rng, prep.iterations);
  return App._build(prep);
};

// Same result as generate(), computed in ~30 ms slices so the page keeps
// painting. onProgress(fraction) after every slice, onDone(schedule|null) once.
App.generateAsync = function(input, salt, onProgress, onDone) {
  var prep = App._prepare(input, salt);
  if (!prep) { onDone(null); return; }
  var ctx = App.Gen._saBegin(prep.state, prep.rng, prep.iterations);
  function slice() {
    var finished = App.Gen._saStep(ctx, 0, Date.now() + 30);
    if (onProgress) onProgress(ctx.iter / ctx.maxIters);
    if (!finished) { setTimeout(slice, 0); return; }
    App.Gen._saFinish(ctx);
    onDone(App._build(prep));
  }
  setTimeout(slice, 0);
};

// Games per player and the range across players.
App.stats = function(schedule) {
  var games = {};
  schedule.players.forEach(function(p) { games[p.id] = 0; });
  schedule.rounds.forEach(function(round) {
    round.games.forEach(function(g) {
      g.teamA.concat(g.teamB).forEach(function(id) { games[id]++; });
    });
  });
  var counts = schedule.players.map(function(p) { return games[p.id]; });
  return {
    games: games,
    min: Math.min.apply(null, counts),
    max: Math.max.apply(null, counts)
  };
};

App.isSchedule = function(s) {
  return !!s && Array.isArray(s.players) && Array.isArray(s.courts) && Array.isArray(s.rounds) &&
    s.rounds.every(function(r) { return r && Array.isArray(r.games) && Array.isArray(r.bench); });
};

// ============================================================
// RENDERING (pure: returns strings)
// ============================================================

// Line under the form: "13 graczy · 3 korty · 3 gry na rundę · na pauzie: 1"
App.infoText = function(input) {
  var parts = [];
  var n = input.names.length;
  if (n > 0) parts.push(App.i18n.plural(n, 'players'));
  if (n >= 2 && !input.courtsError) {
    var fmt = App.roundFormat(n, input.courts.length);
    parts.push(App.i18n.plural(input.courts.length, 'courts'));
    parts.push(App.i18n.plural(fmt.games, 'gamesPerRound'));
    if (fmt.bench > 0) parts.push(App.t('benchPerRound') + fmt.bench);
  }
  var rated = (input.ratings || []).filter(function(v) { return v != null; }).length;
  if (rated > 0) parts.push(App.t('rated') + rated + '/' + n);
  var text = parts.join(' · ');
  if (input.duplicates.length > 0) {
    text += (text ? ' · ' : '') + App.t('duplicates') + input.duplicates.join(', ');
  }
  return text;
};

App.errorText = function(key) {
  var limit = { errTooManyPlayers: App.LIMITS.maxPlayers, errTooManyCourts: App.LIMITS.maxCourts, errRounds: App.LIMITS.maxRounds }[key];
  return App.t(key).replace('{n}', limit);
};

// "Love All - Harmonogram gier dla 13 graczy": the document title while a
// schedule is shown, so the browser's print header and the PDF file name carry it.
App.titleText = function(schedule) {
  return 'Love All - ' + App.t('scheduleTitle') + ' ' + App.t('forPrefix') + ' ' +
    App.i18n.plural(schedule.players.length, 'playersFor');
};

// The schedule table grouped by rounds: round, court, team A, team B, an
// empty score cell for handwriting, and a bench column when anyone sits out.
App.scheduleHtml = function(schedule) {
  var t = App.t;
  var esc = App.esc;
  var byId = {};
  schedule.players.forEach(function(p) { byId[p.id] = p; });
  function names(ids, sep) {
    return ids.map(function(id) { return byId[id] ? esc(byId[id].name) : '?'; }).join(sep);
  }

  var hasBench = schedule.rounds.some(function(r) { return r.bench.length > 0; });

  // When someone sits out, keep each team on one line. Under auto table
  // layout a long bench list otherwise claims most of the row and squeezes
  // the team names into two or three lines; with the teams unbreakable the
  // bench list wraps in what is left and uses the height of its round.
  // Not for very long names (a team wider than about 30 letters still wraps,
  // so two team columns, the score and the bench fit an A4 page; a capital
  // letter counts as 1.35) and not on narrow screens (styles.css).
  var tableClass = 'schedule';
  if (hasBench) {
    var widest = 0;
    schedule.rounds.forEach(function(round) {
      round.games.forEach(function(g) {
        [g.teamA, g.teamB].forEach(function(team) {
          var width = 3 * (team.length - 1);
          team.forEach(function(id) {
            var name = byId[id] ? byId[id].name : '?';
            width += name.length + 0.35 * (name.match(/\p{Lu}/gu) || []).length;
          });
          if (width > widest) widest = width;
        });
      });
    });
    if (widest <= 30) tableClass += ' teams-nowrap';
  }
  var rows = '';
  schedule.rounds.forEach(function(round, ri) {
    var lastRound = ri === schedule.rounds.length - 1;
    var span = round.games.length;
    var spanClass = lastRound ? '' : ' round-end';
    round.games.forEach(function(g, gi) {
      var classes = [];
      if (gi === span - 1 && !lastRound) classes.push('round-end');
      if (ri % 2 === 1) classes.push('round-tint');
      rows += '<tr' + (classes.length ? ' class="' + classes.join(' ') + '"' : '') + '>';
      if (gi === 0) {
        rows += '<th scope="row" class="round-cell' + spanClass + '" rowspan="' + span + '">' +
          esc(t('roundPrefix') + (ri + 1)) + '</th>';
      }
      rows += '<td class="court-cell">' + esc(t('courtPrefix') + g.court) + '</td>' +
        '<td class="team-a">' + names(g.teamA, ' + ') + '</td>' +
        '<td class="team-b">' + names(g.teamB, ' + ') + '</td>' +
        '<td class="score-cell"></td>';
      if (hasBench && gi === 0) {
        rows += '<td class="bench-cell' + spanClass + '" rowspan="' + span + '">' + names(round.bench, ', ') + '</td>';
      }
      rows += '</tr>';
    });
  });

  var st = App.stats(schedule);
  var range = st.min === st.max ? String(st.min) : st.min + '–' + st.max;
  var created = schedule.created ? new Date(schedule.created).toLocaleString(App.i18n.lang === 'pl' ? 'pl-PL' : undefined) : '';

  // The app name is in the page header on screen; on paper the header is
  // hidden, so the heading carries it there.
  return '<h2 id="resultTitle"><span class="print-only">Love All - </span>' + esc(t('scheduleTitle')) +
      ' <span class="subtitle">' + esc(t('forPrefix') + ' ' + App.i18n.plural(schedule.players.length, 'playersFor')) + '</span></h2>' +
    '<div class="table-wrap"><table class="' + tableClass + '" aria-labelledby="resultTitle"><thead><tr>' +
      '<th scope="col" class="round-cell">#</th>' +
      '<th scope="col" class="court-cell">' + esc(t('colCourt')) + '</th>' +
      '<th scope="col">' + esc(t('colTeam')) + ' A</th>' +
      '<th scope="col">' + esc(t('colTeam')) + ' B</th>' +
      '<th scope="col" class="score-cell">' + esc(t('colScore')) + '</th>' +
      (hasBench ? '<th scope="col">' + esc(t('colBench')) + '</th>' : '') +
    '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<p class="summary">' + esc(t('gamesPerPlayer') + range) + '</p>' +
    '<p class="print-footer"><a href="' + esc(App.URL) + '">' +
      esc(App.URL.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</a> · ' + esc(App.VERSION) +
      (created ? ' · ' + esc(created) : '') + '</p>';
};

// ============================================================
// UI (browser only)
// ============================================================
App.UI = {
  schedule: null,
  busy: false,

  init: function() {
    var self = this;
    var ids = ['names', 'courts', 'rounds', 'info', 'error', 'form', 'btnGenerate', 'btnPrint', 'progress', 'result',
      'btnInfo', 'infoDialog', 'btnInfoClose', 'appVersion', 'swapNames', 'trimLastName', 'btnReset', 'linkHelp'];
    this.el = {};
    ids.forEach(function(id) { self.el[id] = document.getElementById(id); });
    this.el.appVersion.textContent = App.VERSION;

    try {
      var lang = localStorage.getItem(App.LANG_KEY);
      if (lang && App.i18n.translations[lang]) App.i18n.lang = lang;
    } catch (e) { /* storage unavailable: keep the default language */ }

    this.restore();
    this.applyLang();

    ['names', 'courts', 'rounds', 'swapNames', 'trimLastName'].forEach(function(id) {
      self.el[id].addEventListener(self.el[id].type === 'checkbox' ? 'change' : 'input', function() {
        self.renderInfo();
        self.save();
      });
    });
    this.el.form.addEventListener('submit', function(e) {
      e.preventDefault();
      self.generate();
    });
    this.el.btnPrint.addEventListener('click', function() { window.print(); });
    // Fires for the Print button and for the browser's own print command.
    window.addEventListener('beforeprint', function() {
      if (!self.schedule) return;
      App.track('schedule_print', { players: self.schedule.players.length, rounds: self.schedule.rounds.length });
    });
    this.el.btnReset.addEventListener('click', function() { self.reset(); });

    // Info dialog: native <dialog>, so Esc and focus handling come from the browser.
    var dialog = this.el.infoDialog;
    // Opened by the "i" button in the header and by the help link under the players field.
    function openInfo(source) {
      if (dialog.showModal) dialog.showModal();
      else dialog.setAttribute('open', '');
      App.track('help_open', { opened_from: source });
    }
    this.el.btnInfo.addEventListener('click', function() { openInfo('header'); });
    this.el.linkHelp.addEventListener('click', function() { openInfo('hint'); });
    this.el.btnInfoClose.addEventListener('click', function() {
      if (dialog.close) dialog.close();
      else dialog.removeAttribute('open');
    });
    // A click on the backdrop lands on the dialog element itself.
    dialog.addEventListener('click', function(e) {
      if (e.target === dialog && dialog.close) dialog.close();
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function(btn) {
      btn.addEventListener('click', function() {
        App.i18n.lang = btn.getAttribute('data-lang');
        try { localStorage.setItem(App.LANG_KEY, App.i18n.lang); } catch (e) { /* ignore */ }
        self.applyLang();
        App.track('language_change', { lang: App.i18n.lang });
      });
    });
  },

  readInput: function() {
    return App.readInput(this.el.names.value, this.el.courts.value, this.el.rounds.value,
      { swap: this.el.swapNames.checked, trim: this.el.trimLastName.checked });
  },

  applyLang: function() {
    document.documentElement.lang = App.i18n.lang;
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function(el) {
      el.textContent = App.t(el.getAttribute('data-i18n'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function(btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-lang') === App.i18n.lang ? 'true' : 'false');
    });
    this.el.progress.setAttribute('aria-label', App.t('progressLabel'));
    this.el.btnInfo.setAttribute('aria-label', App.t('infoTooltip'));
    this.el.btnInfo.title = App.t('infoTooltip');
    if (this.busy) this.el.btnGenerate.textContent = App.t('generating');
    if (!this.el.error.hidden) this.showError(this.el.error.getAttribute('data-key'));
    this.renderInfo();
    this.renderResult();
  },

  renderInfo: function() {
    this.el.info.textContent = App.infoText(this.readInput());
  },

  renderResult: function() {
    var has = !!this.schedule;
    this.el.result.hidden = !has;
    this.el.btnPrint.hidden = !has;
    this.el.result.innerHTML = has ? App.scheduleHtml(this.schedule) : '';
    document.title = has ? App.titleText(this.schedule) : 'Love All';
  },

  showError: function(key) {
    this.el.error.hidden = !key;
    this.el.error.setAttribute('data-key', key || '');
    this.el.error.textContent = key ? App.errorText(key) : '';
  },

  setBusy: function(busy) {
    this.busy = busy;
    this.el.btnGenerate.disabled = busy;
    this.el.btnPrint.disabled = busy;
    this.el.btnReset.disabled = busy;
    this.el.btnGenerate.textContent = App.t(busy ? 'generating' : 'generate');
    this.el.progress.hidden = !busy;
    this.el.progress.value = 0;
  },

  // Every press draws a new schedule: the salt is fresh each time.
  generate: function() {
    var self = this;
    if (this.busy) return;
    var input = this.readInput();
    this.showError(input.error);
    if (input.error) { App.track('generate_error', { error: input.error }); return; }
    var nameOpts = { swap: this.el.swapNames.checked, trim: this.el.trimLastName.checked };

    var salt = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    this.setBusy(true);
    App.generateAsync(input, salt, function(fraction) {
      self.el.progress.value = fraction;
    }, function(schedule) {
      self.setBusy(false);
      if (!schedule) { self.showError('errPlayers'); return; }
      schedule.created = Date.now();
      self.schedule = schedule;
      App.track('schedule_generate', App.drawParams(input, nameOpts));
      self.renderResult();
      self.save();
      if (self.el.result.scrollIntoView) self.el.result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  },

  // Back to a first visit: empty player list, default courts, rounds and name
  // options, no schedule, nothing saved. The language stays. Asks first when
  // there is a player list or a schedule to lose.
  reset: function() {
    if (this.busy) return;
    var hasData = this.el.names.value.trim() !== '' || !!this.schedule;
    if (hasData && !window.confirm(App.t('resetConfirm'))) return;
    App.track('schedule_reset', { had_schedule: yesNo(this.schedule) });
    this.el.names.value = App.DEFAULTS.names;
    this.el.courts.value = App.DEFAULTS.courts;
    this.el.rounds.value = App.DEFAULTS.rounds;
    this.el.swapNames.checked = App.DEFAULTS.swapNames;
    this.el.trimLastName.checked = App.DEFAULTS.trimLastName;
    this.schedule = null;
    this.showError(null);
    this.renderInfo();
    this.renderResult();
    try { localStorage.removeItem(App.STORAGE_KEY); } catch (e) { /* storage unavailable */ }
    this.el.names.focus();
  },

  save: function() {
    try {
      localStorage.setItem(App.STORAGE_KEY, JSON.stringify({
        names: this.el.names.value,
        swapNames: this.el.swapNames.checked,
        trimLastName: this.el.trimLastName.checked,
        courts: this.el.courts.value,
        rounds: this.el.rounds.value,
        schedule: this.schedule
      }));
    } catch (e) { /* storage full or unavailable: the page still works */ }
  },

  restore: function() {
    var data = null;
    try { data = JSON.parse(localStorage.getItem(App.STORAGE_KEY)); } catch (e) { data = null; }
    if (!data || typeof data !== 'object') return;
    if (typeof data.names === 'string') this.el.names.value = data.names;
    if (typeof data.swapNames === 'boolean') this.el.swapNames.checked = data.swapNames;
    if (typeof data.trimLastName === 'boolean') this.el.trimLastName.checked = data.trimLastName;
    if (typeof data.courts === 'string') this.el.courts.value = data.courts;
    if (typeof data.rounds === 'string') this.el.rounds.value = data.rounds;
    if (App.isSchedule(data.schedule)) this.schedule = data.schedule;
  }
};

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function() { App.UI.init(); });
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = App;
}
