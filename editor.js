// The page itself: opening a file, showing its sections, and downloading the result.
// A site calls start(load), where load(bytes) returns a list of saves. Each save has
//   title, note, sections() -> [{title, groups}], pockets() -> [{title, slots, names, read, write}], file.build()
// A group is {title, fields} or {title, heads, rows} with rows of [label, field, field].

export class SaveError extends Error {}

export function number(label, get, set, lo, hi) { return { label, get, set, lo, hi }; }
export function choice(label, get, set, choices) { return { label, get, set, choices }; }
export function shown(label, get) { return { label, get }; }

export function apply(field, value) {
  if (field.choices) {
    if (!field.choices.some(([v]) => v === value)) throw new SaveError('Pick one from the list.');
  } else if (!field.text) {
    if (!/^\s*\d+\s*$/.test(value)) throw new SaveError('Use a whole number.');
    value = Number(value);
    if (value < field.lo || value > field.hi) throw new SaveError(`Use a number from ${field.lo} to ${field.hi}.`);
  }
  field.set(value);
}

export function store(pocket, entries) {
  if (entries.length > pocket.slots) throw new SaveError(`This list holds ${pocket.slots} different items at most.`);
  if (new Set(entries.map(([id]) => id)).size !== entries.length) throw new SaveError('That item is already in the list.');
  if (entries.some(([, n]) => !Number.isInteger(n) || n < 1 || n > 99)) throw new SaveError('Use a quantity from 1 to 99.');
  pocket.write(entries);
}

const $ = id => document.getElementById(id);

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k in node) node[k] = v; else node.setAttribute(k, v);
  }
  node.append(...children);
  return node;
}

export function start(load) {
  let saves = [], save = null, name = '', original = null, current = 0, dirty = false, ids = 0;

  function say(text, bad = false) {
    const box = document.body.classList.contains('open') ? $('status') : $('problem');
    box.textContent = text;
    box.classList.toggle('bad', bad);
  }

  function attempt(action) {
    try { action(); return null; } catch (e) {
      if (!(e instanceof SaveError)) throw e;
      return e.message;
    }
  }

  function changed() {
    dirty = true;
    $('download').disabled = $('reset').disabled = false;
    say('Changes not downloaded yet');
  }

  async function open(file) {
    if (!file || (dirty && !confirm('Open another save? Your changes will be lost.'))) return;
    if (file.size > 32 * 1024 * 1024) return say('That file is too big to be one of these saves.', true);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const problem = attempt(() => { saves = load(bytes); original = bytes; name = file.name; });
    if (problem) return say(problem, true);
    document.body.classList.add('open');
    begin();
    say('Ready to edit');
  }

  function begin() {
    dirty = false;
    current = 0;
    $('download').disabled = $('reset').disabled = true;
    $('filename').textContent = name;
    $('slot').replaceChildren(...saves.map((s, i) => el('option', { value: i, textContent: s.title })));
    $('slot').disabled = saves.length < 2;
    show(0);
  }

  function show(index) {
    save = saves[index];
    $('note').textContent = save.note;
    render();
  }

  function pages() {
    return [...save.sections(), ...save.pockets().map(pocket => ({ title: pocket.title, pocket }))];
  }

  function render() {
    const all = pages();
    current = Math.min(current, all.length - 1);
    $('tabs').replaceChildren(...all.map((p, i) => {
      const tab = el('button', { type: 'button', textContent: p.title, onclick: () => { current = i; render(); } });
      if (i === current) tab.setAttribute('aria-current', 'page');
      if (p.pocket) tab.append(el('span', { className: 'count', textContent: p.pocket.read().length }));
      return tab;
    }));
    const page = all[current];
    $('panel').replaceChildren(el('h2', { textContent: page.title }),
      ...(page.pocket ? [list(page.pocket)] : page.groups.map(group)));
  }

  function group(g) {
    const box = el('section', {}, el('h3', { textContent: g.title }));
    if (g.fields) {
      box.append(el('div', { className: 'fields' }, ...g.fields.map(f => control(f, f.label, true))));
    } else {
      const body = g.rows.map(([label, ...fields]) =>
        el('tr', {}, el('th', { scope: 'row', textContent: label }),
          ...fields.map((f, i) => el('td', {}, control(f, `${label} ${g.heads[i + 1]}`, false)))));
      box.append(el('table', {}, el('thead', {}, el('tr', {}, ...g.heads.map(h => el('th', { scope: 'col', textContent: h })))),
        el('tbody', {}, ...body)));
    }
    return box;
  }

  function control(f, label, visible) {
    const id = `f${ids++}`, value = f.get();
    const wrap = el('div', { className: 'field' });
    if (visible) wrap.append(el(f.set ? 'label' : 'span', f.set ? { htmlFor: id, textContent: label } : { className: 'label', textContent: label }));
    if (!f.set) {
      wrap.append(el('output', { textContent: f.choices ? f.choices.find(([v]) => v === value)?.[1] ?? value : value }));
      return wrap;
    }
    let input;
    if (f.choices) {
      input = el('select', { id }, ...f.choices.map(([v, text], i) => el('option', { value: i, textContent: text, selected: v === value })));
      if (!f.choices.some(([v]) => v === value)) {
        input.prepend(el('option', { value: -1, textContent: `Unknown (${value})`, selected: true }));
      }
    } else {
      input = el('input', { id, value, autocomplete: 'off', spellcheck: false, inputMode: f.text ? 'text' : 'numeric' });
    }
    if (!visible) input.setAttribute('aria-label', label);
    const error = el('small', { id: `${id}e`, role: 'alert' });
    input.setAttribute('aria-describedby', error.id);
    input.addEventListener('change', () => {
      const problem = attempt(() => apply(f, f.choices ? f.choices[input.value]?.[0] : input.value));
      error.textContent = problem ?? '';
      input.setAttribute('aria-invalid', String(Boolean(problem)));
      if (problem) return;
      changed();
      // Other values on the page can follow from this one, so draw it again and keep the keyboard focus in place.
      const inputs = () => [...$('panel').querySelectorAll('input, select')];
      setTimeout(() => {
        const at = inputs().indexOf(document.activeElement);
        render();
        inputs()[at]?.focus();
      });
    });
    wrap.append(input, error);
    return wrap;
  }

  function list(pocket) {
    const names = new Map(pocket.names), entries = pocket.read(), owned = new Set(entries.map(([id]) => id));
    const error = el('p', { className: 'error', role: 'alert' });
    const save = next => {
      const problem = attempt(() => store(pocket, next));
      if (problem) { error.textContent = problem; return false; }
      changed();
      render();
      return true;
    };
    const rows = entries.map(([id, count], i) => {
      const label = names.get(id) ?? `Unknown (${id})`;
      const input = el('input', { value: count, inputMode: 'numeric', autocomplete: 'off', 'aria-label': `Quantity of ${label}` });
      input.addEventListener('change', () => {
        const ok = save(entries.map((e, j) => j === i ? [id, Number(input.value)] : e));
        if (!ok) input.value = count;
      });
      return el('li', {}, el('span', { textContent: label }), input,
        el('button', { type: 'button', className: 'quiet', textContent: 'Remove', 'aria-label': `Remove ${label}`,
          onclick: () => save(entries.filter((_, j) => j !== i)) }));
    });
    const free = pocket.names.filter(([id]) => !owned.has(id));
    const pick = el('select', { id: 'add-item' }, ...free.map(([id, text]) => el('option', { value: id, textContent: text })));
    const count = el('input', { id: 'add-count', value: 1, inputMode: 'numeric', autocomplete: 'off' });
    const form = el('form', { className: 'add' },
      el('div', { className: 'field' }, el('label', { htmlFor: 'add-item', textContent: 'Add an item' }), pick),
      el('div', { className: 'field' }, el('label', { htmlFor: 'add-count', textContent: 'Quantity' }), count),
      el('button', { textContent: 'Add' }));
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (pick.value) save([...entries, [Number(pick.value), Number(count.value)]]);
    });
    return el('div', {}, form, error,
      rows.length ? el('ul', { className: 'items' }, ...rows) : el('p', { className: 'empty', textContent: 'Nothing here yet.' }));
  }

  function download() {
    const bytes = saves[0].file.build();
    load(bytes); // the finished file has to open again before it is handed over
    const link = el('a', { href: URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' })), download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    dirty = false;
    say('Downloaded. Keep a copy of your old save, then put this one in its place.');
  }

  $('file').addEventListener('change', e => { open(e.target.files[0]); e.target.value = ''; });
  $('slot').addEventListener('change', e => { current = 0; show(Number(e.target.value)); });
  $('download').addEventListener('click', download);
  $('reset').addEventListener('click', () => {
    if (!confirm('Undo every change to this save?')) return;
    saves = load(original);
    begin();
    say('All changes undone');
  });
  addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drag'); });
  addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drag'); });
  addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('drag'); open(e.dataTransfer.files[0]); });
  addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
}
