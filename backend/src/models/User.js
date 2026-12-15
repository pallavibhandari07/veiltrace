import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    organization: {
      type: String,
      trim: true,
      default: 'Personal Workspace',
      maxlength: 100,
    },
    role: {
      type: String,
      enum: ['admin', 'analyst'],
      default: 'admin',
    },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
