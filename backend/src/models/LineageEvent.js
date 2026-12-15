import mongoose from 'mongoose';

const lineageEventSchema = new mongoose.Schema(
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
    },
    scanJobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ScanJob',
      required: true,
    },
    sourceNode: {
      type: String,
      required: true,
      trim: true,
    },
    detectorStage: {
      type: String,
      required: true,
      default: 'VeilTrace Hybrid Guard',
    },
    destinationNode: {
      type: String,
      required: true,
      trim: true,
    },
    actionTaken: {
      type: String,
      enum: ['allowed', 'redacted', 'blocked', 'flagged'],
      required: true,
    },
    highestSeverity: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low', 'none'],
      default: 'none',
    },
    entityTypes: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

lineageEventSchema.index({ userId: 1, createdAt: -1 });

export const LineageEvent = mongoose.model('LineageEvent', lineageEventSchema);
