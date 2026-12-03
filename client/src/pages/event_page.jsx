import DisplayButton from "../components/admin/display_button.jsx";
import "../styles/_draw_reveal.scss";
import WinnerList from "../components/admin/winner_list.jsx";
import "../styles/_draw_controls.scss";
import DrawControls from "../components/admin/draw_controls.jsx";
import {
    useState
} from "react";

import {
    ArrowLeft,
    Pencil,
    CalendarClock,
    CalendarDays,
    Clock3,
    Gift,
    Play,
    Square,
    Trash2,
    Settings2
} from "lucide-react";

import Button from "../components/common/button.jsx";
import Modal from "../components/common/modal.jsx";

import QrPanel from "../components/admin/qr_panel.jsx";

import ParticipantPanel
    from "../components/admin/participant_panel.jsx";

import ScheduleSettings, {
    format_schedule
} from "../components/admin/schedule_settings.jsx";

import {
    status_labels
} from "../components/admin/event_card.jsx";

import {
    format_time
} from "../utils/format_time.js";

import api, {
    get_error_message
} from "../services/api.js";

import "../styles/_event_detail.scss";

export default function EventPage({
    event,
    on_back,
    on_edit,
    on_updated,
    on_deleted,
    notify
}) {
    const [busy, set_busy] = useState(false);

    const [confirmation, set_confirmation] =
        useState(null);

    const [schedule_open, set_schedule_open] =
        useState(false);

    const editable = [
        "created",
        "closed"
    ].includes(event.status);

    const persistent_registration = ["preregister", "event_day"].includes(event.registration_phase);
    const schedule_editable = [
        "created",
        "open",
        "closed"
    ].includes(event.status) && (!persistent_registration || (event.registration_phase === "event_day" && event.status === "closed"));

    const can_open = [
        "created",
        "closed"
    ].includes(event.status);

    const can_close = event.status === "open";

    const can_delete = event.status === "created";

    const actions = {
        open: {
            title: "참여 모집 시작",
            description:
                "QR 코드를 통해 참여자를 모집합니다.",
            label: "참여 시작"
        },
        close: {
            title: "참여 모집 마감",
            description:
                "신규 참여자의 등록을 차단합니다.",
            label: "모집 마감"
        },
        delete: {
            title: "이벤트 삭제",
            description:
                "이벤트를 삭제하면 복구할 수 없습니다.",
            label: "이벤트 삭제"
        }
    };

    async function execute_action() {
        if (!confirmation || busy) {
            return;
        }

        set_busy(true);

        try {
            if (confirmation === "delete") {
                await api.delete(
                    `/events/${event.id}`
                );

                notify(
                    "이벤트가 삭제되었습니다.",
                    "success"
                );

                on_deleted(event.id);
            } else {
                const response = await api.patch(
                    `/events/${event.id}/status`,
                    {
                        action: confirmation
                    }
                );

                on_updated(response.data.event);

                notify(
                    confirmation === "open"
                        ? "참여 모집을 시작했습니다."
                        : "참여 모집을 마감했습니다.",
                    "success"
                );
            }

            set_confirmation(null);
        } catch (error) {
            notify(
                get_error_message(error),
                "error"
            );
        } finally {
            set_busy(false);
        }
    }

    return (
        <div className="event_detail_page">
            <button
                type="button"
                className="event_detail_back"
                onClick={on_back}
            >
                <ArrowLeft size={17} />

                이벤트 목록
            </button>

            <header className="event_detail_heading">
                <div className="event_detail_identity">
                    <div className="event_detail_title">
                        <h1>{event.title}</h1>

                        <span
                            className={
                                `event_detail_status status_${event.status}`
                            }
                        >
                            {status_labels[event.status]
                                || event.status}
                        </span>
                    </div>

                    <p>
                        {event.description
                            || "등록된 이벤트 설명이 없습니다."}
                    </p>
                </div>

                {editable && (
                    <Button
                        variant="secondary"
                        onClick={() => {
                            on_edit(event);
                        }}
                    >
                        <Pencil size={16} />

                        이벤트 수정
                    </Button>
                )}
            </header>

            <ParticipantPanel
                event_id={event.id}
            />

            <div className="event_detail_layout">
                <div className="event_detail_main">
                    <DrawControls
                        key={event.id}
                        event={event}
                        on_updated={on_updated}
                        notify={notify}
                    />
                    <WinnerList
                        key={`winners_${event.id}`}
                        event={event}
                    />
                    <section className="event_detail_card">
                        <div className="event_detail_card_heading">
                            <div className="event_detail_card_icon">
                                <CalendarClock size={21} />
                            </div>

                            <div className="event_detail_card_title">
                                <h2>추첨 일정</h2>

                                <p>추첨 방식 및 시작 시간 관리</p>
                            </div>

                            {schedule_editable && (
                                <Button
                                    variant="secondary"
                                    onClick={() => {
                                        set_schedule_open(true);
                                    }}
                                >
                                    일정 설정
                                </Button>
                            )}
                        </div>

                        <div className="event_schedule_summary">
                            <span>
                                {event.scheduled_at
                                    ? "예약 추첨"
                                    : "수동 추첨"}
                            </span>

                            <strong>
                                {event.scheduled_at
                                    ? format_schedule(
                                        event.scheduled_at
                                    )
                                    : "관리자가 직접 추첨 시작"}
                            </strong>

                            {event.scheduled_at && (
                                <small>
                                    한국 표준시 (KST) · 자동 실행 개발 중
                                </small>
                            )}
                        </div>
                    </section>

                    <section className="event_detail_card">
                        <div className="event_detail_card_heading">
                            <div className="event_detail_card_icon">
                                <Settings2 size={21} />
                            </div>

                            <div className="event_detail_card_title">
                                <h2>이벤트 설정</h2>

                                <p>기본 추첨 정보</p>
                            </div>
                        </div>

                        <div className="event_setting_metrics">
                            <div>
                                <Gift size={20} />

                                <span>당첨 인원</span>

                                <strong>
                                    {event.winner_count}명
                                </strong>
                            </div>

                            <div>
                                <Clock3 size={20} />

                                <span>카운트다운</span>

                                <strong>
                                    {event.countdown_seconds}초
                                </strong>
                            </div>
                        </div>

                        <div className="event_detail_dates">
                            <div>
                                <span>이벤트 생성</span>

                                <strong>
                                    {format_time(event.created_at)}
                                </strong>
                            </div>

                            <div>
                                <span>모집 시작</span>

                                <strong>
                                    {format_time(event.opened_at)}
                                </strong>
                            </div>

                            <div>
                                <span>모집 마감</span>

                                <strong>
                                    {format_time(event.closed_at)}
                                </strong>
                            </div>
                        </div>
                    </section>

                    <section className="event_detail_card">
                        <div className="event_detail_card_heading">
                            <div className="event_detail_card_icon">
                                <CalendarDays size={21} />
                            </div>

                            <div className="event_detail_card_title">
                                <h2>참여 모집 관리</h2>
                                {persistent_registration && <p>{event.registration_phase === "preregister" ? "토요일 사전등록 · 종료 후 이벤트 수정에서 일요일 현장 접수로 전환해 주세요." : "일요일 현장 접수 · 기존 번호에 이어서 발급됩니다."}</p>}

                                <p>참여 등록 가능 상태를 관리합니다.</p>
                            </div>
                        </div>

                        <div className="event_recruitment_actions">
                            <DisplayButton
                                event={event}
                            />
                            {can_open && (
                                <Button
                                    onClick={() => {
                                        set_confirmation("open");
                                    }}
                                >
                                    <Play size={16} />

                                    참여 시작
                                </Button>
                            )}

                            {can_close && (
                                <Button
                                    variant="danger"
                                    onClick={() => {
                                        set_confirmation("close");
                                    }}
                                >
                                    <Square size={15} />

                                    모집 마감
                                </Button>
                            )}

                            {can_delete && (
                                <Button
                                    variant="secondary"
                                    onClick={() => {
                                        set_confirmation("delete");
                                    }}
                                >
                                    <Trash2 size={16} />

                                    이벤트 삭제
                                </Button>
                            )}

                            {!can_open
                                && !can_close
                                && !can_delete && (
                                    <span>
                                        현재 모집 상태를 변경할 수 없습니다.
                                    </span>
                                )}
                        </div>
                    </section>
                </div>

                <aside className="event_detail_side">
                    <QrPanel
                        event={event}
                        notify={notify}
                    />
                </aside>
            </div>

            {schedule_open && (
                <ScheduleSettings
                    event={event}
                    notify={notify}
                    on_saved={on_updated}
                    on_close={() => {
                        set_schedule_open(false);
                    }}
                />
            )}

            {confirmation && (
                <Modal
                    title={actions[confirmation].title}
                    busy={busy}
                    on_close={() => {
                        set_confirmation(null);
                    }}
                >
                    <div className="event_confirm_body">
                        <p>
                            {actions[confirmation].description}
                        </p>

                        <div className="schedule_form_actions">
                            <Button
                                variant="secondary"
                                disabled={busy}
                                onClick={() => {
                                    set_confirmation(null);
                                }}
                            >
                                취소
                            </Button>

                            <Button
                                variant={
                                    confirmation === "open"
                                        ? "primary"
                                        : "danger"
                                }
                                loading={busy}
                                onClick={execute_action}
                            >
                                {actions[confirmation].label}
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
}