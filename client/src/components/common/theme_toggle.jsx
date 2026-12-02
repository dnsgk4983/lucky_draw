import {
    Moon,
    Sun
} from "lucide-react";

import {
    use_theme_store
} from "../../stores/theme_store.js";

export default function ThemeToggle() {
    const theme = use_theme_store(
        (state) => state.resolved_theme
    );

    const toggle_theme = use_theme_store(
        (state) => state.toggle_theme
    );

    const dark = theme === "dark";

    return (
        <button
            type="button"
            className="global_tool_button"
            title={dark
                ? "라이트 모드"
                : "다크 모드"}
            aria-label={dark
                ? "라이트 모드로 전환"
                : "다크 모드로 전환"}
            onClick={toggle_theme}
        >
            {dark
                ? <Sun size={19} />
                : <Moon size={19} />}
        </button>
    );
}