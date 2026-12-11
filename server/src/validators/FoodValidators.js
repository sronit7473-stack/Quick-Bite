import { body } from "express-validator";

export const foodValidator = [
  body("name").trim().notEmpty().withMessage("Food name is required"),
  body("price")
    .isFloat({ min: 0 })
    .withMessage("Price must be a positive number"),
  body("category").trim().notEmpty().withMessage("Category is required"),
  body("isVeg").optional().isBoolean().withMessage("isVeg must be true or false"),
];
