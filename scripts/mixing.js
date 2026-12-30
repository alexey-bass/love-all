#!/usr/bin/env node
/* Mixing simulation: how often the same people meet and how well a session
   mixes the players, with and without ratings.

     npm run mixing                         4, 8, 12, 16, 20 players; 8, 10, 12 rounds; 100 draws each
     npm run mixing -- --runs 20            fewer draws
     npm run mixing -- --players 8,13 --rounds 10 --courts 3
     npm run mixing -- --no-gates           print the report only

   Courts default to players / 4 rounded down, so with 4, 8, 12, ... players
   everyone plays every round.

   Every draw gets its own salt and its own ratings (1 to 10, more players in
   the middle). The run without ratings uses the same names and salts and is
   measured against the same ratings, so the two rating-gap columns compare.

   Exits with code 1 when a gate at the bottom of this file fails. */

var path = require('path');
var os = require('os');
var fork = require('child_process').fork;
var App = require(path.resolve(__dirname, '..', 'app.js'));

var DEFAULTS = { players: [4, 8, 12, 16, 20], rounds: [8, 10, 12], runs: 100 };
var RATING_POOL = [1, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 8, 8, 9, 10];
// A court whose strongest and weakest player are this far apart counts as a wide gap.
var WIDE_GAP = 6;

// ------------------------------------------------------------
// One schedule -> numbers
// ------------------------------------------------------------
function measure(schedule, ratings) {
  var N = schedule.players.length;
  var idx = {};
  schedule.players.forEach(function(p, i) { idx[p.id] = i; });
  var partner = [], opponent = [];
  for (var i = 0; i < N; i++) {
    partner.push(new Array(N).fill(0));
    opponent.push(new Array(N).fill(0));
  }
  var partnered = new Array(N).fill(0);   // games a player had a partner in
  var played = new Array(N).fill(0);
  var seenFour = {}, fourRepeats = 0, fours = 0;
  var backToBack = 0, prevPartners = {};
  var partnerships = 0, games = 0, gapSum = 0, wideGaps = 0, teamDiffSum = 0;

  schedule.rounds.forEach(function(round) {
    var nowPartners = {};
    round.games.forEach(function(g) {
      var a = g.teamA.map(function(id) { return idx[id]; });
      var b = g.teamB.map(function(id) { return idx[id]; });
      var all = a.concat(b);
      games++;
      all.forEach(function(p) { played[p]++; });
      [a, b].forEach(function(team) {
        if (team.length !== 2) return;
        partner[team[0]][team[1]]++;
        partner[team[1]][team[0]]++;
        partnered[team[0]]++;
        partnered[team[1]]++;
        partnerships++;
        var key = Math.min(team[0], team[1]) + '+' + Math.max(team[0], team[1]);
        nowPartners[key] = true;
        if (prevPartners[key]) backToBack++;
      });
      a.forEach(function(x) {
        b.forEach(function(y) { opponent[x][y]++; opponent[y][x]++; });
      });
      if (all.length === 4) {
        fours++;
        var fkey = all.slice().sort(function(x, y) { return x - y; }).join(',');
        if (seenFour[fkey]) fourRepeats++;
        seenFour[fkey] = true;
      }
      var vals = all.map(function(p) { return ratings[p]; });
      var gap = Math.max.apply(null, vals) - Math.min.apply(null, vals);
      gapSum += gap;
      if (gap >= WIDE_GAP) wideGaps++;
      if (a.length === 2 && b.length === 2) {
        teamDiffSum += Math.abs(ratings[a[0]] + ratings[a[1]] - ratings[b[0]] - ratings[b[1]]);
      }
    });
    prevPartners = nowPartners;
  });

  var partnerMax = 0, opponentMax = 0, distinctPairs = 0, neverMet = 0, pairs = 0;
  for (var x = 0; x < N; x++) {
    for (var y = x + 1; y < N; y++) {
      pairs++;
      if (partner[x][y] > partnerMax) partnerMax = partner[x][y];
      if (opponent[x][y] > opponentMax) opponentMax = opponent[x][y];
      if (partner[x][y] > 0) distinctPairs++;
      if (partner[x][y] + opponent[x][y] === 0) neverMet++;
    }
  }
  // Per player: share of the partners they could have had, share of the
  // other players they shared a court with.
  var partnerCover = [], metCover = [];
  for (var p = 0; p < N; p++) {
    var hadPartners = 0, met = 0;
    for (var q = 0; q < N; q++) {
      if (q === p) continue;
      if (partner[p][q] > 0) hadPartners++;
      if (partner[p][q] + opponent[p][q] > 0) met++;
    }
    var possible = Math.min(N - 1, partnered[p]);
    if (possible > 0) partnerCover.push(hadPartners / possible);
    metCover.push(N > 1 ? met / (N - 1) : 1);
  }
  function mean(arr) { return arr.length ? arr.reduce(function(s, v) { return s + v; }, 0) / arr.length : 1; }

  return {
    partnerMax: partnerMax,
    opponentMax: opponentMax,
    // share of partnerships with someone the player already partnered
    partnerRepeatShare: partnerships ? (partnerships - distinctPairs) / partnerships : 0,
    backToBack: backToBack,
    fourRepeatShare: fours ? fourRepeats / fours : 0,
    partnerCover: mean(partnerCover),
    partnerCoverWorst: partnerCover.length ? Math.min.apply(null, partnerCover) : 1,
    metCover: mean(metCover),
    metCoverWorst: Math.min.apply(null, metCover),
    neverMetShare: pairs ? neverMet / pairs : 0,
    gamesSpread: Math.max.apply(null, played) - Math.min.apply(null, played),
    gap: games ? gapSum / games : 0,
    wideGapShare: games ? wideGaps / games : 0,
    teamDiff: fours ? teamDiffSum / fours : 0
  };
}

// ------------------------------------------------------------
// One table row: `runs` draws of one configuration
// ------------------------------------------------------------
function runCell(cell) {
  var names = [];
  for (var i = 1; i <= cell.players; i++) names.push('P' + i);
  var courts = [];
  for (var c = 1; c <= cell.courts; c++) courts.push(c);

  var sum = {}, worst = {};
  // "worst" is the highest value, except for the coverage columns
  var lowerIsWorse = { partnerCover: 1, partnerCoverWorst: 1, metCover: 1, metCoverWorst: 1 };
  for (var run = 0; run < cell.runs; run++) {
    var rng = App.Gen._seededRandom((cell.players * 1000003 + run * 7919 + 12345) | 0);
    for (var w = 0; w < 8; w++) rng();
    var ratings = names.map(function() { return RATING_POOL[Math.floor(rng() * RATING_POOL.length)]; });
    var input = { names: names, courts: courts, rounds: cell.rounds };
    if (cell.rated) input.ratings = ratings;
    var m = measure(App.generate(input, 'mix' + run), ratings);
    Object.keys(m).forEach(function(k) {
      sum[k] = (sum[k] || 0) + m[k];
      if (worst[k] === undefined) worst[k] = m[k];
      else worst[k] = lowerIsWorse[k] ? Math.min(worst[k], m[k]) : Math.max(worst[k], m[k]);
    });
  }
  var avg = {};
  Object.keys(sum).forEach(function(k) { avg[k] = sum[k] / cell.runs; });
  return { cell: cell, avg: avg, worst: worst };
}

// ------------------------------------------------------------
// Report
// ------------------------------------------------------------

// The fewest times the most-repeated pair must meet when everyone plays every
// round: a player has `rounds` partner slots (2 x rounds opponent slots) for
// players - 1 other people.
function floorFor(cell, slotsPerRound) {
  if (cell.players % 4 !== 0 || cell.courts * 4 < cell.players) return null;
  return Math.ceil(slotsPerRound * cell.rounds / (cell.players - 1));
}

function pct(v) { return Math.round(v * 100) + '%'; }

var COLUMNS = [
  ['players', function(r) { return r.cell.players; }],
  ['courts', function(r) { return r.cell.courts; }],
  ['rounds', function(r) { return r.cell.rounds; }],
  ['ratings', function(r) { return r.cell.rated ? 'yes' : 'no'; }],
  // same pair as partners: fewest possible / average of the per-draw maximum / worst draw
  ['partner max', function(r) {
    var f = floorFor(r.cell, 1);
    return (f === null ? '-' : f) + ' / ' + r.avg.partnerMax.toFixed(1) + ' / ' + r.worst.partnerMax;
  }],
  ['partner again', function(r) { return pct(r.avg.partnerRepeatShare); }],
  ['back-to-back', function(r) { return r.avg.backToBack.toFixed(1); }],
  ['opponent max', function(r) {
    var f = floorFor(r.cell, 2);
    return (f === null ? '-' : f) + ' / ' + r.avg.opponentMax.toFixed(1) + ' / ' + r.worst.opponentMax;
  }],
  ['same four again', function(r) { return pct(r.avg.fourRepeatShare); }],
  ['partners covered', function(r) { return pct(r.avg.partnerCover) + ' (' + pct(r.worst.partnerCoverWorst) + ')'; }],
  ['met everyone', function(r) { return pct(r.avg.metCover) + ' (' + pct(r.worst.metCoverWorst) + ')'; }],
  ['never met', function(r) { return pct(r.avg.neverMetShare); }],
  ['rating gap', function(r) { return r.avg.gap.toFixed(2); }],
  ['gap ' + WIDE_GAP + '+', function(r) { return pct(r.avg.wideGapShare); }],
  ['team diff', function(r) { return r.avg.teamDiff.toFixed(2); }]
];

var LEGEND = [
  'partner max      one pair as partners in a session: fewest possible / average of the worst pair / worst draw',
  'partner again    share of games where your partner is someone you already partnered',
  'back-to-back     times per session a pair stays partners in two rounds in a row',
  'opponent max     one pair as opponents: fewest possible / average of the worst pair / worst draw',
  'same four again  share of games played by four people who already shared a court',
  'partners covered share of the partners a player could have had that they did have: average (worst player of any draw)',
  'met everyone     share of the other players a player shared a court with: average (worst player of any draw)',
  'never met        share of pairs that never shared a court',
  'rating gap       strongest minus weakest player on a court, average, ratings 1 to 10; "gap ' + WIDE_GAP + '+" is the share of games with ' + WIDE_GAP + ' or more',
  'team diff        difference between the rating sums of the two pairs in a 2v2 game, average'
];

function printReport(rows) {
  var table = [COLUMNS.map(function(c) { return c[0]; })];
  rows.forEach(function(r) { table.push(COLUMNS.map(function(c) { return String(c[1](r)); })); });
  var widths = COLUMNS.map(function(_, i) {
    return Math.max.apply(null, table.map(function(line) { return line[i].length; }));
  });
  table.forEach(function(line, li) {
    var cell = rows[li - 1] && rows[li - 1].cell;
    // blank line between player counts
    if (li > 1 && cell.players !== rows[li - 2].cell.players) console.log('');
    console.log(line.map(function(v, i) { return v.padEnd(widths[i]); }).join('  ').trimEnd());
    if (li === 0) console.log(widths.map(function(w) { return '-'.repeat(w); }).join('  '));
  });
  console.log('\n' + LEGEND.join('\n'));
}

// ------------------------------------------------------------
// Gates: what must hold for a row. Each returns a message or null.
// The limits sit just above what the generator did on 30 Dec 2026 (100 draws
// per row), so a failure means the schedules got worse, not that the run was
// unlucky.
// ------------------------------------------------------------
var GATES = [
  // Partners repeat no more than the head count forces, plus one.
  function(r) {
    var f = floorFor(r.cell, 1);
    if (f === null) return null;
    return r.worst.partnerMax > f + 1 ? 'one pair partnered ' + r.worst.partnerMax + ' times, floor is ' + f : null;
  },
  // With more possible partners than rounds, nobody gets a partner twice.
  function(r) {
    if (floorFor(r.cell, 1) !== 1) return null;
    return r.worst.partnerRepeatShare > 0 ? 'a partner repeated although ' + (r.cell.players - 1) + ' partners cover ' + r.cell.rounds + ' rounds' : null;
  },
  // Nobody keeps a partner for two rounds in a row.
  function(r) {
    return r.avg.backToBack > 0.05 ? 'partners stay together back-to-back ' + r.avg.backToBack.toFixed(2) + ' times per session' : null;
  },
  // Same opponent. The generator is weakest here: it ranks opponents below
  // everything about partners, so the most-repeated pair sits about two above
  // the floor on average and three in the worst draw of a hundred. With
  // ratings the base is App.Gen.OPP_CAP when that is higher.
  function(r) {
    var f = floorFor(r.cell, 2);
    if (f === null) return null;
    var base = r.cell.rated ? Math.max(App.Gen.OPP_CAP, f + 2) : f + 2;
    var avgLimit = base + (r.cell.rated ? 0.5 : 0.2);
    if (r.avg.opponentMax > avgLimit) return 'the most-repeated opponents met ' + r.avg.opponentMax.toFixed(1) + ' times on average, limit is ' + avgLimit;
    return r.worst.opponentMax > base + 1 ? 'one pair faced each other ' + r.worst.opponentMax + ' times, limit is ' + (base + 1) : null;
  },
  // From 8 players up the same four never share a court twice.
  function(r) {
    if (r.cell.players < 8) return null;
    return r.avg.fourRepeatShare > 0.01 ? 'the same four met again in ' + pct(r.avg.fourRepeatShare) + ' of the games' : null;
  },
  // Without ratings a player meets nearly everyone when the session is long
  // enough for it (three court-mates a round, twice the head count in total).
  function(r) {
    if (r.cell.rated || 3 * r.cell.rounds < 2 * (r.cell.players - 1)) return null;
    return r.avg.metCover < 0.97 ? 'a player meets ' + pct(r.avg.metCover) + ' of the others' : null;
  },
  // Ratings keep people apart on purpose (20 players on 8 rounds: a player
  // meets 60% of the others), but not most of them.
  function(r) {
    if (!r.cell.rated) return null;
    return r.avg.metCover < 0.5 ? 'with ratings a player meets only ' + pct(r.avg.metCover) + ' of the others' : null;
  },
  // Ratings must pay for themselves with a smaller gap on the court.
  function(r, rows) {
    if (!r.cell.rated || r.cell.players < 8) return null;
    var plain = rows.filter(function(o) {
      return !o.cell.rated && o.cell.players === r.cell.players && o.cell.rounds === r.cell.rounds;
    })[0];
    if (!plain) return null;
    var limit = (r.cell.players >= 16 ? 0.85 : 0.95) * plain.avg.gap;
    return r.avg.gap > limit ? 'rating gap ' + r.avg.gap.toFixed(2) + ' vs ' + plain.avg.gap.toFixed(2) + ' without ratings' : null;
  },
  // ... and with two pairs of a closer rating sum.
  function(r, rows) {
    if (!r.cell.rated || r.cell.players < 8) return null;
    var plain = rows.filter(function(o) {
      return !o.cell.rated && o.cell.players === r.cell.players && o.cell.rounds === r.cell.rounds;
    })[0];
    if (!plain) return null;
    var limit = (r.cell.players >= 16 ? 0.6 : 0.85) * plain.avg.teamDiff;
    return r.avg.teamDiff > limit ? 'team sum difference ' + r.avg.teamDiff.toFixed(2) + ' vs ' + plain.avg.teamDiff.toFixed(2) + ' without ratings' : null;
  },
  // Everyone plays the same number of games when nobody has to sit out.
  function(r) {
    if (floorFor(r.cell, 1) === null) return null;
    return r.worst.gamesSpread > 0 ? 'games per player differ by ' + r.worst.gamesSpread : null;
  }
];

function checkGates(rows) {
  var failures = [];
  rows.forEach(function(r) {
    GATES.forEach(function(gate) {
      var msg = gate(r, rows);
      if (msg) {
        failures.push(r.cell.players + ' players, ' + r.cell.rounds + ' rounds, ratings ' + (r.cell.rated ? 'yes' : 'no') + ': ' + msg);
      }
    });
  });
  return failures;
}

// ------------------------------------------------------------
// Command line
// ------------------------------------------------------------
function parseArgs(argv) {
  var opts = { players: DEFAULTS.players, rounds: DEFAULTS.rounds, runs: DEFAULTS.runs, courts: null, gates: true, jobs: Math.max(1, os.cpus().length - 1) };
  function list(v) { return String(v).split(',').map(Number).filter(function(n) { return n > 0; }); }
  for (var i = 0; i < argv.length; i++) {
    var arg = argv[i], value = null;
    var eq = arg.indexOf('=');
    if (eq !== -1) { value = arg.slice(eq + 1); arg = arg.slice(0, eq); }
    function next() { return value !== null ? value : argv[++i]; }
    if (arg === '--players') opts.players = list(next());
    else if (arg === '--rounds') opts.rounds = list(next());
    else if (arg === '--runs') opts.runs = parseInt(next(), 10);
    else if (arg === '--courts') opts.courts = parseInt(next(), 10);
    else if (arg === '--jobs') opts.jobs = Math.max(1, parseInt(next(), 10));
    else if (arg === '--no-gates') opts.gates = false;
    else { console.error('Unknown option ' + arg); process.exit(2); }
  }
  return opts;
}

function main() {
  var opts = parseArgs(process.argv.slice(2));
  var cells = [];
  opts.players.forEach(function(players) {
    opts.rounds.forEach(function(rounds) {
      [false, true].forEach(function(rated) {
        cells.push({ players: players, courts: opts.courts || Math.max(1, Math.floor(players / 4)), rounds: rounds, rated: rated, runs: opts.runs });
      });
    });
  });

  var started = Date.now();
  var results = new Array(cells.length);
  var nextCell = 0, running = 0, done = 0;
  // The biggest configurations first, so the pool stays busy to the end.
  var order = cells.map(function(_, i) { return i; }).sort(function(a, b) {
    return cells[b].players * cells[b].rounds - cells[a].players * cells[a].rounds;
  });

  function finish() {
    var rows = results;
    console.log(opts.runs + ' draws per row, ' + ((Date.now() - started) / 1000).toFixed(0) + ' s\n');
    printReport(rows);
    if (!opts.gates) return;
    var failures = checkGates(rows);
    if (failures.length === 0) { console.log('\nGates: all passed'); return; }
    console.log('\nGates failed:\n  ' + failures.join('\n  '));
    process.exitCode = 1;
  }

  function launch() {
    while (running < opts.jobs && nextCell < order.length) {
      (function(index) {
        running++;
        var child = fork(__filename, ['--cell', JSON.stringify(cells[index])]);
        child.on('message', function(res) { results[index] = res; });
        child.on('exit', function(code) {
          running--;
          done++;
          if (code !== 0 || !results[index]) {
            console.error('Worker failed for ' + JSON.stringify(cells[index]));
            process.exit(2);
          }
          if (process.stderr.isTTY) process.stderr.write('\r' + done + '/' + cells.length + ' ');
          if (done === cells.length) {
            if (process.stderr.isTTY) process.stderr.write('\r' + ' '.repeat(12) + '\r');
            finish();
          } else {
            launch();
          }
        });
      })(order[nextCell++]);
    }
  }
  launch();
}

if (require.main === module) {
  var at = process.argv.indexOf('--cell');
  if (at !== -1) {
    process.send(runCell(JSON.parse(process.argv[at + 1])), function() { process.exit(0); });
  } else {
    main();
  }
}

module.exports = { measure: measure, runCell: runCell, checkGates: checkGates };
