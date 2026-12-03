import {
    useLayoutEffect,
    useRef,
    useState
} from "react";

import {
    Play,
    Timer,
    Trophy,
    CalendarClock,
    CircleAlert,
    Radio
} from "lucide-react";

import gsap from "gsap";

import Button from "../common/button.jsx";
import Modal from "../common/modal.jsx";

import api, {
    get_error_message
} from "../../services/api.js";

import {
    use_draw_state
} from "../../hooks/use_draw_state.js";

function format_remaining(milliseconds) {
    const total = Math.max(
        0,
        Math.ceil(milliseconds / 1000)
    );

    const days = Math.floor(total / 86400);

    const hours = Math.floor(
        (total % 86400) / 3600
    );

    const minutes = Math.floor(
        (total % 3600) / 60
    );

    const seconds = total % 60;

    const parts = [
        hours,
        minutes,
        seconds
    ].map((value) => {
        return String(value).padStart(2, "0");
    });

    if (days > 0) {
        return `${days}일 ${parts.join(":")}`;
    }

    if (hours > 0) {
        return parts.join(":");
    }

    return parts.slice(1).join(":");
}

export default function DrawControls({
    event,
    on_updated,
    notify
}) {
    const {
        state,
        connected,
        refresh,
        countdown_remaining,
        schedule_remaining
    } = use_draw_state(event.id);

    const [confirmation, set_confirmation] =
        useState(false);

    const [busy, set_busy] = useState(false);
    const [error, set_error] = useState("");

    const root_ref = useRef(null);
    const number_ref = useRef(null);
    const previous_status = useRef(event.status);

    const status =
        state?.event_status || event.status;

    const draw = state?.draw;

    const countdown =
        status === "countdown";

    const drawing =
        status === "drawing";

    const completed =
        status === "completed";

    const scheduled =
        Boolean(state?.scheduled_at);

    const failed =
        draw?.status === "failed"
        && status === "closed";

    const registration_phase = event.registration_phase ?? "live";
    const can_start =
        connected
        && (registration_phase === "live"
            ? ["open", "closed"].includes(status)
            : registration_phase === "event_day" && status === "closed")
        && !busy;

    const seconds = Math.ceil(
        countdown_remaining / 1000
    );

    const total_duration = Math.max(
        1000,
        (draw?.countdown_seconds || 10) * 1000
    );

    const progress = Math.min(
        1,
        countdown_remaining / total_duration
    );

    useLayoutEffect(() => {
        if (!number_ref.current || !countdown) {
            return;
        }

        const animation = gsap.fromTo(
            number_ref.current,
            {
                scale: 1.08,
                opacity: 0.65
            },
            {
                scale: 1,
                opacity: 1,
                duration: 0.32,
                ease: "power2.out"
            }
        );

        return () => {
            animation.kill();
        };
    }, [seconds, countdown]);

    useLayoutEffect(() => {
        if (!root_ref.current) {
            return;
        }

        const context = gsap.context(() => {
            gsap.fromTo(
                ".draw_control_content",
                {
                    opacity: 0,
                    y: 6
                },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.3,
                    ease: "power2.out",
                    clearProps: "transform,opacity"
                }
            );
        }, root_ref);

        return () => {
            context.revert();
        };
    }, [status]);

    useLayoutEffect(() => {
        if (!state) {
            return;
        }

        if (
            previous_status.current
            === state.event_status
        ) {
            return;
        }

        previous_status.current =
            state.event_status;

        let disposed = false;

        async function update_event() {
            try {
                const response = await api.get(
                    `/events/${event.id}`
                );

                if (!disposed) {
                    on_updated(response.data.event);
                }
            } catch {
                // The next synchronization restores state.
            }
        }

        void update_event();

        return () => {
            disposed = true;
        };
    }, [
        state?.event_status,
        event.id,
        on_updated
    ]);

    async function start_draw() {
        if (!can_start) {
            return;
        }

        set_busy(true);
        set_error("");

        try {
            await api.post(
                `/draws/${event.id}/start`
            );

            set_confirmation(false);

            notify(
                "추첨을 시작했습니다.",
                "success"
            );

            await refresh();
        } catch (request_error) {
            set_error(
                get_error_message(request_error)
            );
        } finally {
            set_busy(false);
        }
    }

    return (
        <section
            ref={root_ref}
            className="event_detail_card draw_control_panel"
        >
            <div className="event_detail_card_heading">
                <div className="event_detail_card_icon">
                    <Timer size={21} />
                </div>

                <div className="event_detail_card_title">
                    <h2>추첨 진행</h2>

                    <p>실시간 추첨 상태 및 실행 관리</p>
                </div>

                <div className="draw_connection">
                    <Radio size={14} />

                    <span>
                        {connected
                            ? "서버 연결"
                            : "연결 확인 중"}
                    </span>
                </div>
            </div>

            <div className="draw_control_content">
                {countdown ? (
                    <div className="draw_countdown">
                        <span className="draw_stage_label">
                            추첨 시작까지
                        </span>

                        <strong ref={number_ref}>
                            {format_remaining(
                                countdown_remaining
                            )}
                        </strong>

                        <div className="draw_progress_track">
                            <div
                                className="draw_progress_fill"
                                style={{
                                    transform:
                                        `scaleX(${progress})`
                                }}
                            />
                        </div>

                        <p>
                            {seconds > 0
                                ? "카운트다운 종료 후 자동으로 추첨합니다."
                                : "서버에서 당첨자를 선정하고 있습니다."}
                        </p>
                    </div>
                ) : drawing ? (
                    <div className="draw_state_message">
                        <div className="draw_spinner" />

                        <h3>당첨자 선정 중</h3>

                        <p>
                            잠시만 기다려 주세요.
                        </p>
                    </div>
                ) : completed ? (
                    <div className="draw_state_message">
                        <div className="draw_complete_icon">
                            <Trophy size={30} />
                        </div>

                        <h3>추첨이 완료되었습니다.</h3>

                        <p>
                            당첨 결과가 서버에 저장되었습니다.
                        </p>
                    </div>
                ) : (
                    <>
                        {scheduled && (
                            <div className="draw_schedule_timer">
                                <CalendarClock size={23} />

                                <div>
                                    <span>
                                        예약 추첨까지
                                    </span>

                                    <strong>
                                        {format_remaining(
                                            schedule_remaining
                                        )}
                                    </strong>
                                </div>
                            </div>
                        )}

                        {failed && (
                            <div
                                className="draw_failure_notice"
                                role="alert"
                            >
                                <CircleAlert size={18} />

                                <span>
                                    이전 추첨이 실패했습니다.
                                    참여 인원을 확인해 주세요.
                                </span>
                            </div>
                        )}

                        <div className="draw_ready_information">
                            <div>
                                <span>당첨 인원</span>

                                <strong>
                                    {event.winner_count}명
                                </strong>
                            </div>

                            <div>
                                <span>카운트다운</span>

                                <strong>
                                    {event.countdown_seconds}초
                                </strong>
                            </div>
                        </div>

                        <Button
                            className="draw_start_button"
                            disabled={!can_start}
                            onClick={() => {
                                set_error("");
                                set_confirmation(true);
                            }}
                        >
                            <Play size={17} />

                            지금 추첨 시작
                        </Button>

                        <p className="draw_control_hint">
                            {status === "created"
                                ? "참여 모집을 먼저 시작해 주세요."
                                : registration_phase === "preregister"
                                    ? "일요일 현장 접수로 전환한 뒤 모집을 마감해 주세요."
                                    : registration_phase === "event_day"
                                        ? (status === "closed" ? "등록한 사람은 탭을 닫았어도 추첨 대상입니다." : "현장 접수를 마감한 뒤 발표할 수 있어요.")
                                        : "추첨을 시작하면 신규 참여가 자동으로 마감됩니다."}
                        </p>
                    </>
                )}
            </div>

            {confirmation && (
                <Modal
                    title="추첨을 시작할까요?"
                    busy={busy}
                    on_close={() => {
                        set_confirmation(false);
                    }}
                >
                    <div className="draw_confirm_content">
                        <p>
                            참여 모집을 마감하고
                            {event.countdown_seconds}초 후
                            {event.winner_count}명의
                            당첨자를 선정합니다.
                        </p>

                        {scheduled && (
                            <p>
                                예약 시간보다 먼저
                                추첨을 시작하게 됩니다.
                            </p>
                        )}

                        {error && (
                            <div
                                className="draw_failure_notice"
                                role="alert"
                            >
                                <CircleAlert size={18} />

                                <span>{error}</span>
                            </div>
                        )}

                        <div className="schedule_form_actions">
                            <Button
                                variant="secondary"
                                disabled={busy}
                                onClick={() => {
                                    set_confirmation(false);
                                }}
                            >
                                취소
                            </Button>

                            <Button
                                loading={busy}
                                disabled={!can_start && !busy}
                                onClick={start_draw}
                            >
                                추첨 시작
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}
        </section>
    );
}