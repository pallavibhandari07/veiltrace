import mongoose from 'mongoose';

const findingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    scanJobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ScanJob',
      required: true,
      index: true,
    },
    policyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Policy',
      default: null,
    },
    entityType: {
      type: String,
      required: true,
      trim: true,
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
      index: true,
    },
    status: {
      type: String,
      enum: ['open', 'investigating', 'mitigated', 'false_positive'],
      default: 'open',
      index: true,
    },
    maskedValue: {
      type: String,
      required: true,
    },
    valueFingerprint: {
      type: String,
      required: true,
    },
    lineNumber: {
      type: Number,
      default: 1,
    },
    contextSnippet: {
      type: String,
      default: '',
      maxlength: 400,
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.85,
    },
    complianceFrameworks: {
      type: [String],
      default: [],
    },
    aiRationale: {
      type: String,
      default: '',
    },
    analystNotes: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

findingSchema.index({ userId: 1, status: 1, severity: 1, createdAt: -1 });
findingSchema.index({ userId: 1, projectId: 1, category: 1 });

export const Finding = mongoose.model('Finding', findingSchema);
