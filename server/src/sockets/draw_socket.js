import {
    get_draw_state,
    get_participant_result
} from "../services/draw_service.js";

import {
    broadcast_participant_counts
} from "./event_socket.js";

export async function broadcast_draw_state(
    io,
    event_id
) {
    const state = await get_draw_state(
        event_id
    );

    io.to(`event:${event_id}`).emit(
        "draw_state",
        state
    );

    io.to(`admin:${event_id}`).emit(
        "draw_state",
        state
    );

    return state;
}

export async function broadcast_draw_result(
    io,
    event_id
) {
    const state = await broadcast_draw_state(
        io,
        event_id
    );

    io.to(`event:${event_id}`).emit(
        "draw_result_ready",
        {
            event_id,
            status: state.event_status
        }
    );

    await broadcast_participant_counts(
        io,
        event_id
    );
}

export function broadcast_draw_failure(
    io,
    event_id,
    code
) {
    const payload = {
        event_id,
        code,
        message: code === "NOT_ENOUGH_PARTICIPANTS"
            ? "유효 참여 인원이 부족하여 추첨이 취소되었습니다."
            : "추첨을 완료하지 못했습니다."
    };

    io.to(`event:${event_id}`).emit(
        "draw_failed",
        payload
    );

    io.to(`admin:${event_id}`).emit(
        "draw_failed",
        payload
    );
}

export function register_draw_socket(
    io,
    socket
) {
    let last_state_request = 0;
    let last_result_request = 0;

    socket.on(
        "draw_state_request",
        async (ack) => {
            if (typeof ack !== "function") {
                return;
            }

            const event_id =
                socket.data.event_id;

            if (!event_id) {
                ack({
                    success: false,
                    code: "NOT_JOINED"
                });

                return;
            }

            const now = Date.now();

            if (
                now - last_state_request < 1000
            ) {
                ack({
                    success: false,
                    code: "RATE_LIMITED"
                });

                return;
            }

            last_state_request = now;

            try {
                const state =
                    await get_draw_state(
                        event_id
                    );

                ack({
                    success: true,
                    state
                });
            } catch {
                ack({
                    success: false,
                    code: "DRAW_STATE_ERROR"
                });
            }
        }
    );

    socket.on(
        "draw_result_request",
        async (ack) => {
            if (typeof ack !== "function") {
                return;
            }

            const event_id =
                socket.data.event_id;

            const participant_id =
                socket.data.participant_id;

            if (!event_id || !participant_id) {
                ack({
                    success: false,
                    code: "NOT_JOINED"
                });

                return;
            }

            const now = Date.now();

            if (
                now - last_result_request < 1000
            ) {
                ack({
                    success: false,
                    code: "RATE_LIMITED"
                });

                return;
            }

            last_result_request = now;

            try {
                const result =
                    await get_participant_result(
                        event_id,
                        participant_id
                    );

                ack({
                    success: true,
                    result
                });
            } catch {
                ack({
                    success: false,
                    code: "DRAW_RESULT_ERROR"
                });
            }
        }
    );
}