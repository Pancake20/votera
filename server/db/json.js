import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PATHS, TABLES } from '../config.js';

const emptyState = () => Object.fromEntries(TABLES.map((table) => [table, []]));

export function createJsonAdapter() {
  let state = emptyState();
  let queue = Promise.resolve();

  function load() {
    if (!fs.existsSync(PATHS.dataFile)) {
      state = emptyState();
      save();
      return;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(PATHS.dataFile, 'utf8'));
      state = { ...emptyState(), ...parsed };
    } catch {
      state = emptyState();
      save();
    }
  }

  function save() {
    fs.mkdirSync(PATHS.dataDir, { recursive: true });
    fs.writeFileSync(PATHS.dataFile, JSON.stringify(state, null, 2));
  }

  const clone = (value) => structuredClone(value);

  const adapter = {
    mode: 'json',

    async init() {
      fs.mkdirSync(PATHS.dataDir, { recursive: true });
      load();
    },

    async list(table) {
      return clone(state[table] || []);
    },

    async find(table, id) {
      return clone((state[table] || []).find((row) => row.id === id) || null);
    },

    async findBy(table, field, value) {
      return clone((state[table] || []).find((row) => row[field] === value) || null);
    },

    async insert(table, row) {
      const record = { id: row.id || randomUUID(), ...row };
      state[table] = state[table] || [];
      state[table].push(clone(record));
      save();
      return clone(record);
    },

    async update(table, id, patch) {
      const index = (state[table] || []).findIndex((row) => row.id === id);
      if (index < 0) return null;
      state[table][index] = { ...state[table][index], ...clone(patch), id };
      save();
      return clone(state[table][index]);
    },

    async updateWhere(table, predicate, patch) {
      const updated = [];
      state[table] = (state[table] || []).map((row) => {
        if (!predicate(row)) return row;
        const next = { ...row, ...clone(patch) };
        updated.push(clone(next));
        return next;
      });
      if (updated.length) save();
      return updated;
    },

    async remove(table, id) {
      const before = (state[table] || []).length;
      state[table] = (state[table] || []).filter((row) => row.id !== id);
      if (state[table].length !== before) save();
      return before !== state[table].length;
    },

    async serialize(fn) {
      const run = queue.then(fn, fn);
      queue = run.catch(() => {});
      return run;
    },
  };

  return adapter;
}
