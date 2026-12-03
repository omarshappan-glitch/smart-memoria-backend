
const mongoose = require("mongoose");

const routineOccurrenceSchema = new mongoose.Schema(
    {
        routineId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Routine",
            required: true
        },

        patientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        date: {
            type: Date,
            required: true
        },

        status: {
            type: String,
            enum: ["Pending", "Completed", "Not Completed"],
            default: "Pending"
        },

        completedAt: {
            type: Date,
            default: null
        },

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        statusHistory: [
            {
                oldStatus: {
                    type: String,
                    enum: ["Pending", "Completed", "Not Completed"]
                },

                newStatus: {
                    type: String,
                    enum: ["Pending", "Completed", "Not Completed"],
                    required: true
                },

                changedBy: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                    required: true
                },

                changedAt: {
                    type: Date,
                    default: Date.now
                },

                note: {
                    type: String,
                    default: ""
                }
            }
        ]
    },
    {
        timestamps: true
    }
);

routineOccurrenceSchema.index(
    { routineId: 1, date: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "RoutineOccurrence",
    routineOccurrenceSchema
);
