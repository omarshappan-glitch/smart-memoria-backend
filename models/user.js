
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
    role: {
        type: String,
        enum: ['patient', 'caregiver'],
        required: true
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
    }

}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);
