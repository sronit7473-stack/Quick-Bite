import { checkCoupon } from "../utils/couponHelper.js";

// @route   POST /api/coupons/validate   body: { code, subtotal }
export const validateCoupon = async (req, res, next) => {
  try {
    const { code, subtotal } = req.body;
    if (!code || typeof subtotal !== "number") {
      return res.status(400).json({ success: false, message: "Coupon code and subtotal are required" });
    }

    const result = await checkCoupon(code, subtotal);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }

    res.status(200).json({ success: true, code: result.coupon.code, discount: result.discount });
  } catch (error) {
    next(error);
  }
};
