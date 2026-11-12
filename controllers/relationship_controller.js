
const Relationship = require("../models/relationship");
const User = require("../models/user");

// Send Relationship Request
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

        const patient = await User.findById(patientId);

        if (!patient || patient.role !== "patient") {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        if (req.user.id === patientId) {
            return res.status(400).json({
                success: false,
                message: "You cannot send request to yourself"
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

        res.status(201).json({
            success: true,
            message: "Relationship request sent successfully",
            request: newRequest
        });

    } catch (error) {
        console.log("RELATIONSHIP ERROR:", error.message);
        res.status(500).json({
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

        res.status(200).json({
            success: true,
            message: "Requests retrieved successfully",
            requests
        });

    } catch (error) {
        console.log("GET REQUESTS ERROR:", error.message);
        res.status(500).json({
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

        res.status(200).json({
            success: true,
            message: `Request ${status} successfully`,
            request
        });

    } catch (error) {
        console.log("UPDATE REQUEST ERROR:", error.message);
        res.status(500).json({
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

        res.status(200).json({
            success: true,
            message: "Patients retrieved successfully",
            patients: relationships.map(item => item.patientId)
        });

    } catch (error) {
        console.log("GET MY PATIENTS ERROR:", error.message);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

module.exports = {
    sendRequest,
    getRequests,
    updateRequestStatus,
    getMyPatients
};
