import express from "express";
import { ENV } from "./config/checkEnv.js";
import cors from "cors";
import {connectMongoDB} from "./config/mongoDb.js"

const app = express();

// Connect to MongoDB
connectMongoDB();

// Enable CORS for all routes
app.use(cors({ origin: "*" }));

// Middleware to parse JSON
app.use(express.json());


// Import routers
import aiProxyRouter from "./routes/aiProxy.js";
import onedriveProxyRouter from "./routes/onedriveProxy.js";

// Register routes
app.use("/api", aiProxyRouter);
app.use("/api/onedrive", onedriveProxyRouter);

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "healthy", service: "simplified-backend" });
});

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    service: "PE PriceEstimator.ai - Simplified Backend",
    version: "1.0.0",
    description:
      "Lightweight backend that proxies AI/ML operations to external services",
    endpoints: {
      ai_proxy: "/api/predict-fees",
      onedrive_proxy: "/api/onedrive/projects",
      health: "/health",
    },
  });
});

// Start the server
const PORT = ENV.PORT;

app.listen(PORT, () => {
  console.log(`Debug mode: ${ENV.NODE_ENV}`);
  console.log(`Backend running at port ${PORT}`);
});
