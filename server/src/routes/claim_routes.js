import {
    Router
} from "express";

import rateLimit from "express-rate-limit";

import {
    auth_middleware
} from "../middlewares/auth_middleware.js";

import {
    claim_winner
} from "../services/claim_service.js";

const router = Router();

const claim_limiter = rateLimit({
    windowMs: 60000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "잠시 후 다시 시도해 주세요."
    }
});

router.use((req, res, next) => {
    res.setHeader(
        "Cache-Control",
        "no-store"
    );

    next();
});

router.use(auth_middleware);

router.post(
    "/:event_id",
    claim_limiter,
    async (req, res, next) => {
        try {
            const result = await claim_winner(
                req.params.event_id,
                req.user.id,
                req.body?.claim_code
            );

            const io = req.app.get("io");

            if (io) {
                io.to(
                    `admin:${result.event_id}`
                ).emit(
                    "winner_claimed",
                    result
                );

                io.to(
                    `participant:${result.participant_id}`
                ).emit(
                    "claim_completed",
                    {
                        event_id: result.event_id,
                        is_claimed: true,
                        claimed_at: result.claimed_at
                    }
                );
            }

            res.json({
                success: true,
                result
            });
        } catch (error) {
            next(error);
        }
    }
);

export default router;