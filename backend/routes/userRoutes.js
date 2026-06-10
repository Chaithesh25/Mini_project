const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getUserProfile, withdrawWallet } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile', protect, getUserProfile);
router.post('/withdraw', protect, withdrawWallet);

module.exports = router;
