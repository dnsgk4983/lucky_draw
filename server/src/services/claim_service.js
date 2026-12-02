import {
    supabase
} from "../config/supabase.js";

const error_messages = {
    INVALID_PARTICIPANT: "유효한 당첨자 연결이 아닙니다.",
    WINNER_NOT_FOUND: "당첨 정보를 찾을 수 없습니다.",
    INVALID_EVENT: "수령 인증이 가능한 이벤트가 아닙니다.",
    INVALID_CLAIM_CODE: "유효하지 않은 수령 인증 코드입니다.",
    ALREADY_CLAIMED: "이미 수령이 완료되었습니다."
};

function create_error(code, status = 400) {
    const error = new Error(
        error_messages[code]
        || "수령 인증 처리 중 오류가 발생했습니다."
    );

    error.code = code;
    error.status = status;

    return error;
}

function handle_database_error(error) {
    const code = Object.keys(error_messages).find(
        (key) => error.message.includes(key)
    );

    if (code) {
        throw create_error(
            code,
            code === "ALREADY_CLAIMED"
                ? 409
                : 400
        );
    }

    console.error(
        "[CLAIM DATABASE]",
        error.code
    );

    throw create_error(
        "CLAIM_DATABASE_ERROR",
        500
    );
}

export async function issue_claim_code(
    event_id,
    participant_id,
    connection_id
) {
    const { data, error } = await supabase.rpc(
        "issue_claim_code",
        {
            p_event_id: event_id,
            p_participant_id: participant_id,
            p_connection_id: connection_id
        }
    );

    if (error) {
        handle_database_error(error);
    }

    return data;
}

export async function claim_winner(
    event_id,
    owner_id,
    claim_code
) {
    const uuid_pattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
        typeof event_id !== "string"
        || !uuid_pattern.test(event_id)
    ) {
        throw create_error("INVALID_EVENT");
    }

    const normalized_code =
        typeof claim_code === "string"
            ? claim_code
                .replace(/[\s-]/g, "")
                .toUpperCase()
            : "";

    if (!/^[A-F0-9]{32}$/.test(normalized_code)) {
        throw create_error(
            "INVALID_CLAIM_CODE"
        );
    }

    const { data, error } = await supabase.rpc(
        "claim_winner",
        {
            p_event_id: event_id,
            p_owner_id: owner_id,
            p_claim_code: normalized_code
        }
    );

    if (error) {
        handle_database_error(error);
    }

    return data;
}