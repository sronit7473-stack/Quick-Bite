import { validationResult } from "express-validator";
import Review from "../models/Review.js";
import Order from "../models/Order.js";
import Restaurant from "../models/Restaurant.js";

// @route   POST /api/reviews   (customer only)
export const createReview = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { orderId, rating, comment } = req.body;

    const order = await Order.findById(orderId);
    if (!order || order.customer.toString() !== req.user.id) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    if (order.status !== "delivered") {
      return res.status(400).json({ success: false, message: "You can only review delivered orders" });
    }
    if (order.isReviewed) {
      return res.status(400).json({ success: false, message: "You already reviewed this order" });
    }

    const review = await Review.create({
      order: order._id,
      customer: req.user.id,
      restaurant: order.restaurant,
      rating,
      comment,
    });

    order.isReviewed = true;
    await order.save();

    // recalculate the restaurant's average rating
    const [stats] = await Review.aggregate([
      { $match: { restaurant: order.restaurant } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    await Restaurant.findByIdAndUpdate(order.restaurant, {
      rating: Math.round(stats.avg * 10) / 10,
      numReviews: stats.count,
    });

    res.status(201).json({ success: true, review });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/reviews?restaurant=<id>   (public)
export const getReviews = async (req, res, next) => {
  try {
    if (!req.query.restaurant) {
      return res.status(400).json({ success: false, message: "restaurant query is required" });
    }

    const reviews = await Review.find({ restaurant: req.query.restaurant })
      .populate("customer", "name")
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({ success: true, count: reviews.length, reviews });
  } catch (error) {
    next(error);
  }
};
