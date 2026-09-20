import Food from "../models/Food.js";
import Restaurant from "../models/Restaurant.js";
import { validationResult } from "express-validator";

// Helper: confirm the logged-in user owns this restaurant
const getOwnedRestaurant = async (userId) => {
  return Restaurant.findOne({ owner: userId });
};

// @route   POST /api/foods   (restaurant role only)
export const createFood = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const restaurant = await getOwnedRestaurant(req.user.id);
    if (!restaurant) {
      return res.status(400).json({ success: false, message: "Register a restaurant first" });
    }

    const { name, description, price, category, isVeg } = req.body;

    const food = await Food.create({
      restaurant: restaurant._id,
      name,
      description,
      price,
      category,
      isVeg,
      image: req.file?.path || "",
    });

    res.status(201).json({ success: true, food });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/foods?restaurant=<id>&category=&search=   (public)
export const getFoods = async (req, res, next) => {
  try {
    const { restaurant, category, search } = req.query;
    const filter = { isAvailable: true };

    if (restaurant) filter.restaurant = restaurant;
    if (category) filter.category = category;
    if (search) filter.name = { $regex: search, $options: "i" };

    const foods = await Food.find(filter).populate("restaurant", "name image");
    res.status(200).json({ success: true, count: foods.length, foods });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/foods/:id   (public)
export const getFoodById = async (req, res, next) => {
  try {
    const food = await Food.findById(req.params.id).populate("restaurant", "name image address");
    if (!food) {
      return res.status(404).json({ success: false, message: "Food not found" });
    }
    res.status(200).json({ success: true, food });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/foods/:id   (owning restaurant only)
export const updateFood = async (req, res, next) => {
  try {
    const food = await Food.findById(req.params.id);
    if (!food) {
      return res.status(404).json({ success: false, message: "Food not found" });
    }

    const restaurant = await getOwnedRestaurant(req.user.id);
    if (!restaurant || food.restaurant.toString() !== restaurant._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to edit this food" });
    }

    const { name, description, price, category, isVeg, isAvailable } = req.body;

    if (name) food.name = name;
    if (description !== undefined) food.description = description;
    if (price !== undefined) food.price = price;
    if (category) food.category = category;
    if (typeof isVeg === "boolean") food.isVeg = isVeg;
    if (typeof isAvailable === "boolean") food.isAvailable = isAvailable;
    if (req.file?.path) food.image = req.file.path;

    await food.save();
    res.status(200).json({ success: true, food });
  } catch (error) {
    next(error);
  }
};

// @route   DELETE /api/foods/:id   (owning restaurant only)
export const deleteFood = async (req, res, next) => {
  try {
    const food = await Food.findById(req.params.id);
    if (!food) {
      return res.status(404).json({ success: false, message: "Food not found" });
    }

    const restaurant = await getOwnedRestaurant(req.user.id);
    if (!restaurant || food.restaurant.toString() !== restaurant._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to delete this food" });
    }

    await food.deleteOne();
    res.status(200).json({ success: true, message: "Food deleted" });
  } catch (error) {
    next(error);
  }
};