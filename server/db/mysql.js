import fs from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { randomUUID } from 'node:crypto';
import { DATABASE_URL, PATHS } from '../config.js';

const normalize = (table, row) => {
  if (!row) return row;
  const next = { ...row };
  if (table === 'banners_and_quotes' && 'is_active' in next) next.is_active = Boolean(next.is_active);
  if (table === 'candidates' && 'is_winner' in next) next.is_winner = Boolean(next.is_winner);
  return next;
};

const cleanValue = (value) => {
  if (value === undefined) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object' && value !== null) return JSON.stringify(value);
  return value;
};

const safeKey = (key) => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(key);

export function createMysqlAdapter() {
  const pool = mysql.createPool({
    uri: DATABASE_URL,
    multipleStatements: true,
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: false,
  });

  const adapter = {
    mode: 'mysql',
    pool,

    async init() {
      const schema = await fs.readFile(PATHS.schema, 'utf8');
      await pool.query(schema);
    },

    async list(table) {
      const [rows] = await pool.query(`SELECT * FROM \`${table}\``);
      return rows.map((row) => normalize(table, row));
    },

    async find(table, id) {
      const [rows] = await pool.query(`SELECT * FROM \`${table}\` WHERE id = ? LIMIT 1`, [id]);
      return normalize(table, rows[0]) || null;
    },

    async findBy(table, field, value) {
      if (!safeKey(field)) return null;
      const [rows] = await pool.query(`SELECT * FROM \`${table}\` WHERE \`${field}\` = ? LIMIT 1`, [value]);
      return normalize(table, rows[0]) || null;
    },

    async insert(table, input) {
      const row = { id: input.id || randomUUID(), ...input };
      const keys = Object.keys(row).filter(safeKey);
      const columns = keys.map((key) => `\`${key}\``).join(', ');
      const placeholders = keys.map(() => '?').join(', ');
      await pool.query(`INSERT INTO \`${table}\` (${columns}) VALUES (${placeholders})`, keys.map((key) => cleanValue(row[key])));
      return adapter.find(table, row.id);
    },

    async update(table, id, patch) {
      const keys = Object.keys(patch).filter((key) => safeKey(key) && key !== 'id');
      if (!keys.length) return adapter.find(table, id);
      const assignments = keys.map((key) => `\`${key}\` = ?`).join(', ');
      await pool.query(`UPDATE \`${table}\` SET ${assignments} WHERE id = ?`, [
        ...keys.map((key) => cleanValue(patch[key])),
        id,
      ]);
      return adapter.find(table, id);
    },

    async updateWhere(table, predicate, patch) {
      const rows = await adapter.list(table);
      const matched = rows.filter(predicate);
      for (const row of matched) await adapter.update(table, row.id, patch);
      return matched.map((row) => ({ ...row, ...patch }));
    },

    async remove(table, id) {
      const [result] = await pool.query(`DELETE FROM \`${table}\` WHERE id = ?`, [id]);
      return result.affectedRows > 0;
    },

    async serialize(fn) {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        const result = await fn(connection);
        await connection.commit();
        return result;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    },

    async transactionalUpdate(connection, table, id, patch) {
      const keys = Object.keys(patch).filter((key) => safeKey(key) && key !== 'id');
      const assignments = keys.map((key) => `\`${key}\` = ?`).join(', ');
      const [result] = await connection.query(`UPDATE \`${table}\` SET ${assignments} WHERE id = ?`, [
        ...keys.map((key) => cleanValue(patch[key])),
        id,
      ]);
      return result.affectedRows;
    },

    async transactionalInsert(connection, table, row) {
      const keys = Object.keys(row).filter(safeKey);
      const columns = keys.map((key) => `\`${key}\``).join(', ');
      const placeholders = keys.map(() => '?').join(', ');
      await connection.query(`INSERT INTO \`${table}\` (${columns}) VALUES (${placeholders})`, keys.map((key) => cleanValue(row[key])));
      return row;
    },
  };

  return adapter;
}
