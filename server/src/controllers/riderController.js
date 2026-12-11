import { validationResult } from "express-validator";
import Order from "../models/Order.js";
import Restaurant from "../models/Restaurant.js";
import { notify, emitOrderUpdate } from "../services/notificationService.js";

const RIDER_FEE = 50; // flat earning per delivery (Rs.)

// @route   GET /api/rider/orders/available
export const getAvailableOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ status: "ready", rider: null })
      .populate("restaurant", "name address location")
      .select("-customer") // hide customer details until the rider accepts
      .sort({ createdAt: 1 });

    res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/rider/orders/active
export const getActiveOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({
      rider: req.user.id,
      status: { $in: ["ready", "pickedUp"] },
    })
      .populate("restaurant", "name address location")
      .populate("customer", "name phone")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/rider/orders/history
export const getHistory = async (req, res, next) => {
  try {
    const orders = await Order.find({ rider: req.user.id, status: "delivered" })
      .populate("restaurant", "name address")
      .populate("customer", "name")
      .sort({ deliveredAt: -1 });

    res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/rider/orders/:id/accept
export const acceptOrder = async (req, res, next) => {
  try {
    const activeCount = await Order.countDocuments({
      rider: req.user.id,
      status: { $in: ["ready", "pickedUp"] },
    });
    if (activeCount > 0) {
      return res.status(400).json({
        success: false,
        message: "Finish your current delivery before accepting a new one",
      });
    }

    // atomic claim: only succeeds if the order is still ready AND unclaimed
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, status: "ready", rider: null },
      { rider: req.user.id },
      { new: true }
    );

    if (!order) {
      return res.status(400).json({ success: false, message: "This order is no longer available" });
    }

    emitOrderUpdate(order);
    await notify(order.customer, {
      title: "Rider assigned",
      message: "A rider is heading to the restaurant to pick up your order.",
      link: `/orders/${order._id}/track`,
    });
    const restaurant = await Restaurant.findById(order.restaurant).select("owner");
    if (restaurant) {
      await notify(restaurant.owner, {
        title: "Rider on the way",
        message: "A rider accepted the order and is coming to pick it up.",
        link: "/restaurant/orders",
      });
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/rider/orders/:id/status   body: { status: "pickedUp" | "delivered" }
export const updateDeliveryStatus = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const order = await Order.findOne({ _id: req.params.id, rider: req.user.id });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found for this rider" });
    }

    const allowedTransitions = {
      ready: ["pickedUp"],
      pickedUp: ["delivered"],
    };

    const allowedNext = allowedTransitions[order.status] || [];
    if (!allowedNext.includes(req.body.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot move order from "${order.status}" to "${req.body.status}"`,
      });
    }

    order.status = req.body.status;

    if (req.body.status === "delivered") {
      order.paymentStatus = "paid"; // COD cash collected, or online already paid
      order.deliveredAt = new Date();
      order.riderEarning = RIDER_FEE;
    }

    await order.save();
    emitOrderUpdate(order);

    if (order.status === "pickedUp") {
      await notify(order.customer, {
        title: "Your order is on the way",
        message: "The rider picked up your food. Track it live on the map.",
        link: `/orders/${order._id}/track`,
      });
    } else {
      await notify(order.customer, {
        title: "Order delivered",
        message: "Enjoy your meal! Tell us how it was.",
        link: "/orders",
      });
      const restaurant = await Restaurant.findById(order.restaurant).select("owner");
      if (restaurant) {
        await notify(restaurant.owner, {
          title: "Order delivered",
          message: `Order of Rs. ${order.totalPrice} was delivered.`,
          link: "/restaurant/orders",
        });
      }
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/rider/earnings
const TZ = process.env.APP_TIMEZONE || "Asia/Kathmandu";
const dayKey = (d) => d.toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD

export const getEarnings = async (req, res, next) => {
  try {
    const delivered = await Order.find({ rider: req.user.id, status: "delivered" }).select(
      "riderEarning deliveredAt"
    );

    const total = delivered.reduce((sum, o) => sum + o.riderEarning, 0);

    const daily = [];
    for (let i = 6; i >= 0; i--) {
      const key = dayKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
      const rows = delivered.filter((o) => o.deliveredAt && dayKey(o.deliveredAt) === key);
      daily.push({ date: key, count: rows.length, earned: rows.reduce((s, o) => s + o.riderEarning, 0) });
    }

    res.status(200).json({
      success: true,
      total,
      today: daily[daily.length - 1].earned,
      count: delivered.length,
      daily,
    });
  } catch (error) {
    next(error);
  }
};