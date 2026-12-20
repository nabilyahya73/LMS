import { Router } from "express";
import { interviewController } from "../controller/interview.controller.js";

const router = Router();

// Database inspection endpoints
router.get(
  "/companies",
  (req, res) => void interviewController.getCompanies(req, res),
);
router.get(
  "/companies/:slug",
  (req, res) => void interviewController.getCompanyBySlug(req, res),
);
router.get(
  "/questions",
  (req, res) => void interviewController.getQuestions(req, res),
);

// Primary AI Interview Preparation Workflow:
// Frontend sends { jobTitle / jobPosition, jobDescription, company?, companySlug?, experienceLevel?, difficulty? }
// -> Loads all companies & questions from MySQL -> DeepSeek analyzes & returns Phase 1, 2, 3 questions
router.post(
  "/prepare",
  (req, res) => void interviewController.prepareInterview(req, res),
);
router.post(
  "/analyze",
  (req, res) => void interviewController.prepareInterview(req, res),
);

// Turn evaluation & final report
router.post(
  "/turn",
  (req, res) => void interviewController.submitTurn(req, res),
);
router.post(
  "/complete",
  (req, res) => void interviewController.completeSession(req, res),
);

export default router;
