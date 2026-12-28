import { Router } from "express";
import DiscountController from "../controller/discount.controller.js";
import DiscountService from "../service/discount.service.js";
import authenticationMiddleware from "../middleware/authentication.js";
import { adminOnlyMiddleware } from "../middleware/adminOnly.js";
const router = Router();
const discountService = new DiscountService();
const discountController = new DiscountController(discountService);
// GET: Fetch all discounts (Authenticated users)
router.get("/", authenticationMiddleware, discountController.getAllDiscounts);
// GET: Fetch discount by ID (Authenticated users)
router.get("/:id", discountController.getDiscountById);
// POST: Create discount (Admin only)
router.post("/", authenticationMiddleware, adminOnlyMiddleware, discountController.createDiscount);
// PUT: Update discount (Admin only)
router.put("/:id", authenticationMiddleware, adminOnlyMiddleware, discountController.updateDiscount);
// DELETE: Delete discount (Admin only)
router.delete("/:id", authenticationMiddleware, adminOnlyMiddleware, discountController.deleteDiscount);
export default router;
//# sourceMappingURL=discount.route.js.map