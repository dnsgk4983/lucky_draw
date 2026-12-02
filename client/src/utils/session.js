const session_prefix = "lucky_draw_participant_";

export function get_session_token(access_token) {
    return localStorage.getItem(
        `${session_prefix}${access_token}`
    );
}

export function create_session_token(access_token) {
    const existing_token = get_session_token(
        access_token
    );

    if (existing_token) {
        return existing_token;
    }

    const bytes = new Uint8Array(32);

    window.crypto.getRandomValues(bytes);

    const session_token = Array.from(bytes)
        .map((byte) => {
            return byte.toString(16).padStart(2, "0");
        })
        .join("");

    localStorage.setItem(
        `${session_prefix}${access_token}`,
        session_token
    );

    return session_token;
}