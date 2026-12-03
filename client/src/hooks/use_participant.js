import {
    useEffect,
    useRef,
    useState
} from "react";

import {
    create_socket,
    socket_request
} from "../services/socket.js";

import {
    get_session_token,
    create_session_token
} from "../utils/session.js";

export function use_participant(access_token) {
    const [draw_socket, set_draw_socket] = useState(null);

    const socket_ref = useRef(null);
    const join_ref = useRef(null);

    const [event, set_event] = useState(null);
    const [participant, set_participant] = useState(null);
    const [connected_count, set_connected_count] = useState(0);
    const [phase, set_phase] = useState("loading");
    const [message, set_message] = useState("");
    const [busy, set_busy] = useState(false);

    useEffect(() => {
        let disposed = false;
        let joining = false;
        let joined = false;
        let terminal = false;
        let heartbeat_busy = false;
        let preview_busy = false;

        const socket = create_socket();
        set_draw_socket(socket);

        socket_ref.current = socket;

        set_event(null);
        set_participant(null);
        set_connected_count(0);
        set_phase("loading");
        set_message("");
        set_busy(false);

        function finish(next_phase, next_message = "") {
            if (disposed) {
                return;
            }

            terminal = true;
            joined = false;

            set_message(next_message);
            set_phase(next_phase);

            socket.disconnect();
        }

        async function preview_event() {
            if (
                disposed
                || terminal
                || preview_busy
                || !socket.connected
            ) {
                return;
            }

            preview_busy = true;

            try {
                const response = await socket_request(
                    socket,
                    "event_preview",
                    {
                        access_token
                    }
                );

                if (disposed || terminal) {
                    return;
                }

                if (!response.success) {
                    if (response.code === "EVENT_NOT_FOUND") {
                        finish(
                            "error",
                            response.message
                        );

                        return;
                    }

                    set_message(
                        response.message
                        || "이벤트 정보를 확인할 수 없습니다."
                    );

                    return;
                }

                set_event(response.event);

                if (joined || joining) {
                    return;
                }

                set_message("");

                if (response.event.status === "open") {
                    set_phase("ready");
                } else {
                    set_phase("unavailable");
                }
            } catch {
                if (!disposed && !terminal && !joined) {
                    set_message(
                        "이벤트 정보를 다시 확인하고 있어요."
                    );
                }
            } finally {
                preview_busy = false;
            }
        }

        async function join_event(session_token) {
            if (
                disposed
                || terminal
                || joining
                || joined
                || !socket.connected
            ) {
                return;
            }

            joining = true;

            set_busy(true);
            set_message("");

            try {
                const response = await socket_request(
                    socket,
                    "participant_join",
                    {
                        access_token,
                        session_token
                    }
                );

                if (disposed || terminal) {
                    return;
                }

                if (!response.success) {
                    if (
                        response.code === "PARTICIPANT_ELIMINATED"
                    ) {
                        finish(
                            "eliminated",
                            response.message
                        );

                        return;
                    }

                    if (
                        response.code === "EVENT_CANCELLED"
                        || response.code === "EVENT_NOT_FOUND"
                    ) {
                        finish(
                            "error",
                            response.message
                        );

                        return;
                    }

                    if (response.code === "EVENT_NOT_OPEN") {
                        set_phase("unavailable");

                        set_message(
                            "현재 참여할 수 없는 이벤트입니다."
                        );

                        return;
                    }

                    set_message(
                        response.message
                        || "참여 처리에 실패했습니다."
                    );

                    socket.disconnect();
                    socket.connect();

                    return;
                }

                joined = true;

                set_participant(
                    response.participant
                );

                set_connected_count(
                    Number(
                        response.counts?.connected_count || 0
                    )
                );

                set_event((previous) => {
                    return {
                        ...previous,
                        id: response.participant.event_id,
                        title: response.participant.title,
                        description: response.participant.description,
                        status: response.participant.event_status,
                        registration_phase: response.participant.registration_phase ?? previous?.registration_phase,
                        winner_count: response.participant.winner_count,
                        countdown_seconds:
                            response.participant.countdown_seconds
                    };
                });

                set_phase("waiting");
            } catch {
                if (!disposed && !terminal) {
                    set_phase("reconnecting");

                    set_message(
                        "참여 상태를 다시 확인하고 있어요."
                    );

                    socket.disconnect();
                    socket.connect();
                }
            } finally {
                joining = false;

                if (!disposed) {
                    set_busy(false);
                }
            }
        }

        join_ref.current = () => {
            if (!socket.connected || terminal) {
                return;
            }

            try {
                const session_token =
                    create_session_token(
                        access_token
                    );

                join_event(session_token);
            } catch {
                set_message(
                    "브라우저 저장 공간을 사용할 수 없습니다."
                );
            }
        };

        async function handle_connect() {
            if (disposed || terminal) {
                return;
            }

            joined = false;

            try {
                const session_token =
                    get_session_token(access_token);

                if (session_token) {
                    set_phase("reconnecting");

                    await join_event(session_token);
                } else {
                    await preview_event();
                }
            } catch {
                finish(
                    "error",
                    "브라우저 저장 공간을 사용할 수 없습니다."
                );
            }
        }

        function handle_disconnect() {
            if (disposed || terminal) {
                return;
            }

            joined = false;

            set_phase("reconnecting");
        }

        function handle_connect_error() {
            if (disposed || terminal) {
                return;
            }

            set_phase("reconnecting");

            set_message(
                "서버 연결을 다시 시도하고 있어요."
            );
        }

        function handle_count(payload) {
            if (disposed || terminal) {
                return;
            }

            set_connected_count(
                Number(payload.connected_count || 0)
            );
        }

        function handle_replaced() {
            finish(
                "replaced",
                "다른 탭에서 참여 세션을 연결했습니다."
            );
        }

        async function send_heartbeat() {
            if (
                disposed
                || terminal
                || !joined
                || !socket.connected
                || heartbeat_busy
            ) {
                return;
            }

            heartbeat_busy = true;

            try {
                const response = await socket_request(
                    socket,
                    "participant_heartbeat"
                );

                if (disposed || terminal) {
                    return;
                }

                if (
                    !response.success
                    && response.code === "SESSION_INVALID"
                ) {
                    finish(
                        "eliminated",
                        "참여 연결이 만료되었습니다."
                    );
                }
            } catch {
                if (!disposed && !terminal) {
                    joined = false;

                    set_phase("reconnecting");

                    socket.disconnect();
                    socket.connect();
                }
            } finally {
                heartbeat_busy = false;
            }
        }

        function handle_visibility() {
            if (
                document.visibilityState !== "visible"
                || disposed
                || terminal
            ) {
                return;
            }

            if (!socket.connected) {
                socket.connect();

                return;
            }

            if (joined) {
                send_heartbeat();
            } else {
                preview_event();
            }
        }

        socket.on("connect", handle_connect);

        socket.on(
            "disconnect",
            handle_disconnect
        );

        socket.on(
            "connect_error",
            handle_connect_error
        );

        socket.on(
            "participant_count",
            handle_count
        );

        socket.on(
            "session_replaced",
            handle_replaced
        );

        document.addEventListener(
            "visibilitychange",
            handle_visibility
        );

        const heartbeat_timer = setInterval(
            send_heartbeat,
            5000
        );

        const preview_timer = setInterval(
            preview_event,
            5000
        );

        socket.connect();

        return () => {
            disposed = true;

            clearInterval(heartbeat_timer);
            clearInterval(preview_timer);

            document.removeEventListener(
                "visibilitychange",
                handle_visibility
            );

            socket.removeAllListeners();
            socket.disconnect();

            socket_ref.current = null;
            join_ref.current = null;
        };
    }, [access_token]);

    function join() {
        join_ref.current?.();
    }

    return {
        draw_socket,
        event,
        participant,
        connected_count,
        phase,
        message,
        busy,
        join
    };
}