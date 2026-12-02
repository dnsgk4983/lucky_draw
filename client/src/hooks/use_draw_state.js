import {
    useCallback,
    useEffect,
    useState
} from "react";

import api from "../services/api.js";

export function use_draw_state(event_id) {
    const [state, set_state] = useState(null);
    const [offset, set_offset] = useState(0);
    const [now, set_now] = useState(Date.now());
    const [connected, set_connected] = useState(false);

    const refresh = useCallback(async () => {
        const started_at = Date.now();

        const response = await api.get(
            `/draws/${event_id}/state`
        );

        const received_at = Date.now();
        const next_state = response.data.state;

        const server_time = Date.parse(
            next_state.server_time
        );

        if (Number.isFinite(server_time)) {
            set_offset(
                server_time
                - (started_at + received_at) / 2
            );
        }

        set_state(next_state);
        set_connected(true);

        return next_state;
    }, [event_id]);

    useEffect(() => {
        let disposed = false;
        let loading = false;

        set_state(null);
        set_connected(false);

        async function synchronize() {
            if (disposed || loading) {
                return;
            }

            loading = true;

            try {
                await refresh();
            } catch {
                if (!disposed) {
                    set_connected(false);
                }
            } finally {
                loading = false;
            }
        }

        void synchronize();

        const sync_timer = setInterval(
            synchronize,
            1500
        );

        const clock_timer = setInterval(() => {
            set_now(Date.now());
        }, 100);

        document.addEventListener(
            "visibilitychange",
            synchronize
        );

        return () => {
            disposed = true;

            clearInterval(sync_timer);
            clearInterval(clock_timer);

            document.removeEventListener(
                "visibilitychange",
                synchronize
            );
        };
    }, [refresh]);

    const server_now = now + offset;

    const countdown_end = Date.parse(
        state?.draw?.countdown_ends_at || ""
    );

    const scheduled_time = Date.parse(
        state?.scheduled_at || ""
    );

    const countdown_remaining =
        Number.isFinite(countdown_end)
            ? Math.max(
                0,
                countdown_end - server_now
            )
            : 0;

    const schedule_remaining =
        Number.isFinite(scheduled_time)
            ? Math.max(
                0,
                scheduled_time - server_now
            )
            : 0;

    return {
        state,
        connected,
        refresh,
        countdown_remaining,
        schedule_remaining
    };
}