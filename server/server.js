const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const brandRoutes = require("./routes/brandRoutes");
const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const securityHeaders = require("./middleware/securityHeaders");
const {
  initializeCheckout,
  startRecovery,
} = require("./services/checkoutService");

const app = express();

app.disable("x-powered-by");
app.use(securityHeaders);
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  }),
);
app.use(express.json({ limit: "10kb" }));

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/brands", brandRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/staff/orders", require("./routes/staffOrderRoutes"));
app.use("/api/staff/catalog", require("./routes/staffCatalogRoutes"));
app.use("/api/staff/admin", require("./routes/staffAdminRoutes"));
app.use("/api/shipping", require("./routes/shippingRoutes"));

app.get("/", (req, res) => {
  res.json({ message: "Secure Home API is running!" });
});

// Route không tồn tại
app.use((req, res) => {
  res.status(404).json({ message: "Không tìm thấy API yêu cầu." });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.error("Thiếu JWT_SECRET trong file .env");
    process.exit(1);
  }

  await connectDB();
  await initializeCheckout();
  startRecovery();
  app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
};

startServer();
