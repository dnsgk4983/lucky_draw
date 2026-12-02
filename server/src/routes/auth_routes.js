import { Router } from "express";

import {
    login,
    refresh,
    get_me,
    logout
} from "../controllers/auth_controller.js";

import {
    auth_middleware,
    super_admin_middleware
} from "../middlewares/auth_middleware.js";

import {
    login_rate_limit,
    refresh_rate_limit
} from "../middlewares/rate_limit_middleware.js";

const router = Router();

router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");

    next();
});

router.post(
    "/login",
    login_rate_limit,
    login
);

router.post(
    "/refresh",
    refresh_rate_limit,
    refresh
);

router.get(
    "/me",
    auth_middleware,
    get_me
);

router.post(
    "/logout",
    auth_middleware,
    logout
);

router.get(
    "/admin_check",
    auth_middleware,
    super_admin_middleware,
    (req, res) => {
        return res.json({
            success: true,
            role: req.user.role
        });
    }
);

export default router;