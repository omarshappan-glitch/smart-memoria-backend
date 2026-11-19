
const express = require("express");
const router = express.Router();

const {
    signup,
    login,
    getMe,
    updateProfile
} = require("../controllers/auth_controller");

const authMiddleware = require("../middleware/auth_middleware");

// Signup Route
router.post("/signup", signup);

// Login Route
router.post("/login", login);

// Get Current User Profile
router.get("/profile", authMiddleware, getMe);

// Update Current User Profile
router.patch("/profile", authMiddleware, updateProfile);

module.exports = router;
