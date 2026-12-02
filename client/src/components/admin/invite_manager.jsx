import React, {
    useEffect,
    useState
} from "react";

import {
    Plus,
    Copy,
    Ticket,
    RefreshCw
} from "lucide-react";

import Button from "../common/button.jsx";
import Input from "../common/input.jsx";
import Modal from "../common/modal.jsx";

import api, {
    get_error_message
} from "../../services/api.js";

import {
    format_time
} from "../../utils/format_time.js";

function get_invite_status(invite) {
    if (!invite.is_active) {
        return "비활성";
    }

    if (
        invite.expires_at
        && new Date(invite.expires_at).getTime() <= Date.now()
    ) {
        return "만료";
    }

    if (invite.used_count >= invite.max_uses) {
        return "사용 완료";
    }

    return "사용 가능";
}

export default function InviteManager({
    notify
}) {
    const [invites, set_invites] = useState([]);
    const [loading, set_loading] = useState(true);
    const [error, set_error] = useState("");
    const [modal, set_modal] = useState(null);
    const [max_uses, set_max_uses] = useState(1);
    const [valid_hours, set_valid_hours] = useState(168);
    const [issued_code, set_issued_code] = useState("");
    const [selected, set_selected] = useState(null);
    const [busy, set_busy] = useState(false);

    async function load_invites() {
        set_loading(true);
        set_error("");

        try {
            const { data } = await api.get("/invites");

            set_invites(data.invites);
        } catch (error) {
            set_error(
                get_error_message(error)
            );
        } finally {
            set_loading(false);
        }
    }

    useEffect(() => {
        load_invites();
    }, []);

    async function create_invite(event) {
        event.preventDefault();

        if (busy) {
            return;
        }

        set_busy(true);

        try {
            const { data } = await api.post(
                "/invites",
                {
                    max_uses: Number(max_uses),
                    valid_hours: Number(valid_hours)
                }
            );

            const code = data.invite?.code || data.code;

            if (!code) {
                throw new Error(
                    "초대코드 응답을 확인할 수 없습니다."
                );
            }

            set_issued_code(code);
            set_modal("issued");

            load_invites();
        } catch (error) {
            notify(
                error.response
                    ? get_error_message(error)
                    : error.message,
                "error"
            );
        } finally {
            set_busy(false);
        }
    }

    async function disable_invite() {
        if (busy || !selected) {
            return;
        }

        set_busy(true);

        try {
            await api.patch(
                `/invites/${selected.id}/disable`
            );

            set_selected(null);
            set_modal(null);

            notify("초대코드를 비활성화했습니다.");

            load_invites();
        } catch (error) {
            notify(
                get_error_message(error),
                "error"
            );
        } finally {
            set_busy(false);
        }
    }

    async function copy_code() {
        try {
            await navigator.clipboard.writeText(
                issued_code
            );

            notify("초대코드를 복사했습니다.");
        } catch {
            notify(
                "복사에 실패했습니다. 직접 복사해 주세요.",
                "error"
            );
        }
    }

    function close_modal() {
        if (busy) {
            return;
        }

        set_modal(null);
        set_selected(null);
        set_issued_code("");
    }

    return (
        <>
            <header className="page_heading">
                <div>
                    <span className="auth_eyebrow">
                        ADMINISTRATION
                    </span>

                    <h1>초대코드 관리</h1>

                    <p>작가 회원가입에 사용할 초대코드를 발급합니다.</p>
                </div>

                <Button
                    onClick={() => {
                        set_max_uses(1);
                        set_valid_hours(168);
                        set_modal("create");
                    }}
                >
                    <Plus size={19} />

                    초대코드 발급
                </Button>
            </header>

            <section className="workspace_panel">
                <header className="panel_heading panel_heading__row">
                    <div>
                        <h3>발급 내역</h3>

                        <p>
                            보안을 위해 원본 코드는 발급 시에만 표시됩니다.
                        </p>
                    </div>

                    <Button
                        variant="secondary"
                        loading={loading}
                        onClick={load_invites}
                    >
                        <RefreshCw size={16} />

                        새로고침
                    </Button>
                </header>

                {error && (
                    <div className="form_error" role="alert">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="workspace_empty">
                        <span className="loading_spinner" />

                        발급 내역을 불러오는 중입니다.
                    </div>
                ) : !error && invites.length === 0 ? (
                    <div className="workspace_empty">
                        <Ticket size={32} />

                        발급된 초대코드가 없습니다.
                    </div>
                ) : (
                    <div className="workspace_table_wrap">
                        <table className="workspace_table">
                            <thead>
                                <tr>
                                    <th>발급 식별자</th>
                                    <th>사용 횟수</th>
                                    <th>상태</th>
                                    <th>만료 일시</th>
                                    <th>관리</th>
                                </tr>
                            </thead>

                            <tbody>
                                {invites.map((invite) => {
                                    const status = get_invite_status(invite);

                                    return (
                                        <tr key={invite.id}>
                                            <td>
                                                {invite.id.slice(0, 8)}
                                            </td>

                                            <td>
                                                {invite.used_count} / {invite.max_uses}
                                            </td>

                                            <td>
                                                <span
                                                    className={
                                                        `status_badge status_badge__${
                                                            status === "사용 가능"
                                                                ? "open"
                                                                : "closed"
                                                        }`
                                                    }
                                                >
                                                    {status}
                                                </span>
                                            </td>

                                            <td>
                                                {format_time(invite.expires_at)}
                                            </td>

                                            <td>
                                                <Button
                                                    variant="secondary"
                                                    disabled={!invite.is_active}
                                                    onClick={() => {
                                                        set_selected(invite);
                                                        set_modal("disable");
                                                    }}
                                                >
                                                    비활성화
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {modal === "create" && (
                <Modal
                    title="초대코드 발급"
                    description="사용 가능 횟수와 유효기간을 설정해 주세요."
                    busy={busy}
                    on_close={close_modal}
                >
                    <form
                        className="workspace_form"
                        onSubmit={create_invite}
                    >
                        <Input
                            label="최대 사용 횟수"
                            type="number"
                            min={1}
                            max={100}
                            required
                            value={max_uses}
                            onChange={(event) => {
                                set_max_uses(event.target.value);
                            }}
                        />

                        <Input
                            label="유효기간 (시간)"
                            type="number"
                            min={1}
                            max={8760}
                            required
                            value={valid_hours}
                            onChange={(event) => {
                                set_valid_hours(event.target.value);
                            }}
                        />

                        <p className="workspace_notice">
                            24시간은 1일, 168시간은 7일입니다.
                        </p>

                        <footer className="modal_actions">
                            <Button
                                variant="secondary"
                                disabled={busy}
                                onClick={close_modal}
                            >
                                취소
                            </Button>

                            <Button
                                type="submit"
                                loading={busy}
                            >
                                발급하기
                            </Button>
                        </footer>
                    </form>
                </Modal>
            )}

            {modal === "issued" && (
                <Modal
                    title="초대코드 발급 완료"
                    description="창을 닫으면 원본 코드를 다시 확인할 수 없습니다."
                    on_close={close_modal}
                >
                    <input
                        className="issued_code"
                        value={issued_code}
                        readOnly
                        aria-label="발급된 초대코드"
                        onFocus={(event) => {
                            event.target.select();
                        }}
                    />

                    <footer className="modal_actions">
                        <Button
                            variant="secondary"
                            onClick={close_modal}
                        >
                            닫기
                        </Button>

                        <Button onClick={copy_code}>
                            <Copy size={17} />

                            코드 복사
                        </Button>
                    </footer>
                </Modal>
            )}

            {modal === "disable" && (
                <Modal
                    title="초대코드 비활성화"
                    description="비활성화하면 해당 코드로 가입할 수 없습니다."
                    busy={busy}
                    on_close={close_modal}
                >
                    <footer className="modal_actions">
                        <Button
                            variant="secondary"
                            disabled={busy}
                            onClick={close_modal}
                        >
                            취소
                        </Button>

                        <Button
                            variant="danger"
                            loading={busy}
                            onClick={disable_invite}
                        >
                            비활성화
                        </Button>
                    </footer>
                </Modal>
            )}
        </>
    );
}