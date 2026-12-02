import React, {
    useEffect,
    useState
} from "react";

import {
    Copy,
    Download
} from "lucide-react";

import Button from "../common/button.jsx";

import {
    create_participant_url,
    generate_qr
} from "../../utils/qr_generator.js";

import {
    download_qr
} from "../../utils/qr_download.js";

export default function QrPanel({
    event,
    notify
}) {
    const [qr_image, set_qr_image] = useState("");
    const [error, set_error] = useState("");

    const url = create_participant_url(
        event.access_token
    );

    useEffect(() => {
        let active = true;

        set_qr_image("");
        set_error("");

        generate_qr(url)
            .then((image) => {
                if (active) {
                    set_qr_image(image);
                }
            })
            .catch(() => {
                if (active) {
                    set_error("QR 생성에 실패했습니다.");
                }
            });

        return () => {
            active = false;
        };
    }, [url]);

    async function copy_link() {
        try {
            await navigator.clipboard.writeText(url);

            notify("참여 링크를 복사했습니다.");
        } catch {
            notify(
                "복사에 실패했습니다. 주소를 직접 복사해 주세요.",
                "error"
            );
        }
    }

    return (
        <section className="workspace_panel qr_panel">
            <header className="panel_heading">
                <h3>참여 QR 코드</h3>

                <p>이벤트별 고유 참여 링크입니다.</p>
            </header>

            <div className="qr_image_frame">
                {qr_image ? (
                    <img
                        src={qr_image}
                        alt="이벤트 참여 QR 코드"
                    />
                ) : (
                    <span>
                        {error || "QR 생성 중..."}
                    </span>
                )}
            </div>

            <input
                className="qr_url"
                aria-label="참여 링크"
                value={url}
                readOnly
                onFocus={(event) => {
                    event.target.select();
                }}
            />

            <div className="qr_actions">
                <Button
                    variant="secondary"
                    onClick={copy_link}
                >
                    <Copy size={16} />

                    링크 복사
                </Button>

                <Button
                    disabled={!qr_image}
                    onClick={() => {
                        download_qr(
                            qr_image,
                            event.title
                        );
                    }}
                >
                    <Download size={16} />

                    QR 저장
                </Button>
            </div>

            <p className="workspace_notice">
                참여 페이지는 아직 개발 중입니다.
                로컬 주소로 생성된 QR은 외부 기기에서
                접속할 수 없습니다.
            </p>
        </section>
    );
}