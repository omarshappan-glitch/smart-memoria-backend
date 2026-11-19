
const User = require("../models/user");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const sendOTPEmail = require("../config/email");

// Generate OTP Hash
const hashOTP = (userId, otp) => {
    return crypto
        .createHmac("sha256", process.env.JWT_SECRET)
        .update(`${userId}:${otp}`)
        .digest("hex");
};

// Forgot Password - Send OTP
const forgotPassword = async (req, res) => {
    try {
        const email = req.body.email?.toLowerCase().trim();

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Please provide your email"
            });
        }

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If the email exists, a reset code will be sent"
            });
        }

        const now = new Date();

        if (
            user.resetPasswordLastSentAt &&
            now - user.resetPasswordLastSentAt < 60000
        ) {
            return res.status(429).json({
                success: false,
                message: "Please wait before requesting another code"
            });
        }

        const otp = crypto.randomInt(100000, 1000000).toString();

        user.resetPasswordOTP = hashOTP(user._id, otp);
        user.resetPasswordOTPExpiresAt =
            new Date(now.getTime() + 10 * 60 * 1000);
        user.resetPasswordOTPAttempts = 0;
        user.resetPasswordLastSentAt = now;
        user.resetPasswordVerifiedToken = null;
        user.resetPasswordVerifiedTokenExpiresAt = null;

        await user.save();

        try {
            await sendOTPEmail(user.email, otp);
        } catch (emailError) {
            user.resetPasswordOTP = null;
            user.resetPasswordOTPExpiresAt = null;
            user.resetPasswordLastSentAt = null;

            await user.save();

            throw emailError;
        }

        res.status(200).json({
            success: true,
            message: "If the email exists, a reset code will be sent"
        });

    } catch (error) {
        console.log("FORGOT PASSWORD ERROR:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Verify OTP
const verifyResetOTP = async (req, res) => {
    try {
        const email = req.body.email?.toLowerCase().trim();
        const { otp } = req.body;

        if (!email || !otp || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired code"
            });
        }

        const user = await User.findOne({ email });

        if (
            !user ||
            !user.resetPasswordOTP ||
            !user.resetPasswordOTPExpiresAt ||
            user.resetPasswordOTPExpiresAt < new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired code"
            });
        }

        if (user.resetPasswordOTPAttempts >= 5) {
            return res.status(429).json({
                success: false,
                message: "Too many attempts. Request a new code"
            });
        }

        const submittedHash = hashOTP(user._id, otp);

        const isMatch = crypto.timingSafeEqual(
            Buffer.from(user.resetPasswordOTP, "hex"),
            Buffer.from(submittedHash, "hex")
        );

        if (!isMatch) {
            user.resetPasswordOTPAttempts += 1;
            await user.save();

            return res.status(400).json({
                success: false,
                message: "Invalid or expired code"
            });
        }

        const resetToken = crypto.randomBytes(32).toString("hex");

        user.resetPasswordOTP = null;
        user.resetPasswordOTPExpiresAt = null;
        user.resetPasswordOTPAttempts = 0;

        user.resetPasswordVerifiedToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        user.resetPasswordVerifiedTokenExpiresAt =
            new Date(Date.now() + 10 * 60 * 1000);

        await user.save();

        res.status(200).json({
            success: true,
            message: "OTP verified successfully",
            resetToken
        });

    } catch (error) {
        console.log("VERIFY OTP ERROR:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Reset Password
const resetPassword = async (req, res) => {
    try {
        const email = req.body.email?.toLowerCase().trim();
        const { resetToken, newPassword } = req.body;

        if (!email || !resetToken || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Email, reset token and new password are required"
            });
        }

        if (typeof newPassword !== "string" || newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters"
            });
        }

        const user = await User.findOne({ email });

        if (
            !user ||
            !user.resetPasswordVerifiedToken ||
            !user.resetPasswordVerifiedTokenExpiresAt ||
            user.resetPasswordVerifiedTokenExpiresAt < new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired reset token"
            });
        }

        const submittedHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        const isMatch = crypto.timingSafeEqual(
            Buffer.from(user.resetPasswordVerifiedToken, "hex"),
            Buffer.from(submittedHash, "hex")
        );

        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired reset token"
            });
        }

        user.password = await bcrypt.hash(newPassword, 10);

        user.resetPasswordOTP = null;
        user.resetPasswordOTPExpiresAt = null;
        user.resetPasswordOTPAttempts = 0;
        user.resetPasswordLastSentAt = null;
        user.resetPasswordVerifiedToken = null;
        user.resetPasswordVerifiedTokenExpiresAt = null;

        await user.save();

        res.status(200).json({
            success: true,
            message: "Password reset successfully"
        });

    } catch (error) {
        console.log("RESET PASSWORD ERROR:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

module.exports = {
    forgotPassword,
    verifyResetOTP,
    resetPassword
};
