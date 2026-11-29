import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from './config.js';
import { db } from './db/index.js';
import { asyncHandler, fail } from './lib/helpers.js';

export const signToken = (admin) =>
  jwt.sign({ sub: admin.id, username: admin.username, role: 'super_admin' }, JWT_SECRET, {
    expiresIn: '7d',
  });

export const verifyPassword = (password, hash) => bcrypt.compare(String(password || ''), hash);

export const requireAdmin = asyncHandler(async (req, res, next) => {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return fail(res, 401, 'Silakan masuk sebagai admin terlebih dahulu.');

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const admin = await db.find('admins', payload.sub);
    if (!admin || admin.username !== payload.username) return fail(res, 401, 'Sesi admin tidak valid.');
    req.admin = { id: admin.id, username: admin.username, role: 'super_admin' };
    return next();
  } catch {
    return fail(res, 401, 'Sesi admin kedaluwarsa. Silakan masuk ulang.');
  }
});
