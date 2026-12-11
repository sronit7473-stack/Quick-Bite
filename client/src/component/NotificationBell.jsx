import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import api from "../service/api.js";
import { useSocketEvent } from "../hook/useSocketEvent.js";
import toast from "react-hot-toast";

const NotificationBell = ({ tone = "dark" }) => {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get("/notifications");
        setItems(res.data.notifications);
        setUnread(res.data.unread);
      } catch {
        // bell just stays empty
      }
    };
    load();
  }, []);

  // a new notification arrives live
  useSocketEvent("notification", (n) => {
    setItems((prev) => [n, ...prev].slice(0, 20));
    setUnread((prev) => prev + 1);
    toast(n.title, { icon: "🔔" });
  });

  // close the dropdown when clicking outside
  useEffect(() => {
    const onClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const toggle = async () => {
    const opening = !open;
    setOpen(opening);
    if (opening && unread > 0) {
      setUnread(0);
      try {
        await api.put("/notifications/read");
      } catch {
        // not critical
      }
    }
  };

  const handleClick = (n) => {
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <div className="relative" ref={boxRef}>
      <button onClick={toggle} className="relative">
        <Bell size={20} className={tone === "dark" ? "text-paper/80 hover:text-paper transition-colors" : "text-ink/70 hover:text-ink transition-colors"} />
        {unread > 0 && (
          <span className="absolute -top-2 -right-2 bg-chili text-paper text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-72 bg-paper text-ink rounded-lg shadow-2xl border border-ink/10 z-50 overflow-hidden">
          <p className="px-4 py-3 text-sm font-medium border-b border-ink/10">Notifications</p>
          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-6 text-sm text-ink/50 text-center">Nothing yet</p>
            ) : (
              items.map((n) => (
                <button
                  key={n._id}
                  onClick={() => handleClick(n)}
                  className="w-full text-left px-4 py-3 border-b border-ink/5 hover:bg-paper-dim transition-colors"
                >
                  <p className="text-sm font-medium">{n.title}</p>
                  {n.message && <p className="text-xs text-ink/60 mt-0.5">{n.message}</p>}
                  <p className="text-[11px] text-ink/40 mt-1">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
