import api from "./api.js";

import {
    create_socket,
    socket_request
} from "./socket.js";

function assert_result(condition, message) {
    if (!condition) {
        throw new Error(message);
    }
}

function create_token() {
    const bytes = new Uint8Array(32);

    window.crypto.getRandomValues(bytes);

    return Array.from(bytes)
        .map((value) => {
            return value
                .toString(16)
                .padStart(2, "0");
        })
        .join("");
}

function delay(milliseconds) {
    return new Promise((resolve) => {
        setTimeout(resolve, milliseconds);
    });
}

async function connect_socket(socket) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            cleanup();

            reject(
                new Error("소켓 연결 시간 초과")
            );
        }, 10000);

        function cleanup() {
            clearTimeout(timer);

            socket.off("connect", connected);
            socket.off("connect_error", failed);
        }

        function connected() {
            cleanup();
            resolve();
        }

        function failed(error) {
            cleanup();
            reject(error);
        }

        socket.once("connect", connected);
        socket.once("connect_error", failed);

        socket.connect();
    });
}

export const test_definitions = [
    {
        id: "authentication",
        label: "관리자 인증"
    },
    {
        id: "event_list",
        label: "이벤트 목록 조회"
    },
    {
        id: "event_create",
        label: "테스트 이벤트 생성"
    },
    {
        id: "event_update",
        label: "이벤트 설정 수정"
    },
    {
        id: "schedule",
        label: "예약 일정 저장 및 조회"
    },
    {
        id: "schedule_cancel",
        label: "예약 일정 취소"
    },
    {
        id: "draft_delete",
        label: "준비 중 이벤트 삭제"
    },
    {
        id: "socket",
        label: "Socket.IO 연결"
    },
    {
        id: "recruitment",
        label: "참여 모집 시작"
    },
    {
        id: "participant_join",
        label: "참여자 등록"
    },
    {
        id: "participant_count",
        label: "참여 인원 집계"
    },
    {
        id: "recruitment_close",
        label: "모집 마감"
    },
    {
        id: "closed_join",
        label: "마감 후 신규 참여 차단"
    },
    {
        id: "draw_start",
        label: "수동 추첨 시작"
    },
    {
        id: "draw_duplicate",
        label: "중복 추첨 차단"
    },
    {
        id: "draw_complete",
        label: "카운트다운 및 자동 추첨"
    },
    {
        id: "winner",
        label: "당첨자 DB 저장"
    },
    {
        id: "participant_result",
        label: "개인 당첨 결과 조회"
    },
    {
        id: "scheduled_draw",
        label: "예약 시간 자동 추첨"
    },
    {
        id: "disconnect",
        label: "연결 종료 및 자동 탈락"
    },
    {
        id: "claim_issue",
        label: "당첨자 수령 인증 코드 발급"
    },
    {
        id: "claim_reissue",
        label: "수령 인증 코드 재발급"
    },
    {
        id: "claim_invalidated",
        label: "이전 인증 코드 무효화"
    },
    {
        id: "claim_wrong_event",
        label: "다른 이벤트 수령 인증 차단"
    },
    {
        id: "claim_complete",
        label: "당첨 특전 수령 완료"
    },
    {
        id: "claim_duplicate",
        label: "중복 수령 차단"
    },
    {
        id: "claim_persistence",
        label: "수령 상태 DB 저장 검증"
    },
    {
        id: "display_public",
        label: "현장 화면 공개 데이터 검증"
    }
];

export async function run_dev_tests({
    access_token,
    on_update,
    on_log,
    on_event
}) {
    const sockets = [];
    const draft_ids = new Set();
    const results = {};

    let event = null;
    let draft = null;
    let scheduled_event = null;
    let disconnect_event = null;
    let participant = null;
    let participant_socket = null;
    let admin_socket = null;
    let heartbeat_timer = null;

    function report(id, status, message = "") {
        results[id] = status;

        on_update({
            id,
            status,
            message
        });
    }

    async function test(
        id,
        dependencies,
        callback
    ) {
        const blocked = dependencies.some(
            (dependency) => {
                return results[dependency] !== "passed";
            }
        );

        if (blocked) {
            report(
                id,
                "skipped",
                "선행 테스트 실패"
            );

            return false;
        }

        report(id, "running");

        const started_at = performance.now();

        try {
            await callback();

            const elapsed = Math.round(
                performance.now() - started_at
            );

            report(
                id,
                "passed",
                `${elapsed}ms`
            );

            return true;
        } catch (error) {
            const message =
                error.response?.data?.message
                || error.message
                || "알 수 없는 오류";

            report(
                id,
                "failed",
                message
            );

            return false;
        }
    }

    async function create_event(suffix) {
        const response = await api.post(
            "/events",
            {
                title:
                    `[DEV] ${suffix} ${new Date().toISOString()}`,
                description:
                    "관리자 자동 테스트 전용 이벤트",
                winner_count: 1,
                countdown_seconds: 5
            }
        );

        const created = response.data.event;

        assert_result(
            created?.id && created?.access_token,
            "이벤트 생성 응답이 올바르지 않습니다."
        );

        draft_ids.add(created.id);

        on_event(created);

        return created;
    }

    async function open_event(target) {
        const response = await api.patch(
            `/events/${target.id}/status`,
            {
                action: "open"
            }
        );

        assert_result(
            response.data.event?.status === "open",
            "모집 시작 실패"
        );

        draft_ids.delete(target.id);
    }

    async function make_socket() {
        const socket = create_socket();

        sockets.push(socket);

        await connect_socket(socket);

        return socket;
    }

    async function join_event(socket, target) {
        const response = await socket_request(
            socket,
            "participant_join",
            {
                access_token: target.access_token,
                session_token: create_token()
            }
        );

        assert_result(
            response.success
            && response.participant?.participant_id,
            response.message || "참여자 등록 실패"
        );

        return response.participant;
    }

    async function subscribe_admin(socket, target) {
        const response = await socket_request(
            socket,
            "admin_subscribe",
            {
                access_token,
                event_id: target.id
            }
        );

        assert_result(
            response.success,
            response.message || "관리자 구독 실패"
        );

        return response.counts;
    }

    async function wait_completed(
        target,
        timeout = 30000
    ) {
        const deadline = Date.now() + timeout;

        while (Date.now() < deadline) {
            const response = await api.get(
                `/draws/${target.id}/state`
            );

            const state = response.data.state;

            if (state.event_status === "completed") {
                return state;
            }

            if (state.draw?.status === "failed") {
                throw new Error(
                    "서버 추첨 처리 실패"
                );
            }

            await delay(1000);
        }

        throw new Error("추첨 완료 시간 초과");
    }

    try {
        const authenticated = await test(
            "authentication",
            [],
            async () => {
                const response = await api.get(
                    "/auth/admin_check"
                );

                assert_result(
                    response.data.success === true,
                    "최고 관리자 권한 확인 실패"
                );
            }
        );

        if (!authenticated) {
            test_definitions
                .filter((item) => {
                    return item.id !== "authentication";
                })
                .forEach((item) => {
                    report(
                        item.id,
                        "skipped",
                        "관리자 인증 실패"
                    );
                });

            return results;
        }

        await test(
            "event_list",
            ["authentication"],
            async () => {
                const response = await api.get(
                    "/events"
                );

                assert_result(
                    Array.isArray(
                        response.data.events
                    ),
                    "이벤트 목록 응답 오류"
                );
            }
        );

        await test(
            "event_create",
            ["authentication"],
            async () => {
                event = await create_event(
                    "수동 추첨"
                );
            }
        );

        await test(
            "event_update",
            ["event_create"],
            async () => {
                const response = await api.patch(
                    `/events/${event.id}`,
                    {
                        title: event.title,
                        description:
                            "자동 테스트 설정 수정 완료",
                        winner_count: 1,
                        countdown_seconds: 5
                    }
                );

                assert_result(
                    response.data.event?.description
                    === "자동 테스트 설정 수정 완료",
                    "이벤트 설정 저장 실패"
                );
            }
        );

        await test(
            "schedule",
            ["event_create"],
            async () => {
                const scheduled_at = new Date(
                    Date.now() + 3600000
                ).toISOString();

                await api.patch(
                    `/event_schedule/${event.id}`,
                    {
                        mode: "scheduled",
                        scheduled_at
                    }
                );

                const response = await api.get(
                    `/event_schedule/${event.id}`
                );

                assert_result(
                    Date.parse(
                        response.data.schedule?.scheduled_at
                    ) === Date.parse(scheduled_at),
                    "예약 시간 조회 불일치"
                );
            }
        );

        await test(
            "schedule_cancel",
            ["event_create"],
            async () => {
                const response = await api.patch(
                    `/event_schedule/${event.id}`,
                    {
                        mode: "instant",
                        scheduled_at: null
                    }
                );

                assert_result(
                    response.data.event?.scheduled_at
                    === null,
                    "예약 취소 실패"
                );
            }
        );

        await test(
            "draft_delete",
            ["authentication"],
            async () => {
                draft = await create_event(
                    "삭제 테스트"
                );

                await api.delete(
                    `/events/${draft.id}`
                );

                draft_ids.delete(draft.id);

                const response = await api.get(
                    "/events"
                );

                assert_result(
                    !response.data.events.some(
                        (item) => item.id === draft.id
                    ),
                    "삭제된 이벤트가 남아 있습니다."
                );
            }
        );

        await test(
            "socket",
            ["authentication"],
            async () => {
                admin_socket = await make_socket();

                assert_result(
                    admin_socket.connected,
                    "소켓 연결 실패"
                );
            }
        );

        await test(
            "recruitment",
            [
                "event_create",
                "schedule_cancel"
            ],
            async () => {
                await open_event(event);
            }
        );

        await test(
            "participant_join",
            [
                "recruitment",
                "socket"
            ],
            async () => {
                participant_socket =
                    await make_socket();

                participant = await join_event(
                    participant_socket,
                    event
                );

                heartbeat_timer = setInterval(
                    () => {
                        if (participant_socket.connected) {
                            participant_socket.emit(
                                "participant_heartbeat",
                                () => {}
                            );
                        }
                    },
                    5000
                );
            }
        );

        await test(
            "participant_count",
            ["participant_join"],
            async () => {
                const counts = await subscribe_admin(
                    admin_socket,
                    event
                );

                assert_result(
                    Number(counts.connected_count) === 1,
                    "실시간 참여 인원 불일치"
                );
            }
        );

        await test(
            "recruitment_close",
            ["recruitment"],
            async () => {
                const response = await api.patch(
                    `/events/${event.id}/status`,
                    {
                        action: "close"
                    }
                );

                assert_result(
                    response.data.event?.status
                    === "closed",
                    "모집 마감 실패"
                );
            }
        );

        await test(
            "closed_join",
            [
                "recruitment_close",
                "socket"
            ],
            async () => {
                const socket = await make_socket();

                const response = await socket_request(
                    socket,
                    "participant_join",
                    {
                        access_token:
                            event.access_token,
                        session_token: create_token()
                    }
                );

                assert_result(
                    response.success === false
                    && response.code === "EVENT_NOT_OPEN",
                    "마감 이벤트 신규 참여 차단 실패"
                );

                socket.disconnect();
            }
        );

        await test(
            "draw_start",
            [
                "participant_join",
                "recruitment_close"
            ],
            async () => {
                const response = await api.post(
                    `/draws/${event.id}/start`
                );

                assert_result(
                    response.data.draw?.status
                    === "countdown",
                    "추첨 시작 실패"
                );
            }
        );

        await test(
            "draw_duplicate",
            ["draw_start"],
            async () => {
                let rejected = false;

                try {
                    await api.post(
                        `/draws/${event.id}/start`
                    );
                } catch (error) {
                    rejected =
                        error.response?.status === 409;
                }

                assert_result(
                    rejected,
                    "중복 추첨이 차단되지 않았습니다."
                );
            }
        );

        await test(
            "draw_complete",
            ["draw_start"],
            async () => {
                await wait_completed(event);
            }
        );

        await test(
            "winner",
            ["draw_complete"],
            async () => {
                const response = await api.get(
                    `/draws/${event.id}/winners`
                );

                const winners =
                    response.data.winners;

                assert_result(
                    winners?.length === 1
                    && winners[0].participant_id
                        === participant.participant_id,
                    "당첨자 저장 결과 불일치"
                );
            }
        );

        await test(
            "participant_result",
            ["draw_complete"],
            async () => {
                const response = await socket_request(
                    participant_socket,
                    "draw_result_request"
                );

                assert_result(
                    response.success
                    && response.result?.result === "winner",
                    "개인 당첨 결과 조회 실패"
                );
            }
        );

        await test(
            "scheduled_draw",
            ["socket"],
            async () => {
                scheduled_event =
                    await create_event(
                        "예약 추첨"
                    );

                await open_event(scheduled_event);

                const socket = await make_socket();

                await join_event(
                    socket,
                    scheduled_event
                );

                const timer = setInterval(() => {
                    if (socket.connected) {
                        socket.emit(
                            "participant_heartbeat",
                            () => {}
                        );
                    }
                }, 5000);

                try {
                    await api.patch(
                        `/event_schedule/${scheduled_event.id}`,
                        {
                            mode: "scheduled",
                            scheduled_at: new Date(
                                Date.now() + 10000
                            ).toISOString()
                        }
                    );

                    const state = await wait_completed(
                        scheduled_event,
                        40000
                    );

                    assert_result(
                        state.draw?.draw_type
                        === "scheduled",
                        "예약 추첨 유형 불일치"
                    );
                } finally {
                    clearInterval(timer);
                    socket.disconnect();
                }
            }
        );

        await test(
            "disconnect",
            ["socket"],
            async () => {
                disconnect_event =
                    await create_event(
                        "자동 탈락"
                    );

                await open_event(disconnect_event);

                const socket = await make_socket();

                await join_event(
                    socket,
                    disconnect_event
                );

                socket.disconnect();

                const deadline =
                    Date.now() + 35000;

                while (Date.now() < deadline) {
                    const counts =
                        await subscribe_admin(
                            admin_socket,
                            disconnect_event
                        );

                    if (
                        Number(counts.eliminated_count)
                        === 1
                    ) {
                        return;
                    }

                    await delay(2000);
                }

                throw new Error(
                    "자동 탈락 시간 초과"
                );
            }
        );

        let previous_claim_code = null;
        let current_claim_code = null;
        let claim_result = null;

        async function expect_rejection(
            callback,
            expected_status
        ) {
            let rejected = false;

            try {
                await callback();
            } catch (error) {
                rejected =
                    error.response?.status
                    === expected_status;
            }

            assert_result(
                rejected,
                `예상한 HTTP ${expected_status} 응답이 반환되지 않았습니다.`
            );
        }

        await test(
            "claim_issue",
            ["participant_result"],
            async () => {
                const response = await socket_request(
                    participant_socket,
                    "claim_code_request"
                );

                assert_result(
                    response.success === true
                    && response.is_claimed === false
                    && /^[A-F0-9]{32}$/.test(
                        response.claim_code || ""
                    ),
                    "수령 인증 코드 발급 실패"
                );

                previous_claim_code =
                    response.claim_code;
            }
        );

        await test(
            "claim_reissue",
            ["claim_issue"],
            async () => {
                await delay(2200);

                const response = await socket_request(
                    participant_socket,
                    "claim_code_request"
                );

                assert_result(
                    response.success === true
                    && /^[A-F0-9]{32}$/.test(
                        response.claim_code || ""
                    )
                    && response.claim_code
                        !== previous_claim_code,
                    "인증 코드 재발급 실패"
                );

                current_claim_code =
                    response.claim_code;
            }
        );

        await test(
            "claim_invalidated",
            ["claim_reissue"],
            async () => {
                await expect_rejection(
                    () => api.post(
                        `/claims/${event.id}`,
                        {
                            claim_code:
                                previous_claim_code
                        }
                    ),
                    400
                );
            }
        );

        await test(
            "claim_wrong_event",
            [
                "claim_reissue",
                "scheduled_draw"
            ],
            async () => {
                await expect_rejection(
                    () => api.post(
                        `/claims/${scheduled_event.id}`,
                        {
                            claim_code:
                                current_claim_code
                        }
                    ),
                    400
                );
            }
        );

        await test(
            "claim_complete",
            [
                "claim_reissue",
                "claim_invalidated"
            ],
            async () => {
                const response = await api.post(
                    `/claims/${event.id}`,
                    {
                        claim_code:
                            current_claim_code
                    }
                );

                claim_result =
                    response.data.result;

                assert_result(
                    response.data.success === true
                    && claim_result?.is_claimed === true
                    && claim_result.participant_id
                        === participant.participant_id
                    && Number.isFinite(
                        Date.parse(
                            claim_result.claimed_at
                        )
                    ),
                    "수령 완료 응답 불일치"
                );
            }
        );

        await test(
            "claim_duplicate",
            ["claim_complete"],
            async () => {
                await expect_rejection(
                    () => api.post(
                        `/claims/${event.id}`,
                        {
                            claim_code:
                                current_claim_code
                        }
                    ),
                    409
                );
            }
        );

        await test(
            "claim_persistence",
            ["claim_complete"],
            async () => {
                const response = await api.get(
                    `/draws/${event.id}/winners`
                );

                const winner =
                    response.data.winners.find(
                        (item) => {
                            return item.participant_id
                                === participant.participant_id;
                        }
                    );

                assert_result(
                    winner?.is_claimed === true
                    && Number.isFinite(
                        Date.parse(winner.claimed_at)
                    )
                    && Date.parse(winner.claimed_at)
                        === Date.parse(
                            claim_result.claimed_at
                        ),
                    "DB 수령 기록 불일치"
                );

                const participant_response =
                    await socket_request(
                        participant_socket,
                        "draw_result_request"
                    );

                assert_result(
                    participant_response.success
                    && participant_response.result?.is_claimed
                        === true,
                    "참여자 수령 상태 불일치"
                );

                const issued_response =
                    await socket_request(
                        participant_socket,
                        "claim_code_request"
                    );

                assert_result(
                    issued_response.success
                    && issued_response.is_claimed
                    && !issued_response.claim_code,
                    "수령 완료 후 코드 재발급 차단 실패"
                );
            }
        );

        await test(
            "display_public",
            ["draw_complete"],
            async () => {
                const base_url =
                    import.meta.env.VITE_API_URL
                        .replace(/\/+$/, "");

                const response = await fetch(
                    `${base_url}/api/display/${encodeURIComponent(event.access_token)}`,
                    {
                        cache: "no-store",
                        credentials: "omit",
                        signal: AbortSignal.timeout(10000)
                    }
                );

                assert_result(
                    response.ok,
                    `현장 화면 API 오류: ${response.status}`
                );

                const payload =
                    await response.json();

                assert_result(
                    payload.success === true
                    && payload.event?.status
                        === "completed"
                    && payload.draw?.status
                        === "completed"
                    && payload.winners?.length === 1,
                    "현장 화면 추첨 상태 불일치"
                );

                assert_result(
                    String(
                        payload.winners[0].participant_number
                    ) === String(
                        participant.participant_number
                    ),
                    "현장 화면 당첨 번호 불일치"
                );

                const forbidden_keys = new Set([
                    "owner_id",
                    "participant_id",
                    "session_token",
                    "session_token_hash",
                    "verification_code",
                    "verification_code_hash",
                    "claim_code",
                    "connection_id",
                    "access_token",
                    "refresh_token",
                    "password",
                    "email",
                    "account_id"
                ]);

                function inspect_public_data(value) {
                    if (
                        !value
                        || typeof value !== "object"
                    ) {
                        return;
                    }

                    for (
                        const [key, child]
                        of Object.entries(value)
                    ) {
                        assert_result(
                            !forbidden_keys.has(key),
                            `공개 API에 비공개 필드 노출: ${key}`
                        );

                        inspect_public_data(child);
                    }
                }

                inspect_public_data(payload);
            }
        );
    } finally {
        clearInterval(heartbeat_timer);

        sockets.forEach((socket) => {
            socket.removeAllListeners();
            socket.disconnect();
        });

        for (const event_id of draft_ids) {
            try {
                await api.delete(
                    `/events/${event_id}`
                );
            } catch {
                on_log(
                    `준비 이벤트 정리 실패: ${event_id}`
                );
            }
        }

        for (const target of [
            event,
            scheduled_event,
            disconnect_event
        ]) {
            if (!target) {
                continue;
            }

            try {
                const response = await api.get(
                    `/events/${target.id}`
                );

                if (
                    response.data.event?.status
                    === "open"
                ) {
                    await api.patch(
                        `/events/${target.id}/status`,
                        {
                            action: "close"
                        }
                    );
                }
            } catch {
                on_log(
                    `테스트 이벤트 상태 확인 필요: ${target.id}`
                );
            }
        }

        on_log(
            "테스트 연결 종료 및 준비 이벤트 정리 완료"
        );

        on_log(
            "시작된 DEV 이벤트는 검증 기록으로 유지됩니다."
        );
    }

    return results;
}