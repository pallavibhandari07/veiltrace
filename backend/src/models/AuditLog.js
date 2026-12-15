import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    resourceType: {
      type: String,
      enum: ['auth', 'project', 'policy', 'scan', 'finding', 'guard', 'api_key'],
      required: true,
    },
    resourceId: {
      type: String,
      default: '',
    },
    details: {
      type: String,
      required: true,
      maxlength: 400,
    },
  },
  { timestamps: true }
);

auditLogSchema.index({ userId: 1, createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
