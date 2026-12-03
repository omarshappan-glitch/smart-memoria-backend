
const Relationship = require("../models/relationship");
const User = require("../models/user");
const mongoose = require("mongoose");

const allowedRelationshipTypes = [
    "Daughter",
    "Son",
    "Spouse",
    "Sibling",
    "Grandchild",
    "Friend",
    "Other"
];

// Generate Pairing Code for Patient
const generatePairingCode = async (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "Only patients can generate pairing codes"
            });
        }

        const { relationshipType } = req.body;

        if (!allowedRelationshipTypes.includes(relationshipType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid relationship type"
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
                    pairingCodeUsed: false,
                    pairingCodeRelationshipType: relationshipType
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
            relationshipType: patient.pairingCodeRelationshipType,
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

        const relationshipType = patient.pairingCodeRelationshipType;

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
                    pairingCodeExpiresAt: null,
                    pairingCodeRelationshipType: null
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

        const newRequest = new Relationship({
            patientId: consumedPatient._id,
            caregiverId: req.user.id,
            relationshipType,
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

        // Set first accepted caregiver as primary caregiver
        if (status === "accepted") {
            await User.findOneAndUpdate(
                {
                    _id: req.user.id,
                    role: "patient",
                    primaryCaregiverId: null
                },
                {
                    $set: {
                        primaryCaregiverId: request.caregiverId
                    }
                }
            );
        }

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
            patients: relationships
                .filter(item => item.patientId)
                .map(item => ({
                    ...item.patientId.toObject(),
                    relationshipType: item.relationshipType
                }))
        });

    } catch (error) {
        console.log("GET MY PATIENTS ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Get All Relationship Requests for Caregiver
const getMyRequests = async (req, res) => {
    try {
        if (req.user.role !== "caregiver") {
            return res.status(403).json({
                success: false,
                message: "Only caregivers can view their requests"
            });
        }

        const requests = await Relationship.find({
            caregiverId: req.user.id
        })
            .populate("patientId", "firstName lastName email phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Relationship requests retrieved successfully",
            requests
        });

    } catch (error) {
        console.log("GET MY REQUESTS ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Get All Accepted Caregivers for Patient
const getMyCaregivers = async (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "Only patients can view their caregivers"
            });
        }

        const patient = await User.findById(req.user.id)
            .select("primaryCaregiverId");

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        const relationships = await Relationship.find({
            patientId: req.user.id,
            status: "accepted"
        })
            .populate("caregiverId", "firstName lastName email phone")
            .sort({ createdAt: 1 });

        const caregivers = relationships
            .filter(item => item.caregiverId)
            .map(item => ({
                ...item.caregiverId.toObject(),
                relationshipType: item.relationshipType,
                isPrimary: patient.primaryCaregiverId
                    ? patient.primaryCaregiverId.toString() === item.caregiverId._id.toString()
                    : false
            }));

        return res.status(200).json({
            success: true,
            message: "Caregivers retrieved successfully",
            caregivers,
            caregiversCount: caregivers.length,
            primaryCaregiverId: patient.primaryCaregiverId
        });

    } catch (error) {
        console.log("GET MY CAREGIVERS ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Set Primary Caregiver for Patient
const setPrimaryCaregiver = async (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "Only patients can select a primary caregiver"
            });
        }

        const { caregiverId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(caregiverId || "")) {
            return res.status(400).json({
                success: false,
                message: "Invalid caregiver ID"
            });
        }

        // Check that this caregiver is already accepted
        const relationship = await Relationship.findOne({
            patientId: req.user.id,
            caregiverId,
            status: "accepted"
        });

        if (!relationship) {
            return res.status(404).json({
                success: false,
                message: "Accepted caregiver relationship not found"
            });
        }

        const patient = await User.findOneAndUpdate(
            {
                _id: req.user.id,
                role: "patient"
            },
            {
                $set: {
                    primaryCaregiverId: caregiverId
                }
            },
            {
                returnDocument: "after"
            }
        );

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Primary caregiver updated successfully",
            primaryCaregiverId: patient.primaryCaregiverId
        });

    } catch (error) {
        console.log("SET PRIMARY CAREGIVER ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Remove Caregiver from Patient
const removeCaregiver = async (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "Only patients can remove caregivers"
            });
        }

        const { caregiverId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(caregiverId || "")) {
            return res.status(400).json({
                success: false,
                message: "Invalid caregiver ID"
            });
        }

        const relationship = await Relationship.findOne({
            patientId: req.user.id,
            caregiverId,
            status: "accepted"
        });

        if (!relationship) {
            return res.status(404).json({
                success: false,
                message: "Accepted caregiver relationship not found"
            });
        }

        await Relationship.deleteOne({
            _id: relationship._id
        });

        const patient = await User.findById(req.user.id);

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        let newPrimaryCaregiverId = patient.primaryCaregiverId;

        // If removed caregiver was primary, select the oldest remaining accepted caregiver
        if (
            patient.primaryCaregiverId &&
            patient.primaryCaregiverId.toString() === caregiverId
        ) {
            const nextRelationship = await Relationship.findOne({
                patientId: req.user.id,
                status: "accepted"
            }).sort({ createdAt: 1 });

            newPrimaryCaregiverId = nextRelationship
                ? nextRelationship.caregiverId
                : null;

            patient.primaryCaregiverId = newPrimaryCaregiverId;
            await patient.save();
        }

        return res.status(200).json({
            success: true,
            message: "Caregiver removed successfully",
            removedCaregiverId: caregiverId,
            primaryCaregiverId: newPrimaryCaregiverId
        });

    } catch (error) {
        console.log("REMOVE CAREGIVER ERROR:", error.message);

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
    getMyPatients,
    getMyRequests,
    getMyCaregivers,
    setPrimaryCaregiver,
    removeCaregiver
};
