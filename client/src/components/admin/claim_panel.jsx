import {
    useState
} from "react";

import {
    ScanLine,
    CircleCheck,
    CircleAlert
} from "lucide-react";

import Button from "../common/button.jsx";
import Modal from "../common/modal.jsx";

import api, {
    get_error_message
} from "../../services/api.js";

import "../../styles/_claim.scss";

export default function ClaimPanel({
    event,
    on_claimed
}) {
    const [code, set_code] = useState("");
    const [busy, set_busy] = useState(false);
    const [error, set_error] = useState("");
    const [result, set_result] = useState(null);

    const [confirmation, set_confirmation] =
        useState(false);

    const normalized_code = code
        .replace(/[\s-]/g, "")
        .toUpperCase();

    const valid =
        /^[A-F0-9]{32}$/.test(normalized_code);

    async function execute_claim() {
        if (busy || !valid) {
            return;
        }

        set_busy(true);
        set_error("");

        try {
            const response = await api.post(
                `/claims/${event.id}`,
                {
                    claim_code: normalized_code
                }
            );

            set_result(response.data.result);
            set_code("");
            set_confirmation(false);

            if (on_claimed) {
                on_claimed();
            }
        } catch (request_error) {
            set_error(
                get_error_message(request_error)
            );

            set_confirmation(false);
        } finally {
            set_busy(false);
        }
    }

    if (event.status !== "completed") {
        return null;
    }

    return (
        <section className="event_detail_card claim_admin_panel">
            <div className="event_detail_card_heading">
                <div className="event_detail_card_icon">
                    <ScanLine size={21} />
                </div>

                <div className="event_detail_card_title">
                    <h2>특전 수령 인증</h2>

                    <p>
                        당첨자의 일회성 인증 코드를 확인합니다.
                    </p>
                </div>
            </div>

            <form
                className="claim_admin_form"
                onSubmit={(form_event) => {
                    form_event.preventDefault();

                    if (valid && !busy) {
                        set_confirmation(true);
                    }
                }}
            >
                <label htmlFor="claim_code">
                    수령 인증 코드
                </label>

                <input
                    id="claim_code"
                    value={code}
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={64}
                    placeholder="인증 코드 입력 또는 스캐너 사용"
                    disabled={busy}
                    onChange={(input_event) => {
                        set_code(
                            input_event.target.value
                        );

                        set_result(null);
                        set_error("");
                    }}
                />

                <Button
                    type="submit"
                    disabled={!valid || busy}
                >
                    <ScanLine size={17} />

                    수령 인증
                </Button>
            </form>

            <p className="claim_admin_hint">
                키보드 입력 방식의 QR 스캐너를 사용할 수 있습니다.
            </p>

            {error && (
                <div
                    className="claim_error"
                    role="alert"
                >
                    <CircleAlert size={18} />

                    {error}
                </div>
            )}

            {result && (
                <div
                    className="claim_success"
                    role="status"
                >
                    <CircleCheck size={25} />

                    <div>
                        <strong>
                            수령 처리 완료
                        </strong>

                        <p>
                            참여 번호 {
                                String(
                                    result.participant_number
                                ).padStart(4, "0")
                            }
                        </p>
                    </div>
                </div>
            )}

            {confirmation && (
                <Modal
                    title="특전 수령을 처리할까요?"
                    busy={busy}
                    on_close={() => {
                        set_confirmation(false);
                    }}
                >
                    <div className="draw_confirm_content">
                        <p>
                            실제 특전을 전달할 준비가 되었는지
                            확인해 주세요.
                            수령 처리 후에는 같은 코드로
                            다시 수령할 수 없습니다.
                        </p>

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
                                onClick={execute_claim}
                            >
                                수령 완료 처리
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}
        </section>
    );
}