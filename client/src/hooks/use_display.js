import {
    useEffect,
    useState
} from "react";

export function use_display(access_token) {
    const [data, set_data] = useState(null);
    const [connected, set_connected] = useState(false);
    const [error, set_error] = useState("");
    const [offset, set_offset] = useState(0);
    const [now, set_now] = useState(Date.now());

    useEffect(() => {
        let disposed = false;
        let busy = false;
        let controller = null;

        set_data(null);
        set_error("");
        set_connected(false);

        async function synchronize() {
            if (disposed || busy) {
                return;
            }

            busy = true;

            controller = new AbortController();

            const timeout = setTimeout(() => {
                controller?.abort();
            }, 10000);

            const started_at = Date.now();

            try {
                const base_url =
                    import.meta.env.VITE_API_URL
                        .replace(/\/+$/, "");

                const response = await fetch(
                    `${base_url}/api/display/${encodeURIComponent(access_token)}`,
                    {
                        signal: controller.signal,
                        cache: "no-store"
                    }
                );

                const payload =
                    await response.json();

                if (!response.ok || !payload.success) {
                    throw new Error(
                        payload.message
                        || "현장 화면을 불러오지 못했습니다."
                    );
                }

                if (disposed) {
                    return;
                }

                const received_at = Date.now();

                const server_time = Date.parse(
                    payload.server_time
                );

                if (Number.isFinite(server_time)) {
                    set_offset(
                        server_time
                        - (started_at + received_at) / 2
                    );
                }

                set_data(payload);
                set_connected(true);
                set_error("");
            } catch (request_error) {
                if (!disposed) {
                    set_connected(false);

                    set_error(
                        request_error.name === "AbortError"
                            ? "서버 응답을 기다리고 있습니다."
                            : request_error.message
                    );
                }
            } finally {
                clearTimeout(timeout);

                busy = false;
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

            controller?.abort();

            clearInterval(sync_timer);
            clearInterval(clock_timer);

            document.removeEventListener(
                "visibilitychange",
                synchronize
            );
        };
    }, [access_token]);

    const server_now = now + offset;

    function get_remaining(value) {
        const timestamp = Date.parse(value || "");

        return Number.isFinite(timestamp)
            ? Math.max(
                0,
                timestamp - server_now
            )
            : null;
    }

    return {
        data,
        connected,
        error,

        countdown_remaining: get_remaining(
            data?.draw?.countdown_ends_at
        ),

        schedule_remaining: get_remaining(
            data?.event?.scheduled_at
        )
    };
}