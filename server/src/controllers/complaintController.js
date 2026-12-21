
const mongoose = require('mongoose');
const Complaint = require('../models/Complaint');
const { getEscalationStatus } = require('../services/escalationStatus');

const isStaff = (user) =>
  ['OFFICER', 'ADMIN'].includes(user.role);

// Submit a complaint
const createComplaint = async (req, res) => {
  try {
    const { title, description, category, location } = req.body || {};

    if (!title || !description || !category || !location) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, category and location are required.',
      });
    }

    const complaint = await Complaint.create({
      user: req.user._id,
      title,
      description,
      category,
      location,
      timeline: [{
        type: 'SUBMITTED',
        description: 'Complaint submitted successfully.',
        performedBy: req.user._id,
      }],
    });

    return res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully.',
      complaint,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Create complaint error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Failed to submit complaint.',
    });
  }
};

// Get complaints
const getComplaints = async (req, res) => {
  try {
    const filter = isStaff(req.user)
      ? {}
      : { user: req.user._id };

    const complaints = await Complaint.find(filter)
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .lean();

    const results = complaints.map((complaint) => ({
      ...complaint,
      escalationStatus: getEscalationStatus(complaint),
    }));

    return res.status(200).json({
      success: true,
      count: results.length,
      complaints: results,
    });
  } catch (error) {
    console.error('Get complaints error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve complaints.',
    });
  }
};

// Get one complaint
const getComplaintById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint ID.',
      });
    }

    const filter = isStaff(req.user)
      ? { _id: id }
      : { _id: id, user: req.user._id };

    const complaint = await Complaint.findOne(filter)
      .populate('user', 'name email')
      .populate('timeline.performedBy', 'name role');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found.',
      });
    }

    return res.status(200).json({
      success: true,
      complaint,
      escalationStatus: getEscalationStatus(complaint),
    });
  } catch (error) {
    console.error('Get complaint error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve complaint.',
    });
  }
};

// Submit a follow-up
const addFollowUp = async (req, res) => {
  try {
    const { id } = req.params;
    const { description } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint ID.',
      });
    }

    if (
      typeof description !== 'string' ||
      description.trim().length < 5 ||
      description.trim().length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: 'Follow-up must contain 5 to 2000 characters.',
      });
    }

    const complaint = await Complaint.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found.',
      });
    }

    if (complaint.status === 'RESOLVED') {
      return res.status(400).json({
        success: false,
        message: 'Cannot follow up on a resolved complaint.',
      });
    }

    complaint.timeline.push({
      type: 'FOLLOW_UP',
      description: description.trim(),
      performedBy: req.user._id,
    });

    await complaint.save();

    return res.status(200).json({
      success: true,
      message: 'Follow-up added successfully.',
      complaint,
    });
  } catch (error) {
    console.error('Follow-up error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Failed to add follow-up.',
    });
  }
};

// Update complaint status (OFFICER / ADMIN)
const updateComplaintStatus = async (req, res) => {
  try {
    if (!isStaff(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Staff authorization required.',
      });
    }

    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint ID.',
      });
    }

    if (!['IN_PROGRESS', 'RESOLVED'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be IN_PROGRESS or RESOLVED.',
      });
    }

    const timelineEvent = {
      type: status === 'RESOLVED' ? 'RESOLVE' : 'STATUS_UPDATE',
      description: `Complaint status changed to ${status}.`,
      performedBy: req.user._id,
    };

    const update = {
      $set: { status },
      $push: { timeline: timelineEvent },
    };

    if (status === 'RESOLVED') {
      update.$set.resolvedAt = new Date();
    }

    const complaint = await Complaint.findOneAndUpdate(
      { _id: id, status: { $ne: 'RESOLVED' } },
      update,
      { new: true, runValidators: true }
    );

    if (!complaint) {
      const existingComplaint = await Complaint.findById(id).select('status');

      if (!existingComplaint) {
        return res.status(404).json({
          success: false,
          message: 'Complaint not found.',
        });
      }

      return res.status(400).json({
        success: false,
        message: 'Resolved complaints cannot be reopened.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Complaint status updated successfully.',
      complaint,
    });
  } catch (error) {
    console.error('Status update error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Failed to update complaint status.',
    });
  }
};

// Escalate complaint (OFFICER / ADMIN)
const escalateComplaint = async (req, res) => {
  try {
    if (!isStaff(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Staff authorization required.',
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint ID.',
      });
    }

    const complaint = await Complaint.findById(id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found.',
      });
    }

    if (complaint.status === 'RESOLVED') {
      return res.status(400).json({
        success: false,
        message: 'Resolved complaints cannot be escalated.',
      });
    }

    const levels = [
      'LEVEL_1',
      'LEVEL_2',
      'LEVEL_3',
      'TOP_LEVEL',
    ];

    const currentIndex = levels.indexOf(complaint.currentLevel);

    if (currentIndex === -1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid escalation level.',
      });
    }

    if (currentIndex === levels.length - 1) {
      return res.status(400).json({
        success: false,
        message: 'Complaint has already reached the highest authority.',
      });
    }

    const previousLevel = complaint.currentLevel;
    complaint.currentLevel = levels[currentIndex + 1];

    complaint.timeline.push({
      type: 'ESCALATE',
      description: `Complaint escalated from ${previousLevel} to ${complaint.currentLevel}.`,
      performedBy: req.user._id,
    });

    await complaint.save();

    return res.status(200).json({
      success: true,
      message: 'Complaint escalated successfully.',
      complaint,
    });
  } catch (error) {
    console.error('Escalation error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Failed to escalate complaint.',
    });
  }
};

module.exports = {
  createComplaint,
  getComplaints,
  getComplaintById,
  addFollowUp,
  updateComplaintStatus,
  escalateComplaint,
};
