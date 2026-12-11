import { body } from "express-validator";

export const reviewValidator = [
  body("orderId").notEmpty().withMessage("Order is required"),
  body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5"),
  body("comment").optional().isLength({ max: 500 }).withMessage("Comment is too long (max 500)"),
];
