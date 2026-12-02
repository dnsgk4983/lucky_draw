import { create } from "zustand";

import api, {
    configure_api_auth
} from "../services/api.js";

const storage_key = "lucky_draw_session";

let initialize_promise = null;
let session_version = 0;

function read_session() {
    try {
        const value = localStorage.getItem(storage_key);

        return value ? JSON.parse(value) : null;
    } catch {
        return null;
    }
}

function save_session(session) {
    localStorage.setItem(
        storage_key,
        JSON.stringify(session)
    );
}

function remove_session() {
    localStorage.removeItem(storage_key);
}

export const use_auth_store = create((set, get) => ({
    profile: null,
    session: read_session(),
    initialized: false,

    clear: () => {
        session_version += 1;

        remove_session();

        set({
            profile: null,
            session: null,
            initialized: true
        });
    },

    apply_session: (data) => {
        save_session(data.session);

        set({
            profile: data.profile,
            session: data.session,
            initialized: true
        });
    },

    initialize: () => {
        if (initialize_promise) {
            return initialize_promise;
        }

        if (get().initialized) {
            return Promise.resolve();
        }

        initialize_promise = (async () => {
            if (!get().session?.refresh_token) {
                get().clear();

                return;
            }

            try {
                await get().refresh();
            } catch {
                get().clear();
            }
        })().finally(() => {
            initialize_promise = null;
        });

        return initialize_promise;
    },

    login: async (account_id, password) => {
        session_version += 1;

        const version = session_version;

        const { data } = await api.post(
            "/auth/login",
            {
                account_id,
                password
            },
            {
                skip_auth: true
            }
        );

        if (version === session_version) {
            get().apply_session(data);
        }

        return data.profile;
    },

    register: async (
        account_id,
        password,
        invite_code
    ) => {
        const { data } = await api.post(
            "/invites/register",
            {
                account_id,
                password,
                invite_code
            },
            {
                skip_auth: true
            }
        );

        return data.profile;
    },

    refresh: async () => {
        const refresh_token = get().session?.refresh_token;

        const version = session_version;

        if (!refresh_token) {
            throw new Error("Session unavailable.");
        }

        try {
            const { data } = await api.post(
                "/auth/refresh",
                {
                    refresh_token
                },
                {
                    skip_auth: true
                }
            );

            if (version !== session_version) {
                throw new Error("Session changed.");
            }

            get().apply_session(data);

            return data.session;
        } catch (error) {
            if (version === session_version) {
                get().clear();
            }

            throw error;
        }
    },

    logout: async () => {
        const token = get().session?.access_token;

        get().clear();

        if (!token) {
            return;
        }

        try {
            await api.post(
                "/auth/logout",
                {},
                {
                    skip_auth: true,
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
        } catch {
            // Local session is already cleared.
        }
    }
}));

configure_api_auth({
    get_token: () => {
        return use_auth_store.getState()
            .session?.access_token;
    },
    refresh: () => {
        return use_auth_store.getState().refresh();
    }
});