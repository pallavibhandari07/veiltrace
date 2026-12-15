import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { signAuthToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { seedDefaultWorkspace } from '../services/seedService.js';
import { recordAudit } from '../services/auditService.js';

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    organization: user.organization,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const { name, email, password, organization } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      passwordHash,
      organization: organization || 'Personal Workspace',
      role: 'admin',
    });

    await seedDefaultWorkspace(user._id);
    await recordAudit({
      userId: user._id,
      action: 'USER_REGISTERED',
      resourceType: 'auth',
      resourceId: user._id,
      details: `Workspace provisioned for ${user.email}`,
    });

    const token = signAuthToken(user);
    res.status(201).json({
      success: true,
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new AppError(401, 'Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError(401, 'Invalid email or password');
    }

    await seedDefaultWorkspace(user._id);
    await recordAudit({
      userId: user._id,
      action: 'USER_LOGIN',
      resourceType: 'auth',
      resourceId: user._id,
      details: `Signed in as ${user.email}`,
    });

    const token = signAuthToken(user);
    res.json({
      success: true,
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  res.json({
    success: true,
    data: {
      user: sanitizeUser(req.user),
    },
  });
}

export async function updateProfile(req, res, next) {
  try {
    const updates = {};
    if (req.body.name) updates.name = req.body.name;
    if (req.body.organization) updates.organization = req.body.organization;

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    await recordAudit({
      userId: req.user._id,
      action: 'PROFILE_UPDATED',
      resourceType: 'auth',
      resourceId: req.user._id,
      details: 'Updated account profile details',
    });

    res.json({
      success: true,
      data: { user: sanitizeUser(updated) },
    });
  } catch (err) {
    next(err);
  }
}
