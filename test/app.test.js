var { describe, it, beforeEach } = require('node:test');
var assert = require('node:assert');
var fs = require('fs');
var path = require('path');

var App = require('../app.js');

var NAMES = ['Aleks', 'Ola', 'Kuba', 'Ania', 'Marek', 'Kinga', 'Karol', 'Irena', 'Maciej', 'Asia',
  'Hubert', 'Arsen', 'Wojtek', 'Marcin', 'Basia', 'Tomek', 'Ewa', 'Piotr', 'Zosia', 'Jan', 'Magda'];

function input(playerCount, courts, rounds) {
  return { names: NAMES.slice(0, playerCount), courts: courts, rounds: rounds };
}

// Pair counts across the schedule: partners (same team) and opponents.
function pairCounts(schedule) {
  var partner = {};
  var opponent = {};
  function bump(map, a, b) {
    var key = [a, b].sort().join('|');
    map[key] = (map[key] || 0) + 1;
  }
  schedule.rounds.forEach(function(round) {
    round.games.forEach(function(g) {
      if (g.teamA.length === 2) bump(partner, g.teamA[0], g.teamA[1]);
      if (g.teamB.length === 2) bump(partner, g.teamB[0], g.teamB[1]);
      g.teamA.forEach(function(a) { g.teamB.forEach(function(b) { bump(opponent, a, b); }); });
    });
  });
  function max(map) { return Object.keys(map).reduce(function(m, k) { return Math.max(m, map[k]); }, 0); }
  return { maxPartner: max(partner), maxOpponent: max(opponent) };
}

beforeEach(function() {
  App.i18n.lang = 'pl';
});

describe('parseNames', function() {
  it('splits on new lines, commas and semicolons', function() {
    assert.deepStrictEqual(App.parseNames('Aleks\nOla, Kuba;Ania\n\n').names, ['Aleks', 'Ola', 'Kuba', 'Ania']);
  });

  it('trims and collapses whitespace, keeps surnames', function() {
    assert.deepStrictEqual(App.parseNames('  Aleks   B \n\tOla\t').names, ['Aleks B', 'Ola']);
  });

  it('strips list markers pasted from a chat', function() {
    var res = App.parseNames('1. Aleks\n2) Ola\n#3 Kuba\n- Ania\n• Marek\n* Kinga');
    assert.deepStrictEqual(res.names, ['Aleks', 'Ola', 'Kuba', 'Ania', 'Marek', 'Kinga']);
  });

  it('numbers a repeated name and reports it', function() {
    var res = App.parseNames('Ola\nAleks\nola\nOla');
    assert.deepStrictEqual(res.names, ['Ola', 'Aleks', 'ola (2)', 'Ola (3)']);
    assert.deepStrictEqual(res.duplicates, ['ola', 'Ola']);
  });

  it('does not collide with a name that already has a counter', function() {
    assert.deepStrictEqual(App.parseNames('Ola\nOla (2)\nOla').names, ['Ola', 'Ola (2)', 'Ola (3)']);
  });

  it('returns nothing for empty input', function() {
    assert.deepStrictEqual(App.parseNames('').names, []);
    assert.deepStrictEqual(App.parseNames(null).names, []);
  });
});

describe('parseNames with ratings', function() {
  it('reads # and a number after the name', function() {
    var res = App.parseNames('Ola #2\nKuba K #2.5\nAnia #1\nMarek #3.25\nJan');
    assert.deepStrictEqual(res.names, ['Ola', 'Kuba K', 'Ania', 'Marek', 'Jan']);
    assert.deepStrictEqual(res.ratings, [2, 2.5, 1, 3.25, null]);
  });

  it('takes a decimal comma for part of the rating, not for a separator', function() {
    var res = App.parseNames('Ola #1,5, Kuba #2,Ania #3,25\r\nMarek #1,75');
    assert.deepStrictEqual(res.names, ['Ola', 'Kuba', 'Ania', 'Marek']);
    assert.deepStrictEqual(res.ratings, [1.5, 2, 3.25, 1.75]);
  });

  it('takes the rating off before the name options and the list markers apply', function() {
    var res = App.parseNames('1. Lis Aleks #2\n2) Nowak Ola\n#3 Kuba #4', { swap: true, trim: true });
    assert.deepStrictEqual(res.names, ['Aleks L.', 'Ola N.', 'Kuba']);
    assert.deepStrictEqual(res.ratings, [2, null, 4]);
  });

  it('leaves alone what is not a rating', function() {
    var res = App.parseNames('#2\nOla R2\nKuba #R2\nAnia #123\nMarek#2\nJan #2 K\nEwa #T1\nZosia # 2');
    assert.deepStrictEqual(res.names, ['Ola R2', 'Kuba #R2', 'Ania #123', 'Marek#2', 'Jan #2 K', 'Ewa #T1', 'Zosia # 2']);
    assert.deepStrictEqual(res.ratings, [null, null, null, null, null, null, null]);
  });

  it('counts a repeated name without its rating', function() {
    var res = App.parseNames('Ola #1\nOla #3');
    assert.deepStrictEqual(res.names, ['Ola', 'Ola (2)']);
    assert.deepStrictEqual(res.ratings, [1, 3]);
    assert.deepStrictEqual(res.duplicates, ['Ola']);
  });

  it('readInput carries the ratings', function() {
    assert.deepStrictEqual(App.readInput('Ola #2\nKuba', '1', '3').ratings, [2, null]);
  });
});

describe('formatName', function() {
  var fmt = App.formatName;

  it('leaves names alone without options, and one-word names always', function() {
    assert.strictEqual(fmt('Lis Aleks'), 'Lis Aleks');
    assert.strictEqual(fmt('Aleks', { swap: true, trim: true }), 'Aleks');
  });

  it('swaps: the first word goes behind the last', function() {
    assert.strictEqual(fmt('Lis Aleks', { swap: true }), 'Aleks Lis');
    assert.strictEqual(fmt('Kowalska Anna Maria', { swap: true }), 'Anna Maria Kowalska');
  });

  it('trims: the last word is cut to one letter', function() {
    assert.strictEqual(fmt('Aleks Lis', { trim: true }), 'Aleks L.');
    assert.strictEqual(fmt('Anna Maria Kowalska', { trim: true }), 'Anna Maria K.');
    assert.strictEqual(fmt('Jan Kowalski-Nowak', { trim: true }), 'Jan K.');
    assert.strictEqual(fmt('Żaneta żurek', { trim: true }), 'Żaneta Ż.');
  });

  it('keeps a surname that is already one letter', function() {
    assert.strictEqual(fmt('Ola K', { trim: true }), 'Ola K.');
    assert.strictEqual(fmt('Ola K.', { trim: true }), 'Ola K.');
  });

  it('swaps before it trims', function() {
    assert.strictEqual(fmt('Lis Aleks', { swap: true, trim: true }), 'Aleks L.');
    assert.strictEqual(fmt('Kowalska Anna Maria', { swap: true, trim: true }), 'Anna Maria K.');
  });

  it('does not take an emoji or a counter for a surname', function() {
    assert.strictEqual(fmt('Ola 🐶', { trim: true }), 'Ola 🐶');
    assert.strictEqual(fmt('Ola (2)', { swap: true, trim: true }), 'Ola (2)');
    assert.strictEqual(fmt('Ola Kowalska 🐶', { trim: true }), 'Ola K. 🐶');
    assert.strictEqual(fmt('Kowalska Ola 🐶', { swap: true }), 'Ola Kowalska 🐶');
  });
});

describe('parseNames with name options', function() {
  it('cuts surnames to one letter in a pasted list', function() {
    assert.deepStrictEqual(App.parseNames('Aleks Lis\nOla Kowalska\nKuba', { trim: true }).names, ['Aleks L.', 'Ola K.', 'Kuba']);
  });

  it('handles a Surname Firstname list with both options', function() {
    var res = App.parseNames('1. Lis Aleks\n2. Kowalska Ola\n3. Nowak Kuba', { swap: true, trim: true });
    assert.deepStrictEqual(res.names, ['Aleks L.', 'Ola K.', 'Kuba N.']);
    assert.deepStrictEqual(res.duplicates, []);
  });

  it('swaps without trimming', function() {
    assert.deepStrictEqual(App.parseNames('Lis Aleks, Kowalska Ola', { swap: true }).names, ['Aleks Lis', 'Ola Kowalska']);
  });

  it('tells apart players who share a first name', function() {
    var res = App.parseNames('Ola Kowalska\nAleks Lis\nOla Malinowska\nOla', { trim: true });
    assert.deepStrictEqual(res.names, ['Ola K.', 'Aleks L.', 'Ola M.', 'Ola']);
    assert.deepStrictEqual(res.duplicates, []);
  });

  it('adds a counter when name and initial are both the same', function() {
    var res = App.parseNames('Ola Kowalska\nOla Kowalczyk', { trim: true });
    assert.deepStrictEqual(res.names, ['Ola K.', 'Ola K. (2)']);
    assert.deepStrictEqual(res.duplicates, ['Ola K.']);
  });

  it('readInput passes the options through', function() {
    assert.deepStrictEqual(App.readInput('Lis Aleks\nKowalska Ola', '1', '3', { swap: true, trim: true }).names, ['Aleks L.', 'Ola K.']);
    assert.deepStrictEqual(App.readInput('Lis Aleks\nKowalska Ola', '1', '3').names, ['Lis Aleks', 'Kowalska Ola']);
  });

});

describe('parseCourts', function() {
  it('reads a range', function() {
    assert.deepStrictEqual(App.parseCourts('1-4'), { courts: [1, 2, 3, 4], error: null });
  });

  it('reads separate numbers with spaces or commas', function() {
    assert.deepStrictEqual(App.parseCourts('3 4 7').courts, [3, 4, 7]);
    assert.deepStrictEqual(App.parseCourts('7,3, 4,').courts, [3, 4, 7]);
  });

  it('mixes ranges and numbers, drops repeats, sorts', function() {
    assert.deepStrictEqual(App.parseCourts('9 1-3 2').courts, [1, 2, 3, 9]);
  });

  it('accepts a spaced range, a reversed range and an en dash', function() {
    assert.deepStrictEqual(App.parseCourts('1 - 3').courts, [1, 2, 3]);
    assert.deepStrictEqual(App.parseCourts('3-1').courts, [1, 2, 3]);
    assert.deepStrictEqual(App.parseCourts('5–6').courts, [5, 6]);
  });

  it('treats a single number as that one court', function() {
    assert.deepStrictEqual(App.parseCourts('4').courts, [4]);
  });

  it('rejects empty, zero and non-numeric input', function() {
    ['', '   ', '0', 'abc', '1-', '2 x', '1.5'].forEach(function(text) {
      assert.strictEqual(App.parseCourts(text).error, 'errCourts', JSON.stringify(text));
    });
  });

  it('rejects more courts than the limit', function() {
    assert.strictEqual(App.parseCourts('1-' + (App.LIMITS.maxCourts + 1)).error, 'errTooManyCourts');
    assert.strictEqual(App.parseCourts('1-' + App.LIMITS.maxCourts).error, null);
  });
});

describe('readInput', function() {
  it('accepts a valid form', function() {
    var res = App.readInput('Aleks\nOla\nKuba\nAnia', '1-2', '5');
    assert.strictEqual(res.error, null);
    assert.deepStrictEqual(res.courts, [1, 2]);
    assert.strictEqual(res.rounds, 5);
  });

  it('needs at least 2 players', function() {
    assert.strictEqual(App.readInput('Aleks', '1', '5').error, 'errPlayers');
  });

  it('caps the player count', function() {
    var many = [];
    for (var i = 0; i <= App.LIMITS.maxPlayers; i++) many.push('P' + i);
    assert.strictEqual(App.readInput(many.join('\n'), '1-4', '5').error, 'errTooManyPlayers');
  });

  it('reports bad courts and bad rounds', function() {
    assert.strictEqual(App.readInput('Aleks\nOla', 'x', '5').error, 'errCourts');
    ['', '0', '31', '2.5', 'abc', '-3'].forEach(function(rounds) {
      assert.strictEqual(App.readInput('Aleks\nOla', '1', rounds).error, 'errRounds', JSON.stringify(rounds));
    });
  });
});

describe('roundFormat', function() {
  it('counts games and bench per round', function() {
    assert.deepStrictEqual(App.roundFormat(13, 4), { games: 3, bench: 1 });
    assert.deepStrictEqual(App.roundFormat(21, 4), { games: 4, bench: 5 });
    assert.deepStrictEqual(App.roundFormat(21, 5), { games: 5, bench: 1 });
    assert.deepStrictEqual(App.roundFormat(15, 4), { games: 4, bench: 0 }); // 3 x 2v2 + 2v1
    assert.deepStrictEqual(App.roundFormat(2, 3), { games: 1, bench: 0 });
  });
});

describe('generate: structure', function() {
  var configs = [
    [13, [1, 2, 3], 10],
    [17, [1, 2, 3, 4], 10],
    [14, [1, 2, 3, 4], 6],   // 3 x 2v2 + 1v1
    [15, [1, 2, 3, 4], 6],   // 3 x 2v2 + 2v1
    [8, [3, 4, 7, 9], 5],    // more courts than games
    [5, [2], 7],
    [2, [1], 3]
  ];

  configs.forEach(function(cfg) {
    it(cfg[0] + ' players, courts ' + cfg[1].join(',') + ', ' + cfg[2] + ' rounds', function() {
      var s = App.generate(input(cfg[0], cfg[1], cfg[2]), 'seed');
      var fmt = App.roundFormat(cfg[0], cfg[1].length);
      assert.strictEqual(s.rounds.length, cfg[2]);
      assert.strictEqual(s.players.length, cfg[0]);
      s.rounds.forEach(function(round) {
        assert.strictEqual(round.games.length, fmt.games);
        assert.strictEqual(round.bench.length, fmt.bench);
        // Each player is in the round exactly once: in one game or on the bench.
        var seen = round.bench.slice();
        round.games.forEach(function(g) {
          assert.ok(g.teamA.length >= 1 && g.teamA.length <= 2);
          assert.ok(g.teamB.length >= 1 && g.teamB.length <= 2);
          seen = seen.concat(g.teamA, g.teamB);
        });
        assert.deepStrictEqual(seen.slice().sort(), s.players.map(function(p) { return p.id; }).sort());
        // Games take the entered courts in order, one game per court.
        assert.deepStrictEqual(round.games.map(function(g) { return g.court; }), cfg[1].slice(0, fmt.games));
      });
    });
  });

  it('returns null when no game can be formed', function() {
    assert.strictEqual(App.generate(input(1, [1], 3), 's'), null);
    assert.strictEqual(App.generate(input(4, [], 3), 's'), null);
  });
});

describe('generate: determinism', function() {
  it('gives the same schedule for the same input and salt', function() {
    var a = App.generate(input(13, [1, 2, 3], 8), 'x');
    var b = App.generate(input(13, [1, 2, 3], 8), 'x');
    assert.deepStrictEqual(a, b);
  });

  it('gives a different schedule for a different salt', function() {
    var a = App.generate(input(13, [1, 2, 3], 8), 'x');
    var b = App.generate(input(13, [1, 2, 3], 8), 'y');
    assert.notDeepStrictEqual(a.rounds, b.rounds);
  });

  it('generateAsync returns the same schedule as generate', function(t, done) {
    var expected = App.generate(input(17, [1, 2, 3, 4], 10), 'x');
    var progress = [];
    App.generateAsync(input(17, [1, 2, 3, 4], 10), 'x', function(f) { progress.push(f); }, function(s) {
      assert.deepStrictEqual(s, expected);
      assert.strictEqual(progress[progress.length - 1], 1);
      done();
    });
  });

  it('generateAsync reports null when no game can be formed', function(t, done) {
    App.generateAsync(input(1, [1], 3), 'x', null, function(s) {
      assert.strictEqual(s, null);
      done();
    });
  });
});

describe('generate: fairness', function() {
  [
    [13, [1, 2, 3], 10],
    [17, [1, 2, 3, 4], 10],
    [21, [1, 2, 3, 4, 5], 8]
  ].forEach(function(cfg) {
    // Thresholds from Badmixton Flow's ALGO.md "Quality criteria": no partner
    // repeats, no pair facing each other 4+ times, games spread of at most 3.
    it(cfg[0] + ' players on ' + cfg[1].length + ' courts: quality criteria', function() {
      ['a', 'b', 'c'].forEach(function(salt) {
        var s = App.generate(input(cfg[0], cfg[1], cfg[2]), salt);
        var st = App.stats(s);
        var pairs = pairCounts(s);
        assert.ok(st.max - st.min <= 3, 'games spread ' + st.min + '-' + st.max + ' (salt ' + salt + ')');
        assert.strictEqual(pairs.maxPartner, 1, 'partner repeated (salt ' + salt + ')');
        assert.ok(pairs.maxOpponent <= 3, 'opponents met ' + pairs.maxOpponent + 'x (salt ' + salt + ')');
      });
    });
  });
});

describe('generate: no partner two rounds in a row', function() {
  function backToBack(schedule) {
    var count = 0, prev = {};
    schedule.rounds.forEach(function(round) {
      var now = {};
      round.games.forEach(function(g) {
        [g.teamA, g.teamB].forEach(function(team) {
          if (team.length !== 2) return;
          var key = team.slice().sort().join('+');
          now[key] = true;
          if (prev[key]) count++;
        });
      });
      prev = now;
    });
    return count;
  }

  [
    [4, [1], 12],
    [8, [1, 2], 12],
    [9, [1, 2], 10],
    [12, [1, 2, 3], 12]
  ].forEach(function(cfg) {
    it(cfg[0] + ' players on ' + cfg[1].length + ' courts, ' + cfg[2] + ' rounds', function() {
      ['a', 'b', 'c'].forEach(function(salt) {
        var inp = input(cfg[0], cfg[1], cfg[2]);
        assert.strictEqual(backToBack(App.generate(inp, salt)), 0, 'salt ' + salt);
        inp.ratings = NAMES.slice(0, cfg[0]).map(function(_, i) { return 1 + (i * 7) % 10; });
        assert.strictEqual(backToBack(App.generate(inp, salt)), 0, 'with ratings, salt ' + salt);
      });
    });
  });
});

describe('generate: ratings', function() {
  var RATINGS = [5, 5, 4, 4, 4, 3, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1];

  function rated(ratings) {
    var inp = input(16, [1, 2, 3, 4], 10);
    inp.ratings = ratings;
    return inp;
  }

  // Mean over the games of (highest rating - lowest rating) on the court.
  function meanGap(schedule, ratings) {
    var byId = {};
    schedule.players.forEach(function(p, i) { byId[p.id] = ratings[i]; });
    var sum = 0, games = 0;
    schedule.rounds.forEach(function(round) {
      round.games.forEach(function(g) {
        var vals = g.teamA.concat(g.teamB).map(function(id) { return byId[id]; });
        sum += Math.max.apply(null, vals) - Math.min.apply(null, vals);
        games++;
      });
    });
    return sum / games;
  }

  // Mean over the 2v2 games of |team A rating sum - team B rating sum|.
  function meanTeamDiff(schedule, ratings) {
    var byId = {};
    schedule.players.forEach(function(p, i) { byId[p.id] = ratings[i]; });
    var sum = 0, games = 0;
    schedule.rounds.forEach(function(round) {
      round.games.forEach(function(g) {
        if (g.teamA.length !== 2 || g.teamB.length !== 2) return;
        sum += Math.abs(byId[g.teamA[0]] + byId[g.teamA[1]] - byId[g.teamB[0]] - byId[g.teamB[1]]);
        games++;
      });
    });
    return sum / games;
  }

  it('_ratingTerms: court spread squared plus team sum difference squared, then the plain difference', function() {
    var rating = { p1: 100, p2: 400, p3: 200, p4: 300 };
    var even = { rating: rating, games: [{ teamA: ['p1', 'p2'], teamB: ['p3', 'p4'] }] };
    var uneven = { rating: rating, games: [{ teamA: ['p1', 'p3'], teamB: ['p2', 'p4'] }] };
    assert.deepStrictEqual(App.Gen._ratingTerms(even), [300 * 300, 0]);
    assert.deepStrictEqual(App.Gen._ratingTerms(uneven), [300 * 300 + 400 * 400, 400]);
    // A 2v1 game has no team sums to compare.
    assert.deepStrictEqual(App.Gen._ratingTerms({ rating: rating, games: [{ teamA: ['p1', 'p2'], teamB: ['p4'] }] }), [300 * 300, 0]);
  });

  it('evens out the rating sums of the two teams', function() {
    ['a', 'b', 'c'].forEach(function(salt) {
      var plain = meanTeamDiff(App.generate(input(16, [1, 2, 3, 4], 10), salt), RATINGS);
      var diff = meanTeamDiff(App.generate(rated(RATINGS), salt), RATINGS);
      assert.ok(diff <= plain * 0.6, 'team sum difference ' + diff.toFixed(2) + ' vs ' + plain.toFixed(2) + ' (salt ' + salt + ')');
    });
  });

  it('ratingMap: hundredths, the median for an unrated player, null when nobody is rated', function() {
    var players = [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }, { id: 'p4' }];
    assert.deepStrictEqual(App.ratingMap(players, [1, null, 2.5, 4]), { p1: 100, p2: 250, p3: 250, p4: 400 });
    assert.deepStrictEqual(App.ratingMap(players, [1, 2, null, null]), { p1: 100, p2: 200, p3: 150, p4: 150 });
    assert.strictEqual(App.ratingMap(players, [null, null, null, null]), null);
    assert.strictEqual(App.ratingMap(players, undefined), null);
  });

  it('ratingMap: one number on a few players marks a group, the others get a different value', function() {
    var players = [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }, { id: 'p4' }];
    assert.deepStrictEqual(App.ratingMap(players, [1, null, 1, null]), { p1: 100, p2: 200, p3: 100, p4: 200 });
    assert.deepStrictEqual(App.ratingMap(players, [2, 2, 2, 2]), { p1: 200, p2: 200, p3: 200, p4: 200 });
  });

  it('puts two friends with the same number on one court more often', function() {
    function sameCourt(schedule) {
      var n = 0;
      schedule.rounds.forEach(function(round) {
        round.games.forEach(function(g) {
          var all = g.teamA.concat(g.teamB);
          if (all.indexOf('p1') !== -1 && all.indexOf('p2') !== -1) n++;
        });
      });
      return n;
    }
    var plain = 0, tagged = 0;
    ['a', 'b', 'c', 'd'].forEach(function(salt) {
      var inp = input(12, [1, 2, 3], 10);
      plain += sameCourt(App.generate(inp, salt));
      inp.ratings = [1, 1, null, null, null, null, null, null, null, null, null, null];
      tagged += sameCourt(App.generate(inp, salt));
    });
    assert.ok(tagged >= plain + 4, 'same court ' + tagged + ' times with the number, ' + plain + ' without');
  });

  it('changes nothing when nobody is rated', function() {
    var none = RATINGS.map(function() { return null; });
    assert.deepStrictEqual(App.generate(rated(none), 'x'), App.generate(input(16, [1, 2, 3, 4], 10), 'x'));
  });

  it('gives the same schedule for the same input, ratings and salt', function() {
    assert.deepStrictEqual(App.generate(rated(RATINGS), 'x'), App.generate(rated(RATINGS), 'x'));
  });

  it('puts closer ratings on one court and keeps the schedule fair', function() {
    ['a', 'b', 'c'].forEach(function(salt) {
      var plain = App.generate(input(16, [1, 2, 3, 4], 10), salt);
      var s = App.generate(rated(RATINGS), salt);
      var st = App.stats(s);
      var pairs = pairCounts(s);
      var gap = meanGap(s, RATINGS);
      var plainGap = meanGap(plain, RATINGS);
      assert.ok(gap <= plainGap * 0.8, 'gap ' + gap.toFixed(2) + ' vs ' + plainGap.toFixed(2) + ' (salt ' + salt + ')');
      assert.strictEqual(st.max - st.min, 0, 'games spread (salt ' + salt + ')');
      assert.strictEqual(pairs.maxPartner, 1, 'partner repeated (salt ' + salt + ')');
      assert.ok(pairs.maxOpponent <= App.Gen.OPP_CAP, 'opponents met ' + pairs.maxOpponent + 'x (salt ' + salt + ')');
    });
  });

  it('works whichever end of the scale is the strong one', function() {
    var flipped = RATINGS.map(function(v) { return 6 - v; });
    assert.deepStrictEqual(App.generate(rated(flipped), 'x'), App.generate(rated(RATINGS), 'x'));
  });

  it('keeps ratings out of the schedule and the table', function() {
    var res = App.readInput('Ola #1\nKuba #2\nAnia #3\nMarek #4', '1', '2');
    var s = App.generate(res, 'x');
    assert.deepStrictEqual(Object.keys(s.players[0]), ['id', 'number', 'name']);
    var html = App.scheduleHtml(s);
    assert.ok(html.indexOf('Ola') !== -1);
    // "#" alone heads the round column; a rating would follow a name.
    assert.ok(!/(Ola|Kuba|Ania|Marek) #/.test(html));
  });
});

describe('stats', function() {
  it('counts games per player', function() {
    var s = App.generate(input(5, [1], 5), 's');
    var st = App.stats(s);
    var total = Object.keys(st.games).reduce(function(sum, id) { return sum + st.games[id]; }, 0);
    assert.strictEqual(total, 5 * 4);
    assert.strictEqual(st.min, 4);
    assert.strictEqual(st.max, 4);
  });
});

describe('scheduleHtml', function() {
  it('renders one row per game with court labels and a bench column', function() {
    var s = App.generate(input(13, [3, 4, 7], 4), 's');
    var html = App.scheduleHtml(s);
    assert.strictEqual(html.match(/<tr/g).length, 1 + 4 * 3);
    assert.ok(html.indexOf('>K3<') !== -1 && html.indexOf('>K4<') !== -1 && html.indexOf('>K7<') !== -1);
    assert.ok(html.indexOf('>R4<') !== -1);
    assert.ok(html.indexOf('Pauza') !== -1);
    assert.strictEqual(html.match(/class="bench-cell/g).length, 4);
    assert.ok(html.indexOf('dla 13 graczy') !== -1);
  });

  it('keeps each team on one line when someone sits out, unless the names are very long', function() {
    function tableTag(names, courts) {
      var s = App.generate({ names: names, courts: courts, rounds: 2 }, 'x');
      return App.scheduleHtml(s).match(/<table[^>]*>/)[0];
    }
    assert.ok(tableTag(NAMES.slice(0, 13), [1, 2, 3]).indexOf('class="schedule teams-nowrap"') !== -1);
    // nobody on the bench: nothing to make room for
    assert.ok(tableTag(NAMES.slice(0, 12), [1, 2, 3]).indexOf('class="schedule"') !== -1);
    // 5 players, four of them with a long name: some team is over the limit
    var longNames = ['Aleksander Kowalski', 'Sebastian Wiśniewski', 'Przemysław Dąbrowski', 'Katarzyna Lewandowska', 'Ania'];
    assert.ok(tableTag(longNames, [1]).indexOf('class="schedule"') !== -1);
    // capitals are wider: 2 x 12 capitals + " + " is over the limit, the same in lower case is not
    assert.ok(tableTag(['ABCDEFGHIJKL', 'MNOPQRSTUVWX', 'ABCDEFGHIJKM', 'MNOPQRSTUVWY', 'Z'], [1]).indexOf('class="schedule"') !== -1);
    assert.ok(tableTag(['abcdefghijkl', 'mnopqrstuvwx', 'abcdefghijkm', 'mnopqrstuvwy', 'z'], [1]).indexOf('teams-nowrap') !== -1);
    var css = fs.readFileSync(path.resolve(__dirname, '..', 'styles.css'), 'utf8');
    assert.ok(/@media \(min-width: 800px\), print \{\s*\.schedule\.teams-nowrap td\.team-a,\s*\.schedule\.teams-nowrap td\.team-b \{\s*white-space: nowrap;/.test(css));
  });

  it('omits the bench column when nobody sits out', function() {
    var html = App.scheduleHtml(App.generate(input(8, [1, 2], 3), 's'));
    assert.strictEqual(html.indexOf('Pauza'), -1);
    assert.strictEqual(html.indexOf('bench-cell'), -1);
  });

  it('marks the end of every round except the last', function() {
    var html = App.scheduleHtml(App.generate(input(8, [1, 2], 3), 's'));
    assert.strictEqual(html.match(/<tr class="round-end/g).length, 2);
  });

  it('escapes player names', function() {
    var s = App.generate({ names: ['<img src=x onerror=alert(1)>', 'Ola & "Kuba"', 'Aleks', 'Ania'], courts: [1], rounds: 1 }, 's');
    var html = App.scheduleHtml(s);
    assert.strictEqual(html.indexOf('<img'), -1);
    assert.ok(html.indexOf('&lt;img src=x onerror=alert(1)&gt;') !== -1);
    assert.ok(html.indexOf('Ola &amp; &quot;Kuba&quot;') !== -1);
  });

  it('puts the app name before the schedule title on paper and in the document title', function() {
    var s = App.generate(input(13, [1, 2, 3], 2), 's');
    assert.ok(App.scheduleHtml(s).indexOf('<h2 id="resultTitle"><span class="print-only">Love All - </span>Harmonogram gier <span class="subtitle">dla 13 graczy</span></h2>') !== -1);
    assert.strictEqual(App.titleText(s), 'Love All - Harmonogram gier dla 13 graczy');
    App.i18n.lang = 'en';
    assert.strictEqual(App.titleText(s), 'Love All - Game schedule for 13 players');
  });

  it('prints the app link and the version under the table', function() {
    var s = App.generate(input(8, [1, 2], 2), 's');
    s.created = Date.UTC(2026, 10, 30, 12, 0, 0);
    var footer = App.scheduleHtml(s).match(/<p class="print-footer">([\s\S]*?)<\/p>/)[1];
    assert.strictEqual(footer.indexOf('<a href="https://alexey-bass.github.io/love-all/">alexey-bass.github.io/love-all</a>'), 0);
    assert.ok(footer.indexOf(' · ' + App.VERSION + ' · ') !== -1);
    assert.strictEqual(App.VERSION, 'dev'); // no <meta> outside a browser
    assert.ok(footer.indexOf('2026') !== -1);
  });

  it('renders in English', function() {
    App.i18n.lang = 'en';
    var html = App.scheduleHtml(App.generate(input(13, [1, 2, 3], 2), 's'));
    assert.ok(html.indexOf('Game schedule') !== -1);
    assert.ok(html.indexOf('for 13 players') !== -1);
    assert.ok(html.indexOf('>C1<') !== -1);
    assert.ok(html.indexOf('Bench') !== -1);
  });
});

describe('infoText and errorText', function() {
  it('summarises the round format in Polish', function() {
    var names = NAMES.slice(0, 13).join('\n');
    assert.strictEqual(App.infoText(App.readInput(names, '1-3', '10')), '13 graczy · 3 korty · 3 gry na rundę · na pauzie: 1');
    assert.strictEqual(App.infoText(App.readInput(names, '1-4', '10')), '13 graczy · 4 korty · 3 gry na rundę · na pauzie: 1');
    assert.strictEqual(App.infoText(App.readInput('Aleks\nOla\nKuba\nAnia', '5', '10')), '4 gracze · 1 kort · 1 gra na rundę');
  });

  it('summarises in English and lists repeated names', function() {
    App.i18n.lang = 'en';
    assert.strictEqual(App.infoText(App.readInput('Aleks\nOla\nOla', '1-2', '3')),
      '3 players · 2 courts · 1 game per round · Repeated names: Ola');
  });

  it('counts the rated players', function() {
    assert.strictEqual(App.infoText(App.readInput('Aleks #2\nOla\nKuba #1.5\nAnia', '5', '10')),
      '4 gracze · 1 kort · 1 gra na rundę · z rankingiem: 2/4');
    App.i18n.lang = 'en';
    assert.strictEqual(App.infoText(App.readInput('Aleks #2\nOla', '5', '10')), '2 players · 1 court · 1 game per round · rated: 1/2');
  });

  it('shows only the player count while courts are invalid, and nothing when empty', function() {
    assert.strictEqual(App.infoText(App.readInput('Aleks\nOla', '', '3')), '2 gracze');
    assert.strictEqual(App.infoText(App.readInput('', '1-4', '3')), '');
  });

  it('fills the limit into error messages', function() {
    assert.strictEqual(App.errorText('errRounds'), 'Liczba rund: od 1 do 30.');
    assert.strictEqual(App.errorText('errTooManyPlayers'), 'Maksymalnie 60 graczy.');
    assert.strictEqual(App.errorText('errPlayers'), 'Podaj co najmniej 2 graczy.');
  });
});

describe('usage statistics', function() {
  it('drawParams reports counts and flags of a draw', function() {
    var inp = App.readInput('Lis Aleks #2\nNowak Ola #7.5\nKuba\nAnia\nMarek', '3 4', '8', { swap: true, trim: true });
    assert.deepStrictEqual(App.drawParams(inp, { swap: true, trim: true }), {
      players: 5, courts: 2, rounds: 8, games_per_round: 1, bench: 1,
      has_ratings: 'yes', rated_players: 2, rating_mode: 'levels',
      swap_names: 'yes', trim_last_name: 'yes', lang: 'pl'
    });
  });

  it('drawParams tells a group number from levels and from no ratings', function() {
    assert.strictEqual(App.drawParams(App.readInput('Ola #1\nKuba #1\nAnia\nMarek', '1', '8')).rating_mode, 'group');
    assert.strictEqual(App.drawParams(App.readInput('Ola #1\nKuba #1\nAnia #1\nMarek #1', '1', '8')).rating_mode, 'levels');
    var plain = App.drawParams(App.readInput('Ola\nKuba\nAnia\nMarek', '1', '8'));
    assert.strictEqual(plain.rating_mode, 'none');
    assert.strictEqual(plain.has_ratings, 'no');
    assert.strictEqual(plain.swap_names, 'no');
  });

  it('drawParams carries no names', function() {
    var names = ['Zażółć Gęślą', 'Kowalski Jan', 'Wiśniewska Anna', 'Dąbrowski Piotr'];
    var inp = App.readInput(names.join(' #3\n'), '1-2', '10', { swap: true });
    var sent = App.drawParams(inp, { swap: true });
    var text = JSON.stringify(sent);
    inp.names.concat(names).join(' ').split(' ').forEach(function(word) {
      assert.strictEqual(text.indexOf(word), -1, word);
    });
    Object.keys(sent).forEach(function(k) {
      assert.ok(typeof sent[k] === 'number' || /^(yes|no|none|levels|group|pl|en)$/.test(sent[k]), k + '=' + sent[k]);
    });
  });

  it('track does nothing without the tag and passes the event to gtag with it', function() {
    assert.doesNotThrow(function() { App.track('help_open', { opened_from: 'header' }); });
    var calls = [];
    global.window = { gtag: function() { calls.push(Array.prototype.slice.call(arguments)); } };
    try {
      App.track('help_open', { opened_from: 'header' });
      App.track('schedule_reset');
      global.window.gtag = function() { throw new Error('blocked'); };
      assert.doesNotThrow(function() { App.track('schedule_print', { players: 8, rounds: 10 }); });
    } finally {
      delete global.window;
    }
    assert.deepStrictEqual(calls, [['event', 'help_open', { opened_from: 'header' }], ['event', 'schedule_reset', {}]]);
  });

  it('the page sends events only through App.track', function() {
    var src = fs.readFileSync(path.resolve(__dirname, '..', 'app.js'), 'utf8');
    // Google Analytics keeps the traffic source of an event under these names.
    assert.ok(!/App\.track\([^)]*\b(source|medium|campaign)\s*:/.test(src));
    assert.strictEqual(src.match(/gtag\(/g).length, 1);
    var sent = src.match(/App\.track\('[a-z_]+'/g).map(function(s) { return s.slice(11, -1); }).sort();
    assert.deepStrictEqual(sent, ['generate_error', 'help_open', 'language_change', 'schedule_generate', 'schedule_print', 'schedule_reset']);
  });
});

describe('i18n', function() {
  it('has the same keys in both languages', function() {
    var tr = App.i18n.translations;
    assert.deepStrictEqual(Object.keys(tr.en).sort(), Object.keys(tr.pl).sort());
  });

  it('pluralises Polish and English', function() {
    assert.strictEqual(App.i18n.plural(1, 'players'), '1 gracz');
    assert.strictEqual(App.i18n.plural(3, 'players'), '3 gracze');
    assert.strictEqual(App.i18n.plural(5, 'players'), '5 graczy');
    assert.strictEqual(App.i18n.plural(12, 'players'), '12 graczy');
    assert.strictEqual(App.i18n.plural(22, 'players'), '22 gracze');
    App.i18n.lang = 'en';
    assert.strictEqual(App.i18n.plural(1, 'courts'), '1 court');
    assert.strictEqual(App.i18n.plural(4, 'courts'), '4 courts');
  });
});

describe('isSchedule', function() {
  it('accepts a generated schedule and rejects broken saved data', function() {
    assert.strictEqual(App.isSchedule(App.generate(input(4, [1], 1), 's')), true);
    [null, undefined, {}, { players: [], courts: [] }, { players: [], courts: [], rounds: [{}] }, 'x'].forEach(function(bad) {
      assert.strictEqual(App.isSchedule(bad), false);
    });
  });
});

describe('index.html', function() {
  var html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');

  it('has every element the UI binds to', function() {
    ['names', 'courts', 'rounds', 'info', 'error', 'form', 'btnGenerate', 'btnPrint', 'progress', 'result',
      'btnInfo', 'infoDialog', 'btnInfoClose', 'appVersion', 'swapNames', 'trimLastName', 'btnReset', 'linkHelp'].forEach(function(id) {
      assert.ok(html.indexOf('id="' + id + '"') !== -1, id);
    });
  });

  it('ends the players hint with a help link that is a button, not a form submit', function() {
    var hint = html.match(/<p class="hint" id="namesHint">([\s\S]*?)<\/p>/)[1];
    assert.ok(/Ranking #X,<\/span> <button type="button" class="link-btn" id="linkHelp" data-i18n="helpLink"[^>]*>pomoc<\/button>$/.test(hint), hint);
    assert.ok(/linkHelp\.addEventListener\('click', function\(\) \{ openInfo\('hint'\); \}\)/.test(fs.readFileSync(path.resolve(__dirname, '..', 'app.js'), 'utf8')));
  });

  it('ships the default Polish text for every data-i18n element', function() {
    var re = /data-i18n="([^"]+)"[^>]*>([^<]*)</g;
    var m;
    var count = 0;
    while ((m = re.exec(html)) !== null) {
      assert.strictEqual(m[2], App.i18n.translations.pl[m[1]], m[1]);
      count++;
    }
    assert.ok(count >= 6);
  });

  it('puts players in the left half, courts, rounds and name options in the right half, buttons under both', function() {
    var left = html.match(/<div class="field col-players">([\s\S]*?)<!-- Right/);
    var right = html.match(/<div class="col-settings">([\s\S]*?)<!-- Below/);
    var actions = html.match(/<div class="form-actions">([\s\S]*?)<\/form>/);
    assert.ok(left && right && actions);
    assert.ok(left[1].indexOf('id="names"') !== -1);
    // Name options in the right half, under courts and rounds: swap first
    // (unchecked), trim second (checked).
    var roundsAt = right[1].indexOf('id="rounds"');
    var swapAt = right[1].indexOf('<input type="checkbox" id="swapNames">');
    var trimAt = right[1].indexOf('<input type="checkbox" id="trimLastName" checked>');
    assert.ok(roundsAt !== -1 && swapAt > roundsAt && trimAt > swapAt);
    ['id="courts"', 'id="rounds"', 'id="info"', 'id="swapNames"', 'id="trimLastName"'].forEach(function(id) {
      assert.ok(right[1].indexOf(id) !== -1, id);
      assert.strictEqual(left[1].indexOf(id), -1, id);
    });
    ['id="error"', 'id="btnGenerate"', 'id="btnPrint"', 'id="progress"', 'id="btnReset"'].forEach(function(id) {
      assert.ok(actions[1].indexOf(id) !== -1, id);
      assert.strictEqual(left[1].indexOf(id), -1, id);
      assert.strictEqual(right[1].indexOf(id), -1, id);
    });
  });

  it('has an info button in the header and an info dialog with every point translated', function() {
    var header = html.match(/<header[\s\S]*?<\/header>/)[0];
    assert.ok(header.indexOf('id="btnInfo"') !== -1);
    var dialog = html.match(/<dialog[\s\S]*?<\/dialog>/)[0];
    var keys = Object.keys(App.i18n.translations.pl).filter(function(k) { return /^info[A-Z]/.test(k) && k !== 'infoTooltip'; });
    assert.strictEqual(keys.length, 13);
    keys.forEach(function(k) {
      assert.ok(dialog.indexOf('data-i18n="' + k + '"') !== -1, k);
    });
    assert.ok(dialog.indexOf('id="btnInfoClose"') !== -1);
  });

  it('shows the copyright line with LinkedIn and GitHub links in the info dialog', function() {
    var line = html.match(/<p class="dialog-copyright">([\s\S]*?)<\/p>/)[1];
    assert.ok(line.indexOf('<span id="appVersion"></span> &middot; &copy; <a href="https://www.linkedin.com/in/alexeybass/"') !== -1);
    assert.ok(line.indexOf('>Alexey Bass</a>') !== -1);
    assert.ok(line.indexOf('<a href="https://github.com/alexey-bass/love-all"') !== -1);
    assert.ok(line.indexOf('>GitHub</a>') !== -1);
    assert.strictEqual(line.match(/rel="noopener"/g).length, 2);
  });

  it('loads the stylesheet and the script with a ?v= cache-busting param', function() {
    assert.match(html, /<link rel="stylesheet" href="styles\.css\?v=\d+">/);
    assert.match(html, /<script src="app\.js\?v=\d+" defer><\/script>/);
  });

  it('has a pre-commit hook that bumps the param for both assets', function() {
    var hookPath = path.resolve(__dirname, '..', 'hooks', 'pre-commit');
    var hook = fs.readFileSync(hookPath, 'utf8');
    assert.ok(hook.indexOf('bump "styles.css"') !== -1);
    assert.ok(hook.indexOf('bump "app.js"') !== -1);
    assert.ok(hook.indexOf('meta name=\\"version\\"') !== -1, 'hook must stamp the version');
    assert.ok(fs.statSync(hookPath).mode & 0o111, 'hook must be executable');
  });

  it('carries a version stamp in the vYYMMDD-HHMM format', function() {
    assert.match(html, /<meta name="version" content="v\d{6}-\d{4}">/);
  });

  it('has a green Print button', function() {
    assert.ok(html.indexOf('<button type="button" class="btn btn-success" id="btnPrint" data-i18n="print" hidden>Drukuj</button>') !== -1);
    var css = fs.readFileSync(path.resolve(__dirname, '..', 'styles.css'), 'utf8');
    assert.ok(/--success: #15803d;/.test(css) && /\.btn-success \{ background: var\(--success\); \}/.test(css));
  });

  it('has a red Reset button last in the button row', function() {
    var row = html.match(/<div class="form-actions">([\s\S]*?)<\/form>/)[1];
    assert.ok(row.indexOf('<button type="button" class="btn btn-danger btn-reset" id="btnReset" data-i18n="reset">Resetuj</button>') !== -1);
    assert.ok(row.indexOf('id="btnReset"') > row.indexOf('id="btnPrint"'));
    assert.ok(row.indexOf('id="btnPrint"') > row.indexOf('id="btnGenerate"'));
  });

  it('ships the same form defaults as App.DEFAULTS, which Reset restores', function() {
    assert.deepStrictEqual(App.DEFAULTS, { names: '', courts: '1-4', rounds: '10', swapNames: false, trimLastName: true });
    assert.match(html, /<textarea id="names"[^>]*><\/textarea>/);
    assert.ok(html.indexOf('id="courts" value="' + App.DEFAULTS.courts + '"') !== -1);
    assert.ok(html.indexOf('id="rounds" value="' + App.DEFAULTS.rounds + '"') !== -1);
    assert.ok(html.indexOf('<input type="checkbox" id="swapNames">') !== -1);
    assert.ok(html.indexOf('<input type="checkbox" id="trimLastName" checked>') !== -1);
  });

  it('has no page footer', function() {
    assert.strictEqual(html.indexOf('<footer'), -1);
    assert.strictEqual(App.i18n.translations.pl.footerAlgo, undefined);
  });

  it('loads one external script, the Google tag, and only on the https site', function() {
    var scripts = html.match(/<script[^>]*src="[^"]+"/g);
    assert.strictEqual(scripts.length, 1);
    assert.match(scripts[0], /^<script src="app\.js\?v=\d+"$/);
    assert.strictEqual(html.indexOf('firebase'), -1);
    var hosts = html.match(/https?:\/\/[a-z0-9.-]+/g).filter(function(u) { return !/linkedin\.com|github\.com/.test(u); });
    assert.deepStrictEqual(hosts, ['https://www.googletagmanager.com']);
    var inline = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    var guard = inline.indexOf("if (location.protocol === 'https:') {");
    assert.ok(guard !== -1 && inline.indexOf('googletagmanager.com/gtm.js?id=GTM-MSFGM7RJ') > guard);
    assert.ok(inline.indexOf('function gtag(){dataLayer.push(arguments);}') < guard);
  });
});
