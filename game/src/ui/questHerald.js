// Puts what happened in the quest into words, and hands it on to be heard.
import { createWhereabouts } from './distance.js';

export function createQuestHerald({ notes, theme, sound, quest }) {
  const { news } = theme.text, { cores, shards, relays } = theme.quest, clock = (seconds) => seconds.toFixed(1);
  const village = theme.landmarks.find(({ id }) => id === theme.quest.village), whereabouts = createWhereabouts(theme.text);
  const nameOf = (id) => theme.landmarks.find((mark) => mark.id === id).name;
  /** The open roads that begin nearest to Kitewick now, as its card shows them. */
  const open = () => quest.sites.roads.roads.filter(({ id }) => quest.choices.fork(village).roads.some((road) => road.id === id));
  const coreOf = (id) => cores.find((core) => core.id === id);

  const tell = {
    core: ({ id }) => notes.announce(news.coreFound, news.core[coreOf(id).relay], true),
    relay: ({ id, count }) => notes.announce(news.relay(count), news.relayLit(nameOf(id)), true, count === relays.length ? news.allRelays : news.relayGift(...theme.windRoads.roads.filter((road) => road.opensWith === id).map(({ name }) => name))),
    seed: () => {
      notes.hush();
      notes.announce(news.seedAwake, news.seed, true);
    },
    chosen: ({ id }) => notes.jot(news.chosen(nameOf(id))),
    shard: ({ count }) => notes.jot(news.shard(count, shards.length)),
    wonder: ({ name, words, count, total }) => notes.announce(news.wonder(count, total), name, false, words),
    trialStep: ({ core, index }) => { if (index === (core.trial === 'gateRun' ? 1 : 0)) notes.jot(core.trial === 'wispChase' ? news.wispStarts : news.gatesStart); },
    trialLost: ({ core }) => notes.jot(news.trialLost[core.trial]),
    flightStart: ({ road }) => notes.jot(news.flightStart[road.kind](road.name)),
    flightDone: ({ road, hits, total, seconds, clean, best, known, mastered }) => notes.announce(clean ? news.flightClean(clock(seconds), best) : news.flightDone(hits, total), road.name, clean, clean ? (mastered ? news.windsMastered : news.windsKnown(known, theme.windRoads.roads.length)) : news.flightAgain),
    flightLost: () => notes.jot(news.flightLost),
    windsTurned: ({ turned }) => {
      notes.hush(); // at once, and never behind older news
      notes.announce(news.windsTurned.kicker, turned ? news.windsTurned.out : news.windsTurned.home, true, news.windsTurned.words(open()));
    },
    wing: ({ wing }) => notes.jot(news.wing[wing]),
    charted: ({ wonder, from }) => notes.jot(news.charted(wonder.name, whereabouts(wonder, from))),
    lakeRun: ({ seconds, first, best }) => notes.announce(theme.quest.lakeRun.name, news.lakeRun(clock(seconds)), true, first ? news.lakePrize : best ? news.lakeBest : news.lakeAgain),
    returned: ({ reason, camp }) => notes.announce(news.returned[reason], news.returnedTo(nameOf(camp))),
    skiffComing: () => notes.jot(news.skiffComing),
    skiffTooFar: () => notes.jot(news.skiffTooFar),
  };

  return function hear(event) {
    tell[event.type]?.(event);
    sound.play(event.type, event);
  };
}
