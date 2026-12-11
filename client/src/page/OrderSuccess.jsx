import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import api from "../service/api.js";

const OrderSuccess = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await api.get(`/orders/${id}`);
        setOrder(res.data.order);
      } catch {
        // fail quietly, the page still confirms the order
      }
    };
    fetchOrder();
  }, [id]);

  return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      <CheckCircle2 className="mx-auto text-basil" size={48} />
      <h1 className="font-display text-3xl text-ink mt-4">Order placed!</h1>
      <p className="text-ink/60 mt-2">
        {order?.restaurant?.name
          ? `${order.restaurant.name} has received your order.`
          : "Your order has been received."}
      </p>

      <div className="bg-paper border border-ink/10 rounded-lg p-5 mt-6 text-left">
        <p className="text-xs text-ink/50">Order ID</p>
        <p className="font-mono text-sm text-ink mt-0.5 break-all">{id}</p>
        {order && (
          <>
            <p className="text-xs text-ink/50 mt-3">Total</p>
            <p className="text-ink font-medium mt-0.5">Rs. {order.totalPrice}</p>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-3 mt-8 justify-center">
        <Link
          to={`/orders/${id}/track`}
          className="bg-chili hover:bg-chili-dark text-paper px-5 py-2.5 rounded-md text-sm transition-colors"
        >
          Track order
        </Link>
        <Link
          to="/orders"
          className="border border-ink/15 text-ink/70 px-5 py-2.5 rounded-md text-sm hover:border-ink/30 transition-colors"
        >
          My orders
        </Link>
        <Link
          to="/restaurants"
          className="border border-ink/15 text-ink/70 px-5 py-2.5 rounded-md text-sm hover:border-ink/30 transition-colors"
        >
          Order more
        </Link>
      </div>
    </div>
  );
};

export default OrderSuccess;
