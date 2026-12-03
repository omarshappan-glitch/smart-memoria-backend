
const mongoose = require("mongoose");

const routineSchema = new mongoose.Schema(
    {
        patientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        category: {
            type: String,
            enum: ["DailyActivity", "Exercise"],
            required: true
        },

        scheduledTime: {
            type: String,
            default: null
        },

        order: {
            type: Number,
            default: 0
        },

        startDate: {
            type: Date,
            required: true
        },

        recurrence: {
            type: {
                type: String,
                enum: ["none", "daily", "weekly"],
                default: "none"
            },

            weekdays: {
                type: [Number],
                default: []
            },

            endDate: {
                type: Date,
                default: null
            }
        },

        notifyEnabled: {
            type: Boolean,
            default: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Routine", routineSchema);
