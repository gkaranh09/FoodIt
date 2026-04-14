const express = require('express');
const router = express.Router();
const { getFoodItems, createFoodItem, getMyFoodItems, deleteFoodItem } = require('../controllers/foodItemController');
const { protect, restrictTo } = require('../middleware/authMiddleware');

router.route('/')
  .get(getFoodItems)
  .post(protect, restrictTo('RestaurantOwner'), createFoodItem);

router.get('/myfood', protect, restrictTo('RestaurantOwner'), getMyFoodItems);

router.delete('/:id', protect, restrictTo('RestaurantOwner'), deleteFoodItem);

module.exports = router;
