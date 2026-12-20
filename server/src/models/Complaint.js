
const mongoose = require('mongoose');

const complaintEventSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        'SUBMITTED',
        'FOLLOW_UP',
        'ESCALATE',
        'RESOLVE',
        'STATUS_UPDATE',
      ],
      required: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { _id: true }
);

const complaintSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 150,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 5000,
    },

    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    currentLevel: {
      type: String,
      enum: ['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'TOP_LEVEL'],
      default: 'LEVEL_1',
    },

    status: {
      type: String,
      enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED'],
      default: 'OPEN',
    },

    timeline: {
      type: [complaintEventSchema],
      default: [],
    },

    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

complaintSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Complaint', complaintSchema);
