import Modal from "../components/common/modal.jsx";
import ParticipantDrawLayer from "../components/participant/participant_draw_layer.jsx";
import {
    useLayoutEffect,
    useRef,
    useState
} from "react";

import { useParams } from "react-router-dom";

import {
    Sparkles,
    Ticket,
    Clock3,
    WifiOff,
    CircleAlert,
    CircleCheck,
    RefreshCw,
    Gift
} from "lucide-react";

import gsap from "gsap";

import {
    use_participant
} from "../hooks/use_participant.js";

import "../styles/_participant.scss";

export default function ParticipantPage() {
    const { access_token } = useParams();

    const root_ref = useRef(null);
    const [notice_choice, set_notice_choice] = useState(null);

    const notice_open = notice_choice?.token === access_token
        ? notice_choice.open
        : true;

    const {
        draw_socket,
        event,
        participant,
        phase,
        message,
        busy,
        join
    } = use_participant(access_token);

    const persistent_registration = ["preregister", "event_day"].includes(event?.registration_phase);
    const is_preregistration = event?.registration_phase === "preregister";

    const participant_number = participant?.participant_number;
    const formatted_number = participant_number == null
        ? ""
        : String(participant_number).padStart(4, "0");

    function set_notice_open(open) {
        set_notice_choice({
            token: access_token,
            open
        });
    }

    function confirm_join() {
        if (phase === "ready" && !busy) {
            join();
        }
    }

    useLayoutEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
        }

        const context = gsap.context(() => {
            gsap.fromTo(
                ".participant_content",
                {
                    opacity: 0,
                    y: 9
                },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.35,
                    ease: "power3.out",
                    clearProps: "transform,opacity"
                }
            );

            if (phase === "waiting") {
                gsap.fromTo(
                    ".participant_ticket",
                    {
                        opacity: 0,
                        y: -10,
                        scaleY: 0.94
                    },
                    {
                        opacity: 1,
                        y: 0,
                        scaleY: 1,
                        transformOrigin: "top center",
                        duration: 0.42,
                        ease: "power2.out",
                        clearProps: "transform,opacity,transformOrigin"
                    }
                );

                gsap.fromTo(
                    ".participant_number_digit",
                    {
                        y: -18,
                        opacity: 0
                    },
                    {
                        y: 0,
                        opacity: 1,
                        duration: 0.43,
                        delay: 0.14,
                        stagger: 0.055,
                        ease: "back.out(1.15)",
                        clearProps: "transform,opacity"
                    }
                );
            }
        }, root_ref);

        return () => {
            context.revert();
        };
    }, [phase]);

    function render_content() {
        switch (phase) {
            case "loading":
                return (
                    <>
                        <div className="participant_symbol">
                            <RefreshCw className="participant_spin" />
                        </div>

                        <h1>행운을 준비하고 있어요</h1>

                        <p>이벤트 정보를 불러오는 중입니다.</p>
                    </>
                );

            case "ready":
                return (
                    <>
                        <div className="participant_status">
                            <span />
                            {is_preregistration ? "사전등록 중" : "참여 모집 중"}
                        </div>

                        <div className="participant_symbol">
                            <Gift />
                        </div>

                        <div className="participant_eyebrow">
                            YOU ARE INVITED
                        </div>

                        <h1>{event?.title}</h1>

                        <p>
                            {event?.description
                                || "이벤트에 참여하고 행운을 기다려 보세요."}
                        </p>

                        <div className="participant_metrics">
                            <div className="participant_metric">
                                <Gift />

                                <span>당첨 인원</span>

                                <strong>
                                    {event?.winner_count}명
                                </strong>
                            </div>

                            <div className="participant_metric">
                                <Clock3 />

                                <span>카운트다운</span>

                                <strong>
                                    {event?.countdown_seconds}초
                                </strong>
                            </div>
                        </div>
                    </>
                );

            case "waiting":
                return (
                    <>
                        <div className="participant_status">
                            <span />
                            참여 완료
                        </div>

                        <div className="participant_event_title">
                            {event?.title}
                        </div>

                        <div className="participant_ticket">
                            <div className="participant_ticket_header">
                                <Ticket size={18} />

                                LUCKY TICKET
                            </div>

                            <div className="participant_ticket_body">
                                <span>나의 참여 번호</span>

                                <strong className="participant_number">
                                    <span className="participant_number_readable">
                                        {formatted_number || "—"}
                                    </span>

                                    {Array.from(formatted_number || "—", (digit, index) => (
                                        <span
                                            aria-hidden="true"
                                            className="participant_number_digit"
                                            key={index}
                                        >
                                            {digit}
                                        </span>
                                    ))}
                                </strong>

                                <div className="participant_ticket_confirm">
                                    <CircleCheck size={14} />

                                    참여 등록 완료
                                </div>
                            </div>

                            <div
                                className="participant_ticket_footer"
                                aria-hidden="true"
                            />
                        </div>

                        <div
                            className="participant_action participant_action_waiting participant_waiting_state"
                            role="status"
                        >
                            <span className="participant_live_dot" />

                            추첨 대기 중
                        </div>

                        <p className="participant_notice">
                            {persistent_registration
                                ? "등록은 유지돼요. 발표할 때 같은 브라우저에서 다시 확인해 주세요."
                                : "브라우저 데이터를 지우지 말고 추첨까지 화면을 유지해 주세요."}
                        </p>
                    </>
                );

            case "reconnecting":
                return (
                    <>
                        <div className="participant_symbol">
                            <RefreshCw className="participant_spin" />
                        </div>

                        <h1>다시 연결하고 있어요</h1>

                        <p>
                            네트워크 연결을 확인하고 있습니다.
                            <br />
                            잠시만 기다려 주세요.
                        </p>
                    </>
                );

            case "unavailable":
                return (
                    <>
                        <div className="participant_symbol">
                            <Clock3 />
                        </div>

                        <h1>
                            {event?.status === "created"
                                ? "아직 시작 전이에요"
                                : "현재 참여할 수 없어요"}
                        </h1>

                        <p>
                            {event?.title
                                || "이벤트 참여 상태를 확인하고 있습니다."}
                        </p>

                        <p>
                            모집이 시작되면 참여할 수 있어요.
                        </p>
                    </>
                );

            case "replaced":
                return (
                    <>
                        <div className="participant_symbol participant_symbol_muted">
                            <WifiOff />
                        </div>

                        <h1>다른 탭에서 참여 중이에요</h1>

                        <p>
                            가장 최근에 연결한 탭에서
                            <br />
                            참여를 계속해 주세요.
                        </p>
                    </>
                );

            case "eliminated":
                return (
                    <>
                        <div className="participant_symbol participant_symbol_muted">
                            <Ticket />
                        </div>

                        <h1>참여가 종료되었어요</h1>

                        <p>
                            연결 유지 시간이 초과되어
                            <br />
                            추첨 대상에서 제외되었습니다.
                        </p>
                    </>
                );

            default:
                return (
                    <>
                        <div className="participant_symbol participant_symbol_muted">
                            <CircleAlert />
                        </div>

                        <h1>이벤트를 확인해 주세요</h1>

                        <p>
                            올바른 QR 코드로 접속해 주세요.
                        </p>
                    </>
                );
        }
    }

    function render_footer() {
        if (phase === "ready") {
            return (
                <button
                    type="button"
                    className="participant_action"
                    disabled={busy}
                    onClick={() => {
                        set_notice_open(true);
                    }}
                >
                    {busy
                        ? "참여 등록 중..."
                        : is_preregistration ? "사전등록하기" : persistent_registration ? "대기번호 받기" : "이벤트 참여하기"}

                    <Sparkles size={19} />
                </button>
            );
        }

        if (
            phase === "reconnecting"
            || phase === "loading"
        ) {
            return (
                <div className="participant_action participant_action_waiting">
                    <RefreshCw
                        size={17}
                        className="participant_spin"
                    />

                    연결 확인 중
                </div>
            );
        }

        if (phase === "unavailable") {
            return (
                <div className="participant_action participant_action_waiting">
                    <Clock3 size={17} />

                    참여 모집 대기 중
                </div>
            );
        }

        return null;
    }

    return (
        <main
            ref={root_ref}
            className="participant_page"
        >
            {phase === "ready" && notice_open && (
                <Modal
                    title="참여 전 꼭 확인해 주세요"
                    on_close={() => {
                        set_notice_open(false);
                    }}
                    busy={busy}
                >
                    <div className="participant_join_notice">
                        <p className="participant_join_warning">
                            브라우저 데이터를 삭제하면 대기번호를 복구할 수 없으며,
                            이로 인한 참여 정보 삭제는 운영진이 책임지지 않습니다.
                        </p>

                        <ul>
                            <li>참여 번호는 확인 버튼을 누른 뒤 발급됩니다.</li>
                            <li>{persistent_registration
                                ? "탭을 닫아도 자격이 유지돼요. 같은 브라우저에서 결과를 확인하세요."
                                : "탭을 닫거나 연결이 끊기면 추첨 대상에서 제외될 수 있어요."}</li>
                        </ul>

                        <button
                            className="participant_action"
                            type="button"
                            disabled={busy}
                            aria-busy={busy}
                            onClick={confirm_join}
                        >
                            {busy ? "참여 등록 중..." : "확인하고 참여하기"}

                            {busy ? (
                                <RefreshCw
                                    className="participant_spin"
                                    size={19}
                                    aria-hidden="true"
                                />
                            ) : (
                                <Sparkles size={19} aria-hidden="true" />
                            )}
                        </button>

                        {message && (
                            <p className="participant_join_error" role="alert">
                                {message}
                            </p>
                        )}
                    </div>
                </Modal>
            )}

            <div
                className="participant_decoration participant_decoration_top"
                aria-hidden="true"
            />

            <div
                className="participant_decoration participant_decoration_bottom"
                aria-hidden="true"
            />

            <div className="participant_shell">
                <header className="participant_header">
                    <div className="participant_brand">
                        <div className="participant_brand_icon">
                            <Sparkles size={19} />
                        </div>

                        <span>LUCKY DRAW</span>
                    </div>

                    <span className="participant_header_label">
                        LIVE EVENT
                    </span>
                </header>

                <section
                    className="participant_content"
                    aria-live="polite"
                >
                    <ParticipantDrawLayer
                        socket={draw_socket}
                        event_id={participant?.event_id || event?.id}
                        enabled={phase === "waiting"}
                    >
                    {render_content()}

                    {message && (
                        <div className="participant_message">
                            {message}
                        </div>
                    )}
                </ParticipantDrawLayer>
                </section>

                <footer className="participant_footer">
                    {render_footer()}

                    <span className="participant_copyright">
                        A little luck, a special moment.
                    </span>
                </footer>
            </div>
        </main>
    );
}