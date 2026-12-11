import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapPin,
  Banknote,
  CreditCard,
  ShoppingBag,
  Tag,
  X,
} from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import api from "../service/api.js";
import LocationPicker from "../component/LocationPicker.jsx";
import { DEFAULT_CENTER } from "../component/mapIcons.js";
import toast from "react-hot-toast";

const Checkout = () => {
  const { items, restaurantId, restaurantName, totalPrice, clearCart } = useCart();
  const navigate = useNavigate();
  const [addressLine, setAddressLine] = useState("");
  const [coords, setCoords] = useState(DEFAULT_CENTER); // always set, so the order can be tracked
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState(null); // { code, discount }
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (items.length === 0 && !submitting) navigate("/restaurants");
  }, [items, navigate, submitting]);

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await api.post("/coupons/validate", {
        code: couponInput,
        subtotal: totalPrice,
      });
      setCoupon({ code: res.data.code, discount: res.data.discount });
      toast.success(`Coupon applied: -Rs. ${res.data.discount}`);
    } catch (err) {
      setCoupon(null);
      toast.error(err.response?.data?.message || "Invalid coupon");
    }
  };

  const removeCoupon = () => {
    setCoupon(null);
    setCouponInput("");
  };

  const payable = totalPrice - (coupon?.discount || 0);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    if (!addressLine.trim()) {
      toast.error("Please enter a delivery address");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/orders", {
        restaurantId,
        items: items.map((i) => ({ foodId: i.foodId, qty: i.qty })),
        deliveryAddress: { addressLine, lat: coords.lat, lng: coords.lng },
        paymentMethod,
        couponCode: coupon?.code,
      });

      clearCart();
      toast.success("Order placed!");
      navigate(`/order-success/${res.data.order._id}`);
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || "Couldn't place order"
      );
      setSubmitting(false);
    }
  };

  if (items.length === 0) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl text-ink">Checkout</h1>
      <p className="text-ink/60 mt-1">from {restaurantName}</p>

      <div className="grid md:grid-cols-[1.3fr_1fr] gap-6 mt-6">
        <form
          onSubmit={handlePlaceOrder}
          className="bg-paper rounded-lg border border-ink/10 p-6 space-y-6"
        >
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-ink mb-2">
              <MapPin size={16} className="text-chili" />
              Delivery address
            </label>
            <textarea
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="House number, street, area, landmark..."
              rows={3}
              className="w-full border border-ink/15 rounded-md p-3 text-sm outline-none focus:border-chili transition-colors resize-none"
            />
            <div className="mt-3">
              <LocationPicker value={coords} onChange={setCoords} />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-ink mb-2">
              <Tag size={16} className="text-chili" />
              Coupon code
            </label>
            {coupon ? (
              <div className="flex items-center justify-between bg-basil/10 text-basil text-sm rounded-md px-3 py-2">
                <span>
                  {coupon.code} applied (-Rs. {coupon.discount})
                </span>
                <button type="button" onClick={removeCoupon}>
                  <X size={15} />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code"
                  className="flex-1 border border-ink/15 rounded-md px-3 py-2 text-sm outline-none focus:border-chili"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  className="border border-ink/15 px-4 rounded-md text-sm hover:border-ink/30"
                >
                  Apply
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-ink mb-2 block">Payment method</label>
            <div className="space-y-2">
              <label
                className={`flex items-center gap-3 border rounded-md p-3 cursor-pointer transition-colors ${
                  paymentMethod === "cod" ? "border-chili bg-chili/5" : "border-ink/15"
                }`}
              >
                <input
                  type="radio"
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="hidden"
                />
                <Banknote size={18} className="text-ink/60" />
                <div>
                  <p className="text-sm font-medium text-ink">Cash on delivery</p>
                  <p className="text-xs text-ink/50">Pay when your order arrives</p>
                </div>
              </label>

              <label
                className={`flex items-center gap-3 border rounded-md p-3 cursor-pointer transition-colors ${
                  paymentMethod === "online" ? "border-chili bg-chili/5" : "border-ink/15"
                }`}
              >
                <input
                  type="radio"
                  checked={paymentMethod === "online"}
                  onChange={() => setPaymentMethod("online")}
                  className="hidden"
                />
                <CreditCard size={18} className="text-ink/60" />
                <div>
                  <p className="text-sm font-medium text-ink">Pay online</p>
                  <p className="text-xs text-ink/50">Simulated for this project, no real charge</p>
                </div>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-chili hover:bg-chili-dark text-paper font-medium py-3 rounded-md transition-colors disabled:opacity-50"
          >
            {submitting ? "Placing order..." : `Place order — Rs. ${payable}`}
          </button>
        </form>

        <div className="bg-paper rounded-lg border border-ink/10 p-6 h-fit">
          <p className="flex items-center gap-2 font-medium text-ink mb-4">
            <ShoppingBag size={16} className="text-chili" />
            Order summary
          </p>
          <div className="space-y-2 text-sm">
            {items.map((item) => (
              <div key={item.foodId} className="flex justify-between text-ink/70">
                <span>
                  {item.qty} × {item.name}
                </span>
                <span>Rs. {item.qty * item.price}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-ink/10 mt-4 pt-4 space-y-1 text-sm">
            <div className="flex justify-between text-ink/70">
              <span>Subtotal</span>
              <span>Rs. {totalPrice}</span>
            </div>
            {coupon && (
              <div className="flex justify-between text-basil">
                <span>Discount ({coupon.code})</span>
                <span>-Rs. {coupon.discount}</span>
              </div>
            )}
            <div className="flex justify-between font-medium text-ink pt-1">
              <span>Total</span>
              <span>Rs. {payable}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;