import {
    Router
} from "express";

import {
    auth_middleware
} from "../middlewares/auth_middleware.js";

import {
    start_event_draw,
    get_event_draw,
    get_event_winners
} from "../controllers/draw_controller.js";

const router = Router();

router.use((req, res, next) => {
    res.setHeader(
        "Cache-Control",
        "no-store"
    );

    next();
});

router.use(auth_middleware);

router.post(
    "/:event_id/start",
    start_event_draw
);

router.get(
    "/:event_id/state",
    get_event_draw
);

router.get(
    "/:event_id/winners",
    get_event_winners
);

export default router;