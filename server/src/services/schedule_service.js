import {
    supabase
} from "../config/supabase.js";

function create_error(message, status = 400) {
    const error = new Error(message);

    error.status = status;

    return error;
}

function validate_event_id(event_id) {
    const pattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
        typeof event_id !== "string"
        || !pattern.test(event_id)
    ) {
        throw create_error(
            "잘못된 이벤트 정보입니다."
        );
    }
}

function validate_schedule(payload) {
    const mode = payload?.mode;

    if (!["instant", "scheduled"].includes(mode)) {
        throw create_error(
            "추첨 방식을 확인해 주세요."
        );
    }

    if (mode === "instant") {
        return null;
    }

    const scheduled_at = payload?.scheduled_at;

    if (
        typeof scheduled_at !== "string"
        || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(
            scheduled_at
        )
    ) {
        throw create_error(
            "예약 날짜와 시간을 확인해 주세요."
        );
    }

    const scheduled_time = Date.parse(
        scheduled_at
    );

    if (!Number.isFinite(scheduled_time)) {
        throw create_error(
            "올바른 예약 시간을 입력해 주세요."
        );
    }

    if (scheduled_time <= Date.now()) {
        throw create_error(
            "현재 시간 이후로 예약해 주세요."
        );
    }

    return new Date(
        scheduled_time
    ).toISOString();
}

async function find_event(user, event_id) {
    validate_event_id(event_id);

    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("id", event_id)
        .eq("owner_id", user.id)
        .maybeSingle();

    if (error) {
        console.error(
            "[SCHEDULE DB]",
            error.message
        );

        throw create_error(
            "이벤트 정보를 불러오지 못했습니다.",
            500
        );
    }

    if (!data) {
        throw create_error(
            "이벤트를 찾을 수 없습니다.",
            404
        );
    }

    return data;
}

export async function get_schedule(
    user,
    event_id
) {
    const event = await find_event(
        user,
        event_id
    );

    return {
        event_id: event.id,
        event_status: event.status,
        mode: event.scheduled_at
            ? "scheduled"
            : "instant",
        scheduled_at: event.scheduled_at,
        timezone: "Asia/Seoul",
        server_time: new Date().toISOString()
    };
}

export async function update_schedule(
    user,
    event_id,
    payload
) {
    const scheduled_at = validate_schedule(
        payload
    );

    const event = await find_event(
        user,
        event_id
    );

    const editable_statuses = [
        "created",
        "open",
        "closed"
    ];

    if (
        !editable_statuses.includes(
            event.status
        )
    ) {
        throw create_error(
            "현재 상태에서는 예약 일정을 변경할 수 없습니다.",
            409
        );
    }

    const phase = event.registration_phase ?? "live";
    if (phase !== "live" && scheduled_at && (phase !== "event_day" || event.status !== "closed")) {
        throw create_error("일요일 현장 접수를 마감한 뒤 발표를 예약해 주세요.", 409);
    }

    let query = supabase
        .from("events")
        .update({
            scheduled_at
        })
        .eq("id", event_id)
        .eq("owner_id", user.id)
        .eq("status", event.status)
        .eq("updated_at", event.updated_at);

    if (event.scheduled_at === null) {
        query = query.is(
            "scheduled_at",
            null
        );
    } else {
        query = query.eq(
            "scheduled_at",
            event.scheduled_at
        );
    }

    const { data, error } = await query
        .select("*")
        .maybeSingle();

    if (error) {
        console.error(
            "[SCHEDULE UPDATE]",
            error.message
        );

        throw create_error(
            "예약 일정을 저장하지 못했습니다.",
            500
        );
    }

    if (!data) {
        throw create_error(
            "이벤트 정보가 변경되었습니다. 새로고침 후 다시 시도해 주세요.",
            409
        );
    }

    return data;
}