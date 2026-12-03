
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },
    phone: {
        type: String,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    gender: {
        type: String,
        enum: ['Male', 'Female']
    },
    birthdate: {
        type: Date
    },
    age: {
        type: Number,
        min: 1
    },
    role: {
        type: String,
        enum: ['patient', 'caregiver'],
        required: true
    },

    // Primary Caregiver
    primaryCaregiverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },

    // Pairing Code
    pairingCode: {
        type: String,
        default: null
    },
    pairingCodeExpiresAt: {
        type: Date,
        default: null
    },
    pairingCodeUsed: {
        type: Boolean,
        default: false
    },
    pairingCodeRelationshipType: {
        type: String,
        enum: ['Daughter', 'Son', 'Spouse', 'Sibling', 'Grandchild', 'Friend', 'Other'],
        default: null
    },

    // Forgot Password
    resetPasswordOTP: {
        type: String,
        default: null
    },
    resetPasswordOTPExpiresAt: {
        type: Date,
        default: null
    },
    resetPasswordOTPAttempts: {
        type: Number,
        default: 0
    },
    resetPasswordLastSentAt: {
        type: Date,
        default: null
    },
    resetPasswordVerifiedToken: {
        type: String,
        default: null
    },
    resetPasswordVerifiedTokenExpiresAt: {
        type: Date,
        default: null
    }

}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);
