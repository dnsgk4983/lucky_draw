import rateLimit from "express-rate-limit";

export const login_rate_limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        success: false,
        message: "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요."
    }
});

export const refresh_rate_limit = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        success: false,
        message: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요."
    }
});