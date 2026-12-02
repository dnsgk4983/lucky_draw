import {
    useState
} from "react";

import {
    Terminal,
    Play,
    CircleCheck,
    CircleX,
    CircleDashed,
    LoaderCircle,
    MinusCircle,
    FlaskConical,
    RotateCcw
} from "lucide-react";

import Button from "../common/button.jsx";
import Modal from "../common/modal.jsx";

import { use_auth_store } from "../../stores/auth_store.js";

import {
    test_definitions,
    run_dev_tests
} from "../../services/dev_test_service.js";

const status_labels = {
    pending: "대기",
    running: "검사 중",
    passed: "통과",
    failed: "실패",
    skipped: "건너뜀"
};

const status_icons = {
    pending: CircleDashed,
    running: LoaderCircle,
    passed: CircleCheck,
    failed: CircleX,
    skipped: MinusCircle
};

export default function DevPanel({
    on_close
}) {
    const [running, set_running] =
        useState(false);

    const [results, set_results] =
        useState({});

    const [logs, set_logs] =
        useState([]);

    const [events, set_events] =
        useState([]);

    const [finished, set_finished] =
        useState(false);

    const passed = Object.values(results)
        .filter((item) => {
            return item.status === "passed";
        }).length;

    const failed = Object.values(results)
        .filter((item) => {
            return item.status === "failed";
        }).length;

    const skipped = Object.values(results)
        .filter((item) => {
            return item.status === "skipped";
        }).length;

    const progress = (
        (passed + failed + skipped)
        / test_definitions.length
    ) * 100;

    async function execute_tests() {
        if (running) {
            return;
        }

        const auth = use_auth_store.getState();

        if (
            auth.profile?.role !== "super_admin"
            || !auth.session?.access_token
        ) {
            return;
        }

        set_running(true);
        set_finished(false);
        set_results({});
        set_events([]);
        set_logs([]);

        try {
            await run_dev_tests({
                access_token:
                    auth.session.access_token,

                on_update: (result) => {
                    set_results((previous) => ({
                        ...previous,
                        [result.id]: result
                    }));
                },

                on_log: (message) => {
                    set_logs((previous) => [
                        ...previous,
                        message
                    ]);
                },

                on_event: (event) => {
                    set_events((previous) => [
                        ...previous,
                        event
                    ]);
                }
            });

            set_finished(true);
        } catch (error) {
            set_logs((previous) => [
                ...previous,
                error.message
            ]);
        } finally {
            set_running(false);
        }
    }

    function reset_results() {
        set_results({});
        set_logs([]);
        set_events([]);
        set_finished(false);
    }

    return (
        <Modal
            title="개발자 테스트 센터"
            busy={running}
            on_close={on_close}
        >
            <div className="dev_panel">
                <div className="dev_panel_intro">
                    <div className="dev_panel_symbol">
                        <FlaskConical size={24} />
                    </div>

                    <div>
                        <strong>
                            시스템 통합 테스트
                        </strong>

                        <p>
                            실제 API, DB 및 소켓 기능을
                            순서대로 검증합니다.
                        </p>
                    </div>
                </div>

                <div className="dev_panel_notice">
                    별도의 [DEV] 이벤트를 생성합니다.
                    기존 운영 이벤트는 변경하지 않습니다.
                    시작된 테스트 이벤트는 DB에 남습니다.
                    테스트 중에는 페이지를 유지해 주세요.
                </div>

                <div className="dev_summary_grid">
                    <div>
                        <span>전체</span>

                        <strong>
                            {test_definitions.length}
                        </strong>
                    </div>

                    <div>
                        <span>통과</span>

                        <strong className="dev_passed">
                            {passed}
                        </strong>
                    </div>

                    <div>
                        <span>실패</span>

                        <strong className="dev_failed">
                            {failed}
                        </strong>
                    </div>
                </div>

                <div className="dev_progress">
                    <div
                        style={{
                            width: `${progress}%`
                        }}
                    />
                </div>

                <div className="dev_test_list">
                    {test_definitions.map((item) => {
                        const result = results[item.id];

                        const status =
                            result?.status || "pending";

                        const Icon =
                            status_icons[status];

                        return (
                            <div
                                key={item.id}
                                className={
                                    `dev_test_item dev_status_${status}`
                                }
                            >
                                <Icon
                                    size={17}
                                    className={
                                        status === "running"
                                            ? "dev_spin"
                                            : ""
                                    }
                                />

                                <div className="dev_test_name">
                                    <strong>
                                        {item.label}
                                    </strong>

                                    {result?.message && (
                                        <small>
                                            {result.message}
                                        </small>
                                    )}
                                </div>

                                <span>
                                    {status_labels[status]}
                                </span>
                            </div>
                        );
                    })}
                </div>

                {finished && (
                    <div className="dev_final_result">
                        {passed === test_definitions.length
                            ? "현재 구현된 자동 테스트 전체 통과"
                            : `통과 ${passed} / 실패 ${failed} / 건너뜀 ${skipped}`}
                    </div>
                )}

                {events.length > 0 && (
                    <details className="dev_details">
                        <summary>
                            생성된 테스트 이벤트
                        </summary>

                        {events.map((event) => (
                            <div key={event.id}>
                                <strong>
                                    {event.title}
                                </strong>

                                <small>
                                    {event.id}
                                </small>
                            </div>
                        ))}
                    </details>
                )}

                {logs.length > 0 && (
                    <div className="dev_logs">
                        <Terminal size={16} />

                        {logs.map((message, index) => (
                            <p key={index}>
                                {message}
                            </p>
                        ))}
                    </div>
                )}

                <div className="dev_pending_notice">
                    <strong>추후 검증 항목</strong>

                    <p>
                        참여자 화면 시각 검수,
                        추첨 애니메이션 및 카메라 스캔,
                        대형 화면 렌더링 및 부하 테스트
                    </p>
                </div>

                <div className="dev_panel_actions">
                    <Button
                        variant="secondary"
                        disabled={running}
                        onClick={reset_results}
                    >
                        <RotateCcw size={16} />

                        초기화
                    </Button>

                    <Button
                        loading={running}
                        onClick={execute_tests}
                    >
                        <Play size={16} />

                        전체 테스트 실행
                    </Button>
                </div>
            </div>
        </Modal>
    );
}