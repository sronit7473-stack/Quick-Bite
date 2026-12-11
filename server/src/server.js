import "dotenv/config"; // MUST be the first import so env vars exist before other files load
import http from "http";
import app from "./app.js";
import connectDB from "./config/db.js";
import { initSocket } from "./sockets/index.js";

const PORT = process.env.PORT || 5000;

// Socket.io needs the raw HTTP server, not just the Express app
const httpServer = http.createServer(app);
initSocket(httpServer);

connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log(` QuickBite server running on port ${PORT}`);
  });
});
