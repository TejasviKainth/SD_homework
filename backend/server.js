const path = require("path");
const express = require("express");
const cors = require("cors");

const foodRoutes = require("./routes/foodRoutes");
const orderRoutes = require("./routes/orderRoutes");

const app = express();
app.use(cors());
app.use(express.json());

// API routes
app.use("/api/foods", foodRoutes);
app.use("/api/orders", orderRoutes);

// Serve frontend
const FRONTEND_DIR = path.join(__dirname, "..", "frontend");
app.use(express.static(FRONTEND_DIR));
app.get("*", (req, res) => res.sendFile(path.join(FRONTEND_DIR, "index.html")));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`⚡ Server running at http://localhost:${PORT}`));
