
const express = require("express");
const router = express.Router();

const {
    sendRequest,
    getRequests,
    updateRequestStatus,
    getMyPatients,
    generatePairingCode,
    usePairingCode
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

router.get("/my-patients", authMiddleware, getMyPatients);

module.exports = router;
