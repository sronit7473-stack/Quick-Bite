import { validationResult } from "express-validator";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import Food from "../models/Food.js";
import Order from "../models/Order.js";
import Coupon from "../models/Coupon.js";
import { notify } from "../services/notificationService.js";

// @route   GET /api/admin/stats
export const getStats = async (req, res, next) => {
  try {
    const [customers, restaurants, riders, orders, pendingRestaurants] = await Promise.all([
      User.countDocuments({ role: "customer" }),
      User.countDocuments({ role: "restaurant" }),
      User.countDocuments({ role: "rider" }),
      Order.countDocuments(),
      Restaurant.countDocuments({ isApproved: false }),
    ]);

    const [revenueRow] = await Order.aggregate([
      { $match: { status: "delivered" } },
      { $group: { _id: null, total: { $sum: "$totalPrice" }, count: { $sum: 1 } } },
    ]);

    // last 7 days (UTC), with missing days filled in as zero
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - 6);
    since.setUTCHours(0, 0, 0, 0);

    const dailyRows = await Order.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          orders: { $sum: 1 },
          revenue: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, "$totalPrice", 0] } },
        },
      },
    ]);

    const daily = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(since);
      d.setUTCDate(since.getUTCDate() + i);
      const key = d.toISOString().slice(0, 10);
      const row = dailyRows.find((r) => r._id === key);
      daily.push({ date: key, orders: row?.orders || 0, revenue: row?.revenue || 0 });
    }

    const byStatus = await Order.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.status(200).json({
      success: true,
      counts: { customers, restaurants, riders, orders, pendingRestaurants },
      revenue: revenueRow?.total || 0,
      deliveredCount: revenueRow?.count || 0,
      daily,
      byStatus: byStatus.map((s) => ({ status: s._id, count: s.count })),
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/users?role=&search=
export const getUsers = async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
    res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/admin/users/:id/status   body: { isActive }
export const setUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    if (user.role === "admin") {
      return res.status(400).json({ success: false, message: "Admin accounts can't be deactivated" });
    }

    user.isActive = !!req.body.isActive;
    await user.save({ validateModifiedOnly: true });

    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/restaurants
export const getRestaurants = async (req, res, next) => {
  try {
    const restaurants = await Restaurant.find()
      .populate("owner", "name email phone")
      .sort({ isApproved: 1, createdAt: -1 }); // pending ones first

    res.status(200).json({ success: true, count: restaurants.length, restaurants });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/admin/restaurants/:id/approval   body: { isApproved }
export const setRestaurantApproval = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    restaurant.isApproved = !!req.body.isApproved;
    await restaurant.save();

    await notify(restaurant.owner, {
      title: restaurant.isApproved ? "Restaurant approved" : "Restaurant suspended",
      message: restaurant.isApproved
        ? "Your restaurant is now visible to customers."
        : "Your restaurant has been hidden from customers by the admin.",
      link: "/restaurant/profile",
    });

    res.status(200).json({ success: true, restaurant });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/foods
export const getFoods = async (req, res, next) => {
  try {
    const foods = await Food.find().populate("restaurant", "name").sort({ createdAt: -1 }).limit(300);
    res.status(200).json({ success: true, count: foods.length, foods });
  } catch (error) {
    next(error);
  }
};

// @route   DELETE /api/admin/foods/:id
export const deleteFood = async (req, res, next) => {
  try {
    const food = await Food.findById(req.params.id);
    if (!food) {
      return res.status(404).json({ success: false, message: "Food not found" });
    }
    await food.deleteOne();
    res.status(200).json({ success: true, message: "Food deleted" });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/orders?status=
export const getOrders = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const orders = await Order.find(filter)
      .populate("customer", "name")
      .populate("restaurant", "name")
      .populate("rider", "name")
      .sort({ createdAt: -1 })
      .limit(200);

    res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/coupons
export const getCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: coupons.length, coupons });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/admin/coupons
export const createCoupon = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { code, discountType, value, minOrder, maxDiscount, expiresAt, usageLimit } = req.body;

    const coupon = await Coupon.create({
      code,
      discountType,
      value: Number(value),
      minOrder: Number(minOrder) || 0,
      maxDiscount: Number(maxDiscount) || 0,
      usageLimit: Number(usageLimit) || 0,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    });

    res.status(201).json({ success: true, coupon });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/admin/coupons/:id   body: { isActive }
export const updateCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(
      req.params.id,
      { isActive: !!req.body.isActive },
      { new: true }
    );
    if (!coupon) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }
    res.status(200).json({ success: true, coupon });
  } catch (error) {
    next(error);
  }
};

// @route   DELETE /api/admin/coupons/:id
export const deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }
    res.status(200).json({ success: true, message: "Coupon deleted" });
  } catch (error) {
    next(error);
  }
};
