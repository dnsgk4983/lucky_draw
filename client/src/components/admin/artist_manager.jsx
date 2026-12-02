import React, {
    useEffect,
    useState
} from "react";

import {
    UsersRound,
    RefreshCw
} from "lucide-react";

import Button from "../common/button.jsx";
import Modal from "../common/modal.jsx";

import api, {
    get_error_message
} from "../../services/api.js";

import {
    format_time
} from "../../utils/format_time.js";

export default function ArtistManager({
    notify
}) {
    const [artists, set_artists] = useState([]);
    const [loading, set_loading] = useState(true);
    const [error, set_error] = useState("");
    const [selected, set_selected] = useState(null);
    const [busy, set_busy] = useState(false);

    async function load_artists() {
        set_loading(true);
        set_error("");

        try {
            const { data } = await api.get(
                "/admin/artists"
            );

            set_artists(data.artists);
        } catch (error) {
            set_error(
                get_error_message(error)
            );
        } finally {
            set_loading(false);
        }
    }

    useEffect(() => {
        load_artists();
    }, []);

    async function update_status() {
        if (busy || !selected) {
            return;
        }

        set_busy(true);

        try {
            const next_status = !selected.is_active;

            await api.patch(
                `/admin/artists/${selected.id}/status`,
                {
                    is_active: next_status
                }
            );

            set_artists((current) => {
                return current.map((artist) => {
                    return artist.id === selected.id
                        ? {
                            ...artist,
                            is_active: next_status
                        }
                        : artist;
                });
            });

            notify("작가 계정 상태를 변경했습니다.");

            set_selected(null);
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
        <>
            <header className="page_heading">
                <div>
                    <span className="auth_eyebrow">
                        ADMINISTRATION
                    </span>

                    <h1>작가 관리</h1>

                    <p>등록된 작가 계정을 관리합니다.</p>
                </div>

                <Button
                    variant="secondary"
                    loading={loading}
                    onClick={load_artists}
                >
                    <RefreshCw size={16} />

                    새로고침
                </Button>
            </header>

            <section className="workspace_panel">
                <header className="panel_heading">
                    <h3>작가 목록</h3>

                    <p>
                        {loading ? "조회 중..." : `총 ${artists.length}개 계정`}
                    </p>
                </header>

                {error && (
                    <div className="form_error" role="alert">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="workspace_empty">
                        <span className="loading_spinner" />

                        작가 목록을 불러오는 중입니다.
                    </div>
                ) : !error && artists.length === 0 ? (
                    <div className="workspace_empty">
                        <UsersRound size={32} />

                        등록된 작가가 없습니다.
                    </div>
                ) : (
                    <div className="workspace_table_wrap">
                        <table className="workspace_table">
                            <thead>
                                <tr>
                                    <th>아이디</th>
                                    <th>계정 상태</th>
                                    <th>가입 일시</th>
                                    <th>관리</th>
                                </tr>
                            </thead>

                            <tbody>
                                {artists.map((artist) => (
                                    <tr key={artist.id}>
                                        <td>
                                            <strong>
                                                {artist.account_id}
                                            </strong>
                                        </td>

                                        <td>
                                            <span
                                                className={
                                                    `status_badge status_badge__${
                                                        artist.is_active
                                                            ? "open"
                                                            : "closed"
                                                    }`
                                                }
                                            >
                                                {artist.is_active
                                                    ? "활성"
                                                    : "비활성"}
                                            </span>
                                        </td>

                                        <td>
                                            {format_time(artist.created_at)}
                                        </td>

                                        <td>
                                            <Button
                                                variant="secondary"
                                                onClick={() => {
                                                    set_selected(artist);
                                                }}
                                            >
                                                {artist.is_active
                                                    ? "비활성화"
                                                    : "활성화"}
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {selected && (
                <Modal
                    title="작가 계정 상태 변경"
                    description={
                        `${selected.account_id} 계정의 상태를 변경합니다.`
                    }
                    busy={busy}
                    on_close={() => {
                        set_selected(null);
                    }}
                >
                    <p className="confirmation_text">
                        {selected.is_active
                            ? "비활성화된 계정은 인증이 필요한 API를 이용할 수 없습니다."
                            : "해당 계정의 서비스 이용을 다시 허용합니다."}
                    </p>

                    <footer className="modal_actions">
                        <Button
                            variant="secondary"
                            disabled={busy}
                            onClick={() => {
                                set_selected(null);
                            }}
                        >
                            취소
                        </Button>

                        <Button
                            variant={
                                selected.is_active
                                    ? "danger"
                                    : "primary"
                            }
                            loading={busy}
                            onClick={update_status}
                        >
                            확인
                        </Button>
                    </footer>
                </Modal>
            )}
        </>
    );
}