// Dialog-script helpers + compiler (nested branches -> flat list with jump targets).
// Flat list = pointer is just a number, so progress can be saved/loaded easily.

export const ren = (text) => ({ type: 'msg', from: 'ren', text });
export const iko = (text) => ({ type: 'ikoMsg', text });
export const slipMsg = (text, topic, compare = null, evId = null) => ({
  type: 'msg',
  from: 'ren',
  text,
  slipTopic: topic,
  ...(compare ? { slipCompare: compare } : {}),
  ...(evId ? { evId } : {}),
});
export const addFlags = (effects) => ({ type: 'effects', effects });
export const crack = (level, text = '') => ({ type: 'crack', level, text });
export const locationCard = (options) => ({ type: 'choiceBlock', options, isLocationCard: true });
export const sysFlash = (text, durationMs = 1100) => ({ type: 'sysFlash', text, durationMs });
export const sticker = (id) => ({ type: 'msg', from: 'ren', sticker: id });
export const sys = (text) => ({ type: 'system', text });
export const setPhase = (phase) => ({ type: 'phase', phase });
export const setTime = (timeLabel, tod = null) => ({ type: 'time', timeLabel, tod });
export const timeskip = (time, text, opts = {}) => ({ type: 'timeskip', time, text, ...opts });
export const typingDelay = (typingMs = 10000, pauseMs = 900) => ({ type: 'typingDelay', typingMs, pauseMs });
export const delay = (ms = 4000) => ({ type: 'delay', ms });
export const cutscene = (id) => ({ type: 'cutscene', id });
export const deletedMsg = (typingMs = 8000, clockLabel = '02.47') => ({ type: 'deleted', typingMs, clockLabel });
export const ikoPhoto = (kind) => ({ type: 'ikoPhoto', kind });
export const choice = (options) => ({ type: 'choiceBlock', options });
export const when = (test, then, otherwise = []) => ({ type: 'when', test, then, otherwise });
export const wait = (what) => ({ type: 'wait', what });
export const end = () => ({ type: 'end' });

export function compile(nodes, out = []) {
  for (const n of nodes) {
    if (n.type === 'choiceBlock') {
      const c = {
        type: 'choice',
        ...(n.isLocationCard ? { isLocationCard: true } : {}),
        options: n.options.map((o) => ({
          label: o.label,
          effects: o.effects || {},
          showIf: o.showIf || null,
          cardLabel: o.cardLabel || o.label,
          target: -1,
        })),
      };
      out.push(c);
      const gotos = [];
      n.options.forEach((o, i) => {
        c.options[i].target = out.length;
        compile(o.next || [], out);
        const g = { type: 'goto', target: -1 };
        out.push(g);
        gotos.push(g);
      });
      gotos.forEach((g) => (g.target = out.length));
    } else if (n.type === 'when') {
      const w = { type: 'if', test: n.test, target: -1 };
      out.push(w);
      compile(n.then, out);
      const g = { type: 'goto', target: -1 };
      out.push(g);
      w.target = out.length;
      compile(n.otherwise, out);
      g.target = out.length;
    } else {
      out.push(n);
    }
  }
  return out;
}
