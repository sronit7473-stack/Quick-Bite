import { validationResult } from "express-validator";
import Restaurant from "../models/Restaurant.js";

// FormData sends booleans as the strings "true"/"false" — convert safely
const toBool = (v) => {
  if (v === true || v === "true") return true;
  if (v === false || v === "false") return false;
  return undefined;
};

// @route   POST /api/restaurants   (restaurant role only)
export const createRestaurant = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, description, address, lat, lng, cuisine } = req.body;

    // one owner = one restaurant, keep it simple
    const existing = await Restaurant.findOne({ owner: req.user.id });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "You already have a registered restaurant",
      });
    }

    const restaurant = await Restaurant.create({
      owner: req.user.id,
      name,
      description,
      address,
      location: { lat, lng },
      cuisine: cuisine ? cuisine.split(",").map((c) => c.trim()).filter(Boolean) : [],
      image: req.file?.path || "",
    });

    res.status(201).json({ success: true, restaurant });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/restaurants   (public — customers browse)
export const getRestaurants = async (req, res, next) => {
  try {
    const { search, cuisine } = req.query;
    const filter = { isApproved: true, isOpen: true };

    if (search) filter.name = { $regex: search, $options: "i" };
    if (cuisine) filter.cuisine = cuisine;

    const restaurants = await Restaurant.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: restaurants.length, restaurants });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/restaurants/my/profile   (restaurant role only)
export const getMyRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "No restaurant found for this account" });
    }
    res.status(200).json({ success: true, restaurant });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/restaurants/:id   (public)
export const getRestaurantById = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }
    res.status(200).json({ success: true, restaurant });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/restaurants/:id   (owner only)
export const updateRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    if (restaurant.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Not authorized to edit this restaurant" });
    }

    const { name, description, address, lat, lng, cuisine, isOpen } = req.body;

    if (name) restaurant.name = name;
    if (description !== undefined) restaurant.description = description;
    if (address) restaurant.address = address;
    if (lat && lng) restaurant.location = { lat, lng };
    if (cuisine !== undefined) {
      restaurant.cuisine = cuisine.split(",").map((c) => c.trim()).filter(Boolean);
    }
    const open = toBool(isOpen);
    if (open !== undefined) restaurant.isOpen = open;
    if (req.file?.path) restaurant.image = req.file.path;

    await restaurant.save();
    res.status(200).json({ success: true, restaurant });
  } catch (error) {
    next(error);
  }
};
