import React, {
    useState
} from "react";

import Button from "../common/button.jsx";
import Input from "../common/input.jsx";
import Modal from "../common/modal.jsx";

import api, {
    get_error_message
} from "../../services/api.js";

export default function EventSettings({
    event,
    on_close,
    on_saved
}) {
    const [title, set_title] = useState(
        event?.title || ""
    );

    const [description, set_description] = useState(
        event?.description || ""
    );

    const [winner_count, set_winner_count] = useState(
        event?.winner_count || 1
    );

    const [countdown_seconds, set_countdown_seconds] = useState(
        event?.countdown_seconds || 10
    );

    const [registration_phase, set_registration_phase] = useState(event?.registration_phase || "live");
    const [busy, set_busy] = useState(false);
    const [error, set_error] = useState("");

    async function handle_submit(submit_event) {
        submit_event.preventDefault();

        if (busy) {
            return;
        }

        set_busy(true);
        set_error("");

        const payload = {
            title: title.trim(),
            description: description.trim(),
            winner_count: Number(winner_count),
            countdown_seconds: Number(countdown_seconds),
            registration_phase
        };

        try {
            const response = event
                ? await api.patch(
                    `/events/${event.id}`,
                    payload
                )
                : await api.post(
                    "/events",
                    payload
                );

            on_saved(response.data.event);
        } catch (error) {
            set_error(
                get_error_message(error)
            );
        } finally {
            set_busy(false);
        }
    }

    return (
        <Modal
            title={event ? "이벤트 수정" : "새 이벤트 만들기"}
            description="이벤트 운영에 필요한 기본 정보를 설정해 주세요."
            busy={busy}
            on_close={on_close}
        >
            <form
                className="workspace_form"
                onSubmit={handle_submit}
            >
                <Input
                    label="이벤트 제목"
                    value={title}
                    maxLength={100}
                    placeholder="이벤트 이름을 입력해 주세요."
                    required
                    onChange={(event) => {
                        set_title(event.target.value);
                    }}
                />

                <label className="workspace_field">
                    <span>이벤트 설명</span>

                    <textarea
                        value={description}
                        maxLength={1000}
                        rows={4}
                        placeholder="참여자에게 안내할 내용을 입력해 주세요."
                        onChange={(event) => {
                            set_description(event.target.value);
                        }}
                    />

                    <small>
                        {description.length} / 1000
                    </small>
                </label>

                <label className="workspace_field">
                    <span>접수 방식</span>
                    <select value={registration_phase} onChange={(change) => set_registration_phase(change.target.value)}>
                        {(!event || event.status === "created" || event.registration_phase === "live" || !event.registration_phase) &&
                            <option value="live">실시간 · 접속자만 추첨</option>
                        }
                        {(!event || event.status === "created" || event.registration_phase === "preregister") &&
                            <option value="preregister">토요일 · 사전등록</option>
                        }
                        {(!event || event.status === "created" || ["preregister", "event_day"].includes(event.registration_phase)) &&
                            <option value="event_day">일요일 · 현장 접수</option>
                        }
                    </select>
                    {registration_phase !== "live" && <p className="confirmation_text">같은 행사와 QR을 사용하면 토요일 번호 다음부터 이어서 발급돼요. 일요일에는 모집을 마감한 뒤 발표해 주세요.</p>}
                </label>

                <div className="form_columns">
                    <Input
                        label="당첨 인원"
                        type="number"
                        min={1}
                        max={1000}
                        value={winner_count}
                        required
                        onChange={(event) => {
                            set_winner_count(event.target.value);
                        }}
                    />

                    <Input
                        label="카운트다운 (초)"
                        type="number"
                        min={1}
                        max={300}
                        value={countdown_seconds}
                        required
                        onChange={(event) => {
                            set_countdown_seconds(
                                event.target.value
                            );
                        }}
                    />
                </div>

                {error && (
                    <div className="form_error" role="alert">
                        {error}
                    </div>
                )}

                <footer className="modal_actions">
                    <Button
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
                        {event ? "변경사항 저장" : "이벤트 생성"}
                    </Button>
                </footer>
            </form>
        </Modal>
    );
}