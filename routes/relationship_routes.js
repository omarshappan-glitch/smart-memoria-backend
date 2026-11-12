
const express = require("express");
const router = express.Router();

const {
    sendRequest,
    getRequests,
    updateRequestStatus,
    getMyPatients
} = require("../controllers/relationship_controller");

const authMiddleware = require("../middleware/auth_middleware");

// Send relationship request
router.post("/request", authMiddleware, sendRequest);

// Get pending requests for patient
router.get("/requests", authMiddleware, getRequests);

// Accept or reject relationship request
router.patch("/requests/:requestId", authMiddleware, updateRequestStatus);

// Get accepted patients for caregiver
router.get("/my-patients", authMiddleware, getMyPatients);

module.exports = router;
