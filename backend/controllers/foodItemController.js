const FoodItem = require('../models/FoodItem');

// @desc    Get all food items
// @route   GET /api/food
// @access  Public
const getFoodItems = async (req, res) => {
  try {
    const filter = {};
    if (req.query.restaurant) {
      filter.restaurant = req.query.restaurant;
    }
    let foodItems = await FoodItem.find(filter).populate('restaurant', 'name email area');
    
    if (req.query.area) {
      foodItems = foodItems.filter(item => item.restaurant && item.restaurant.area === req.query.area);
    }
    
    res.json(foodItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a food item
// @route   POST /api/food
// @access  Private (Restaurant Owner)
const createFoodItem = async (req, res) => {
  try {
    const { name, description, price, isAvailable } = req.body;

    const foodItem = new FoodItem({
      restaurant: req.user._id,
      name,
      description,
      price,
      isAvailable: isAvailable !== undefined ? isAvailable : true,
    });

    const createdFoodItem = await foodItem.save();
    res.status(201).json(createdFoodItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged in restaurant's food items
// @route   GET /api/food/myfood
// @access  Private (Restaurant Owner)
const getMyFoodItems = async (req, res) => {
  try {
    const foodItems = await FoodItem.find({ restaurant: req.user._id });
    res.json(foodItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a food item
// @route   DELETE /api/food/:id
// @access  Private (Restaurant Owner)
const deleteFoodItem = async (req, res) => {
  try {
    const foodItem = await FoodItem.findById(req.params.id);

    if (!foodItem) {
      return res.status(404).json({ message: 'Food item not found' });
    }

    if (foodItem.restaurant.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this food item' });
    }

    await FoodItem.findByIdAndDelete(req.params.id);
    res.json({ message: 'Food item removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getFoodItems, createFoodItem, getMyFoodItems, deleteFoodItem };
