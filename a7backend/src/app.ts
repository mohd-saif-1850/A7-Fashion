import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors"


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

app.use("/api/v1/users",userRoutes);

import errorHandler from "./utils/errorHandler";
app.use(errorHandler);

export default app;