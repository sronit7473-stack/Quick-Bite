import { body } from "express-validator";

export const couponValidator = [
  body("code").trim().notEmpty().withMessage("Coupon code is required"),
  body("discountType").isIn(["percent", "flat"]).withMessage("Type must be percent or flat"),
  body("value").isFloat({ min: 1 }).withMessage("Discount value must be at least 1"),
  body("minOrder").optional({ values: "falsy" }).isFloat({ min: 0 }).withMessage("Invalid minimum order"),
  body("maxDiscount").optional({ values: "falsy" }).isFloat({ min: 0 }).withMessage("Invalid max discount"),
  body("usageLimit").optional({ values: "falsy" }).isInt({ min: 0 }).withMessage("Invalid usage limit"),
];
