import mongoose from 'mongoose';

const scanJobSchema = new mongoose.Schema(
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
    scanType: {
      type: String,
      enum: ['text', 'file', 'prompt_firewall'],
      required: true,
    },
    sourceLabel: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    destinationLabel: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    contentHash: {
      type: String,
      required: true,
    },
    payloadSizeBytes: {
      type: Number,
      required: true,
      min: 0,
    },
    riskScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    findingCount: {
      type: Number,
      required: true,
      min: 0,
    },
    aiStatus: {
      type: String,
      enum: ['verified', 'degraded_deterministic', 'skipped'],
      default: 'skipped',
    },
    aiSummary: {
      type: String,
      default: '',
    },
    aiModel: {
      type: String,
      default: '',
    },
    aiWarning: {
      type: String,
      default: '',
    },
    isLikelyTestData: {
      type: Boolean,
      default: false,
    },
    complianceImpact: {
      type: [String],
      default: [],
    },
    remediationSteps: {
      type: [String],
      default: [],
    },
    redactedPreview: {
      type: String,
      default: '',
    },
    firewallDecision: {
      type: String,
      enum: ['allowed', 'redacted', 'blocked', 'n/a'],
      default: 'n/a',
    },
  },
  { timestamps: true }
);

scanJobSchema.index({ userId: 1, createdAt: -1 });
scanJobSchema.index({ userId: 1, projectId: 1, createdAt: -1 });

export const ScanJob = mongoose.model('ScanJob', scanJobSchema);
