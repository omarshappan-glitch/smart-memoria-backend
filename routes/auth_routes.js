const express = require("express");
const router = express.Router();

const { signup, login } = require("../controllers/auth_controller");
const authMiddleware = require("../middleware/auth_middleware");

// Signup Route
router.post("/signup", signup);

// Login Route
router.post("/login", login);

// Test Protected Route
router.get("/profile", authMiddleware, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Access granted",
        user: req.user
    });
});

module.exports = router;