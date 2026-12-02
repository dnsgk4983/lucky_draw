export function error_middleware(error, req, res, next) {
    console.error("[ERROR]", error.message);

    const status_code = Number.isInteger(error.status)
        && error.status >= 400
        && error.status <= 599
        ? error.status
        : 500;

    return res.status(status_code).json({
        success: false,
        message: status_code >= 500
            ? "Internal server error."
            : error.message
    });
}