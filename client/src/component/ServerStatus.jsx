import { useState, useEffect } from "react";
import api from "../service/api.js";

// Free hosting (Render) puts the API to sleep. If the first call is slow, tell the user why.
const ServerStatus = () => {
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    let done = false;
    const timer = setTimeout(() => !done && setWaking(true), 3500);
    api
      .get("/health")
      .catch(() => {})
      .finally(() => {
        done = true;
        clearTimeout(timer);
        setWaking(false);
      });
    return () => {
      done = true;
      clearTimeout(timer);
    };
  }, []);

  if (!waking) return null;
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-60 bg-ink text-paper text-sm px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2">
      <span className="w-3 h-3 rounded-full border-2 border-paper/30 border-t-mango animate-spin" />
      Waking up the server, this can take about 30 seconds...
    </div>
  );
};

export default ServerStatus;
