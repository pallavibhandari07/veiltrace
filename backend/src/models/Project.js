import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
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
      maxlength: 80,
    },
    environment: {
      type: String,
      enum: ['production', 'staging', 'development'],
      default: 'production',
    },
    sourceType: {
      type: String,
      enum: ['llm_gateway', 'github_repo', 'cloud_storage', 'api_logs', 'dataset'],
      default: 'llm_gateway',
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

projectSchema.index({ userId: 1, name: 1 });

export const Project = mongoose.model('Project', projectSchema);
