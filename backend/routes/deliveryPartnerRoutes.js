const express = require('express');
const router = express.Router();
const { updateLocation, getNearbyPartners } = require('../controllers/deliveryPartnerController');
const { protect, restrictTo } = require('../middleware/authMiddleware');

router.put('/location', protect, restrictTo('DeliveryPerson'), updateLocation);
router.get('/nearby', protect, getNearbyPartners);

module.exports = router;
