import { Router } from "express";

import {
    list_artists,
    update_status
} from "../controllers/admin_controller.js";

import {
    auth_middleware,
    super_admin_middleware
} from "../middlewares/auth_middleware.js";

const router = Router();

router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");

    next();
});

router.use(
    auth_middleware,
    super_admin_middleware
);

router.get(
    "/artists",
    list_artists
);

router.patch(
    "/artists/:user_id/status",
    update_status
);

export default router;