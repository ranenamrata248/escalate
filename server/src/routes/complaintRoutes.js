const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');

const {
  createComplaint,
  getComplaints,
  getComplaintById,
  addFollowUp,
  updateComplaintStatus,
  escalateComplaint,
} = require('../controllers/complaintController');

// All complaint routes require authentication
router.use(authMiddleware);

// Citizen routes
router.post('/', createComplaint);
router.get('/', getComplaints);
router.get('/:id', getComplaintById);
router.post('/:id/follow-ups', addFollowUp);

// Officer / Admin routes
router.patch('/:id/status', updateComplaintStatus);
router.patch('/:id/escalate', escalateComplaint);

module.exports = router;