import { supabase } from "../config/supabase.js";
import { get_profile } from "../services/auth_service.js";

export async function auth_middleware(req, res, next) {
    try {
        const authorization = req.headers.authorization || "";

        if (!authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "로그인이 필요합니다."
            });
        }

        const access_token = authorization.slice(7).trim();

        const { data, error } = await supabase.auth.getUser(
            access_token
        );

        if (error || !data.user) {
            return res.status(401).json({
                success: false,
                message: "유효하지 않은 로그인 세션입니다."
            });
        }

        req.user = await get_profile(data.user.id);

        req.access_token = access_token;

        return next();
    } catch (error) {
        return next(error);
    }
}

export function super_admin_middleware(req, res, next) {
    if (!req.user || req.user.role !== "super_admin") {
        return res.status(403).json({
            success: false,
            message: "총괄 관리자 권한이 필요합니다."
        });
    }

    return next();
}