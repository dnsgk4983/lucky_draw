import {
    issue_claim_code
} from "../services/claim_service.js";

export function register_claim_socket(
    io,
    socket
) {
    let last_request = 0;
    let busy = false;

    socket.on(
        "claim_code_request",
        async (ack) => {
            if (typeof ack !== "function") {
                return;
            }

            const event_id =
                socket.data.event_id;

            const participant_id =
                socket.data.participant_id;

            if (!event_id || !participant_id) {
                ack({
                    success: false,
                    message: "참여 정보를 확인할 수 없습니다."
                });

                return;
            }

            const now = Date.now();

            if (
                busy
                || now - last_request < 2000
            ) {
                ack({
                    success: false,
                    message: "잠시 후 다시 시도해 주세요."
                });

                return;
            }

            last_request = now;
            busy = true;

            try {
                const result = await issue_claim_code(
                    event_id,
                    participant_id,
                    socket.id
                );

                ack(result);
            } catch (error) {
                ack({
                    success: false,
                    code: error.code,
                    message: error.message
                });
            } finally {
                busy = false;
            }
        }
    );
}