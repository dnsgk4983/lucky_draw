import {
    join_event,
    disconnect_participant,
    participant_heartbeat,
    get_public_event,
    get_participant_counts
} from "../services/participant_service.js";

import {
    broadcast_participant_counts
} from "./event_socket.js";

function send_error(callback, error) {
    callback({
        success: false,
        code: error.code || "INTERNAL_ERROR",
        message: error.code
            ? error.message
            : "요청 처리에 실패했습니다."
    });
}

export function register_participant_socket(io, socket) {
    let join_busy = false;
    let heartbeat_busy = false;
    let last_heartbeat = 0;
    let last_preview = 0;

    socket.on(
        "event_preview",
        async (payload, callback) => {
            if (typeof callback !== "function") {
                return;
            }

            const now = Date.now();

            if (now - last_preview < 1000) {
                callback({
                    success: false,
                    message: "잠시 후 다시 시도해 주세요."
                });

                return;
            }

            last_preview = now;

            try {
                const event = await get_public_event(
                    payload?.access_token
                );

                callback({
                    success: true,
                    event
                });
            } catch (error) {
                send_error(callback, error);
            }
        }
    );

    socket.on(
        "participant_join",
        async (payload, callback) => {
            if (typeof callback !== "function") {
                return;
            }

            if (
                join_busy
                || socket.data.participant_id
            ) {
                callback({
                    success: false,
                    code: "ALREADY_JOINED",
                    message: "이미 참여 요청이 처리되었습니다."
                });

                return;
            }

            join_busy = true;

            try {
                const participant = await join_event(
                    payload?.access_token,
                    payload?.session_token,
                    socket.id
                );

                if (!socket.connected) {
                    await disconnect_participant(
                        socket.id
                    );

                    await broadcast_participant_counts(
                        io,
                        participant.event_id
                    );

                    return;
                }

                socket.data.participant_id =
                    participant.participant_id;

                socket.data.event_id =
                    participant.event_id;

                await socket.join(
                    `event:${participant.event_id}`
                );

                await socket.join(
                    `participant:${participant.participant_id}`
                );

                const duplicate_sockets = await io
                    .in(
                        `participant:${participant.participant_id}`
                    )
                    .fetchSockets();

                for (const duplicate of duplicate_sockets) {
                    if (duplicate.id === socket.id) {
                        continue;
                    }

                    duplicate.emit(
                        "session_replaced",
                        {
                            message: "다른 탭에서 참여 세션을 연결했습니다."
                        }
                    );

                    duplicate.disconnect(true);
                }

                const counts =
                    await get_participant_counts(
                        participant.event_id
                    );

                callback({
                    success: true,
                    participant,
                    counts
                });

                await broadcast_participant_counts(
                    io,
                    participant.event_id
                );
            } catch (error) {
                send_error(callback, error);
            } finally {
                join_busy = false;
            }
        }
    );

    socket.on(
        "participant_heartbeat",
        async (callback) => {
            if (typeof callback !== "function") {
                return;
            }

            if (!socket.data.participant_id) {
                callback({
                    success: false,
                    code: "NOT_JOINED"
                });

                return;
            }

            const now = Date.now();

            if (
                heartbeat_busy
                || now - last_heartbeat < 3000
            ) {
                callback({
                    success: false,
                    code: "RATE_LIMITED"
                });

                return;
            }

            heartbeat_busy = true;
            last_heartbeat = now;

            try {
                const valid =
                    await participant_heartbeat(
                        socket.data.participant_id,
                        socket.id
                    );

                if (!valid) {
                    callback({
                        success: false,
                        code: "SESSION_INVALID"
                    });

                    socket.disconnect(true);

                    return;
                }

                callback({
                    success: true,
                    server_time: Date.now()
                });
            } catch (error) {
                send_error(callback, error);
            } finally {
                heartbeat_busy = false;
            }
        }
    );

    socket.on("disconnect", async () => {
        if (!socket.data.participant_id) {
            return;
        }

        try {
            const event_id =
                await disconnect_participant(
                    socket.id
                );

            if (event_id) {
                await broadcast_participant_counts(
                    io,
                    event_id
                );
            }
        } catch (error) {
            console.error(
                "[PARTICIPANT DISCONNECT]",
                error.message
            );
        }
    });
}