import {
    createHash
} from "node:crypto";

import {
    supabase
} from "../config/supabase.js";

const uuid_pattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const error_messages = {
    INVALID_SESSION: "잘못된 참여 세션입니다.",
    EVENT_NOT_FOUND: "이벤트를 찾을 수 없습니다.",
    EVENT_NOT_OPEN: "현재 참여할 수 없는 이벤트입니다.",
    EVENT_CANCELLED: "취소된 이벤트입니다.",
    PARTICIPANT_ELIMINATED: "추첨 대상에서 제외되었습니다."
};

function create_error(code) {
    const error = new Error(
        error_messages[code] || "참여 처리에 실패했습니다."
    );

    error.code = code;

    return error;
}

function handle_database_error(error) {
    const code = Object.keys(error_messages).find((key) => {
        return error.message?.includes(key);
    });

    if (code) {
        throw create_error(code);
    }

    console.error(
        "[PARTICIPANT DB]",
        error.message
    );

    throw create_error("INTERNAL_ERROR");
}

export async function join_event(
    access_token,
    session_token,
    connection_id
) {
    if (
        typeof access_token !== "string"
        || !uuid_pattern.test(access_token)
    ) {
        throw create_error("EVENT_NOT_FOUND");
    }

    if (
        typeof session_token !== "string"
        || !/^[a-f0-9]{64}$/i.test(session_token)
    ) {
        throw create_error("INVALID_SESSION");
    }

    const session_token_hash = createHash("sha256")
        .update(session_token)
        .digest("hex");

    const { data, error } = await supabase.rpc(
        "join_event",
        {
            p_access_token: access_token,
            p_session_token_hash: session_token_hash,
            p_connection_id: connection_id
        }
    );

    if (error) {
        handle_database_error(error);
    }

    return data;
}

export async function disconnect_participant(
    connection_id
) {
    const { data, error } = await supabase.rpc(
        "disconnect_participant",
        {
            p_connection_id: connection_id
        }
    );

    if (error) {
        handle_database_error(error);
    }

    return data;
}

export async function participant_heartbeat(
    participant_id,
    connection_id
) {
    const { data, error } = await supabase.rpc(
        "participant_heartbeat",
        {
            p_participant_id: participant_id,
            p_connection_id: connection_id
        }
    );

    if (error) {
        handle_database_error(error);
    }

    return data;
}

export async function expire_participants() {
    const { data, error } = await supabase.rpc(
        "expire_participants"
    );

    if (error) {
        handle_database_error(error);
    }

    return data || [];
}

export async function get_participant_counts(event_id) {
    const { data, error } = await supabase.rpc(
        "get_participant_counts",
        {
            p_event_id: event_id
        }
    );

    if (error) {
        handle_database_error(error);
    }

    return data;
}

export async function get_public_event(access_token) {
    if (
        typeof access_token !== "string"
        || !uuid_pattern.test(access_token)
    ) {
        throw create_error("EVENT_NOT_FOUND");
    }

    const { data, error } = await supabase
        .from("events")
        .select(
            "id,title,description,status,winner_count,countdown_seconds,disconnect_grace_seconds,registration_phase"
        )
        .eq("access_token", access_token)
        .maybeSingle();

    if (error) {
        handle_database_error(error);
    }

    if (!data) {
        throw create_error("EVENT_NOT_FOUND");
    }

    return data;
}