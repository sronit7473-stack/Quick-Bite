import { body } from "express-validator";

export const restaurantValidator = [
  body("name").trim().notEmpty().withMessage("Restaurant name is required"),
  body("address").trim().notEmpty().withMessage("Address is required"),
  body("lat").isFloat({ min: -90, max: 90 }).withMessage("Valid latitude is required"),
  body("lng").isFloat({ min: -180, max: 180 }).withMessage("Valid longitude is required"),
];
