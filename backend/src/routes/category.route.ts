import { Router } from "express";
import { upload } from "../middleware/multer.js";
import CategoryController from "../controller/category.controller.js";
import authenticationMiddleware from "../middleware/authentication.js";
import adminOnlyMiddleware from "../middleware/adminOnly.js";

const router = Router();
const categoryController = new CategoryController();

// GET all categories
router.get("/", (req, res, next) =>
  categoryController.getAllCategories(req, res, next),
);

// GET category by ID
router.get("/:id", (req, res, next) =>
  categoryController.getCategoryById(req, res, next),
);

// POST create a new category (expects an "image" file field)
router.post(
  "/",
  authenticationMiddleware,
  adminOnlyMiddleware,
  upload.single("image"),
  (req, res, next) => categoryController.createCategory(req, res, next),
);

// PATCH update an existing category by ID (expects an optional "image" file field)
router.patch(
  "/:id",
  authenticationMiddleware,
  adminOnlyMiddleware,
  upload.single("image"),
  (req, res, next) => categoryController.updateCategory(req, res, next),
);

// DELETE a category by ID
router.delete(
  "/:id",
  authenticationMiddleware,
  adminOnlyMiddleware,
  (req, res, next) => categoryController.deleteCategory(req, res, next),
);

export default router;
