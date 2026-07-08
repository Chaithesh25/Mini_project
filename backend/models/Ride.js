const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema({
  riderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  driverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  pickupLocation: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: String,
  },
  dropLocation: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: String,
  },
  status: {
    type: String,
    enum: ['requested', 'accepted', 'ongoing', 'completed'],
    default: 'requested',
  },
  fare: {
    type: Number,
  },
  // ADD for OTP
  otp: {
  type: String,
  },
  otpExpiry: {
  type: Date,
  },
  otpVerified: {
  type: Boolean,
  default: false,
  }
  // OTP E
}, { timestamps: true });

module.exports = mongoose.model('Ride', rideSchema);
