import {
    Router
} from "express";

import {
    auth_middleware
} from "../middlewares/auth_middleware.js";

import {
    get_event_schedule,
    update_event_schedule
} from "../controllers/schedule_controller.js";

const router = Router();

router.use((req, res, next) => {
    res.setHeader(
        "Cache-Control",
        "no-store"
    );

    next();
});

router.use(auth_middleware);

router.get(
    "/:event_id",
    get_event_schedule
);

router.patch(
    "/:event_id",
    update_event_schedule
);

export default router;