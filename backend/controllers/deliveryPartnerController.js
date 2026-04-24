const DeliveryPartner = require('../models/DeliveryPartner');

// @desc    Update delivery partner location
// @route   PUT /api/delivery-partners/location
// @access  Private (DeliveryPerson)
const updateLocation = async (req, res) => {
  try {
    const { longitude, latitude } = req.body;

    if (longitude === undefined || latitude === undefined) {
      return res.status(400).json({ message: 'Longitude and latitude are required' });
    }

    let partner = await DeliveryPartner.findOne({ user: req.user._id });

    if (partner) {
      partner.location = {
        type: 'Point',
        coordinates: [longitude, latitude],
      };
      await partner.save();
    } else {
      partner = await DeliveryPartner.create({
        user: req.user._id,
        location: {
          type: 'Point',
          coordinates: [longitude, latitude],
        },
      });
    }

    res.json(partner);
  } catch (error) {
    res.status(500).json({ message: 'Error updating location', error: error.message });
  }
};

// @desc    Find nearby delivery partners
// @route   GET /api/delivery-partners/nearby
// @access  Private
const getNearbyPartners = async (req, res) => {
  try {
    const { longitude, latitude } = req.query;

    if (!longitude || !latitude) {
      return res.status(400).json({ message: 'Longitude and latitude are required' });
    }

    const partners = await DeliveryPartner.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)],
          },
          $maxDistance: 5000,
        },
      },
    }).populate('user', 'name email');

    res.json(partners);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching nearby partners', error: error.message });
  }
};

module.exports = {
  updateLocation,
  getNearbyPartners,
};
