import {
    useLayoutEffect,
    useRef
} from "react";

import {
    Users,
    Radio,
    WifiOff,
    UserMinus
} from "lucide-react";

import gsap from "gsap";

import {
    use_participant_counts
} from "../../hooks/use_participant_counts.js";

function AnimatedNumber({ value }) {
    const number_ref = useRef(null);
    const current_ref = useRef({
        value: 0
    });

    useLayoutEffect(() => {
        if (value === null || value === undefined) {
            return;
        }

        const animation = gsap.to(
            current_ref.current,
            {
                value: Number(value),
                duration: 0.4,
                ease: "power2.out",
                onUpdate: () => {
                    if (number_ref.current) {
                        number_ref.current.textContent =
                            Math.round(
                                current_ref.current.value
                            ).toLocaleString("ko-KR");
                    }
                }
            }
        );

        return () => {
            animation.kill();
        };
    }, [value]);

    return (
        <strong ref={number_ref}>
            {value === null || value === undefined
                ? "-"
                : Math.round(
                    current_ref.current.value
                ).toLocaleString("ko-KR")}
        </strong>
    );
}

export default function ParticipantPanel({ event_id }) {
    const {
        counts,
        connected
    } = use_participant_counts(event_id);

    const items = [
        {
            label: "전체 참여자",
            value: counts?.total_count,
            icon: Users,
            type: "total"
        },
        {
            label: "현재 접속",
            value: counts?.connected_count,
            icon: Radio,
            type: "connected"
        },
        {
            label: "복구 대기",
            value: counts?.disconnected_count,
            icon: WifiOff,
            type: "disconnected"
        },
        {
            label: "참여 탈락",
            value: counts?.eliminated_count,
            icon: UserMinus,
            type: "eliminated"
        }
    ];

    return (
        <section className="live_participant_panel">
            <div className="live_panel_heading">
                <div>
                    <h2>실시간 참여 현황</h2>

                    <p>이벤트 참여자의 연결 상태를 확인합니다.</p>
                </div>

                <div
                    className={
                        `live_connection_status ${
                            connected
                                ? "is_connected"
                                : ""
                        }`
                    }
                >
                    <span />

                    {connected
                        ? "실시간 연결"
                        : "연결 확인 중"}
                </div>
            </div>

            <div className="live_metric_grid">
                {items.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.type}
                            className={
                                `live_metric live_metric_${item.type}`
                            }
                        >
                            <div className="live_metric_label">
                                <div className="live_metric_icon">
                                    <Icon size={19} />
                                </div>

                                <span>{item.label}</span>
                            </div>

                            <div className="live_metric_value">
                                <AnimatedNumber
                                    value={item.value}
                                />

                                <span>명</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}