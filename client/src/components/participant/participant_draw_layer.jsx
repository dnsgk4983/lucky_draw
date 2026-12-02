import ClaimTicket from "./claim_ticket.jsx";
import {
    useEffect,
    useState
} from "react";

import CountdownScreen from "./countdown_screen.jsx";
import ResultScreen from "./result_screen.jsx";
import DrawAnimation from "./draw_animation.jsx";
import DrawReveal from "./draw_reveal.jsx";

import {
    use_participant_draw
} from "../../hooks/use_participant_draw.js";

import "../../styles/_participant_draw.scss";
import "../../styles/_draw_reveal.scss";

function format_remaining(milliseconds) {
    const total = Math.max(
        0,
        Math.ceil(milliseconds / 1000)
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

function has_revealed(key) {
    try {
        return sessionStorage.getItem(key) === "true";
    } catch {
        return false;
    }
}

function save_revealed(key) {
    try {
        sessionStorage.setItem(key, "true");
    } catch {
        // Result remains available without storage.
    }
}

export default function ParticipantDrawLayer({
    socket,
    event_id,
    enabled,
    children
}) {
    const {
        state,
        result,
        error,
        countdown_remaining,
        schedule_remaining
    } = use_participant_draw(
        socket,
        event_id,
        enabled
    );

    const [revealed_key, set_revealed_key] =
        useState(null);

    const draw_id = state?.draw?.id;

    const reveal_key =
        result && draw_id
            ? `lucky_draw_reveal_${event_id}_${draw_id}_${result.participant_number}`
            : null;

    useEffect(() => {
        if (!reveal_key) {
            return;
        }

        if (has_revealed(reveal_key)) {
            set_revealed_key(reveal_key);
        }
    }, [reveal_key]);

    function complete_reveal() {
        if (!reveal_key) {
            return;
        }

        save_revealed(reveal_key);

        set_revealed_key(reveal_key);
    }

    if (!enabled) {
        return children;
    }

    if (result) {
        const already_revealed =
            !reveal_key
            || revealed_key === reveal_key
            || has_revealed(reveal_key);

        if (
            !already_revealed
            && result.result !== "eliminated"
        ) {
            return (
                <DrawReveal
                    key={reveal_key}
                    on_complete={complete_reveal}
                />
            );
        }

        return (
            <>
                <ResultScreen
                    result={result}
                />

                {result.result === "winner" && (
                    <ClaimTicket
                        socket={socket}
                        event_id={event_id}
                        initial_claimed={result.is_claimed}
                    />
                )}
            </>
        );
    }

    if (state?.event_status === "countdown") {
        return (
            <CountdownScreen
                remaining={countdown_remaining}
                duration={
                    state.draw?.countdown_seconds || 10
                }
            />
        );
    }

    if (
        state?.event_status === "drawing"
        || state?.event_status === "completed"
    ) {
        return (
            <section className="participant_draw_screen">
                <DrawAnimation />

                <h2>추첨 결과 확인 중</h2>

                <p>
                    서버에서 확정된 결과를
                    불러오고 있습니다.
                </p>
            </section>
        );
    }

    return (
        <>
            {schedule_remaining !== null && (
                <div className="participant_schedule_clock">
                    <span>예약 추첨까지</span>

                    <strong>
                        {format_remaining(
                            schedule_remaining
                        )}
                    </strong>
                </div>
            )}

            {error && (
                <div
                    className="participant_draw_notice"
                    role="alert"
                >
                    {error}
                </div>
            )}

            {children}
        </>
    );
}