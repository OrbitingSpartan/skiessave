// Skies of Arcadia (Dreamcast VMU image) and Skies of Arcadia Legends (GameCube .gci), USA versions.
// Both store the same 0x3200-byte block: little-endian on Dreamcast, big-endian on GameCube.
import { ITEMS } from './names.js';
import { SKY, SKY_SPOTS, TOWNS } from './places.js';
import { SaveError, number, choice, shown } from './editor.js';

const BLOCK = 0x3200, CHECKSUM = 0x31FC;
const CHARACTERS = ['Vyse', 'Aika', 'Fina', 'Drachma', 'Enrique', 'Gilder'];
const ELEMENTS = ['Green', 'Red', 'Purple', 'Blue', 'Yellow', 'Silver'];
const STATS = ['Power', 'Will', 'Vigor', 'Agile', 'Quick'];
const POCKETS = [ // title, offset, slots
  ['Weapons', 0x364, 80], ['Armour', 0x4A4, 80], ['Accessories', 0x5E4, 80], ['Items', 0x724, 80],
  ['Key items', 0x864, 80], ['Ship cannons', 0xA1C, 40], ['Ship accessories', 0xABC, 40], ['Ship items', 0x9A4, 30],
];
const GEAR = [['Weapon', 0x10, 0], ['Armour', 0x12, 1], ['Accessory', 0x14, 2]]; // label, offset, pocket
const SKY_MAP = 99; // area number; its letter is the part of the story

const text = (bytes, at, length) => String.fromCharCode(...bytes.subarray(at, at + length)).split('\0')[0].trim();
const view = bytes => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

class Save {
  note = 'Raising a level does not raise the stats, so change those too. Characters who have not joined yet may be reset when they do. Moving to another place can skip or break story events.';

  constructor(file, bytes, start, little, game, title) {
    Object.assign(this, { file, start, little, title, lists: ITEMS[game], view: view(bytes) });
    this.location = bytes.subarray(start + 0x16B0, start + 0x1720); // area, position on foot, position on the sky map
    this.home = this.location.slice();
    this.place = '';
  }
  u8(o) { return this.view.getInt8(this.start + o); }
  i16(o) { return this.view.getInt16(this.start + o, this.little); }
  i32(o) { return this.view.getInt32(this.start + o, this.little); }
  set8(o, v) { this.view.setInt8(this.start + o, v); }
  set16(o, v) { this.view.setInt16(this.start + o, v, this.little); }
  set32(o, v) { this.view.setInt32(this.start + o, v, this.little); }

  // From the sky, only what this part of the story can reach. On foot the story part is not known.
  places() {
    const old = view(this.home), all = TOWNS.map(([id]) => id);
    const [spots, towns] = old.getInt32(0, this.little) === SKY_MAP ? SKY[String.fromCharCode(this.home[4])] ?? [[], []] : [[], all];
    return [['', 'Where you saved'], ...spots.map(i => [i, `Sky, beside ${SKY_SPOTS[i][0]}`]), ...TOWNS.filter(([id]) => towns.includes(id))];
  }

  move(place) {
    this.location.set(this.home);
    this.place = place;
    if (typeof place === 'number') {
      const [, x, y, z, heading] = SKY_SPOTS[place];
      [x, y, z].forEach((v, i) => this.view.setFloat32(this.start + 0x1704 + 4 * i, v, this.little));
      [0, Math.trunc(heading * 65536 / 360), 0].forEach((v, i) => this.set32(0x1710 + 4 * i, v)); // a full turn is 65536
    } else if (place) {
      this.set32(0x16B0, parseInt(place, 10));
      this.set8(0x16B4, place.charCodeAt(3));
    }
  }

  // Current HP or MP may not pass the maximum, and lowering the maximum lowers the current value.
  gauge(name, now, hi) {
    return [
      number(name, () => this.i16(now), v => {
        if (v > this.i16(now + 2)) throw new SaveError(`The maximum is ${this.i16(now + 2)}.`);
        this.set16(now, v);
      }, 0, hi),
      number(`Max ${name}`, () => this.i16(now + 2), v => {
        this.set16(now + 2, v);
        if (this.i16(now) > v) this.set16(now, v);
      }, 1, hi),
    ];
  }

  party() { return [0, 1, 2, 3].map(i => this.u8(0x338 + i)).filter(m => m >= 0 && m < 6); }

  // Every party member wearing an item needs their own copy in the inventory.
  worn(item) {
    return this.party().flatMap(m => GEAR.map(([, o]) => this.i16(0x10 + m * 0x5C + o))).filter(i => i === item).length;
  }

  // Weapons store their owner. Armour and accessories store one bit per character.
  wearable(pocket, who) {
    return this.lists[pocket].filter(([, , users]) => pocket === 0 ? users === who : users >> (5 - who) & 1).map(([id, name]) => [id, name]);
  }

  equip(at, pocket, item) {
    const old = this.i16(at);
    this.set16(at, item);
    if (item === -1) return;
    const [title, offset, slots] = POCKETS[pocket], owned = new Map(this.read(offset, slots)), need = this.worn(item);
    if ((owned.get(item) ?? 0) >= need) return;
    if (!owned.has(item) && owned.size >= slots) {
      this.set16(at, old);
      throw new SaveError(`${title} is full, so this cannot be added.`);
    }
    this.write(offset, slots, [...owned.set(item, need)]);
  }

  sections() {
    const general = { title: 'General', groups: [{ title: 'Progress', fields: [
      number('Gold', () => this.i32(0x35C), v => this.set32(0x35C, v), 0, 99999999),
      number('Swashbuckler rating', () => this.i16(0x358), v => this.set16(0x358, v), 0, 255),
    ] }, { title: 'Location', fields: [choice('Start from', () => this.place, v => this.move(v), this.places())] }] };
    return [general, ...CHARACTERS.map((name, n) => {
      const c = 0x10 + n * 0x5C, joined = this.party().includes(n);
      const half = (label, o) => number(label, () => this.i16(o), v => this.set16(o, v), 0, 999);
      const groups = [{ title: 'Condition', fields: [
        shown('In the party', () => joined ? 'Yes' : 'No'),
        number('Level', () => this.u8(c + 0x0B), v => this.set8(c + 0x0B, v), 1, 99),
        number('Experience', () => this.i32(c + 0x24), v => this.set32(c + 0x24, v), 0, 99999999),
        ...this.gauge('HP', c + 0x18, 9999), ...this.gauge('MP', c + 0x1C, 99),
      ] }];
      if (joined) {
        groups.push({ title: 'Equipment', fields: GEAR.map(([label, o, pocket]) =>
          choice(label, () => this.i16(c + o), v => this.equip(c + o, pocket, v),
            [...(pocket ? [[-1, '(none)']] : []), ...this.wearable(pocket, n)])) });
      }
      groups.push({ title: 'Stats', fields: STATS.map((s, i) => half(s, c + 0x3A + 2 * i)) },
        { title: 'Magic experience', fields: ELEMENTS.map((e, i) =>
          number(e, () => this.i32(c + 0x44 + 4 * i), v => this.set32(c + 0x44 + 4 * i, v), 0, 9999999)) });
      return { title: name, groups };
    })];
  }

  pockets() {
    return POCKETS.map(([title, offset, slots], i) => ({
      title, slots, names: this.lists[i].map(([id, name]) => [id, name]),
      read: () => this.read(offset, slots), write: entries => this.write(offset, slots, entries),
    }));
  }

  read(offset, slots) {
    const out = [];
    for (let at = offset; at < offset + 4 * slots; at += 4) if (this.i16(at) !== -1) out.push([this.i16(at), this.u8(at + 2)]);
    return out;
  }

  // Items keep their slot, as in the game, and new ones fill the gaps.
  write(offset, slots, entries) {
    const want = new Map(entries), free = [];
    for (const [item] of this.read(offset, slots)) {
      if ((want.get(item) ?? 0) < this.worn(item)) throw new SaveError('A party member is wearing this. Change their equipment first.');
    }
    for (let at = offset; at < offset + 4 * slots; at += 4) {
      const item = this.i16(at);
      if (want.has(item)) {
        this.set8(at + 2, want.get(item));
        want.delete(item);
      } else if (item !== -1) {
        this.set16(at, -1);
        this.set8(at + 2, 0);
      }
      if (this.i16(at) === -1) free.push(at);
    }
    for (const [item, count] of want) {
      const at = free.shift();
      this.set16(at, item);
      this.set8(at + 2, count);
      this.set8(at + 3, -1);
    }
  }
}

// --- Legends: one save per .gci, with every 32-bit word XORed into the checksum ---

function legendsSum(v, start) {
  let sum = 0;
  for (let i = 0; i < CHECKSUM; i += 4) sum ^= v.getUint32(start + i);
  return sum >>> 0;
}

class LegendsFile {
  start = 0x1480;
  constructor(bytes) {
    if (bytes.length !== 0x6040) throw new SaveError('This Legends save is not the expected size.');
    this.bytes = bytes.slice();
    const v = view(this.bytes);
    if (text(bytes, this.start, 16) !== 'EA_LEGEND v1.01') throw new SaveError('This Legends save is from a version the editor does not know.');
    if (v.getUint32(this.start + CHECKSUM) !== legendsSum(v, this.start)) throw new SaveError('This save is damaged: its checksum does not match.');
    this.saves = [new Save(this, this.bytes, this.start, false, 'legends', `Legends: ${text(bytes, 0x60, 32)}`)];
  }
  build() {
    const out = this.bytes.slice(), v = view(out);
    v.setUint32(this.start + CHECKSUM, legendsSum(v, this.start));
    return out;
  }
}

// --- Dreamcast: a 128 KB VMU image where each file is a chain of 512-byte blocks ---

const skiesSum = (bytes, start) => bytes.subarray(start, start + CHECKSUM).reduce((sum, b) => sum ^ b, 0);

function vmuCrc(bytes, size) {
  let n = 0;
  for (let i = 0; i < size; i++) {
    n ^= (i === 0x46 || i === 0x47 ? 0 : bytes[i]) << 8;
    for (let bit = 0; bit < 8; bit++) n = (n & 0x8000 ? n << 1 ^ 0x1021 : n << 1) & 0xFFFF;
  }
  return n;
}

class VmuFile {
  constructor(bytes) {
    const v = view(bytes), root = 255 * 512;
    if (bytes.subarray(root, root + 16).some(b => b !== 0x55)) throw new SaveError('This is not a formatted VMU image.');
    const [fat, dir, dirSize] = [0x46, 0x4A, 0x4C].map(o => v.getUint16(root + o, true));
    if (fat > 255 || dir > 255 || dirSize > dir + 1) throw new SaveError('The file table on this VMU is damaged.');
    this.original = bytes;
    this.files = [];
    this.saves = [];
    for (let block = dir; block > dir - dirSize; block--) {
      for (let at = block * 512; at < block * 512 + 512; at += 32) {
        const name = text(bytes, at + 4, 12);
        if (bytes[at] === 0x33 && /^S\.ARCADIA\d+$/.test(name)) this.add(name, v, fat, v.getUint16(at + 2, true), v.getUint16(at + 24, true));
      }
    }
    if (!this.saves.length) throw new SaveError('There is no Skies of Arcadia save on this VMU.');
  }

  add(name, v, fat, first, blocks) {
    const chain = [];
    for (let b = first; b !== 0xFFFA; b = v.getUint16(fat * 512 + b * 2, true)) {
      if (b > 255 || chain.includes(b)) throw new SaveError('The file table on this VMU is damaged.');
      chain.push(b);
    }
    const body = new Uint8Array(chain.length * 512), h = view(body);
    chain.forEach((b, i) => body.set(this.original.subarray(b * 512, b * 512 + 512), i * 512));
    if (chain.length !== blocks || !blocks) throw new SaveError(`${name} is not the expected size.`);
    const start = 0x80 + h.getUint16(0x40, true) * 0x200, size = start + BLOCK;
    if (h.getUint32(0x48, true) !== BLOCK || h.getUint16(0x44, true) || size > body.length) throw new SaveError(`${name} is not laid out as expected.`);
    if (text(body, start, 16) !== 'ARES VER.  1.00') throw new SaveError(`${name} is from a version the editor does not know.`);
    if (h.getUint32(start + CHECKSUM, true) !== skiesSum(body, start) || h.getUint16(0x46, true) !== vmuCrc(body, size)) {
      throw new SaveError(`${name} is damaged: its checksum does not match.`);
    }
    this.files.push({ body, chain, start, size });
    this.saves.push(new Save(this, body, start, true, 'skies', `${name}: ${text(body, 0x10, 32).replace(/\s+/g, ' ')}`));
  }

  build() {
    const out = this.original.slice();
    for (const { body, chain, start, size } of this.files) {
      const copy = body.slice(), v = view(copy);
      v.setUint32(start + CHECKSUM, skiesSum(copy, start), true);
      v.setUint16(0x46, vmuCrc(copy, size), true);
      chain.forEach((b, i) => out.set(copy.subarray(i * 512, i * 512 + 512), b * 512));
    }
    return out;
  }
}

export function load(bytes) {
  if (text(bytes, 0, 6) === 'GEAE8P' && text(bytes, 8, 10) === 'SA_LEGENDS') return new LegendsFile(bytes).saves;
  if (bytes.length === 0x20000) return new VmuFile(bytes).saves;
  throw new SaveError('This is not a USA Legends .gci file or a 128 KB Dreamcast VMU file.');
}
