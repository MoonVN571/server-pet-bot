import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mock, test } from 'node:test';
import { MongoClient } from 'mongodb';
import type { Store } from '../src/app.ts';
import { Households } from '../src/application/households.ts';
import { KeyedMutex } from '../src/application/keyed-mutex.ts';
import { BrowseAlbum } from '../src/application/use-cases/browse-album.ts';
import { Travel } from '../src/application/use-cases/travel.ts';
import { openDatabase } from '../src/infrastructure/mongo/database.ts';
import { DAY, HOUR, idsOf, memoryStore, MIN, NOON, play, raise, textOf, type Game } from './support.ts';

/** The trip use cases on their own, without buttons. */
function travelling(store: Store) {
  const households = new Households(store, new KeyedMutex());
  return {
    travel: new Travel(households, store.photos, store.users, () => 0.99),
    album: new BrowseAlbum(store.couples, store.photos),
    as: (userId: string) => ({ guildId: 'g', userId, canManage: false }),
  };
}

/** Plays the whole bot through its buttons, with a clock the test controls. */
function suite(label: string, skip: boolean, withStore: (run: (store: Store) => Promise<void>) => Promise<void>) {
  const scenario = (name: string, run: (game: Game, store: Store) => Promise<void>, random?: () => number) =>
    test(`${label}: ${name}`, { skip }, async () => {
      mock.timers.enable({ apis: ['Date'], now: NOON });
      try {
        await withStore((store) => run(play(store, random ? { random } : {}), store));
      } finally {
        mock.timers.reset();
      }
    });
  const coins = async (store: Store, id: string) => (await store.couples.find(id))!.coins;

  scenario('from invitation to a shared pet', async (game, store) => {
    const invited = await game.slash('a', 'couple invite', { member: 'b', relation: 'lovers' });
    assert.deepEqual(invited[0]!.payload.allowedMentions, { users: ['b'] });
    const accept = idsOf(invited).find((id) => id.startsWith('invite:accept'))!;
    for (const stranger of ['a', 'c']) assert.ok((await game.click(stranger, accept)).every((s) => s.hidden), stranger);
    const id = idsOf(await game.click('b', accept))[0]!.split(':')[2]!;
    assert.ok((await game.click('c', `choose:pick:${id}:cat`))[0]!.hidden);
    await game.click('a', `choose:pick:${id}:cat`);
    assert.ok(!idsOf(await game.click('b', `choose:pick:${id}:carp`)).includes(`choose:name:${id}`));
    assert.ok(idsOf(await game.click('b', `choose:pick:${id}:cat`)).includes(`choose:name:${id}`));
    await game.submit('a', `choose:name:${id}`, { name: 'Mochi' });
    assert.ok((await game.click('a', `choose:yes:${id}`))[0]!.hidden);
    assert.equal(await store.pets.find(id), null);
    assert.match(textOf(await game.click('b', `choose:yes:${id}`)), /Mochi/);
    assert.equal((await store.pets.find(id))?.species, 'cat');
    assert.match(textOf(await game.slash('a', 'couple invite', { member: 'c', relation: 'friends' })), /already raising/);
  });

  scenario('one person cannot end up in two couples', async (game, store) => {
    const accept = async (from: string) => idsOf(await game.slash(from, 'couple invite', { member: 'b', relation: 'friends' })).find((id) => id.startsWith('invite:accept'))!;
    const [first, second] = [await accept('a'), await accept('c')];
    await Promise.all([game.click('b', first), game.click('b', second)]);
    const [a, c] = [await store.couples.findOpen('a'), await store.couples.findOpen('c')];
    assert.equal([a, c].filter(Boolean).length, 1);
  });

  scenario('declining, cancelling, expiry and opting out', async (game) => {
    const invite = async () => idsOf(await game.slash('a', 'couple invite', { member: 'b', relation: 'friends' }));
    const [accept, , cancel] = await invite();
    assert.match(textOf(await game.slash('a', 'couple invite', { member: 'c', relation: 'friends' })), /waiting/);
    await game.click('a', cancel!);
    assert.match(textOf(await game.click('b', accept!)), /no longer valid/);
    const late = await invite();
    mock.timers.tick(DAY);
    assert.match(textOf(await game.click('b', late[0]!)), /no longer valid/);
    await game.click('b', (await invite())[1]!);
    assert.match(textOf(await game.slash('a', 'couple invite', { member: 'b', relation: 'friends' })), /declined you recently/);
    await game.click('c', 'profile:invites:off');
    assert.match(textOf(await game.slash('a', 'couple invite', { member: 'c', relation: 'friends' })), /does not accept/);
  });

  scenario('both care for one pet, with their own cooldowns and one fund', async (game, store) => {
    const id = await raise(game);
    await Promise.all(Array.from({ length: 5 }, () => game.click('a', `care:feed:${id}`)));
    assert.equal(await coins(store, id), 5);
    const [panel] = await game.slash('a', 'pet');
    assert.equal(panel!.payload.files[0].name, 'pet.gif');
    assert.match(textOf(await game.click('b', `care:feed:${id}`)), /In sync/);
    assert.deepEqual([await coins(store, id), (await store.pets.find(id))!.xp], [5 + 8, 5 + 8]);
    const [refusal] = await game.click('c', `care:feed:${id}`);
    assert.ok(refusal!.hidden);
    assert.ok((await game.click('c', `open:wardrobe:${id}`))[0]!.hidden);
    assert.equal(await coins(store, id), 13);
  });

  scenario('chats feed the couple pet and count once', async (game, store) => {
    const id = await raise(game);
    for (let i = 0; i < 3; i++) { await game.chat('a'); await game.chat('a'); mock.timers.tick(MIN); }
    assert.equal((await store.pets.find(id))!.xp, 3);
    assert.equal((await store.users.find('a')).toSnapshot().counts.chat, 3);
    const chats = (await store.activities.recent(id, 50)).filter((entry) => entry.type === 'chat');
    assert.deepEqual(chats.map((entry) => entry.count), [3]);
  });

  scenario('only the two of them see the diary, and reminders are limited', async (game) => {
    const id = await raise(game);
    await game.click('a', `care:feed:${id}`);
    const [page] = await game.click('b', `open:activity:${id}`);
    assert.ok(page!.hidden);
    assert.match(textOf([page!]), /<@a> has cared\n<@b> has not cared yet/);
    assert.match(textOf(await game.click('c', `open:activity:${id}`)), /not raising a pet/);
    await raise(game, 'c', 'd');
    assert.match(textOf(await game.click('c', `open:activity:${id}`)), /two other people/);

    const reminded = await game.click('a', 'couple:remind');
    assert.deepEqual(reminded.find((s) => s.payload.content)!.payload.allowedMentions, { users: ['b'] });
    assert.match(textOf(await game.click('a', 'couple:remind')), /send another one/);
    await game.click('a', 'profile:reminders:off');
    assert.match(textOf(await game.click('b', 'couple:remind')), /turned reminders off/);
  });

  scenario('expensive items need the other one to agree', async (game, store) => {
    const id = await raise(game);
    await game.click('dev', `dev:coins:${id}:1000`);
    assert.equal(await coins(store, id), 0); // developers cannot reach into homes that are not theirs
    const rich = (await store.couples.find(id))!;
    rich.earn(1000);
    await store.couples.save(rich);
    const shelf = textOf(await game.click('a', `wardrobe:slot:${id}`, { values: ['back'] }));
    assert.match(shelf, /0\/41 owned/);
    await game.click('a', `wardrobe:buy:${id}:conicalHat`);
    assert.equal(await coins(store, id), 850);
    await game.click('a', `wardrobe:buy:${id}:brocadeVest`);
    assert.equal(await coins(store, id), 850);
    await game.click('a', `wardrobe:agree:${id}`);
    assert.equal(await coins(store, id), 850);
    assert.ok(idsOf(await game.click('b', `open:wardrobe:${id}`)).includes(`wardrobe:agree:${id}`));
    await game.click('b', `wardrobe:agree:${id}`);
    await game.click('b', `wardrobe:agree:${id}`);
    assert.equal(await coins(store, id), 350);
    assert.deepEqual((await store.pets.find(id))!.outfit, { head: 'conicalHat', body: 'brocadeVest' });
    await game.click('b', `home:give:${id}:roof:999999`);
    assert.deepEqual([(await store.pets.find(id))!.home.roof.level, await coins(store, id)], [1, 250]);
    for (const amount of ['-50', '0', 'x']) await game.click('b', `home:give:${id}:roof:${amount}`);
    assert.equal(await coins(store, id), 250);
  });

  scenario('both have to coax the pet back', async (game, store) => {
    const id = await raise(game);
    mock.timers.tick(4 * DAY);
    assert.ok(idsOf(await game.slash('a', 'pet')).includes(`coax:${id}`));
    await game.click('a', `coax:${id}`);
    await game.click('a', `coax:${id}`);
    assert.equal((await store.pets.find(id))!.ranAway, true);
    await game.click('b', `coax:${id}`);
    assert.equal((await store.pets.find(id))!.ranAway, false);
  });

  scenario('leaving, changing their minds, and starting over', async (game, store) => {
    const id = await raise(game);
    await game.click('a', 'couple:leave');
    assert.equal((await store.couples.find(id))!.phase, 'raising');
    const left = await game.click('a', 'couple:goodbye');
    assert.deepEqual(left.filter((s) => s.how === 'dm').map((s) => s.payload.id), ['b']);
    assert.match(textOf(await game.click('b', `care:feed:${id}`)), /sleeping/);
    mock.timers.tick(3 * DAY);
    await game.click('a', 'couple:return');
    await game.click('b', 'couple:return');
    const back = await game.slash('b', 'pet');
    assert.match(textOf(back), /Fullness 80\/100/); // it slept, so it is not hungry
    await game.click('b', 'couple:goodbye');
    mock.timers.tick(7 * DAY);
    assert.match(textOf(await game.slash('a', 'pet')), /not raising a pet/);
    assert.notEqual(await raise(game, 'a', 'c', 'buffalo'), id);
  });

  scenario('news appears where the pet is used, and an event can be won', async (game, store) => {
    const id = await raise(game);
    assert.equal((await game.slash('a', 'pet')).length, 1);
    mock.timers.tick(10 * MIN);
    const [, news] = await game.slash('a', 'pet');
    const [button] = idsOf([news!]);
    assert.match(button!, new RegExp(`^event:${id}:`));
    assert.ok((await game.click('c', button!))[0]!.hidden);
    await game.click('a', button!);
    const won = await game.click('b', button!);
    assert.match(textOf(won), /Saved the day[\s\S]*found something/);
    assert.equal(await coins(store, id), 30);
    assert.match(textOf(await game.click('a', button!)), /Nobody came in time|over/);
    assert.equal((await game.slash('a', 'pet')).length, 1); // nothing new for the next hours
    await game.click('admin', 'setup:moments:off');
    mock.timers.tick(5 * HOUR);
    assert.equal((await game.slash('a', 'pet')).length, 1);
  }, () => 0);

  scenario('the server pet lives next to couples', async (game, store) => {
    assert.match(textOf(await game.slash('a', 'server-pet')), /no pet of its own/);
    assert.ok((await game.submit('a', 'setup:adopt', { name: 'Bi', species: 'buffalo' })).every((s) => s.hidden));
    await game.submit('admin', 'setup:adopt', { name: 'Bi', species: 'buffalo' });
    assert.match(textOf(await game.submit('admin', 'setup:adopt', { name: 'Bo', species: 'cat' })), /already has a pet/);
    await game.click('a', 'care:feed:server');
    await game.click('c', 'care:feed:server');
    assert.deepEqual((await store.members.top('g', 10)).map((m) => [m.xp, m.coins]), [[5, 5], [5, 5]]);
    assert.ok((await game.click('a', 'rename:server'))[0]!.hidden);
    assert.match(textOf(await game.slash('a', 'leaderboard')), /<@a> · 5 XP/);
  });

  scenario('daily coins go to the fund, or to the own purse', async (game, store) => {
    await game.click('c', 'quests:checkin');
    await game.click('c', 'quests:checkin');
    assert.equal((await store.members.find('g', 'c')).coins, 30);
    const id = await raise(game);
    await game.click('a', 'quests:checkin');
    await game.click('b', 'quests:checkin');
    assert.equal(await coins(store, id), 60);
  });

  scenario('caring together every day builds a streak, and playing needs both', async (game, store) => {
    const id = await raise(game);
    for (let day = 0; day < 7; day++) {
      if (day) mock.timers.tick(DAY);
      const pet = (await store.pets.find(id))!; // kept well fed, this test is about days
      pet.advanceTo(Date.now());
      pet.apply({ fullness: 100, happiness: 100, xp: 0 });
      await store.pets.save(pet);
      await game.click('a', `care:feed:${id}`);
      const both = textOf(await game.click('b', `care:feed:${id}`));
      assert.match(both, new RegExp(`${day + 1} days?\\*\\* in a row`));
      if (day === 6) assert.match(both, /Gift for 7 days/);
    }
    const couple = (await store.couples.find(id))!;
    assert.equal(couple.bond.streakAt(Date.now()), 7);
    assert.match(textOf(await game.slash('a', 'couple status')), /7 days\*\* in a row/);

    const opened = await game.click('a', `play:open:${id}`);
    assert.deepEqual(opened[0]!.payload.allowedMentions, { users: ['b'] });
    assert.ok((await game.click('c', `play:pick:${id}:rattanBall`))[0]!.hidden);
    for (const person of ['a', 'b']) {
      const again = await game.click(person, `play:open:${id}`); // shown again, without another ping
      assert.deepEqual([again.length, again[0]!.payload.allowedMentions], [1, { users: [] }]);
    }
    await game.click('a', `play:pick:${id}:rattanBall`);
    assert.match(textOf(await game.click('a', `play:pick:${id}:shuttlecock`)), /already picked/);
    assert.match(textOf(await game.click('b', `play:pick:${id}:rattanBall`)), /Great minds/);
    assert.match(textOf(await game.click('a', `play:open:${id}`)), /tired/);
    assert.ok((await store.couples.find(id))!.bond.closeness > 7 * 3);
  });

  scenario('both agree to a new species, and the fund pays', async (game, store) => {
    const id = await raise(game);
    assert.match(textOf(await game.click('a', 'couple:species')), /Change species/);
    assert.match(textOf(await game.click('a', 'couple:species:cat')), /already is one/);
    await game.click('a', 'couple:species:carp');
    assert.match(textOf(await game.click('a', 'couple:speciesYes')), /other one has to agree/);
    assert.match(textOf(await game.click('b', 'couple:speciesYes')), /fund needs/);
    assert.equal((await store.pets.find(id))!.species, 'cat');
    const couple = (await store.couples.find(id))!;
    couple.earn(300);
    await store.couples.save(couple);
    assert.match(textOf(await game.click('b', 'couple:speciesYes')), /now a \*\*Carp/);
    const pet = (await store.pets.find(id))!;
    assert.deepEqual([pet.species, pet.name], ['carp', 'Mochi']);
    assert.equal((await store.couples.find(id))!.coins, 0);
    assert.match(textOf(await game.slash('a', 'couple garden')), /garden is empty/);
  });

  scenario('pets of ended couples rest in the garden; the ranking names nobody', async (game) => {
    const first = await raise(game);
    await game.click('a', `care:feed:${first}`);
    await game.click('b', `care:feed:${first}`);
    assert.match(textOf(await game.click('c', 'open:couples:server')), /Ball of Yarn\*\* · Just met · 4/);
    assert.doesNotMatch(textOf(await game.click('c', 'open:couples:server')), /<@|Mochi/);
    assert.match(textOf(await game.click('a', 'open:couples:server')), /number 1/);
    await game.click('a', 'couple:goodbye');
    mock.timers.tick(8 * DAY);
    const garden = textOf(await game.slash('a', 'couple garden'));
    assert.match(garden, /Mochi/);
    assert.match(garden, /with <@b>/);
    assert.match(textOf(await game.slash('c', 'couple garden')), /garden is empty/);
    assert.match(textOf(await game.click('c', 'open:couples:server')), /No couples yet/);
  });

  scenario('bầu cua uses the fund, shows in the activity and stops after twenty rolls', async (game, store) => {
    const id = await raise(game);
    assert.match(textOf(await game.write('a', '.baucua')), /Bầu cua/);
    const page = textOf(await game.click('a', `open:dice:${id}`));
    assert.match(page, /20 rolls left/);
    const couple = (await store.couples.find(id))!;
    couple.earn(1000);
    await store.couples.save(couple);
    await game.click('a', `dice:bet:${id}:100`);
    const won = textOf(await game.click('a', `dice:roll:${id}:shrimp:100`)); // the test dice always show shrimp
    assert.match(won, /Won 300/);
    assert.equal((await store.couples.find(id))!.coins, 1300);
    const lost = textOf(await game.click('a', `dice:roll:${id}:crab:50`));
    assert.match(lost, /Lost 50/);
    assert.match(textOf(await game.click('b', 'couple:activity')), /lost 50 coins at bầu cua/);
    for (let i = 0; i < 18; i++) await game.click('a', `dice:roll:${id}:crab:10`);
    assert.match(textOf(await game.click('a', `dice:roll:${id}:crab:10`)), /enough dice/);
    assert.match(textOf(await game.click('b', `dice:roll:${id}:crab:10`)), /Lost 10/); // each person has their own rolls
  });

  scenario('one person can lose only 200 coins of the shared fund a day, but may play with what they won', async (game, store) => {
    const id = await raise(game);
    const couple = (await store.couples.find(id))!;
    couple.earn(1000);
    await store.couples.save(couple);
    const start = await coins(store, id);
    const roll = async (who: string, face: string, bet: number) => textOf(await game.click(who, `dice:roll:${id}:${face}:${bet}`));
    await roll('a', 'crab', 100);
    assert.match(await roll('a', 'crab', 100), /can lose 0 /);
    assert.match(await roll('a', 'shrimp', 10), /could lose more/);
    assert.equal(await coins(store, id), start - 200);
    assert.match(await roll('b', 'shrimp', 100), /Won 300/); // the other one has their own limit
    assert.match(textOf(await game.click('b', `open:dice:${id}`)), /can lose 500 /);
    mock.timers.tick(DAY);
    assert.match(await roll('a', 'crab', 100), /Lost 100/);
  });

  scenario('at Tết the pet gets red envelopes, Tết items and the lion dance', async (game, store) => {
    const id = await raise(game);
    mock.timers.setTime(Date.parse('2027-02-01T12:00:00+07:00'));
    const before = textOf(await game.slash('a', 'pet'));
    assert.match(before, /Lunar New Year in 5 days/);
    assert.match(textOf(await game.click('a', `tet:envelope:${id}`)), /first three days/);
    mock.timers.setTime(Date.parse('2027-02-06T09:00:00+07:00'));
    assert.match(textOf(await game.slash('a', 'pet')), /Happy Lunar New Year/);
    const coins = (await store.couples.find(id))!.coins;
    assert.match(textOf(await game.click('a', `tet:envelope:${id}`)), /red envelope for the pet: \*\*888/);
    assert.match(textOf(await game.click('a', `tet:envelope:${id}`)), /already opened/);
    assert.match(textOf(await game.click('b', `tet:envelope:${id}`)), /888/);
    assert.equal((await store.couples.find(id))!.coins, coins + 2 * 888);
    await game.click('a', `wardrobe:buy:${id}:redEnvelope`);
    assert.ok((await store.pets.find(id))!.owns('redEnvelope'));
    mock.timers.setTime(Date.parse('2027-03-01T12:00:00+07:00'));
    assert.match(textOf(await game.click('a', `wardrobe:buy:${id}:banhChung`)), /only sold around Tết/);
    assert.match(textOf(await game.click('a', `wardrobe:pick:${id}`, { values: ['aoDai'] })), /only sold around Tết/);
  });

  scenario('a trip is paid once, opened once, and leaves a photo', async (game, store) => {
    const id = await raise(game);
    const { travel, album, as } = travelling(store);
    const ready = async (stats = { fullness: 100, happiness: 100, xp: 500 }) => {
      const pet = (await store.pets.find(id))!;
      pet.advanceTo(Date.now());
      pet.apply(stats);
      await store.pets.save(pet);
      const couple = (await store.couples.find(id))!;
      couple.earn(100);
      await store.couples.save(couple);
    };
    await ready();
    const start = await coins(store, id);
    const both = await Promise.all([travel.depart(id, as('a'), 'hoiAn', 8, Date.now()), travel.depart(id, as('b'), 'hoiAn', 8, Date.now())]);
    assert.deepEqual(both.map((r) => r.kind).sort(), ['left', 'refused']);
    assert.equal(await coins(store, id), start - 40);
    assert.equal((await travel.depart(id, as('c'), 'hoiAn', 1, Date.now())).kind, 'notYours');

    // The streak goes on while the pet is away.
    await game.click('a', `care:feed:${id}`);
    assert.match(textOf(await game.click('b', `care:feed:${id}`)), /1 day\*\* in a row/);
    const fund = await coins(store, id);

    assert.equal((await travel.welcome(id, as('a'), Date.now())).kind, 'away');
    mock.timers.tick(8 * HOUR);
    const opened = await Promise.all(['a', 'b'].map((who) => travel.welcome(id, as(who), Date.now())));
    assert.deepEqual(opened.map((r) => r.kind).sort(), ['home', 'noTrip']);
    assert.equal(await coins(store, id), fund + 10); // two gifts of the same kind
    const page = (await album.page(id, 'b'))!;
    assert.deepEqual([page.total, page.photos[0]!.place, page.photos[0]!.name, page.photos[0]!.gifts.length], [1, 'hoiAn', 'Mochi', 2]);
    assert.equal(await album.page(id, 'c'), null);
    assert.equal(await album.photo(id, 'c', 1), null);
    assert.equal((await album.photo(id, 'a', 1))!.hours, 8);
  });

  scenario('leaving calls a trip off and pays it back; the album stays', async (game, store) => {
    const id = await raise(game);
    const { travel, album, as } = travelling(store);
    const pet = (await store.pets.find(id))!;
    pet.apply({ fullness: 100, happiness: 100, xp: 500 });
    await store.pets.save(pet);
    const couple = (await store.couples.find(id))!;
    couple.earn(100);
    await store.couples.save(couple);
    await travel.depart(id, as('a'), 'dongThap', 1, Date.now());
    mock.timers.tick(HOUR);
    await travel.welcome(id, as('b'), Date.now());
    const before = await coins(store, id);
    await travel.depart(id, as('b'), 'dongThap', 8, Date.now());
    await game.click('a', 'couple:goodbye');
    assert.equal(await coins(store, id), before);
    assert.equal((await store.couples.find(id))!.journey.trip, null);
    mock.timers.tick(8 * DAY);
    await game.slash('a', 'pet'); // closes the couple
    assert.equal((await album.page(id, 'a'))!.total, 1);
  });

  scenario('an item that was lost between two writes is handed over later', async (game, store) => {
    const id = await raise(game);
    const couple = (await store.couples.find(id))!;
    couple.journey.collectAll();
    await store.couples.save(couple);
    assert.equal((await store.pets.find(id))!.owns('seaBubbles'), false);
    await game.click('a', `care:feed:${id}`);
    assert.equal((await store.pets.find(id))!.owns('seaBubbles'), true);
  });

  scenario('a whole trip through the buttons: plan, leave, pack, come home, album', async (game, store) => {
    const id = await raise(game, 'dev', 'b');
    await game.click('dev', `dev:xp:${id}:100`);
    await game.click('dev', `dev:coins:${id}:100`);
    const plan = await game.click('dev', `open:trip:${id}`);
    assert.ok(plan[0]!.hidden);
    assert.match(textOf(await game.click('dev', `trip:place:${id}:4`, { values: ['saPa'] })), /opens once you two are \*\*Close/);
    assert.ok(!(await game.click('dev', `trip:go:${id}:saPa:4`)).some((s) => s.how === 'followUp')); // an old button cannot get around it
    assert.match(textOf(await game.click('dev', `trip:plan:${id}:hoiAn:8`)), /Hội An\*\* · 0\/4/);

    const left = await game.click('dev', `trip:go:${id}:hoiAn:8`);
    const post = left.find((s) => s.how === 'followUp')!;
    assert.deepEqual(post.payload.allowedMentions, { users: ['b'] });
    assert.match(textOf([post]), /Mochi\*\* is off to Hội An/);
    assert.match(textOf(await game.slash('b', 'pet')), /On a trip to \*\*Hội An/);
    assert.match(textOf(await game.click('b', `care:feed:${id}`)), /sent a lunch box/);
    assert.match(textOf(await game.click('b', `trip:pack:${id}`)), /You both packed/);
    assert.match(textOf(await game.click('dev', `trip:pack:${id}`)), /already packed/);
    assert.ok((await game.click('c', `trip:pack:${id}`))[0]!.hidden);
    assert.match(textOf(await game.click('b', `trip:open:${id}`)), /Not back yet/);

    await game.click('dev', `dev:trip:${id}`);
    assert.ok(idsOf(await game.slash('b', 'pet')).includes(`trip:open:${id}`));
    const home = textOf(await game.click('b', `trip:open:${id}`));
    assert.match(home, /home from Hội An/);
    assert.match(home, /Pottery cup\*\* · new/);
    assert.match(textOf(await game.click('dev', `trip:open:${id}`)), /no trip to look after/);

    assert.match(textOf(await game.click('b', `open:album:${id}`)), /1 photo · page 1\/1/);
    assert.match(textOf(await game.click('b', `album:look:${id}:0`, { values: ['1'] })), /Pottery cup/);
    assert.match(textOf(await game.click('b', `album:share:${id}:1`)), /shows a photo/);
    for (const page of [`open:album:${id}`, `album:page:${id}:0`, `album:set:${id}`, `album:share:${id}:1`]) assert.match(textOf(await game.click('c', page)), /two other people/, page);
    await game.click('dev', `dev:souvenirs:${id}`);
    assert.match(textOf(await game.click('b', `album:set:${id}`)), /32\/32 found/);
    assert.ok((await store.pets.find(id))!.owns('courtRobe'));

    await game.click('b', 'couple:goodbye');
    mock.timers.tick(8 * DAY);
    const garden = await game.slash('b', 'couple garden');
    assert.ok(idsOf(garden).includes('album:of:any'));
    assert.match(textOf(await game.click('b', 'album:of:any', { values: [id] })), /1 photo/);
  });

  scenario('whoever turned reminders off is not called when the pet leaves', async (game) => {
    const id = await raise(game, 'dev', 'b');
    await game.click('dev', `dev:xp:${id}:100`);
    await game.click('dev', `dev:coins:${id}:100`);
    await game.click('b', 'profile:reminders:off');
    const left = await game.click('dev', `trip:go:${id}:dongThap:1`);
    assert.deepEqual(left.find((s) => s.how === 'followUp')!.payload.allowedMentions, { users: [] });
  });

  scenario('developers can grant, others cannot', async (game, store) => {
    const id = await raise(game, 'dev', 'b');
    for (const line of ['.dev coins 1000', '.dev coins -100', '.dev xp 500', '.dev item bowTie', '.dev item all', '.dev gate', '.dev cooldowns']) await game.write('dev', line);
    const pet = (await store.pets.find(id))!;
    assert.deepEqual([await coins(store, id), pet.xp, pet.owns('brocadeVest'), pet.home.bowl.level], [900, 500, true, 1]);
    await game.write('dev', '.dev coins -99999');
    assert.equal(await coins(store, id), 0);
    await game.click('dev', `dev:starve:${id}`);
    assert.equal((await store.pets.find(id))!.ranAway, true);
    await game.click('dev', `dev:fill:${id}`);
    assert.equal((await store.pets.find(id))!.fullness, 100);
    assert.deepEqual(await game.write('b', '.dev coins 1000'), []);
    assert.ok((await game.click('b', `dev:coins:${id}:1000`))[0]!.hidden);
    assert.equal(await coins(store, id), 0);
  });
}

suite('memory', false, (run) => run(memoryStore()));

// The same games against MongoDB. Uses and drops a random throwaway database, never an existing one.
const uri = process.env.TEST_MONGODB_URI;
suite('mongodb', !uri, async (run) => {
  const name = `pet_test_${randomUUID().slice(0, 8)}`;
  const store = await openDatabase(uri!, name);
  try {
    await run(store);
  } finally {
    await store.close();
    const client = new MongoClient(uri!);
    await client.db(name).dropDatabase();
    await client.close();
  }
});
