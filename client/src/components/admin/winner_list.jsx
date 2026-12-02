import ClaimPanel from "./claim_panel.jsx";
import {
    useCallback,
    useEffect,
    useState
} from "react";

import {
    Trophy,
    RefreshCw,
    Download,
    CircleAlert
} from "lucide-react";

import Button from "../common/button.jsx";

import api, {
    get_error_message
} from "../../services/api.js";

function format_number(value) {
    if (value === null || value === undefined) {
        return "-";
    }

    return String(value).padStart(4, "0");
}

export default function WinnerList({
    event
}) {
    const [winners, set_winners] = useState([]);
    const [loading, set_loading] = useState(false);
    const [error, set_error] = useState("");

    const completed =
        event.status === "completed";

    const load_winners = useCallback(
        async (signal) => {
            set_loading(true);
            set_error("");

            try {
                const response = await api.get(
                    `/draws/${event.id}/winners`,
                    {
                        signal
                    }
                );

                if (!signal?.aborted) {
                    set_winners(
                        response.data.winners || []
                    );
                }
            } catch (request_error) {
                if (!signal?.aborted) {
                    set_error(
                        get_error_message(
                            request_error
                        )
                    );
                }
            } finally {
                if (!signal?.aborted) {
                    set_loading(false);
                }
            }
        },
        [event.id]
    );

    useEffect(() => {
        set_winners([]);

        if (!completed) {
            return;
        }

        const controller = new AbortController();

        void load_winners(controller.signal);

        return () => {
            controller.abort();
        };
    }, [
        completed,
        load_winners
    ]);

    function download_winners() {
        const rows = [
            [
                "당첨 순번",
                "참여 번호",
                "수령 상태"
            ],
            ...winners.map((winner) => [
                winner.winner_order,
                format_number(
                    winner.participant_number
                ),
                winner.is_claimed
                    ? "수령 완료"
                    : "수령 대기"
            ])
        ];

        const csv = rows.map((row) => {
            return row.map((value) => {
                return `"${String(value).replaceAll(
                    '"',
                    '""'
                )}"`;
            }).join(",");
        }).join("\r\n");

        const blob = new Blob(
            ["\uFEFF", csv],
            {
                type: "text/csv;charset=utf-8;"
            }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;

        link.download =
            `winners_${event.id}.csv`;

        document.body.appendChild(link);

        link.click();
        link.remove();

        setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 1000);
    }

    if (!completed) {
        return null;
    }

    return (
        <>
            <ClaimPanel
                event={event}
                on_claimed={() => {
                    void load_winners();
                }}
            />

<section className="event_detail_card winner_list_panel">
            <div className="event_detail_card_heading">
                <div className="event_detail_card_icon">
                    <Trophy size={21} />
                </div>

                <div className="event_detail_card_title">
                    <h2>당첨자 목록</h2>

                    <p>서버에서 확정된 추첨 결과</p>
                </div>

                <button
                    type="button"
                    className="icon_button winner_refresh"
                    title="당첨자 새로고침"
                    aria-label="당첨자 새로고침"
                    disabled={loading}
                    onClick={() => {
                        void load_winners();
                    }}
                >
                    <RefreshCw size={17} />
                </button>
            </div>

            {error && (
                <div
                    className="draw_failure_notice"
                    role="alert"
                >
                    <CircleAlert size={18} />

                    <span>{error}</span>
                </div>
            )}

            <div className="winner_summary">
                <span>최종 당첨 인원</span>

                <strong>
                    {loading ? "-" : winners.length}명
                </strong>
            </div>

            {loading ? (
                <p className="winner_empty">
                    당첨 결과를 불러오는 중입니다.
                </p>
            ) : winners.length > 0 ? (
                <div className="winner_table_scroll">
                    <table className="winner_table">
                        <thead>
                            <tr>
                                <th>순번</th>
                                <th>참여 번호</th>
                                <th>수령 상태</th>
                            </tr>
                        </thead>

                        <tbody>
                            {winners.map((winner) => (
                                <tr key={winner.id}>
                                    <td>
                                        {winner.winner_order}
                                    </td>

                                    <td>
                                        <strong>
                                            {format_number(
                                                winner.participant_number
                                            )}
                                        </strong>
                                    </td>

                                    <td>
                                        <span
                                            className={
                                                `winner_claim_status ${
                                                    winner.is_claimed
                                                        ? "is_claimed"
                                                        : ""
                                                }`
                                            }
                                        >
                                            {winner.is_claimed
                                                ? "수령 완료"
                                                : "수령 대기"}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="winner_empty">
                    조회된 당첨자가 없습니다.
                </p>
            )}

            <Button
                variant="secondary"
                disabled={
                    loading || !winners.length
                }
                onClick={download_winners}
            >
                <Download size={16} />

                당첨자 명단 다운로드
            </Button>
        </section>
        </>
    );
}