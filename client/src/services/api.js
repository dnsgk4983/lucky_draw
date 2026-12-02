import axios from "axios";

const api = axios.create({
    baseURL: `${import.meta.env.VITE_API_URL}/api`,
    timeout: 15000,
    headers: {
        "Content-Type": "application/json"
    }
});

let auth_handlers = null;
let refresh_promise = null;

export function configure_api_auth(handlers) {
    auth_handlers = handlers;
}

export function get_error_message(error) {
    return error.response?.data?.message
        || "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}

api.interceptors.request.use((config) => {
    if (config.skip_auth) {
        return config;
    }

    const token = auth_handlers?.get_token();

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const config = error.config;

        if (
            !config
            || config.skip_auth
            || config.auth_retry
            || error.response?.status !== 401
            || !auth_handlers?.get_token()
        ) {
            return Promise.reject(error);
        }

        config.auth_retry = true;

        try {
            if (!refresh_promise) {
                refresh_promise = auth_handlers.refresh()
                    .finally(() => {
                        refresh_promise = null;
                    });
            }

            await refresh_promise;

            return api(config);
        } catch (refresh_error) {
            return Promise.reject(refresh_error);
        }
    }
);

export default api;