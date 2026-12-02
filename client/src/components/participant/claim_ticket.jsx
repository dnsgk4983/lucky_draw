import {
    useEffect,
    useState
} from "react";

import {
    QrCode,
    Copy,
    CircleCheck,
    RefreshCw
} from "lucide-react";

import QRCode from "qrcode";

import Button from "../common/button.jsx";

import {
    socket_request
} from "../../services/socket.js";

import "../../styles/_claim.scss";

export default function ClaimTicket({
    socket,
    event_id,
    initial_claimed = false
}) {
    const [code, set_code] = useState("");
    const [qr, set_qr] = useState("");
    const [claimed, set_claimed] =
        useState(initial_claimed);

    const [busy, set_busy] = useState(false);
    const [error, set_error] = useState("");
    const [copied, set_copied] = useState(false);

    useEffect(() => {
        set_claimed(initial_claimed);
    }, [initial_claimed]);

    useEffect(() => {
        if (!socket) {
            return;
        }

        function handle_completed(payload) {
            if (payload.event_id !== event_id) {
                return;
            }

            set_claimed(true);
            set_code("");
            set_qr("");
            set_error("");
        }

        socket.on(
            "claim_completed",
            handle_completed
        );

        return () => {
            socket.off(
                "claim_completed",
                handle_completed
            );
        };
    }, [socket, event_id]);

    useEffect(() => {
        let disposed = false;

        if (!code || claimed) {
            set_qr("");
            return;
        }

        QRCode.toDataURL(
            code,
            {
                width: 320,
                margin: 4,
                errorCorrectionLevel: "M",
                color: {
                    dark: "#252431",
                    light: "#ffffff"
                }
            }
        ).then((value) => {
            if (!disposed) {
                set_qr(value);
            }
        }).catch(() => {
            if (!disposed) {
                set_error(
                    "QR 생성에 실패했습니다. 인증 코드를 직접 사용해 주세요."
                );
            }
        });

        return () => {
            disposed = true;
        };
    }, [code, claimed]);

    async function request_code() {
        if (busy || claimed) {
            return;
        }

        if (!socket?.connected) {
            set_error(
                "서버 연결을 확인해 주세요."
            );

            return;
        }

        set_busy(true);
        set_error("");
        set_copied(false);

        try {
            const response = await socket_request(
                socket,
                "claim_code_request"
            );

            if (!response.success) {
                throw new Error(
                    response.message
                    || "인증 코드 발급 실패"
                );
            }

            if (response.is_claimed) {
                set_claimed(true);
                set_code("");
                set_qr("");

                return;
            }

            set_code(response.claim_code);
        } catch (request_error) {
            set_error(request_error.message);
        } finally {
            set_busy(false);
        }
    }

    async function copy_code() {
        try {
            await navigator.clipboard.writeText(
                code
            );

            set_copied(true);
        } catch {
            set_error(
                "인증 코드를 직접 복사해 주세요."
            );
        }
    }

    if (claimed) {
        return (
            <div className="claim_ticket claim_ticket_completed">
                <CircleCheck size={30} />

                <strong>수령 완료</strong>

                <p>
                    당첨 특전 수령이 확인되었습니다.
                </p>
            </div>
        );
    }

    return (
        <section className="claim_ticket">
            <div className="claim_ticket_heading">
                <QrCode size={20} />

                <strong>당첨자 수령 인증</strong>
            </div>

            {!code ? (
                <Button
                    loading={busy}
                    onClick={request_code}
                >
                    수령 인증 QR 발급
                </Button>
            ) : (
                <>
                    {qr && (
                        <img
                            className="claim_qr_image"
                            src={qr}
                            alt="당첨자 수령 인증 QR 코드"
                        />
                    )}

                    <p>
                        현장 운영진에게 QR 코드를 보여주세요.
                    </p>

                    <div className="claim_code_text">
                        {code.match(/.{1,4}/g).join("-")}
                    </div>

                    <div className="claim_ticket_actions">
                        <Button
                            variant="secondary"
                            onClick={copy_code}
                        >
                            <Copy size={15} />

                            {copied
                                ? "복사 완료"
                                : "코드 복사"}
                        </Button>

                        <Button
                            variant="secondary"
                            loading={busy}
                            onClick={request_code}
                        >
                            <RefreshCw size={15} />

                            재발급
                        </Button>
                    </div>

                    <small>
                        재발급하면 기존 인증 코드는 무효화됩니다.
                        다른 사람에게 공유하지 마세요.
                    </small>
                </>
            )}

            {error && (
                <div
                    className="claim_error"
                    role="alert"
                >
                    {error}
                </div>
            )}
        </section>
    );
}