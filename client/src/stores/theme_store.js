import {
    create
} from "zustand";

const storage_key = "lucky_draw_theme";

function get_saved_theme() {
    try {
        const saved = localStorage.getItem(
            storage_key
        );

        if (
            ["light", "dark", "system"].includes(saved)
        ) {
            return saved;
        }
    } catch {
        // Storage may be unavailable.
    }

    return "system";
}

function resolve_theme(theme) {
    if (theme !== "system") {
        return theme;
    }

    return window.matchMedia(
        "(prefers-color-scheme: dark)"
    ).matches
        ? "dark"
        : "light";
}

function apply_theme(theme) {
    const resolved = resolve_theme(theme);

    document.documentElement.dataset.theme =
        resolved;

    document.documentElement.style.colorScheme =
        resolved;

    return resolved;
}

const initial_theme = get_saved_theme();

export const use_theme_store = create((set, get) => ({
    theme: initial_theme,

    resolved_theme: apply_theme(initial_theme),

    set_theme: (theme) => {
        if (
            !["light", "dark", "system"].includes(theme)
        ) {
            return;
        }

        try {
            localStorage.setItem(
                storage_key,
                theme
            );
        } catch {
            // Keep the theme for this session.
        }

        set({
            theme,
            resolved_theme: apply_theme(theme)
        });
    },

    toggle_theme: () => {
        const next_theme =
            get().resolved_theme === "dark"
                ? "light"
                : "dark";

        get().set_theme(next_theme);
    },

    synchronize_theme: () => {
        set({
            resolved_theme: apply_theme(
                get().theme
            )
        });
    }
}));

window.matchMedia(
    "(prefers-color-scheme: dark)"
).addEventListener("change", () => {
    use_theme_store
        .getState()
        .synchronize_theme();
});