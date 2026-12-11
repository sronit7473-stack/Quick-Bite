import Coupon from "../models/Coupon.js";

// Returns { error } or { coupon, discount }
export const checkCoupon = async (code, subtotal) => {
  const coupon = await Coupon.findOne({ code: String(code).trim().toUpperCase() });

  if (!coupon || !coupon.isActive) return { error: "Invalid coupon code" };
  if (coupon.expiresAt && coupon.expiresAt < new Date()) return { error: "This coupon has expired" };
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return { error: "This coupon has reached its usage limit" };
  }
  if (subtotal < coupon.minOrder) {
    return { error: `Minimum order of Rs. ${coupon.minOrder} required for this coupon` };
  }

  let discount =
    coupon.discountType === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;

  if (coupon.discountType === "percent" && coupon.maxDiscount > 0) {
    discount = Math.min(discount, coupon.maxDiscount);
  }

  discount = Math.min(Math.round(discount), subtotal); // never more than the order total
  return { coupon, discount };
};
