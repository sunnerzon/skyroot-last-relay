// The card under the goal when there is something to choose: which Relay first,
// or a steady wind against a quick one. Each row points to where it begins.
import { element, onChange } from './element.js';
import { readable } from './distance.js';
import { icon } from './icons.js';
import { yawTowards } from '../core/math.js';

export function createChoiceCard(root, { theme, session, onPick }) {
  const { quest } = session, { choice: words, drafts, objectives } = theme.text, { kinds } = theme.windRoads;
  const top = element('div', 'card-top', root), title = element('span', 'card-kicker', top);
  const list = element('div', 'choice-rows', root), foot = element('div', 'choice-foot', root);
  let rows = [];
  const isTouch = () => document.body.classList.contains('touch');

  function addRow(kind, color) {
    const row = element('div', `choice-row ${kind}`, list), arrow = element('span', 'choice-way', row), text = element('div', 'choice-text', row), line = element('div', 'choice-name', text);
    row.style.setProperty('--tone', color);
    arrow.innerHTML = icon('way');
    return { row, arrow, name: element('b', '', line), away: element('span', 'choice-away', line), tell: (told) => element('div', 'choice-told', text, told) };
  }

  /** Rows are only built anew when the choice itself changes; `what` names it. */
  const build = onChange((what) => {
    root.hidden = !what;
    list.replaceChildren();
    rows = [];
    if (!what) return;
    const choice = now;
    root.dataset.type = choice.type;
    if (choice.type === 'relays') {
      title.textContent = isTouch() ? words.relaysTouch : words.relays;
      foot.textContent = isTouch() ? words.howTouch : words.how;
      rows = choice.relays.map(({ id, trial }, index) => {
        const made = addRow('relay', 'var(--amber)');
        made.name.textContent = `${isTouch() ? '' : `${index + 1}  `}${objectives.near[id]}`;
        made.tell(words.trials[trial]);
        made.row.addEventListener('pointerdown', (event) => { event.preventDefault(); onPick(index + 1); });
        return made;
      });
      return;
    }
    title.textContent = choice.turned ? words.turned(drafts[choice.from], drafts[choice.to]) : words.roads(drafts[choice.to]);
    foot.textContent = quest.knowsWinds() ? words.mastered : words.prize(Object.keys(quest.state.flights).length);
    rows = choice.roads.map((road) => {
      const made = addRow(road.kind, kinds[road.kind].color);
      made.name.textContent = road.name;
      made.away.textContent = words.seconds(road.seconds);
      made.tell(words.risk[road.steers ? 'steers' : 'yours']);
      made.tell(road.best ? words.best(road.best.toFixed(1)) : words.gain(road.rings, road.sooner));
      return made;
    });
  });

  let now = null;
  /** Returns whether there is something to choose. */
  function update(position, viewYaw) {
    now = quest.choice(session.actor());
    const options = now?.relays ?? now?.roads ?? [];
    build(now ? `${now.type} ${now.turned ?? ''} ${now.from ?? ''} ${options.map(({ id, best }) => `${id}${best ?? ''}`).join()} ${Object.keys(quest.state.flights).length} ${isTouch()}` : '');
    options.forEach(({ x, z }, i) => {
      const dx = x - position.x, dz = z - position.z;
      rows[i].arrow.style.transform = `rotate(${(viewYaw - yawTowards(dx, dz)).toFixed(2)}rad)`;
      if (now.type === 'relays') rows[i].away.textContent = theme.text.metres(readable(Math.hypot(dx, dz)));
    });
    return Boolean(now);
  }
  return { update };
}
