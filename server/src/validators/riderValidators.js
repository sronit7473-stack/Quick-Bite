import { body } from "express-validator";

export const deliveryStatusValidator = [
  body("status")
    .isIn(["pickedUp", "delivered"])
    .withMessage("Status must be pickedUp or delivered"),
];
