import {
    supabase
} from "../config/supabase.js";

function create_error(message, status = 400) {
    const error = new Error(message);

    error.status = status;

    return error;
}

function validate_event(data) {
    const title = String(data.title ?? "").trim();

    const description = String(
        data.description ?? ""
    ).trim();

    const registration_phase = data.registration_phase ?? "live";

    if (!["live", "preregister", "event_day"].includes(registration_phase)) {
        throw create_error("올바른 접수 방식을 선택해 주세요.");
    }

    const winner_count = Number(data.winner_count ?? 1);

    const countdown_seconds = Number(
        data.countdown_seconds ?? 10
    );

    if (!title || title.length > 100) {
        throw create_error(
            "이벤트 제목은 1~100자로 입력해 주세요."
        );
    }

    if (description.length > 1000) {
        throw create_error(
            "이벤트 설명은 1000자 이하로 입력해 주세요."
        );
    }

    if (
        !Number.isInteger(winner_count)
        || winner_count < 1
        || winner_count > 1000
    ) {
        throw create_error(
            "당첨 인원은 1~1000명으로 설정해 주세요."
        );
    }

    if (
        !Number.isInteger(countdown_seconds)
        || countdown_seconds < 1
        || countdown_seconds > 300
    ) {
        throw create_error(
            "카운트다운은 1~300초로 설정해 주세요."
        );
    }

    return {
        title,
        description,
        winner_count,
        countdown_seconds,
        registration_phase
    };
}

export async function get_event(user, event_id) {
    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("id", event_id)
        .eq("owner_id", user.id)
        .maybeSingle();

    if (error) {
        throw error;
    }

    if (!data) {
        throw create_error(
            "이벤트를 찾을 수 없습니다.",
            404
        );
    }

    return data;
}

export async function get_events(user) {
    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("owner_id", user.id)
        .order("created_at", {
            ascending: false
        });

    if (error) {
        throw error;
    }

    return data;
}

export async function create_event(user, payload) {
    const values = validate_event(payload);

    const { data, error } = await supabase
        .from("events")
        .insert({
            ...values,
            owner_id: user.id,
            status: "created"
        })
        .select("*")
        .single();

    if (error) {
        throw error;
    }

    return data;
}

export async function update_event(
    user,
    event_id,
    payload
) {
    const event = await get_event(
        user,
        event_id
    );

    const allowed_statuses = [
        "created",
        "closed"
    ];

    if (!allowed_statuses.includes(event.status)) {
        throw create_error(
            "현재 상태에서는 이벤트를 수정할 수 없습니다.",
            409
        );
    }

    const values = validate_event({
        ...event,
        ...payload
    });

    const current_phase = event.registration_phase ?? "live";
    if (event.status !== "created" && (
        (current_phase === "live") !== (values.registration_phase === "live")
        || (current_phase === "event_day" && values.registration_phase === "preregister")
    )) {
        throw create_error("접수가 시작된 이벤트는 기존 접수 방식을 유지해야 합니다.", 409);
    }

    const { data, error } = await supabase
        .from("events")
        .update(values)
        .eq("id", event_id)
        .eq("owner_id", user.id)
        .eq("status", event.status)
        .select("*")
        .maybeSingle();

    if (error) {
        throw error;
    }

    if (!data) {
        throw create_error(
            "이벤트 상태가 변경되었습니다.",
            409
        );
    }

    return data;
}

export async function change_event_status(
    user,
    event_id,
    action
) {
    const event = await get_event(
        user,
        event_id
    );

    let values = {};

    if (action === "open") {
        if (
            !["created", "closed"].includes(
                event.status
            )
        ) {
            throw create_error(
                "참여를 시작할 수 없는 상태입니다.",
                409
            );
        }

        values = {
            status: "open",
            opened_at: new Date().toISOString(),
            closed_at: null
        };
    } else if (action === "close") {
        if (event.status !== "open") {
            throw create_error(
                "현재 모집 중인 이벤트가 아닙니다.",
                409
            );
        }

        values = {
            status: "closed",
            closed_at: new Date().toISOString()
        };
    } else {
        throw create_error(
            "잘못된 이벤트 요청입니다."
        );
    }

    const { data, error } = await supabase
        .from("events")
        .update(values)
        .eq("id", event_id)
        .eq("owner_id", user.id)
        .eq("status", event.status)
        .select("*")
        .maybeSingle();

    if (error) {
        throw error;
    }

    if (!data) {
        throw create_error(
            "이벤트 상태가 변경되었습니다.",
            409
        );
    }

    return data;
}

export async function delete_event(user, event_id) {
    const event = await get_event(
        user,
        event_id
    );

    if (event.status !== "created") {
        throw create_error(
            "참여 시작 전 이벤트만 삭제할 수 있습니다.",
            409
        );
    }

    const { data, error } = await supabase
        .from("events")
        .delete()
        .eq("id", event_id)
        .eq("owner_id", user.id)
        .eq("status", "created")
        .select("id")
        .maybeSingle();

    if (error) {
        throw error;
    }

    if (!data) {
        throw create_error(
            "이벤트 상태가 변경되었습니다.",
            409
        );
    }

    return data;
}