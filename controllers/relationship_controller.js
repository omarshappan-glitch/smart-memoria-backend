
const Relationship = require("../models/relationship");
const User = require("../models/user");
const mongoose = require("mongoose");

// Generate Pairing Code for Patient
const generatePairingCode = async (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "Only patients can generate pairing codes"
            });
        }

        const code = String(
            Math.floor(100000 + Math.random() * 900000)
        );

        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        const patient = await User.findOneAndUpdate(
            { _id: req.user.id, role: "patient" },
            {
                $set: {
                    pairingCode: code,
                    pairingCodeExpiresAt: expiresAt,
                    pairingCodeUsed: false
                }
            },
            { returnDocument: "after" }
        );

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Pairing code generated successfully",
            pairingCode: code,
            expiresAt
        });

    } catch (error) {
        console.log("GENERATE PAIRING CODE ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Use Pairing Code by Caregiver
const usePairingCode = async (req, res) => {
    try {
        if (req.user.role !== "caregiver") {
            return res.status(403).json({
                success: false,
                message: "Only caregivers can use pairing codes"
            });
        }

        const { pairingCode } = req.body;

        if (!/^\d{6}$/.test(pairingCode || "")) {
            return res.status(400).json({
                success: false,
                message: "Pairing code must be exactly 6 digits"
            });
        }

        // Find patient using the pairing code
        const patient = await User.findOne({
            pairingCode,
            role: "patient",
            pairingCodeUsed: false,
            pairingCodeExpiresAt: { $gt: new Date() }
        });

        if (!patient) {
            return res.status(400).json({
                success: false,
                message: "Invalid, expired, or already used pairing code"
            });
        }

        // Check for an existing relationship
        const existingRequest = await Relationship.findOne({
            patientId: patient._id,
            caregiverId: req.user.id
        });

        if (existingRequest) {
            return res.status(400).json({
                success: false,
                message: "Relationship request already exists"
            });
        }

        // Atomically consume the pairing code
        const consumedPatient = await User.findOneAndUpdate(
            {
                _id: patient._id,
                pairingCode,
                pairingCodeUsed: false,
                pairingCodeExpiresAt: { $gt: new Date() }
            },
            {
                $set: {
                    pairingCodeUsed: true,
                    pairingCode: null,
                    pairingCodeExpiresAt: null
                }
            },
            {
                returnDocument: "after"
            }
        );

        if (!consumedPatient) {
            return res.status(400).json({
                success: false,
                message: "Invalid, expired, or already used pairing code"
            });
        }

        // Create pending relationship request
        const newRequest = new Relationship({
            patientId: consumedPatient._id,
            caregiverId: req.user.id,
            status: "pending"
        });

        await newRequest.save();

        return res.status(201).json({
            success: true,
            message: "Relationship request sent successfully",
            request: newRequest
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Relationship request already exists"
            });
        }

        console.log("USE PAIRING CODE ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Send Relationship Request (Old Endpoint)
const sendRequest = async (req, res) => {
    try {
        const { patientId } = req.body;

        if (!patientId) {
            return res.status(400).json({
                success: false,
                message: "Patient ID is required"
            });
        }

        if (req.user.role !== "caregiver") {
            return res.status(403).json({
                success: false,
                message: "Only caregivers can send requests"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(patientId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient ID"
            });
        }

        const patient = await User.findById(patientId);

        if (!patient || patient.role !== "patient") {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        const existingRequest = await Relationship.findOne({
            patientId,
            caregiverId: req.user.id
        });

        if (existingRequest) {
            return res.status(400).json({
                success: false,
                message: "Relationship request already exists"
            });
        }

        const newRequest = new Relationship({
            patientId,
            caregiverId: req.user.id
        });

        await newRequest.save();

        return res.status(201).json({
            success: true,
            message: "Relationship request sent successfully",
            request: newRequest
        });

    } catch (error) {
        console.log("RELATIONSHIP ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Get Pending Requests for Patient
const getRequests = async (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "Only patients can view requests"
            });
        }

        const requests = await Relationship.find({
            patientId: req.user.id,
            status: "pending"
        }).populate("caregiverId", "firstName lastName email phone");

        return res.status(200).json({
            success: true,
            message: "Requests retrieved successfully",
            requests
        });

    } catch (error) {
        console.log("GET REQUESTS ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Accept or Reject Relationship Request
const updateRequestStatus = async (req, res) => {
    try {
        const { requestId } = req.params;
        const { status } = req.body;

        if (req.user.role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "Only patients can update requests"
            });
        }

        if (!["accepted", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be accepted or rejected"
            });
        }

        const request = await Relationship.findOne({
            _id: requestId,
            patientId: req.user.id,
            status: "pending"
        });

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Pending request not found"
            });
        }

        request.status = status;
        await request.save();

        return res.status(200).json({
            success: true,
            message: `Request ${status} successfully`,
            request
        });

    } catch (error) {
        console.log("UPDATE REQUEST ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Get Accepted Patients for Caregiver
const getMyPatients = async (req, res) => {
    try {
        if (req.user.role !== "caregiver") {
            return res.status(403).json({
                success: false,
                message: "Only caregivers can view their patients"
            });
        }

        const relationships = await Relationship.find({
            caregiverId: req.user.id,
            status: "accepted"
        }).populate("patientId", "firstName lastName email phone gender birthdate");

        return res.status(200).json({
            success: true,
            message: "Patients retrieved successfully",
            patients: relationships.map(item => item.patientId)
        });

    } catch (error) {
        console.log("GET MY PATIENTS ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

module.exports = {
    generatePairingCode,
    usePairingCode,
    sendRequest,
    getRequests,
    updateRequestStatus,
    getMyPatients
};
