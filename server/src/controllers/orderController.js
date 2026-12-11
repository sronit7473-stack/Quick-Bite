import { validationResult } from "express-validator";
import Order from "../models/Order.js";
import Food from "../models/Food.js";
import Restaurant from "../models/Restaurant.js";
import Coupon from "../models/Coupon.js";
import { checkCoupon } from "../utils/couponHelper.js";
import { notify, emitOrderUpdate } from "../services/notificationService.js";
import { getIO } from "../sockets/index.js";

// @route   POST /api/orders   (customer only)
export const createOrder = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { restaurantId, items, deliveryAddress, paymentMethod, couponCode } = req.body;

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant || !restaurant.isApproved) {
      return res.status(404).json({ success: false, message: "Restaurant not available" });
    }
    if (!restaurant.isOpen) {
      return res.status(400).json({ success: false, message: "This restaurant is currently closed" });
    }

    // Recalculate prices on the server. Never trust totals sent from the client.
    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const food = await Food.findById(item.foodId);
      if (!food || !food.isAvailable) {
        return res.status(400).json({
          success: false,
          message: "One of the items in your cart is no longer available",
        });
      }
      if (food.restaurant.toString() !== restaurantId) {
        return res.status(400).json({
          success: false,
          message: "All items must belong to the same restaurant",
        });
      }

      subtotal += food.price * item.qty;
      orderItems.push({ food: food._id, name: food.name, price: food.price, qty: item.qty });
    }

    // Optional coupon, validated again on the server
    let discount = 0;
    let appliedCode = "";
    if (couponCode) {
      const result = await checkCoupon(couponCode, subtotal);
      if (result.error) {
        return res.status(400).json({ success: false, message: result.error });
      }
      discount = result.discount;
      appliedCode = result.coupon.code;
    }

    const order = await Order.create({
      customer: req.user.id,
      restaurant: restaurantId,
      items: orderItems,
      deliveryAddress,
      paymentMethod,
      paymentStatus: paymentMethod === "online" ? "paid" : "pending", // online is simulated
      subtotal,
      discount,
      couponCode: appliedCode,
      totalPrice: subtotal - discount,
    });

    if (appliedCode) {
      await Coupon.updateOne({ code: appliedCode }, { $inc: { usedCount: 1 } });
    }

    await notify(restaurant.owner, {
      title: "New order received",
      message: `${orderItems.length} item(s), Rs. ${order.totalPrice}`,
      link: "/restaurant/orders",
    });

    res.status(201).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/orders/my   (customer only)
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ customer: req.user.id })
      .populate("restaurant", "name image")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/orders/restaurant?status=   (restaurant only)
export const getRestaurantOrders = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "No restaurant found for this account" });
    }

    const filter = { restaurant: restaurant._id };
    if (req.query.status) filter.status = req.query.status;

    const orders = await Order.find(filter)
      .populate("customer", "name phone")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/orders/restaurant/stats   (restaurant only)
export const getRestaurantStats = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "No restaurant found for this account" });
    }

    const delivered = await Order.find({ restaurant: restaurant._id, status: "delivered" }).select(
      "totalPrice deliveredAt"
    );
    const pendingCount = await Order.countDocuments({ restaurant: restaurant._id, status: "placed" });

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const totalRevenue = delivered.reduce((sum, o) => sum + o.totalPrice, 0);
    const todayRevenue = delivered
      .filter((o) => o.deliveredAt >= startOfToday)
      .reduce((sum, o) => sum + o.totalPrice, 0);

    res.status(200).json({
      success: true,
      totalRevenue,
      todayRevenue,
      deliveredCount: delivered.length,
      pendingCount,
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/orders/:id   (customer, restaurant, assigned rider or admin)
export const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("restaurant", "name image address location")
      .populate("customer", "name phone")
      .populate("rider", "name phone");

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const isOwningCustomer = order.customer._id.toString() === req.user.id;
    const isAssignedRider = order.rider?._id.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";

    let isOwningRestaurant = false;
    if (req.user.role === "restaurant") {
      const restaurant = await Restaurant.findOne({ owner: req.user.id });
      isOwningRestaurant =
        !!restaurant && restaurant._id.toString() === order.restaurant._id.toString();
    }

    if (!isOwningCustomer && !isAssignedRider && !isAdmin && !isOwningRestaurant) {
      return res.status(403).json({ success: false, message: "Not authorized to view this order" });
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

const statusMessages = {
  accepted: ["Order accepted", "The restaurant accepted your order."],
  rejected: ["Order rejected", "Sorry, the restaurant couldn't take your order."],
  preparing: ["Preparing your food", "The kitchen has started cooking."],
  ready: ["Order is ready", "Your food is ready and waiting for a rider."],
};

// @route   PUT /api/orders/:id/status   (owning restaurant only)
export const updateOrderStatus = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant || restaurant._id.toString() !== order.restaurant.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to update this order" });
    }

    const allowedTransitions = {
      placed: ["accepted", "rejected"],
      accepted: ["preparing"],
      preparing: ["ready"],
    };

    const allowedNext = allowedTransitions[order.status] || [];
    if (!allowedNext.includes(req.body.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot move order from "${order.status}" to "${req.body.status}"`,
      });
    }

    order.status = req.body.status;
    await order.save();

    // real-time: tell the tracking page, notify the customer, alert riders when ready
    emitOrderUpdate(order);
    const [title, message] = statusMessages[order.status];
    await notify(order.customer, {
      title,
      message,
      link: order.status === "rejected" ? "/orders" : `/orders/${order._id}/track`,
    });
    if (order.status === "ready") {
      getIO()?.to("riders").emit("order:available", { orderId: order._id.toString() });
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};
