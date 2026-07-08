const express = require('express');
const router = express.Router();

const {
  requestRide,
  acceptRide,
  updateRideStatus,
  getCurrentRide,
  getPendingRides,
  cancelRide,
  verifyOtp,
  resendOtp
} = require('../controllers/rideController');

const { protect } = require('../middleware/auth');

router.post('/request', protect, requestRide);
router.post('/accept', protect, acceptRide);
router.post('/verify-otp', protect, verifyOtp);
router.post('/resend-otp', protect, resendOtp);

router.get('/pending', protect, getPendingRides);
router.get('/current', protect, getCurrentRide);

router.put('/:id/status', protect, updateRideStatus);
router.delete('/:id', protect, cancelRide);

module.exports = router;
