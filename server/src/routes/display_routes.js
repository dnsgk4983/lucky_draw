import {
    Router
} from "express";

import rateLimit from "express-rate-limit";

import {
    supabase
} from "../config/supabase.js";

import {
    get_draw_state
} from "../services/draw_service.js";

import {
    get_participant_counts
} from "../services/participant_service.js";

const router = Router();

const uuid_pattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.use(rateLimit({
    windowMs: 60000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false
}));

router.use((req, res, next) => {
    res.setHeader(
        "Cache-Control",
        "no-store"
    );

    next();
});

router.get(
    "/:access_token",
    async (req, res, next) => {
        try {
            const access_token =
                req.params.access_token;

            if (!uuid_pattern.test(access_token)) {
                return res.status(400).json({
                    success: false,
                    message: "잘못된 이벤트 주소입니다."
                });
            }

            const {
                data: event,
                error: event_error
            } = await supabase
                .from("events")
                .select(
                    "id,title,description,status,winner_count,countdown_seconds,scheduled_at"
                )
                .eq(
                    "access_token",
                    access_token
                )
                .maybeSingle();

            if (event_error) {
                throw event_error;
            }

            if (!event) {
                return res.status(404).json({
                    success: false,
                    message: "이벤트를 찾을 수 없습니다."
                });
            }

            const [
                state,
                counts
            ] = await Promise.all([
                get_draw_state(event.id),
                get_participant_counts(event.id)
            ]);

            let winners = [];

            if (
                state.event_status === "completed"
                && state.draw?.status === "completed"
            ) {
                const {
                    data: rows,
                    error: winner_error
                } = await supabase
                    .from("winners")
                    .select(
                        "participant_id,winner_order"
                    )
                    .eq("event_id", event.id)
                    .eq("draw_id", state.draw.id)
                    .order("winner_order", {
                        ascending: true
                    })
                    .range(0, 999);

                if (winner_error) {
                    throw winner_error;
                }

                const {
                    data: participants,
                    error: participant_error
                } = await supabase
                    .from("participants")
                    .select(
                        "id,participant_number"
                    )
                    .eq("event_id", event.id)
                    .eq("status", "winner")
                    .range(0, 999);

                if (participant_error) {
                    throw participant_error;
                }

                const numbers = new Map(
                    (participants || []).map(
                        (participant) => [
                            participant.id,
                            participant.participant_number
                        ]
                    )
                );

                winners = (rows || []).map(
                    (winner) => ({
                        winner_order:
                            winner.winner_order,

                        participant_number:
                            numbers.get(
                                winner.participant_id
                            ) ?? null
                    })
                );
            }

            res.json({
                success: true,

                event: {
                    title: event.title,
                    description: event.description,
                    status: state.event_status,
                    winner_count: event.winner_count,
                    scheduled_at: state.scheduled_at
                },

                counts: {
                    connected_count:
                        Number(
                            counts.connected_count || 0
                        ),

                    total_count:
                        Number(
                            counts.total_count || 0
                        )
                },

                draw: state.draw
                    ? {
                        id: state.draw.id,

                        status: state.draw.status,

                        countdown_seconds:
                            state.draw.countdown_seconds,

                        countdown_ends_at:
                            state.draw.countdown_ends_at,

                        completed_at:
                            state.draw.completed_at
                    }
                    : null,

                winners,

                server_time:
                    new Date().toISOString()
            });
        } catch (error) {
            next(error);
        }
    }
);

export default router;