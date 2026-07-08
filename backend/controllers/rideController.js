const Ride = require('../models/Ride');
const User = require('../models/User');
const { getIo, getUserSocket } = require('../socket/socket');
// OTP
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// OTP E
// Helper to calculate distance in km using Haversine formula
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
  return R * c;
};

// Helper to calculate fare ($5 base + $2/km)
const calculateFare = (distanceInKm) => {
  const baseFare = 50; // Use rupees or a higher base since coordinates might be close
  const perKmRate = 15;
  return Math.round(baseFare + (distanceInKm * perKmRate));
};

// @desc    Request a ride
// @route   POST /api/rides/request
// @access  Private (Rider only)
const requestRide = async (req, res) => {
  try {
    const { pickupLocation, dropLocation } = req.body;

    const distance = calculateDistance(
      pickupLocation.lat, pickupLocation.lng,
      dropLocation.lat, dropLocation.lng
    );
    const fare = calculateFare(distance);

    const ride = await Ride.create({
      riderId: req.user._id,
      pickupLocation,
      dropLocation,
      fare,
      status: 'requested',
    });

    // In a real app, find nearby drivers based on coordinates.
    // Here we'll just broadcast to all available drivers.
    const io = getIo();
    io.emit('new_ride_request', ride);

    res.status(201).json(ride);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Accept a ride
// @route   POST /api/rides/accept
// @access  Private (Driver only)
const acceptRide = async (req, res) => {
  try {
    const { rideId } = req.body;

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.status !== 'requested') {
      return res.status(400).json({ message: 'Ride already accepted or completed' });
    }

    // OTP 
   ride.driverId = req.user._id;
   ride.status = 'accepted';

   const otp = Math.floor(1000 + Math.random() * 9000).toString();

   ride.otp = otp;
   ride.otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
   ride.otpVerified = false;
  //  OTP E

await ride.save();

const rider = await User.findById(ride.riderId);

const info = await transporter.sendMail({
  from: process.env.EMAIL_USER,
  to: rider.email,
  subject: 'Your Ride OTP',
  text: `Your OTP is ${otp}. It expires in 5 minutes.`,
});

// Notify the specific rider
const io = getIo();
    const riderSocketId = getUserSocket(ride.riderId.toString());
    
    if (riderSocketId) {
      io.to(riderSocketId).emit('ride_accepted', ride);
    }

    // Also notify other drivers to remove this request
    io.emit('ride_updated', ride);

    res.json(ride);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update ride status (ongoing, completed)
// @route   PUT /api/rides/:id/status
// @access  Private (Driver)
const updateRideStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    ride.status = status;
    await ride.save();

    // If ride is completed, add fare to driver's wallet
    if (status === 'completed' && ride.fare) {
      await User.findByIdAndUpdate(ride.driverId, {
        $inc: { walletBalance: ride.fare }
      });
    }

    const io = getIo();
    const riderSocketId = getUserSocket(ride.riderId.toString());
    if (riderSocketId) {
      io.to(riderSocketId).emit('ride_status_updated', ride);
    }

    res.json(ride);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current active ride
// @route   GET /api/rides/current
// @access  Private
const getCurrentRide = async (req, res) => {
  try {
    // Find active ride for user (either rider or driver)
    const query = req.user.role === 'rider' 
      ? { riderId: req.user._id } 
      : { driverId: req.user._id };

    const ride = await Ride.findOne({
      ...query,
      status: { $in: ['requested', 'accepted', 'ongoing'] }
    });

    res.json(ride || null);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all pending ride requests
// @route   GET /api/rides/pending
// @access  Private (Driver)
const getPendingRides = async (req, res) => {
  try {
    const rides = await Ride.find({ status: 'requested' }).populate('riderId', 'name');
    res.json(rides);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel a ride
// @route   DELETE /api/rides/:id
// @access  Private (Rider)
const cancelRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.riderId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    if (ride.status !== 'requested') {
      return res.status(400).json({ message: 'Can only cancel requested rides' });
    }

    await Ride.findByIdAndDelete(req.params.id);

    const io = getIo();
    io.emit('ride_cancelled', req.params.id);

    res.json({ message: 'Ride cancelled' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// OTP
const verifyOtp = async (req, res) => {
  try {
    const { rideId, otp } = req.body;

    const ride = await Ride.findById(rideId);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.status !== 'accepted') {
      return res.status(400).json({ message: 'Ride is not ready to start' });
    }

    if (new Date() > ride.otpExpiry) {
      return res.status(400).json({ message: 'OTP expired' });
    }

    if (otp.toString() !== ride.otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    ride.otpVerified = true;
    ride.otp = undefined;
    ride.otpExpiry = undefined;
    ride.status = 'ongoing';

    await ride.save();

    res.json({
      message: 'OTP verified. Ride started!',
      ride,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// OTP E

const resendOtp = async (req, res) => {
  try {
    const { rideId } = req.body;

    const ride = await Ride.findById(rideId);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.status !== 'accepted') {
      return res.status(400).json({
        message: 'OTP can only be resent for an accepted ride'
      });
    }

    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    ride.otp = otp;
    ride.otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
    ride.otpVerified = false;

    await ride.save();

    const rider = await User.findById(ride.riderId);

   const info = await transporter.sendMail({
  from: process.env.EMAIL_USER,
  to: rider.email,
  subject: 'Your New Ride OTP',
  text: `Your new OTP is ${otp}. It expires in 5 minutes.`,
});

console.log("Resend OTP sent to:", rider.email);
console.log("Message ID:", info.messageId);

    res.json({ message: 'New OTP sent to rider email' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  requestRide,
  acceptRide,
  updateRideStatus,
  getCurrentRide,
  getPendingRides,
  cancelRide,
  verifyOtp,
  resendOtp
};
// OTP E
