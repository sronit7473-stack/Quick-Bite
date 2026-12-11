import { useEffect, useRef } from "react";
import { useSocket } from "../context/SocketContext.jsx";

// Usage: useSocketEvent("notification", (data) => { ... })
export const useSocketEvent = (event, handler) => {
  const socket = useSocket();
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler; // always call the latest version of the handler
  });

  useEffect(() => {
    if (!socket) return;
    const listener = (...args) => handlerRef.current(...args);
    socket.on(event, listener);
    return () => socket.off(event, listener);
  }, [socket, event]);
};
