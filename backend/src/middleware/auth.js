import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiKey } from '../models/ApiKey.js';
import { sha256 } from '../utils/masking.js';
import { AppError } from './errorHandler.js';

export function signAuthToken(user) {
  return jwt.sign(
    { sub: String(user._id), email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required');
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub);
    if (!user) {
      throw new AppError(401, 'Invalid or expired session');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError(401, 'Invalid or expired token'));
    }
    return next(err);
  }
}

export async function requireJwtOrApiKey(req, res, next) {
  const apiKeyHeader = req.headers['x-api-key'];
  if (typeof apiKeyHeader === 'string' && apiKeyHeader.trim().length > 0) {
    try {
      const keyHash = sha256(apiKeyHeader.trim());
      const keyDoc = await ApiKey.findOne({ keyHash, revokedAt: null });
      if (!keyDoc) {
        return next(new AppError(401, 'Invalid or revoked API key'));
      }
      const user = await User.findById(keyDoc.userId);
      if (!user) {
        return next(new AppError(401, 'API key owner not found'));
      }
      keyDoc.lastUsedAt = new Date();
      await keyDoc.save();
      req.user = user;
      req.apiKeyProjectId = String(keyDoc.projectId);
      req.authMethod = 'api_key';
      return next();
    } catch (err) {
      return next(err);
    }
  }

  req.authMethod = 'jwt';
  return requireAuth(req, res, next);
}
