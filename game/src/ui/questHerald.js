// Puts what happened in the quest into words, and hands it on to be heard.
export function createQuestHerald({ notes, theme, sound }) {
  const { news } = theme.text, { cores, shards, relays } = theme.quest;
  const nameOf = (id) => theme.landmarks.find((mark) => mark.id === id).name;
  const coreOf = (id) => cores.find((core) => core.id === id);

  const tell = {
    core: ({ id }) => notes.announce(news.coreFound, news.core[coreOf(id).relay], true),
    relay: ({ id, count }) => notes.announce(news.relay(count), news.relayLit(nameOf(id)), true, count === relays.length ? news.allRelays : news.relayGift),
    seed: () => {
      notes.hush();
      notes.announce(news.seedAwake, news.seed, true);
    },
    shard: ({ count }) => notes.jot(news.shard(count, shards.length)),
    wonder: ({ name, words, count, total }) => notes.announce(news.wonder(count, total), name, false, words),
    trialStep: ({ core, index }) => { if (index === (core.trial === 'gateRun' ? 1 : 0)) notes.jot(core.trial === 'wispChase' ? news.wispStarts : news.gatesStart); },
    trialLost: ({ core }) => notes.jot(news.trialLost[core.trial]),
    returned: ({ reason, camp }) => notes.announce(news.returned[reason], news.returnedTo(nameOf(camp))),
    skiffComing: () => notes.jot(news.skiffComing),
    skiffTooFar: () => notes.jot(news.skiffTooFar),
  };

  return function hear(event) {
    tell[event.type]?.(event);
    sound.play(event.type, event);
  };
}
