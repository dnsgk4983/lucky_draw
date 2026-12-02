import {
    Router
} from "express";

import {
    auth_middleware
} from "../middlewares/auth_middleware.js";

import * as controller from "../controllers/event_controller.js";

const router = Router();

router.use((req, res, next) => {
    res.setHeader(
        "Cache-Control",
        "no-store"
    );

    next();
});

router.use(auth_middleware);

router.param("event_id", (req, res, next, value) => {
    const uuid_pattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuid_pattern.test(value)) {
        return res.status(400).json({
            success: false,
            message: "잘못된 이벤트 ID입니다."
        });
    }

    next();
});

router.get(
    "/",
    controller.get_events
);

router.get(
    "/:event_id",
    controller.get_event
);

router.post(
    "/",
    controller.create_event
);

router.patch(
    "/:event_id",
    controller.update_event
);

router.patch(
    "/:event_id/status",
    controller.change_event_status
);

router.delete(
    "/:event_id",
    controller.delete_event
);

export default router;