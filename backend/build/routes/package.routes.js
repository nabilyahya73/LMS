import { Router } from "express";
import PackageService from "../service/package.service.js";
import PackageController from "../controller/package.controller.js";
// Import your existing auth/role middlewares if you want to restrict write routes to ADMIN:
// import { authenticate, authorize } from "../middleware/auth.middleware.js";
const router = Router();
const packageService = new PackageService();
const packageController = new PackageController(packageService);
// Public / Student endpoints
router.get("/", packageController.getAllPackages);
router.get("/slug/:slug", packageController.getPackageBySlug);
router.get("/:id", packageController.getPackageById);
// Admin endpoints (add authenticate, authorize("ADMIN") middleware if desired)
router.post("/", packageController.createPackage);
router.put("/:id", packageController.updatePackage);
router.delete("/:id", packageController.deletePackage);
export default router;
//# sourceMappingURL=package.routes.js.map