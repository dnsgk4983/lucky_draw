import { Router } from "express";

import rateLimit from "express-rate-limit";

import {
    create,
    list,
    disable,
    register
} from "../controllers/invite_controller.js";

import {
    auth_middleware,
    super_admin_middleware
} from "../middlewares/auth_middleware.js";

const router = Router();

const register_rate_limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        success: false,
        message: "회원가입 시도가 너무 많습니다."
    }
});

router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");

    next();
});

router.post(
    "/register",
    register_rate_limit,
    register
);

router.use(
    auth_middleware,
    super_admin_middleware
);

router.post("/", create);

router.get("/", list);

router.patch(
    "/:invite_id/disable",
    disable
);

export default router;