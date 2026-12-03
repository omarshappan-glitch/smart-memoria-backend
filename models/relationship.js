
const mongoose = require("mongoose");

const relationshipSchema = new mongoose.Schema({
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    caregiverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    relationshipType: {
        type: String,
        enum: ["Daughter", "Son", "Spouse", "Sibling", "Grandchild", "Friend", "Other"],
        default: null
    },

    status: {
        type: String,
        enum: ["pending", "accepted", "rejected"],
        default: "pending"
    }

}, {
    timestamps: true
});

relationshipSchema.index(
    { patientId: 1, caregiverId: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "Relationship",
    relationshipSchema
);
