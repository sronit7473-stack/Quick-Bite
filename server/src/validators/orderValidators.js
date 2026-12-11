import { body } from "express-validator";

export const createOrderValidator = [
  body("restaurantId").notEmpty().withMessage("Restaurant is required"),
  body("items").isArray({ min: 1 }).withMessage("Order must contain at least one item"),
  body("items.*.foodId").notEmpty().withMessage("Each item needs a foodId"),
  body("items.*.qty").isInt({ min: 1 }).withMessage("Quantity must be at least 1"),
  body("deliveryAddress.addressLine")
    .trim()
    .notEmpty()
    .withMessage("Delivery address is required"),
  body("deliveryAddress.lat")
    .optional({ values: "falsy" })
    .isFloat({ min: -90, max: 90 })
    .withMessage("Delivery latitude is invalid"),
  body("deliveryAddress.lng")
    .optional({ values: "falsy" })
    .isFloat({ min: -180, max: 180 })
    .withMessage("Delivery longitude is invalid"),
  body("paymentMethod")
    .isIn(["cod", "online"])
    .withMessage("Payment method must be cod or online"),
];

export const updateStatusValidator = [
  body("status")
    .isIn(["accepted", "rejected", "preparing", "ready"])
    .withMessage("Invalid status value"),
];