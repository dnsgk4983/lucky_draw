import {
    expire_participants
} from "./participant_service.js";

import {
    broadcast_participant_counts
} from "../sockets/event_socket.js";

export function start_heartbeat_service(io) {
    let running = false;

    const timer = setInterval(async () => {
        if (running) {
            return;
        }

        running = true;

        try {
            const expired = await expire_participants();

            for (const item of expired) {
                await broadcast_participant_counts(
                    io,
                    item.event_id
                );
            }
        } catch (error) {
            console.error(
                "[HEARTBEAT SERVICE]",
                error.message
            );
        } finally {
            running = false;
        }
    }, 2000);

    timer.unref();

    console.log(
        "[HEARTBEAT] Participant expiration service ready."
    );

    return () => {
        clearInterval(timer);
    };
}