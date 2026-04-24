const mongoose = require('mongoose');

const userSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['User', 'RestaurantOwner', 'DeliveryPerson'],
      default: 'User',
      required: true,
    },
    gender: {
      type: String,
      default: 'Rather not say',
    },
    address: {
      type: String,
      default: 'India',
    },
    area: {
      type: String,
      default: 'Mumbai',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
      },
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model('User', userSchema);

module.exports = User;
