import {
    login_account,
    refresh_session,
    logout_account
} from "../services/auth_service.js";

export async function login(req, res, next) {
    try {
        const {
            account_id,
            password
        } = req.body || {};

        const result = await login_account(
            account_id,
            password
        );

        return res.json({
            success: true,
            ...result
        });
    } catch (error) {
        return next(error);
    }
}

export async function refresh(req, res, next) {
    try {
        const {
            refresh_token
        } = req.body || {};

        const result = await refresh_session(
            refresh_token
        );

        return res.json({
            success: true,
            ...result
        });
    } catch (error) {
        return next(error);
    }
}

export function get_me(req, res) {
    return res.json({
        success: true,
        profile: req.user
    });
}

export async function logout(req, res, next) {
    try {
        await logout_account(req.access_token);

        return res.json({
            success: true,
            message: "로그아웃되었습니다."
        });
    } catch (error) {
        return next(error);
    }
}