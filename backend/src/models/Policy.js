import mongoose from 'mongoose';

const policySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    category: {
      type: String,
      enum: ['secret', 'pii', 'financial', 'healthcare', 'prompt_injection', 'custom'],
      required: true,
    },
    severity: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      required: true,
    },
    pattern: {
      type: String,
      required: true,
      maxlength: 300,
    },
    complianceFrameworks: {
      type: [String],
      default: [],
    },
    action: {
      type: String,
      enum: ['block', 'redact', 'alert'],
      default: 'redact',
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    isBuiltIn: {
      type: Boolean,
      default: false,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
  },
  { timestamps: true }
);

policySchema.index({ userId: 1, enabled: 1, category: 1 });

export const Policy = mongoose.model('Policy', policySchema);
