import { createClient } from "@supabase/supabase-js";
import { supabase } from "../config/supabase.js";
import { env } from "../config/env.js";

function create_auth_client() {
    return createClient(
        env.supabase_url,
        env.supabase_service_role_key,
        {
            auth: {
                autoRefreshToken: false,
                persistSession: false,
                detectSessionInUrl: false
            }
        }
    );
}

function create_error(message, status) {
    const error = new Error(message);

    error.status = status;

    return error;
}

export async function get_profile(user_id) {
    const { data, error } = await supabase
        .from("profiles")
        .select("id, account_id, role, is_active")
        .eq("id", user_id)
        .maybeSingle();

    if (error) {
        throw create_error(
            "계정 정보를 확인하지 못했습니다.",
            500
        );
    }

    if (!data || !data.is_active) {
        throw create_error(
            "사용할 수 없는 계정입니다.",
            403
        );
    }

    if (!["artist", "super_admin"].includes(data.role)) {
        throw create_error(
            "접근 권한이 없습니다.",
            403
        );
    }

    return data;
}

export async function login_account(account_id, password) {
    const normalized_id = String(
        account_id || ""
    ).trim().toLowerCase();

    if (
        !/^[a-z0-9_]{4,20}$/.test(normalized_id)
        || typeof password !== "string"
        || password.length < 8
        || password.length > 1024
    ) {
        throw create_error(
            "아이디 또는 비밀번호를 확인해 주세요.",
            401
        );
    }

    const auth_client = create_auth_client();

    const email = `${normalized_id}@lucky-draw.example.com`;

    const { data, error } = await auth_client.auth
        .signInWithPassword({
            email,
            password
        });

    if (error || !data.session || !data.user) {
        throw create_error(
            "아이디 또는 비밀번호가 올바르지 않습니다.",
            401
        );
    }

    let profile;

    try {
        profile = await get_profile(data.user.id);
    } catch (error) {
        await auth_client.auth.signOut({
            scope: "local"
        });

        throw error;
    }

    return {
        profile,
        session: {
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_at: data.session.expires_at
        }
    };
}

export async function refresh_session(refresh_token) {
    if (
        typeof refresh_token !== "string"
        || !refresh_token
    ) {
        throw create_error(
            "로그인이 필요합니다.",
            401
        );
    }

    const auth_client = create_auth_client();

    const { data, error } = await auth_client.auth
        .refreshSession({
            refresh_token
        });

    if (error || !data.session || !data.user) {
        throw create_error(
            "로그인 세션이 만료되었습니다.",
            401
        );
    }

    let profile;

    try {
        profile = await get_profile(data.user.id);
    } catch (error) {
        await auth_client.auth.signOut({
            scope: "local"
        });

        throw error;
    }

    return {
        profile,
        session: {
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_at: data.session.expires_at
        }
    };
}

export async function logout_account(access_token) {
    const { error } = await supabase.auth.admin.signOut(
        access_token,
        "local"
    );

    if (error) {
        throw create_error(
            "로그아웃 처리에 실패했습니다.",
            500
        );
    }
}