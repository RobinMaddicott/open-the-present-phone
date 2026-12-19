// Daily rewards (the user's idea): the first time you play on a day you get a present. Day 1 gives a COMMON thing you
// have not found yet, day 2 an UNCOMMON one, ... day 7 a SUPER one (RAR_LADDER). Come back the next day to go on;
// miss a day and you start again at day 1 (user's choice). After day 7 it starts again at day 1.
// If you already have every thing of that day's rarity you get that rarity's coins x 5 instead.
// SAVE.daily = { day: the last day claimed (1..7), last: the date it was claimed, 'YYYY-MM-DD' in your own time zone }.
// The reward comes out of the present like a normal thing (openPresent with gift = true: it counts and gives coins).

if (typeof SAVE.daily !== 'object' || !SAVE.daily) SAVE.daily = { day: 0, last: '' };
const dailyEl = document.getElementById('daily'), dailyDays = document.getElementById('dailyDays');
const dailyMsg = document.getElementById('dailyMsg'), dailyBtn = document.getElementById('dailyClaim');
let dailyDate = null;   // the test robot can pretend it is another day

function dailyNow() { return dailyDate ? new Date(dailyDate) : new Date(); }
function dateKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dailyOpen() { return dailyEl.classList.contains('show'); }
// which day's reward you can get today (1..7), or 0 when today's reward was already claimed
function dailyDue() {
  const now = dailyNow(), today = dateKey(now), yest = dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  if (SAVE.daily.last === today) return 0;
  return SAVE.daily.last === yest ? SAVE.daily.day % 7 + 1 : 1;
}
// a thing of rarity rar you have not found yet (null when you have them all)
function dailyPick(rar, rnd = Math.random) {
  const pool = THINGS.filter(t => t.rarity === rar && !(SAVE.found[t.name] > 0));
  return pool.length ? pool[Math.floor(rnd() * pool.length) % pool.length] : null;
}

// show the 7 days; called when the game has loaded (startGame) and by the test robot
function dailyCheck() {
  const day = dailyDue(); if (!day) return 0;
  dailyDays.innerHTML = '';
  RAR_LADDER.forEach((r, i) => {
    const box = document.createElement('div'), n = document.createElement('div'), rar = document.createElement('div'), got = document.createElement('div');
    box.className = 'dday' + (i + 1 < day ? ' past' : i + 1 === day ? ' today' : '');
    n.textContent = 'DAY ' + (i + 1); showRarity(rar, r); got.className = 'dtick'; got.textContent = i + 1 < day ? 'GOT IT!' : i + 1 === day ? 'TODAY' : '?';
    box.appendChild(n); box.appendChild(rar); box.appendChild(got); dailyDays.appendChild(box);
  });
  const r = RAR_LADDER[day - 1];
  dailyMsg.textContent = 'Day ' + day + ': a ' + RARITY[r].label + ' thing you have never found! ' +
    (day < 7 ? 'Come back tomorrow for day ' + (day + 1) + '. Miss a day and you start again at day 1.' : 'The best day of all!');
  dailyEl.classList.add('show');
  return day;
}
// take today's reward: saved at once, then it comes out of the present
function dailyClaim(rnd) {
  const day = dailyDue(); if (!day) { dailyEl.classList.remove('show'); return { error: 'You already got today\'s reward.' }; }
  if (state === 'playing') return { error: 'Wait for the present to finish.' };
  const rar = RAR_LADDER[day - 1], t = dailyPick(rar, rnd);
  SAVE.daily = { day, last: dateKey(dailyNow()) }; save();
  dailyEl.classList.remove('show'); audioOn();
  if (t) { banner.classList.remove('show'); openPresent(t, true); return { day, thing: t }; }
  const coins = RARITY[rar].coins * 5; SAVE.coins += coins; save(); flyCoins(coins); sfx('coins');
  hint.textContent = 'You have every ' + RARITY[rar].label + ' thing, so you get ' + coins + ' coins!';
  return { day, coins };
}

dailyBtn.addEventListener('click', e => { e.stopPropagation(); dailyClaim(); });
dailyEl.addEventListener('click', e => e.stopPropagation());

Object.assign(window.GAME, { dailyCheck, dailyClaim, dailyDue, dailyOpen, dailyPick, setDay(d) { dailyDate = d; } });
