import {
    useEffect,
    useState
} from "react";

import {
    create_socket,
    socket_request
} from "../services/socket.js";

import { use_auth_store } from "../stores/auth_store.js";

export function use_participant_counts(event_id) {
    const [counts, set_counts] = useState(null);
    const [connected, set_connected] = useState(false);

    useEffect(() => {
        let disposed = false;
        let subscribing = false;

        const socket = create_socket();

        set_counts(null);
        set_connected(false);

        function update_counts(payload) {
            if (
                disposed
                || payload.event_id !== event_id
            ) {
                return;
            }

            set_counts(payload);
        }

        async function subscribe() {
            if (
                disposed
                || subscribing
                || !socket.connected
            ) {
                return;
            }

            subscribing = true;

            try {
                const session =
                    use_auth_store.getState().session;

                if (!session?.access_token) {
                    set_connected(false);
                    return;
                }

                const response = await socket_request(
                    socket,
                    "admin_subscribe",
                    {
                        event_id,
                        access_token: session.access_token
                    }
                );

                if (disposed) {
                    return;
                }

                if (!response.success) {
                    set_connected(false);
                    return;
                }

                set_counts(response.counts);
                set_connected(true);
            } catch {
                if (!disposed) {
                    set_connected(false);
                }
            } finally {
                subscribing = false;
            }
        }

        socket.on("connect", subscribe);

        socket.on(
            "participant_counts",
            update_counts
        );

        socket.on("disconnect", () => {
            if (!disposed) {
                set_connected(false);
            }
        });

        socket.on("connect_error", () => {
            if (!disposed) {
                set_connected(false);
            }
        });

        const refresh_timer = setInterval(
            subscribe,
            10000
        );

        socket.connect();

        return () => {
            disposed = true;

            clearInterval(refresh_timer);

            socket.removeAllListeners();
            socket.disconnect();
        };
    }, [event_id]);

    return {
        counts,
        connected
    };
}