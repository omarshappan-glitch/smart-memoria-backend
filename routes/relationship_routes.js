
const express = require("express");
const router = express.Router();

const {
    sendRequest,
    getRequests,
    updateRequestStatus,
    getMyPatients,
    getMyRequests,
    generatePairingCode,
    usePairingCode,
    setPrimaryCaregiver,
    getMyCaregivers,
    removeCaregiver
} = require("../controllers/relationship_controller");

const authMiddleware = require("../middleware/auth_middleware");

// Generate pairing code for patient
router.post("/generate-code", authMiddleware, generatePairingCode);

// Use pairing code by caregiver
router.post("/use-code", authMiddleware, usePairingCode);

// Old relationship routes
router.post("/request", authMiddleware, sendRequest);

router.get("/requests", authMiddleware, getRequests);

router.patch("/requests/:requestId", authMiddleware, updateRequestStatus);

// Get accepted patients for caregiver
router.get("/my-patients", authMiddleware, getMyPatients);

// Get all relationship requests and their statuses for caregiver
router.get("/my-requests", authMiddleware, getMyRequests);

// Get all accepted caregivers for patient
router.get("/my-caregivers", authMiddleware, getMyCaregivers);

// Set Primary Caregiver for Patient
router.patch("/primary-caregiver", authMiddleware, setPrimaryCaregiver);

// Remove caregiver for patient
router.delete("/caregivers/:caregiverId", authMiddleware, removeCaregiver);

module.exports = router;
