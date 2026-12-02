import {
    randomBytes,
    createHash
} from "node:crypto";

import { supabase } from "../config/supabase.js";

function create_error(message, status) {
    const error = new Error(message);

    error.status = status;

    return error;
}

function hash_code(code) {
    return createHash("sha256")
        .update(code)
        .digest("hex");
}

function normalize_code(code) {
    return String(code || "")
        .trim()
        .toUpperCase();
}

export async function create_invite(
    max_uses = 1,
    valid_hours = 168
) {
    if (
        !Number.isInteger(max_uses)
        || max_uses < 1
        || max_uses > 100
    ) {
        throw create_error(
            "사용 가능 횟수는 1~100회입니다.",
            400
        );
    }

    if (
        !Number.isInteger(valid_hours)
        || valid_hours < 1
        || valid_hours > 8760
    ) {
        throw create_error(
            "유효기간을 확인해 주세요.",
            400
        );
    }

    const code = randomBytes(6)
        .toString("hex")
        .toUpperCase();

    const expires_at = new Date(
        Date.now() + valid_hours * 3600000
    ).toISOString();

    const { data, error } = await supabase
        .from("invite_codes")
        .insert({
            code_hash: hash_code(code),
            max_uses,
            used_count: 0,
            is_active: true,
            expires_at
        })
        .select(
            "id, max_uses, used_count, is_active, expires_at, created_at"
        )
        .single();

    if (error) {
        throw create_error(
            "초대코드를 생성하지 못했습니다.",
            500
        );
    }

    return {
        ...data,
        code
    };
}

export async function get_invites() {
    const { data, error } = await supabase
        .from("invite_codes")
        .select(
            "id, max_uses, used_count, is_active, expires_at, created_at"
        )
        .order("created_at", {
            ascending: false
        });

    if (error) {
        throw create_error(
            "초대코드를 조회하지 못했습니다.",
            500
        );
    }

    return data;
}

export async function disable_invite(invite_id) {
    const { data, error } = await supabase
        .from("invite_codes")
        .update({
            is_active: false
        })
        .eq("id", invite_id)
        .select("id, is_active")
        .maybeSingle();

    if (error) {
        throw create_error(
            "초대코드를 변경하지 못했습니다.",
            500
        );
    }

    if (!data) {
        throw create_error(
            "존재하지 않는 초대코드입니다.",
            404
        );
    }

    return data;
}

export async function register_artist(
    account_id,
    password,
    invite_code
) {
    const normalized_id = String(account_id || "")
        .trim()
        .toLowerCase();

    const normalized_code = normalize_code(invite_code);

    if (!/^[a-z0-9_]{4,20}$/.test(normalized_id)) {
        throw create_error(
            "아이디는 영문 소문자, 숫자, 언더바 4~20자로 입력해 주세요.",
            400
        );
    }

    if (
        typeof password !== "string"
        || password.length < 8
        || Buffer.byteLength(password, "utf8") > 72
    ) {
        throw create_error(
            "비밀번호는 8자 이상, UTF-8 기준 72바이트 이하여야 합니다.",
            400
        );
    }

    if (!/^[A-F0-9]{12}$/.test(normalized_code)) {
        throw create_error(
            "올바른 초대코드를 입력해 주세요.",
            400
        );
    }

    const code_hash = hash_code(normalized_code);

    const {
        data: invite,
        error: invite_error
    } = await supabase
        .from("invite_codes")
        .select(
            "id, max_uses, used_count, is_active, expires_at"
        )
        .eq("code_hash", code_hash)
        .maybeSingle();

    if (invite_error) {
        throw create_error(
            "초대코드를 확인하지 못했습니다.",
            500
        );
    }

    if (
        !invite
        || !invite.is_active
        || invite.used_count >= invite.max_uses
        || (
            invite.expires_at
            && new Date(invite.expires_at).getTime() <= Date.now()
        )
    ) {
        throw create_error(
            "사용할 수 없는 초대코드입니다.",
            400
        );
    }

    const {
        data: existing_profile,
        error: profile_error
    } = await supabase
        .from("profiles")
        .select("id")
        .eq("account_id", normalized_id)
        .maybeSingle();

    if (profile_error) {
        throw create_error(
            "계정 정보를 확인하지 못했습니다.",
            500
        );
    }

    if (existing_profile) {
        throw create_error(
            "이미 사용 중인 아이디입니다.",
            409
        );
    }

    const email = `${normalized_id}@lucky-draw.example.com`;

    const {
        data: auth_data,
        error: auth_error
    } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true
    });

    if (auth_error) {
        if (
            auth_error.code === "email_exists"
            || auth_error.code === "user_already_exists"
        ) {
            throw create_error(
                "이미 사용 중인 아이디입니다.",
                409
            );
        }

        throw create_error(
            "계정을 생성하지 못했습니다.",
            400
        );
    }

    const user_id = auth_data.user.id;

    const { error: register_error } = await supabase
        .rpc("register_artist", {
            p_user_id: user_id,
            p_account_id: normalized_id,
            p_code_hash: code_hash
        });

    if (register_error) {
        const {
            data: saved_profile,
            error: check_error
        } = await supabase
            .from("profiles")
            .select("id, account_id, role")
            .eq("id", user_id)
            .maybeSingle();

        if (saved_profile) {
            return saved_profile;
        }

        if (check_error) {
            console.error(
                "[REGISTER RECONCILIATION REQUIRED]",
                user_id
            );

            throw create_error(
                "가입 상태 확인이 필요합니다. 관리자에게 문의해 주세요.",
                503
            );
        }

        const {
            error: rollback_error
        } = await supabase.auth.admin.deleteUser(user_id);

        if (rollback_error) {
            console.error(
                "[REGISTER ROLLBACK FAILED]",
                user_id
            );
        }

        if (
            register_error.message.includes(
                "INVALID_INVITE_CODE"
            )
        ) {
            throw create_error(
                "사용할 수 없는 초대코드입니다.",
                400
            );
        }

        if (register_error.code === "23505") {
            throw create_error(
                "이미 사용 중인 아이디입니다.",
                409
            );
        }

        throw create_error(
            "회원가입 처리에 실패했습니다.",
            500
        );
    }

    return {
        id: user_id,
        account_id: normalized_id,
        role: "artist"
    };
}