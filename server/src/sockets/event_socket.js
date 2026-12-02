import {
    supabase
} from "../config/supabase.js";

import {
    get_profile
} from "../services/auth_service.js";

import {
    get_participant_counts
} from "../services/participant_service.js";

export async function broadcast_participant_counts(
    io,
    event_id
) {
    const counts = await get_participant_counts(
        event_id
    );

    io.to(`admin:${event_id}`).emit(
        "participant_counts",
        {
            event_id,
            ...counts
        }
    );

    io.to(`event:${event_id}`).emit(
        "participant_count",
        {
            event_id,
            connected_count: counts.connected_count
        }
    );
}

export function register_event_socket(io, socket) {
    let busy = false;

    socket.on(
        "admin_subscribe",
        async (payload, callback) => {
            if (typeof callback !== "function") {
                return;
            }

            if (busy) {
                callback({
                    success: false,
                    message: "요청을 처리하고 있습니다."
                });

                return;
            }

            busy = true;

            try {
                const access_token = payload?.access_token;
                const event_id = payload?.event_id;

                if (
                    typeof access_token !== "string"
                    || typeof event_id !== "string"
                    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(event_id)
                ) {
                    throw new Error("INVALID_REQUEST");
                }

                const { data, error } =
                    await supabase.auth.getUser(
                        access_token
                    );

                if (error || !data.user) {
                    throw new Error("UNAUTHORIZED");
                }

                const profile = await get_profile(
                    data.user.id
                );

                const result = await supabase
                    .from("events")
                    .select("id")
                    .eq("id", event_id)
                    .eq("owner_id", profile.id)
                    .maybeSingle();

                if (result.error || !result.data) {
                    throw new Error("FORBIDDEN");
                }

                const counts =
                    await get_participant_counts(
                        event_id
                    );

                if (!socket.connected) {
                    return;
                }

                if (socket.data.admin_event_id) {
                    await socket.leave(
                        `admin:${socket.data.admin_event_id}`
                    );
                }

                socket.data.admin_event_id = event_id;

                await socket.join(
                    `admin:${event_id}`
                );

                callback({
                    success: true,
                    event_id,
                    counts
                });
            } catch {
                callback({
                    success: false,
                    message: "이벤트 접근 권한을 확인해 주세요."
                });
            } finally {
                busy = false;
            }
        }
    );

    socket.on("admin_unsubscribe", async () => {
        if (!socket.data.admin_event_id) {
            return;
        }

        await socket.leave(
            `admin:${socket.data.admin_event_id}`
        );

        socket.data.admin_event_id = null;
    });
}