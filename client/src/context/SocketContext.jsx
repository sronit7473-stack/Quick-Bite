import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext.jsx";

const SocketContext = createContext(null);

// Socket server = the API server without the trailing "/api"
const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || (import.meta.env.VITE_API_URL || "").replace(/\/api\/?$/, "");

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const userId = user?.id;

  // connect when someone logs in, disconnect when they log out
  useEffect(() => {
    if (!userId) {
      setSocket(null);
      return;
    }
    const s = io(SOCKET_URL, { auth: { token: localStorage.getItem("quickbite_token") } });
    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [userId]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
};

export const useSocket = () => useContext(SocketContext);
