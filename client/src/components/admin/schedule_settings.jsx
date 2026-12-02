import {
    useState
} from "react";

import {
    CalendarClock,
    Clock3,
    CalendarDays
} from "lucide-react";

import Modal from "../common/modal.jsx";
import Button from "../common/button.jsx";

import api, {
    get_error_message
} from "../../services/api.js";

function get_kst_parts(value) {
    const date = value
        ? new Date(value)
        : new Date(Date.now() + 3600000);

    const shifted_date = new Date(
        date.getTime() + 9 * 60 * 60 * 1000
    );

    const iso = shifted_date.toISOString();

    return {
        date: iso.slice(0, 10),
        time: iso.slice(11, 16)
    };
}

export function format_schedule(value) {
    if (!value) {
        return "예약 일정 없음";
    }

    return new Intl.DateTimeFormat(
        "ko-KR",
        {
            timeZone: "Asia/Seoul",
            year: "numeric",
            month: "long",
            day: "numeric",
            weekday: "short",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false
        }
    ).format(new Date(value));
}

export default function ScheduleSettings({
    event,
    on_close,
    on_saved,
    notify
}) {
    const initial = get_kst_parts(
        event.scheduled_at
    );

    const [mode, set_mode] = useState(
        event.scheduled_at
            ? "scheduled"
            : "instant"
    );

    const [date, set_date] = useState(initial.date);
    const [time, set_time] = useState(initial.time);
    const [busy, set_busy] = useState(false);
    const [error, set_error] = useState("");

    async function save_schedule(form_event) {
        form_event.preventDefault();

        if (busy) {
            return;
        }

        set_error("");

        let scheduled_at = null;

        if (mode === "scheduled") {
            const timestamp = new Date(
                `${date}T${time}:00+09:00`
            );

            if (
                !date
                || !time
                || !Number.isFinite(timestamp.getTime())
                || timestamp.getTime() <= Date.now()
            ) {
                set_error(
                    "현재 시간 이후의 날짜와 시간을 선택해 주세요."
                );

                return;
            }

            scheduled_at = timestamp.toISOString();
        }

        set_busy(true);

        try {
            const response = await api.patch(
                `/event_schedule/${event.id}`,
                {
                    mode,
                    scheduled_at
                }
            );

            on_saved(response.data.event);

            notify(
                "추첨 일정이 저장되었습니다.",
                "success"
            );

            on_close();
        } catch (request_error) {
            set_error(
                get_error_message(request_error)
            );
        } finally {
            set_busy(false);
        }
    }

    return (
        <Modal
            title="추첨 일정 설정"
            on_close={on_close}
            busy={busy}
        >
            <form
                className="schedule_form"
                onSubmit={save_schedule}
            >
                <div className="schedule_mode_grid">
                    <button
                        type="button"
                        disabled={busy}
                        aria-pressed={mode === "instant"}
                        className={
                            `schedule_mode ${
                                mode === "instant"
                                    ? "is_selected"
                                    : ""
                            }`
                        }
                        onClick={() => {
                            set_mode("instant");
                        }}
                    >
                        <Clock3 size={22} />

                        <strong>수동 추첨</strong>

                        <span>관리자가 직접 시작</span>
                    </button>

                    <button
                        type="button"
                        disabled={busy}
                        aria-pressed={mode === "scheduled"}
                        className={
                            `schedule_mode ${
                                mode === "scheduled"
                                    ? "is_selected"
                                    : ""
                            }`
                        }
                        onClick={() => {
                            set_mode("scheduled");
                        }}
                    >
                        <CalendarClock size={22} />

                        <strong>예약 추첨</strong>

                        <span>날짜와 시간 지정</span>
                    </button>
                </div>

                {mode === "scheduled" && (
                    <>
                        <div className="schedule_date_grid">
                            <label>
                                <span>추첨 날짜</span>

                                <input
                                    type="date"
                                    value={date}
                                    min={get_kst_parts(
                                        new Date().toISOString()
                                    ).date}
                                    disabled={busy}
                                    required
                                    onChange={(event) => {
                                        set_date(
                                            event.target.value
                                        );
                                    }}
                                />
                            </label>

                            <label>
                                <span>추첨 시간</span>

                                <input
                                    type="time"
                                    value={time}
                                    disabled={busy}
                                    required
                                    onChange={(event) => {
                                        set_time(
                                            event.target.value
                                        );
                                    }}
                                />
                            </label>
                        </div>

                        <div className="schedule_notice">
                            <CalendarDays size={18} />

                            <div>
                                <strong>한국 표준시 (KST)</strong>

                                <p>
                                    지정한 시간은 예약 추첨 시작
                                    예정 시간입니다.
                                </p>

                                <p>
                                    자동 추첨 엔진은 현재 개발 중입니다.
                                </p>
                            </div>
                        </div>
                    </>
                )}

                {error && (
                    <div
                        className="schedule_error"
                        role="alert"
                    >
                        {error}
                    </div>
                )}

                <div className="schedule_form_actions">
                    <Button
                        type="button"
                        variant="secondary"
                        disabled={busy}
                        onClick={on_close}
                    >
                        취소
                    </Button>

                    <Button
                        type="submit"
                        loading={busy}
                    >
                        일정 저장
                    </Button>
                </div>
            </form>
        </Modal>
    );
}