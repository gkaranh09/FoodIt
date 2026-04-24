const Order = require('../models/Order');
const User = require('../models/User');

// @desc    Create new order & simulated payment
// @route   POST /api/orders
// @access  Private (User only)
const placeOrder = async (req, res) => {
  try {
    const { orderItems, restaurantId, totalPrice, deliveryAddress, deliveryLocation } = req.body;

    if (orderItems && orderItems.length === 0) {
      return res.status(400).json({ message: 'No order items' });
    }

    const restaurantUser = await User.findById(restaurantId);
    let restaurantLocationObj = undefined;
    if (restaurantUser && restaurantUser.location && restaurantUser.location.coordinates.length === 2) {
      restaurantLocationObj = restaurantUser.location;
    } else {
      // Dummy Location if restaurant doesn't have one
      restaurantLocationObj = { type: 'Point', coordinates: [72.8777, 19.0760] };
    }

    let delLocObj = undefined;
    if (deliveryLocation && deliveryLocation.lng && deliveryLocation.lat) {
      delLocObj = { type: 'Point', coordinates: [parseFloat(deliveryLocation.lng), parseFloat(deliveryLocation.lat)] };
    } else if (req.user.location && req.user.location.coordinates.length === 2) {
      delLocObj = req.user.location;
    }

    // Generate a 6 digit dummy OTP for delivery verification
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();

    const order = new Order({
      user: req.user._id,
      restaurant: restaurantId,
      items: orderItems,
      totalPrice,
      isPaid: true, // Dummy payment simulated as instant success
      status: 'Placed',
      otp: generatedOtp,
      deliveryAddress,
      deliveryLocation: delLocObj,
      restaurantLocation: restaurantLocationObj
    });

    const createdOrder = await order.save();

    res.status(201).json({
      message: 'Order Placed successfully. Payment (dummy) processed.',
      order: createdOrder,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error placing order', error: error.message });
  }
};

// @desc    Update order status to Preparing
// @route   PATCH /api/orders/:id/preparing
// @access  Private (Restaurant Owner only)
const startPreparing = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Verify this is the restaurant owner for this order
    if (order.restaurant.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this order' });
    }

    if (order.status !== 'Placed') {
      return res.status(400).json({ message: `Cannot change status from ${order.status} to Preparing` });
    }

    order.status = 'Preparing';
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ message: 'Error updating order', error: error.message });
  }
};

// @desc    Update order status to Ready for Pickup
// @route   PATCH /api/orders/:id/ready-for-pickup
// @access  Private (Restaurant Owner only)
const requestDeliveryPickup = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.restaurant.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this order' });
    }

    if (order.status !== 'Preparing') {
      return res.status(400).json({ message: `Cannot change status from ${order.status} to Ready for Pickup` });
    }

    order.status = 'Ready for Pickup';
    const updatedOrder = await order.save();
    res.json({ message: 'Delivery requested broadcasted', order: updatedOrder });
  } catch (error) {
    res.status(500).json({ message: 'Error requesting pickup', error: error.message });
  }
};

// @desc    Accept a delivery pickup request
// @route   PATCH /api/orders/:id/accept-delivery
// @access  Private (Delivery Person only)
const acceptDelivery = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    if (order.deliveryPerson) {
      return res.status(400).json({ message: 'Order already accepted by another partner' });
    }

    // Check if delivery person already has an active delivery
    const activeDelivery = await Order.findOne({ deliveryPerson: req.user._id, status: 'Out for Delivery' });
    if (activeDelivery) {
      return res.status(400).json({ message: 'You can only take one delivery at a time' });
    }

    if (order.status !== 'Ready for Pickup') {
      return res.status(400).json({ message: 'Order is not ready for pickup' });
    }

    order.deliveryPerson = req.user._id;
    order.status = 'Out for Delivery';
    const updatedOrder = await order.save();

    res.json({ message: 'Delivery accepted', order: updatedOrder });
  } catch (error) {
    res.status(500).json({ message: 'Error accepting delivery', error: error.message });
  }
};

// @desc    Verify OTP and complete delivery
// @route   PATCH /api/orders/:id/verify-delivery
// @access  Private (Delivery Person only)
const verifyDeliverAndComplete = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    const { otp } = req.body;

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Verify this is the assigned delivery person
    if (order.deliveryPerson.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized as delivery person for this order' });
    }

    if (order.status !== 'Out for Delivery') {
      return res.status(400).json({ message: 'Order is not out for delivery' });
    }

    // Check OTP
    if (order.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    order.status = 'Completed';
    const updatedOrder = await order.save();

    res.json({ message: 'Delivery completed successfully', order: updatedOrder });
  } catch (error) {
    res.status(500).json({ message: 'Error verifying delivery', error: error.message });
  }
};

// @desc    Get user's orders
// @route   GET /api/orders/myorders
// @access  Private (User only)
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).populate('restaurant', 'name').sort('-createdAt');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get restaurant's orders
// @route   GET /api/orders/restaurant
// @access  Private (Restaurant Owner only)
const getRestaurantOrders = async (req, res) => {
  try {
    const orders = await Order.find({ restaurant: req.user._id })
      .populate('user', 'name')
      .sort('-createdAt');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get pending delivery requests
// @route   GET /api/orders/deliveries/pending
// @access  Private (Delivery Person only)
const getPendingDeliveries = async (req, res) => {
  try {
    const { lng, lat } = req.query;

    let query = { status: 'Ready for Pickup' };
    
    if (lng && lat) {
      query.restaurantLocation = {
        $near: {
          $geometry: {
             type: "Point",
             coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: 5000 // 5km
        }
      };
    }

    const orders = await Order.find(query)
      .populate('restaurant', 'name')
      .populate('user', 'name')
      .sort('-createdAt');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get active/completed deliveries for the delivery person
// @route   GET /api/orders/deliveries/mine
// @access  Private (Delivery Person only)
const getMyDeliveries = async (req, res) => {
  try {
    const orders = await Order.find({ deliveryPerson: req.user._id })
      .populate('restaurant', 'name')
      .populate('user', 'name')
      .sort('-createdAt');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel an order
// @route   PATCH /api/orders/:id/cancel
// @access  Private (User or Restaurant Owner)
const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const isUser = order.user.toString() === req.user._id.toString();
    const isRestaurant = order.restaurant.toString() === req.user._id.toString();

    if (!isUser && !isRestaurant) {
      return res.status(403).json({ message: 'Not authorized to cancel this order' });
    }

    if (['Out for Delivery', 'Completed', 'Cancelled'].includes(order.status)) {
      return res.status(400).json({ message: `Cannot cancel order with status ${order.status}` });
    }

    order.status = 'Cancelled';
    const updatedOrder = await order.save();

    res.json({ message: 'Order cancelled successfully', order: updatedOrder });
  } catch (error) {
    res.status(500).json({ message: 'Error cancelling order', error: error.message });
  }
};

module.exports = {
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
};
