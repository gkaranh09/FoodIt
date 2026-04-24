const express = require('express');
const router = express.Router();
const {
  placeOrder,
  startPreparing,
  requestDeliveryPickup,
  acceptDelivery,
  verifyDeliverAndComplete,
  getMyOrders,
  getRestaurantOrders,
  getPendingDeliveries,
  getMyDeliveries,
  cancelOrder,
} = require('../controllers/orderController');
const { protect, restrictTo } = require('../middleware/authMiddleware');

// Route for User to place order and get their orders
router.post('/', protect, restrictTo('User'), placeOrder);
router.get('/myorders', protect, restrictTo('User'), getMyOrders);

// Routes for Restaurant Owner
router.get('/restaurant', protect, restrictTo('RestaurantOwner'), getRestaurantOrders);
router.patch('/:id/preparing', protect, restrictTo('RestaurantOwner'), startPreparing);
router.patch('/:id/ready-for-pickup', protect, restrictTo('RestaurantOwner'), requestDeliveryPickup);

// Routes for Delivery Person
router.get('/deliveries/pending', protect, restrictTo('DeliveryPerson'), getPendingDeliveries);
router.get('/deliveries/mine', protect, restrictTo('DeliveryPerson'), getMyDeliveries);
router.patch('/:id/accept-delivery', protect, restrictTo('DeliveryPerson'), acceptDelivery);
router.patch('/:id/verify-delivery', protect, restrictTo('DeliveryPerson'), verifyDeliverAndComplete);

// Route for cancelling an order (User or RestaurantOwner)
router.patch('/:id/cancel', protect, restrictTo('User', 'RestaurantOwner'), cancelOrder);

module.exports = router;
