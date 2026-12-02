import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState
} from "react";

import {
    useParams
} from "react-router-dom";

import {
    Ticket,
    Users,
    Trophy,
    Maximize,
    Minimize,
    Radio,
    Clock3,
    Sparkles,
    Moon,
    Sun
} from "lucide-react";

import gsap from "gsap";
import QRCode from "qrcode";

import {
    use_display
} from "../hooks/use_display.js";

import "../../src/styles/_display.scss";

function format_remaining(milliseconds) {
    const total = Math.max(
        0,
        Math.ceil(
            (milliseconds || 0) / 1000
        )
    );

    const days = Math.floor(
        total / 86400
    );

    const hours = Math.floor(
        total % 86400 / 3600
    );

    const minutes = Math.floor(
        total % 3600 / 60
    );

    const seconds = total % 60;

    const time = [
        hours,
        minutes,
        seconds
    ].map((value) => {
        return String(value).padStart(2, "0");
    }).join(":");

    return days > 0
        ? `${days}일 ${time}`
        : time;
}

function format_number(value) {
    return value === null
        || value === undefined
        ? "-"
        : String(value).padStart(4, "0");
}

function get_display_theme() {
    try {
        return localStorage.getItem(
            "lucky_draw_display_theme"
        ) === "light"
            ? "light"
            : "dark";
    } catch {
        return "dark";
    }
}

function WinnerBoard({
    winners,
    draw_id
}) {
    const root_ref = useRef(null);

    const page_size = 12;

    const [page, set_page] = useState(0);
    const [revealed, set_revealed] = useState(0);

    const page_count = Math.max(
        1,
        Math.ceil(winners.length / page_size)
    );

    const visible_winners = winners.slice(
        page * page_size,
        (page + 1) * page_size
    );

    useEffect(() => {
        set_page(0);
        set_revealed(0);
    }, [draw_id]);

    useEffect(() => {
        if (
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            set_revealed(winners.length);
            return;
        }

        const timer = setInterval(() => {
            set_revealed((previous) => {
                return Math.min(
                    winners.length,
                    previous + 1
                );
            });
        }, 160);

        return () => {
            clearInterval(timer);
        };
    }, [winners.length, draw_id]);

    useEffect(() => {
        if (page_count <= 1) {
            return;
        }

        const timer = setInterval(() => {
            set_page((previous) => {
                return (
                    previous + 1
                ) % page_count;
            });
        }, 6500);

        return () => {
            clearInterval(timer);
        };
    }, [page_count, draw_id]);

    useLayoutEffect(() => {
        if (
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            return;
        }

        const context = gsap.context(() => {
            gsap.fromTo(
                ".display_winner_card",
                {
                    opacity: 0,
                    y: 16
                },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.45,
                    stagger: 0.06,
                    ease: "power2.out",
                    clearProps: "transform,opacity"
                }
            );
        }, root_ref);

        return () => {
            context.revert();
        };
    }, [page, draw_id]);

    return (
        <section
            ref={root_ref}
            className="display_winner_board"
        >
            <div className="display_result_heading">
                <div className="display_trophy">
                    <Trophy />
                </div>

                <span>CONGRATULATIONS</span>

                <h2>당첨을 축하합니다!</h2>

                <p>
                    총 {winners.length.toLocaleString("ko-KR")}명의
                    행운의 주인공
                </p>
            </div>

            <div
                className={
                    `display_winner_grid ${
                        visible_winners.length === 1
                            ? "is_single"
                            : ""
                    }`
                }
            >
                {visible_winners.map(
                    (winner, index) => {
                        const visible =
                            page * page_size + index
                            < revealed;

                        return (
                            <div
                                key={winner.winner_order}
                                className="display_winner_card"
                            >
                                <span>
                                    WINNER {
                                        String(
                                            winner.winner_order
                                        ).padStart(2, "0")
                                    }
                                </span>

                                <strong>
                                    {visible
                                        ? format_number(
                                            winner.participant_number
                                        )
                                        : "····"}
                                </strong>
                            </div>
                        );
                    }
                )}
            </div>

            {page_count > 1 && (
                <div className="display_pagination">
                    {page + 1} / {page_count}
                </div>
            )}

            <p className="display_result_notice">
                당첨자는 개인 참여 화면에서
                수령 인증 QR을 발급해 주세요.
            </p>
        </section>
    );
}

export default function DisplayPage() {
    const {
        access_token
    } = useParams();

    const {
        data,
        connected,
        error,
        countdown_remaining,
        schedule_remaining
    } = use_display(access_token);

    const [qr, set_qr] = useState("");

    const [theme, set_theme] = useState(
        get_display_theme
    );

    const [fullscreen, set_fullscreen] =
        useState(false);

    const [fullscreen_error, set_fullscreen_error] =
        useState("");

    const root_ref = useRef(null);
    const number_ref = useRef(null);

    const status = data?.event?.status;

    const seconds = Math.max(
        0,
        Math.ceil(
            (countdown_remaining || 0) / 1000
        )
    );

    const countdown_progress = Math.min(
        1,
        (countdown_remaining || 0)
        / Math.max(
            1000,
            (data?.draw?.countdown_seconds || 10)
            * 1000
        )
    );

    const is_countdown =
        status === "countdown";

    const is_drawing =
        status === "drawing"
        || (
            is_countdown
            && seconds === 0
        );

    const is_completed =
        status === "completed";

    useEffect(() => {
        let disposed = false;

        const url = new URL(
            window.location.href
        );

        url.search = "";

        url.hash =
            `/join/${encodeURIComponent(access_token)}`;

        QRCode.toDataURL(
            url.toString(),
            {
                width: 1024,
                margin: 4,
                errorCorrectionLevel: "M",
                color: {
                    dark: "#17151f",
                    light: "#ffffff"
                }
            }
        ).then((value) => {
            if (!disposed) {
                set_qr(value);
            }
        }).catch(() => {
            if (!disposed) {
                set_qr("");
            }
        });

        return () => {
            disposed = true;
        };
    }, [access_token]);

    useEffect(() => {
        document.body.classList.add(
            "display_mode"
        );

        function handle_fullscreen() {
            set_fullscreen(
                Boolean(
                    document.fullscreenElement
                )
            );
        }

        document.addEventListener(
            "fullscreenchange",
            handle_fullscreen
        );

        return () => {
            document.body.classList.remove(
                "display_mode"
            );

            document.removeEventListener(
                "fullscreenchange",
                handle_fullscreen
            );
        };
    }, []);

    useLayoutEffect(() => {
        if (
            !root_ref.current
            || window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            return;
        }

        const context = gsap.context(() => {
            gsap.fromTo(
                ".display_stage",
                {
                    opacity: 0,
                    y: 12
                },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.55,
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
        if (
            !number_ref.current
            || window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            return;
        }

        const animation = gsap.fromTo(
            number_ref.current,
            {
                scale: 1.09,
                opacity: 0.7
            },
            {
                scale: 1,
                opacity: 1,
                duration: 0.4,
                ease: "power3.out"
            }
        );

        return () => {
            animation.kill();
        };
    }, [seconds]);

    function toggle_theme() {
        const next_theme =
            theme === "dark"
                ? "light"
                : "dark";

        set_theme(next_theme);

        try {
            localStorage.setItem(
                "lucky_draw_display_theme",
                next_theme
            );
        } catch {
            // Keep the theme for this session.
        }
    }

    async function toggle_fullscreen() {
        set_fullscreen_error("");

        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else if (
                root_ref.current?.requestFullscreen
            ) {
                await root_ref.current
                    .requestFullscreen();
            } else {
                set_fullscreen_error(
                    "브라우저의 전체 화면 기능을 사용해 주세요."
                );
            }
        } catch {
            set_fullscreen_error(
                "전체 화면 전환을 사용할 수 없습니다."
            );
        }
    }

    const status_labels = {
        created: "모집 준비 중",
        open: "참여 모집 중",
        closed: "참여 모집 마감",
        countdown: "추첨 시작 임박",
        drawing: "추첨 진행 중",
        completed: "추첨 완료",
        cancelled: "이벤트 종료"
    };

    return (
        <main
            ref={root_ref}
            className={
                `display_page display_theme_${theme}`
            }
        >
            <header className="display_header">
                <div className="display_brand">
                    <div className="display_brand_icon">
                        <Ticket />
                    </div>

                    <div>
                        <strong>LUCKY DRAW</strong>

                        <span>LIVE EVENT</span>
                    </div>
                </div>

                <div className="display_header_right">
                    <div
                        className={
                            `display_connection ${
                                connected
                                    ? "is_connected"
                                    : ""
                            }`
                        }
                    >
                        <Radio />

                        {connected
                            ? "LIVE"
                            : "연결 확인 중"}
                    </div>

                    <button
                        type="button"
                        title="테마 전환"
                        aria-label="테마 전환"
                        onClick={toggle_theme}
                    >
                        {theme === "dark"
                            ? <Sun />
                            : <Moon />}
                    </button>

                    <button
                        type="button"
                        title="전체 화면 전환"
                        aria-label="전체 화면 전환"
                        onClick={toggle_fullscreen}
                    >
                        {fullscreen
                            ? <Minimize />
                            : <Maximize />}
                    </button>
                </div>
            </header>

            {!data ? (
                <section className="display_stage display_loading">
                    <div className="display_loading_spinner" />

                    <h2>
                        {error
                            || "현장 화면을 준비하고 있습니다."}
                    </h2>
                </section>
            ) : (
                <div className="display_body">
                    <div className="display_event_title">
                        <span>
                            {status_labels[status]
                                || status}
                        </span>

                        <h1>{data.event.title}</h1>
                    </div>

                    <div className="display_stage">
                        {is_completed ? (
                            <WinnerBoard
                                winners={data.winners}
                                draw_id={data.draw?.id}
                            />
                        ) : is_drawing ? (
                            <section className="display_drawing">
                                <div className="display_drawing_orbit">
                                    <Sparkles />
                                </div>

                                <h2>
                                    행운의 주인공을 찾는 중
                                </h2>

                                <p>
                                    잠시 후 추첨 결과가 공개됩니다.
                                </p>
                            </section>
                        ) : is_countdown ? (
                            <section className="display_countdown">
                                <span>
                                    THE MOMENT OF LUCK
                                </span>

                                <div className="display_countdown_ring">
                                    <svg
                                        viewBox="0 0 240 240"
                                        aria-hidden="true"
                                    >
                                        <circle
                                            className="display_ring_track"
                                            cx="120"
                                            cy="120"
                                            r="108"
                                        />

                                        <circle
                                            className="display_ring_fill"
                                            cx="120"
                                            cy="120"
                                            r="108"
                                            pathLength="100"
                                            strokeDasharray="100"
                                            strokeDashoffset={
                                                100
                                                - countdown_progress * 100
                                            }
                                        />
                                    </svg>

                                    <strong ref={number_ref}>
                                        {seconds}
                                    </strong>
                                </div>

                                <h2>추첨 시작까지</h2>
                            </section>
                        ) : (
                            <section className="display_recruitment">
                                <div className="display_information">
                                    <div className="display_information_title">
                                        <span>LUCKY MOMENT</span>

                                        <h2>
                                            {status === "open"
                                                ? "행운에 도전하세요!"
                                                : status === "created"
                                                    ? "이벤트 준비 중"
                                                    : status === "cancelled"
                                                        ? "이벤트가 종료되었습니다."
                                                        : "참여 모집이 마감되었습니다."}
                                        </h2>

                                        {data.event.description && (
                                            <p>
                                                {data.event.description}
                                            </p>
                                        )}
                                    </div>

                                    <div className="display_metrics">
                                        <div>
                                            <Users />

                                            <span>현재 접속</span>

                                            <strong>
                                                {data.counts.connected_count.toLocaleString("ko-KR")}

                                                <small>명</small>
                                            </strong>
                                        </div>

                                        <div>
                                            <Trophy />

                                            <span>당첨 인원</span>

                                            <strong>
                                                {data.event.winner_count}

                                                <small>명</small>
                                            </strong>
                                        </div>
                                    </div>

                                    {schedule_remaining !== null && (
                                        <div className="display_schedule">
                                            <Clock3 />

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
                                </div>

                                <div className="display_qr_panel">
                                    {status === "open" && qr ? (
                                        <>
                                            <div className="display_qr_frame">
                                                <img
                                                    src={qr}
                                                    alt="이벤트 참여 QR 코드"
                                                />
                                            </div>

                                            <h3>
                                                QR 코드를 스캔하세요
                                            </h3>

                                            <p>
                                                스마트폰으로 간편하게 참여
                                            </p>
                                        </>
                                    ) : (
                                        <>
                                            <div className="display_waiting_symbol">
                                                <Clock3 />
                                            </div>

                                            <h3>
                                                {status_labels[status]}
                                            </h3>

                                            <p>
                                                현장 안내를 기다려 주세요.
                                            </p>
                                        </>
                                    )}
                                </div>
                            </section>
                        )}
                    </div>
                </div>
            )}

            <footer className="display_footer">
                <span>
                    A little luck, a special moment.
                </span>

                <span>
                    LUCKY DRAW
                </span>
            </footer>

            {data && !connected && (
                <div className="display_connection_notice">
                    서버 연결을 복구하고 있습니다.
                    마지막으로 확인된 정보입니다.
                </div>
            )}

            {fullscreen_error && (
                <div className="display_connection_notice">
                    {fullscreen_error}
                </div>
            )}
        </main>
    );
}