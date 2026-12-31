import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors"
import { globalLimiter } from "./utils/rateLimiter";


// Cron

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: (origin, callback) => {
   const allowedOrigins = [
  process.env.WEB_URL,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

    if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS."));
},
credentials: true
  })
);


app.use(express.urlencoded({
    extended: true
}));

app.get("/", (req, res) => {
    res.send("A7 Fashion is Active");
});
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        status: "OK",
        message: "A7 Fashion backend is running",
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});


// Routing
import userRoutes from "./routes/user.route"
import adminRoutes from "./routes/admin.route"
import cartRoutes from "./routes/cart.route"
import categoryRoutes from "./routes/category.route"
import productRoutes from "./routes/product.route"
import customerOfferRoutes from "./routes/customer-offer.route"
import orderRoutes from "./routes/order.routes"
import wishlistRoutes from "./routes/wishlist.route"
import reviewRoutes from "./routes/review.route"

app.use("/api/v1", globalLimiter);

app.use("/api/v1/users",userRoutes);
app.use("/api/v1/admin",adminRoutes);
app.use("/api/v1/cart",cartRoutes);
app.use("/api/v1/categories",categoryRoutes);
app.use("/api/v1/products",productRoutes);
app.use("/api/v1/offers", customerOfferRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/wishlist", wishlistRoutes);
app.use("/api/v1/reviews", reviewRoutes);

import errorHandler from "./utils/errorHandler";
app.use(errorHandler);

export default app;