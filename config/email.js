
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
    }
});

const sendOTPEmail = async (email, otp) => {
    await transporter.sendMail({
        from: `"Smart Memoria" <${process.env.GMAIL_USER}>`,
        to: email,
        subject: "Smart Memoria - Password Reset Code",
        text: `Your password reset code is: ${otp}. This code expires in 10 minutes.`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
                <h2>Smart Memoria</h2>
                <p>You requested to reset your password.</p>
                <h1 style="letter-spacing: 8px;">${otp}</h1>
                <p>This code expires in 10 minutes.</p>
                <p>If you did not request this, please ignore this email.</p>
            </div>
        `
    });
};

module.exports = sendOTPEmail;
