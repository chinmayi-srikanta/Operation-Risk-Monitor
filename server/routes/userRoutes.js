import express from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorize, ROLES } from "../middleware/authorizationMiddleware.js";
import { changeUserRole, createUser, listUsers } from "../controllers/userController.js";

const router = express.Router();

router.use(authenticate, authorize(ROLES.ADMIN));
router.post("/", createUser);
router.get("/", listUsers);
router.patch("/:id/role", changeUserRole);

export default router;
