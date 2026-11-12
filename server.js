require("dotenv").config();

const express = require("express");
const connectDB = require("./config/db");

const authRoutes = require("./routes/auth_routes");
const relationshipRoutes = require("./routes/relationship_routes");

const app = express();

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/relationships", relationshipRoutes);

const PORT = 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
};

startServer();