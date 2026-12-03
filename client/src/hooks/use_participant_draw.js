import {
    useEffect,
    useState
} from "react";

import {
    socket_request
} from "../services/socket.js";

export function use_participant_draw(
    socket,
    event_id,
    enabled
) {
    const [state, set_state] = useState(null);
    const [result, set_result] = useState(null);
    const [error, set_error] = useState("");
    const [offset, set_offset] = useState(0);
    const [now, set_now] = useState(Date.now());

    useEffect(() => {
        set_state(null);
        set_result(null);
        set_error("");
        set_offset(0);

        if (!socket || !event_id || !enabled) {
            return;
        }

        let disposed = false;
        let state_busy = false;
        let result_busy = false;
        let result_loaded = false;
        let latest_server_time = 0;

        async function request_result() {
            if (
                disposed
                || result_busy
                || result_loaded
                || !socket.connected
            ) {
                return;
            }

            result_busy = true;

            try {
                const response = await socket_request(
                    socket,
                    "draw_result_request"
                );

                if (
                    !disposed
                    && response.success
                    && response.result?.result !== "pending"
                ) {
                    result_loaded = true;

                    set_result(response.result);
                    set_error("");
                }
            } catch {
                // Retry during the next synchronization.
            } finally {
                result_busy = false;
            }
        }

        function apply_state(payload, round_trip = 0) {
            if (
                disposed
                || payload?.event_id !== event_id
            ) {
                return;
            }

            const server_time = Date.parse(
                payload.server_time
            );

            if (Number.isFinite(server_time)) {
                if (server_time < latest_server_time) {
                    return;
                }

                latest_server_time = server_time;

                set_offset(
                    server_time
                    + round_trip / 2
                    - Date.now()
                );
            }

            set_now(Date.now());
            set_state(payload);

            if (payload.event_status === "completed") {
                void request_result();
            }

            if (payload.draw?.status === "failed") {
                set_error(
                    "추첨이 완료되지 않았습니다. 다음 안내를 기다려 주세요."
                );
            } else {
                set_error("");
            }
        }

        async function synchronize() {
            if (
                disposed
                || state_busy
                || !socket.connected
            ) {
                return;
            }

            state_busy = true;

            const started_at = Date.now();

            try {
                const response = await socket_request(
                    socket,
                    "draw_state_request"
                );

                if (!disposed && response.success) {
                    apply_state(
                        response.state,
                        Date.now() - started_at
                    );
                }
            } catch {
                // Socket reconnect handles recovery.
            } finally {
                state_busy = false;
            }
        }

        function handle_state(payload) {
            apply_state(payload);
        }

        function handle_result(payload) {
            if (payload?.event_id !== event_id) {
                return;
            }

            void synchronize();
            void request_result();
        }

        function handle_failure(payload) {
            if (
                disposed
                || payload?.event_id !== event_id
            ) {
                return;
            }

            set_error(
                payload.message
                || "추첨이 취소되었습니다."
            );

            void synchronize();
        }

        socket.on(
            "draw_state",
            handle_state
        );

        socket.on(
            "draw_result_ready",
            handle_result
        );

        socket.on(
            "draw_failed",
            handle_failure
        );

        socket.on(
            "connect",
            synchronize
        );

        const sync_timer = setInterval(
            synchronize,
            3000
        );

        document.addEventListener(
            "visibilitychange",
            synchronize
        );

        void synchronize();

        return () => {
            disposed = true;

            clearInterval(sync_timer);

            socket.off(
                "draw_state",
                handle_state
            );

            socket.off(
                "draw_result_ready",
                handle_result
            );

            socket.off(
                "draw_failed",
                handle_failure
            );

            socket.off(
                "connect",
                synchronize
            );

            document.removeEventListener(
                "visibilitychange",
                synchronize
            );
        };
    }, [
        socket,
        event_id,
        enabled
    ]);

    const clock_interval = !enabled || result
        ? 0
        : state?.event_status === "countdown"
            ? 100
            : state?.scheduled_at
                ? 1000
                : 0;

    useEffect(() => {
        if (!clock_interval) {
            return;
        }

        let clock_timer = null;

        function update_clock() {
            set_now(Date.now());
        }

        function sync_clock() {
            if (clock_timer !== null) {
                clearInterval(clock_timer);
                clock_timer = null;
            }

            if (document.visibilityState === "visible") {
                update_clock();
                clock_timer = setInterval(
                    update_clock,
                    clock_interval
                );
            }
        }

        document.addEventListener("visibilitychange", sync_clock);
        sync_clock();

        return () => {
            if (clock_timer !== null) {
                clearInterval(clock_timer);
            }

            document.removeEventListener("visibilitychange", sync_clock);
        };
    }, [clock_interval]);

    const server_now = now + offset;

    const countdown_end = Date.parse(
        state?.draw?.countdown_ends_at || ""
    );

    const scheduled_at = Date.parse(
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
        Number.isFinite(scheduled_at)
            ? Math.max(
                0,
                scheduled_at - server_now
            )
            : null;

    return {
        state,
        result,
        error,
        countdown_remaining,
        schedule_remaining
    };
}