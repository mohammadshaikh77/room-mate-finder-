import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";

const app = express();
const parseOrigins = () => {
  if (!process.env.CLIENT_URL) {
    return ["http://localhost:5173"];
  }
  return process.env.CLIENT_URL.split(",").map((entry) => entry.trim()).filter(Boolean);
};

app.use(cors({ origin: parseOrigins(), credentials: true }));
app.use(express.json());
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

const basePort = Number(process.env.PORT) || 5000;

const startServer = (portToTry, attempt = 0) => {
  const server = app.listen(portToTry, () => {
    console.log(`Server listening on port ${portToTry}`);
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE" && attempt < 5) {
      const nextPort = portToTry + 1;
      console.warn(`Port ${portToTry} in use, retrying on ${nextPort}...`);
      startServer(nextPort, attempt + 1);
      return;
    }
    console.error("Unable to start server", err);
    process.exit(1);
  });
};

connectDB()
  .then(() => {
    startServer(basePort);
  })
  .catch((err) => {
    console.error("Failed to start server", err);
    process.exit(1);
  });
