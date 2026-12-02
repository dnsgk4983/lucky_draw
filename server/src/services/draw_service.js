import {
    supabase
} from "../config/supabase.js";

const error_messages = {
    EVENT_NOT_FOUND: "이벤트를 찾을 수 없습니다.",
    DRAW_NOT_FOUND: "추첨 정보를 찾을 수 없습니다.",
    INVALID_EVENT_STATUS: "현재 상태에서는 추첨할 수 없습니다.",
    DRAW_ALREADY_RUNNING: "이미 추첨이 진행 중입니다.",
    NOT_ENOUGH_PARTICIPANTS: "유효 참여 인원이 부족합니다.",
    INVALID_DRAW_STATUS: "올바르지 않은 추첨 상태입니다.",
    COUNTDOWN_NOT_FINISHED: "카운트다운이 진행 중입니다.",
    SCHEDULE_NOT_DUE: "예약 추첨 시간이 아닙니다."
};

function create_error(
    message,
    status = 400,
    code = "DRAW_ERROR"
) {
    const error = new Error(message);

    error.status = status;
    error.code = code;

    return error;
}

function validate_uuid(value) {
    const pattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
        typeof value !== "string"
        || !pattern.test(value)
    ) {
        throw create_error(
            "잘못된 이벤트 정보입니다."
        );
    }
}

function handle_database_error(error) {
    const code = Object.keys(error_messages).find(
        (key) => error.message.includes(key)
    );

    if (code) {
        throw create_error(
            error_messages[code],
            code.endsWith("NOT_FOUND")
                ? 404
                : 409,
            code
        );
    }

    console.error(
        "[DRAW DATABASE]",
        error.message
    );

    throw create_error(
        "추첨 처리 중 오류가 발생했습니다.",
        500,
        "DRAW_DATABASE_ERROR"
    );
}

export async function verify_event_owner(
    event_id,
    owner_id
) {
    validate_uuid(event_id);

    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("id", event_id)
        .eq("owner_id", owner_id)
        .maybeSingle();

    if (error) {
        handle_database_error(error);
    }

    if (!data) {
        throw create_error(
            error_messages.EVENT_NOT_FOUND,
            404,
            "EVENT_NOT_FOUND"
        );
    }

    return data;
}

export async function start_draw(
    event_id,
    owner_id
) {
    validate_uuid(event_id);

    const { data, error } = await supabase.rpc(
        "start_draw",
        {
            p_event_id: event_id,
            p_owner_id: owner_id
        }
    );

    if (error) {
        handle_database_error(error);
    }

    return data;
}

export async function start_scheduled_draw(
    event_id
) {
    const { data, error } = await supabase.rpc(
        "start_scheduled_draw",
        {
            p_event_id: event_id
        }
    );

    if (error) {
        handle_database_error(error);
    }

    return data;
}

export async function execute_draw(draw_id) {
    const { data, error } = await supabase.rpc(
        "execute_draw",
        {
            p_draw_id: draw_id
        }
    );

    if (error) {
        handle_database_error(error);
    }

    return data;
}

export async function get_due_draws() {
    const { data, error } = await supabase.rpc(
        "get_due_draws"
    );

    if (error) {
        handle_database_error(error);
    }

    return data || [];
}

export async function get_due_scheduled_events() {
    const { data, error } = await supabase.rpc(
        "get_due_scheduled_events"
    );

    if (error) {
        handle_database_error(error);
    }

    return data || [];
}

export async function get_draw_state(
    event_id
) {
    validate_uuid(event_id);

    const { data: event, error: event_error } =
        await supabase
            .from("events")
            .select(
                "id,status,scheduled_at,winner_count,countdown_seconds"
            )
            .eq("id", event_id)
            .maybeSingle();

    if (event_error) {
        handle_database_error(event_error);
    }

    if (!event) {
        throw create_error(
            error_messages.EVENT_NOT_FOUND,
            404,
            "EVENT_NOT_FOUND"
        );
    }

    const { data: draw, error: draw_error } =
        await supabase
            .from("draws")
            .select(
                "id,event_id,draw_type,status,winner_count,eligible_count,countdown_seconds,countdown_started_at,completed_at"
            )
            .eq("event_id", event_id)
            .order(
                "created_at",
                {
                    ascending: false
                }
            )
            .limit(1)
            .maybeSingle();

    if (draw_error) {
        handle_database_error(draw_error);
    }

    let countdown_ends_at = null;

    if (draw?.countdown_started_at) {
        countdown_ends_at = new Date(
            Date.parse(draw.countdown_started_at)
            + draw.countdown_seconds * 1000
        ).toISOString();
    }

    return {
        event_id,
        event_status: event.status,
        scheduled_at: event.scheduled_at,
        draw: draw
            ? {
                ...draw,
                countdown_ends_at
            }
            : null,
        server_time: new Date().toISOString()
    };
}

export async function get_winners(
    event_id,
    owner_id
) {
    await verify_event_owner(
        event_id,
        owner_id
    );

    const { data, error } = await supabase
        .from("winners")
        .select(
            "id,draw_id,participant_id,winner_order,is_claimed,claimed_at,created_at"
        )
        .eq("event_id", event_id)
        .order(
            "winner_order",
            {
                ascending: true
            }
        );

    if (error) {
        handle_database_error(error);
    }

    const winners = data || [];

    if (!winners.length) {
        return [];
    }

    const participant_ids = winners.map(
        (winner) => winner.participant_id
    );

    const {
        data: participants,
        error: participant_error
    } = await supabase
        .from("participants")
        .select("id,participant_number")
        .eq("event_id", event_id)
        .in("id", participant_ids);

    if (participant_error) {
        handle_database_error(participant_error);
    }

    const participant_map = new Map(
        (participants || []).map(
            (participant) => [
                participant.id,
                participant.participant_number
            ]
        )
    );

    return winners.map((winner) => ({
        ...winner,
        participant_number:
            participant_map.get(
                winner.participant_id
            ) ?? null
    }));
}

export async function get_participant_result(
    event_id,
    participant_id
) {
    validate_uuid(event_id);
    validate_uuid(participant_id);

    const { data: event, error: event_error } =
        await supabase
            .from("events")
            .select("id,status")
            .eq("id", event_id)
            .maybeSingle();

    if (event_error) {
        handle_database_error(event_error);
    }

    if (!event) {
        throw create_error(
            error_messages.EVENT_NOT_FOUND,
            404
        );
    }

    const {
        data: participant,
        error: participant_error
    } = await supabase
        .from("participants")
        .select(
            "id,participant_number,status"
        )
        .eq("event_id", event_id)
        .eq("id", participant_id)
        .maybeSingle();

    if (participant_error) {
        handle_database_error(participant_error);
    }

    if (!participant) {
        throw create_error(
            "참여 정보를 찾을 수 없습니다.",
            404
        );
    }

    if (participant.status === "eliminated") {
        return {
            event_id,
            participant_number:
                participant.participant_number,
            result: "eliminated"
        };
    }

    if (event.status !== "completed") {
        return {
            event_id,
            result: "pending"
        };
    }

    const { data: winner, error: winner_error } =
        await supabase
            .from("winners")
            .select(
                "id,winner_order,is_claimed"
            )
            .eq("event_id", event_id)
            .eq("participant_id", participant_id)
            .maybeSingle();

    if (winner_error) {
        handle_database_error(winner_error);
    }

    return {
        event_id,
        participant_number:
            participant.participant_number,
        result: winner
            ? "winner"
            : "not_selected",
        winner_order:
            winner?.winner_order ?? null,
        is_claimed:
            winner?.is_claimed ?? false
    };
}