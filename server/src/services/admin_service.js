import { supabase } from "../config/supabase.js";

function create_error(message, status) {
    const error = new Error(message);

    error.status = status;

    return error;
}

export async function get_artists() {
    const { data, error } = await supabase
        .from("profiles")
        .select(
            "id, account_id, role, is_active, created_at, updated_at"
        )
        .eq("role", "artist")
        .order("created_at", {
            ascending: false
        });

    if (error) {
        throw create_error(
            "작가 계정을 조회하지 못했습니다.",
            500
        );
    }

    return data;
}

export async function update_artist_status(
    user_id,
    is_active
) {
    if (typeof is_active !== "boolean") {
        throw create_error(
            "올바르지 않은 계정 상태입니다.",
            400
        );
    }

    const { data, error } = await supabase
        .from("profiles")
        .update({
            is_active
        })
        .eq("id", user_id)
        .eq("role", "artist")
        .select(
            "id, account_id, role, is_active"
        )
        .maybeSingle();

    if (error) {
        throw create_error(
            "계정 상태를 변경하지 못했습니다.",
            500
        );
    }

    if (!data) {
        throw create_error(
            "존재하지 않는 작가 계정입니다.",
            404
        );
    }

    return data;
}