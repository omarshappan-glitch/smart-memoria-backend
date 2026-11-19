
const express = require("express");
const router = express.Router();

const {
    signup,
    login,
    getMe,
    updateProfile
} = require("../controllers/auth_controller");

const {
    forgotPassword,
    verifyResetOTP,
    resetPassword
} = require("../controllers/password_controller");

const authMiddleware = require("../middleware/auth_middleware");

// Authentication
router.post("/signup", signup);
router.post("/login", login);

// User Profile
router.get("/profile", authMiddleware, getMe);
router.patch("/profile", authMiddleware, updateProfile);

// Forgot Password
router.post("/forgot-password", forgotPassword);
router.post("/verify-reset-otp", verifyResetOTP);
router.post("/reset-password", resetPassword);

module.exports = router;
