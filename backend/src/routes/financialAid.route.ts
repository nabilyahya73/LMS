import { Router } from "express";
import FinancialAidController from "../controller/financialAid.controller";
import FinancialAidService from "../service/financialAid.service";
import authenticationMiddleware from "../middleware/authentication";
import studentOnlyMiddleware from "../middleware/studentOnly";
import { adminOnlyMiddleware } from "../middleware/adminOnly";

const router = Router();
const financialAidService = new FinancialAidService();
const financialAidController = new FinancialAidController(financialAidService);

// GET: Fetch all financial aid requests (Admin only view)
router.get(
  "/",
  authenticationMiddleware,
  adminOnlyMiddleware,
  financialAidController.getAllRequests,
);

// GET: Fetch financial aid request by ID (Authenticated users)
router.get(
  "/:id",
  authenticationMiddleware,
  financialAidController.getRequestById,
);

// POST: Submit new financial aid request (Student only)
router.post(
  "/",
  authenticationMiddleware,
  studentOnlyMiddleware,
  financialAidController.createRequest,
);

// PATCH/PUT: Review/Approve/Reject financial aid request (Admin only)
router.put(
  "/:id/review",
  authenticationMiddleware,
  adminOnlyMiddleware,
  financialAidController.reviewRequest,
);

// DELETE: Delete financial aid request (Student owner or Admin)
router.delete(
  "/:id",
  authenticationMiddleware,
  adminOnlyMiddleware,
  financialAidController.deleteRequest,
);

export default router;
