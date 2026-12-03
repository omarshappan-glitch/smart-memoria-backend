
const User = require("../models/user");
const Relationship = require("../models/relationship");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// Signup Controller
const signup = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            email,
            phone,
            password,
            gender,
            birthdate,
            age,
            role
        } = req.body;

        if (!firstName || !lastName || !email || !password || !phone || !role) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required fields"
            });
        }

        if (!["patient", "caregiver"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role must be patient or caregiver"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            firstName,
            lastName,
            email,
            phone,
            password: hashedPassword,
            gender,
            birthdate,
            age,
            role
        });

        await newUser.save();

        const token = jwt.sign(
            {
                id: newUser._id,
                role: newUser.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN
            }
        );

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            token: token,
            user: {
                id: newUser._id,
                firstName: newUser.firstName,
                lastName: newUser.lastName,
                email: newUser.email,
                phone: newUser.phone,
                age: newUser.age,
                gender: newUser.gender,
                birthdate: newUser.birthdate,
                role: newUser.role
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Email already exists"
            });
        }

        console.log("SIGNUP ERROR:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Login Controller
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide email and password"
            });
        }

        const foundUser = await User.findOne({ email });

        if (!foundUser) {
            return res.status(400).json({
                success: false,
                message: "Invalid credentials"
            });
        }

        const isMatch = await bcrypt.compare(password, foundUser.password);

        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Invalid credentials"
            });
        }

        const token = jwt.sign(
            {
                id: foundUser._id,
                role: foundUser.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN
            }
        );

        res.status(200).json({
            success: true,
            message: "Logged in successfully",
            token: token,
            user: {
                id: foundUser._id,
                firstName: foundUser.firstName,
                lastName: foundUser.lastName,
                email: foundUser.email,
                role: foundUser.role
            }
        });

    } catch (error) {
        console.log("LOGIN ERROR:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Get Current User Profile
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select("-password")
            .populate(
                "primaryCaregiverId",
                "firstName lastName email phone"
            );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        let acceptedCaregiversCount = 0;

        if (user.role === "patient") {
            acceptedCaregiversCount = await Relationship.countDocuments({
                patientId: user._id,
                status: "accepted"
            });
        }

        res.status(200).json({
            success: true,
            message: "User profile retrieved successfully",
            user,
            acceptedCaregiversCount
        });

    } catch (error) {
        console.log("GET PROFILE ERROR:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Update User Profile
const updateProfile = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            email,
            phone,
            gender,
            birthdate,
            age
        } = req.body;

        const allowedFields = {
            firstName,
            lastName,
            email,
            phone,
            gender,
            birthdate,
            age
        };

        const updates = {};

        Object.keys(allowedFields).forEach((key) => {
            if (allowedFields[key] !== undefined) {
                updates[key] = allowedFields[key];
            }
        });

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update"
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            updates,
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Email already exists"
            });
        }

        console.log("UPDATE PROFILE ERROR:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

module.exports = { signup, login, getMe, updateProfile };
