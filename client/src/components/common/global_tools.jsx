import {
    useEffect,
    useState
} from "react";

import {
    createPortal
} from "react-dom";

import {
    useLocation
} from "react-router-dom";

import {
    Terminal
} from "lucide-react";

import ThemeToggle from "./theme_toggle.jsx";

import DevPanel from "../admin/dev_panel.jsx";

import { use_auth_store } from "../../stores/auth_store.js";

import {
    use_theme_store
} from "../../stores/theme_store.js";

import "../../styles/_theme.scss";
import "../../styles/_dev_panel.scss";

export default function GlobalTools() {
    const location = useLocation();

    const profile = use_auth_store(
        (state) => state.profile
    );

    const theme = use_theme_store(
        (state) => state.theme
    );

    const set_theme = use_theme_store(
        (state) => state.set_theme
    );

    const [dev_open, set_dev_open] =
        useState(false);

    const [header, set_header] =
        useState(null);

    const super_admin =
        profile?.role === "super_admin";

    const participant_page =
        location.pathname.startsWith("/join/");

    const dashboard_page =
        location.pathname.startsWith("/dashboard");

    useEffect(() => {
        set_dev_open(false);

        if (!dashboard_page) {
            set_header(null);
            return;
        }

        function find_header() {
            const target = document.querySelector(
                ".workspace_header, .admin_header, .dashboard_header"
            );

            set_header((previous) => {
                return previous === target
                    ? previous
                    : target;
            });
        }

        find_header();

        const observer = new MutationObserver(
            find_header
        );

        observer.observe(
            document.getElementById("root"),
            {
                childList: true,
                subtree: true
            }
        );

        return () => {
            observer.disconnect();
        };
    }, [location.pathname, dashboard_page]);

    const tools = (
        <div
            className={
                `global_tools ${
                    header
                        ? "is_header_tools"
                        : ""
                }`
            }
        >
            {super_admin && dashboard_page && (
                <button
                    type="button"
                    className="global_tool_button global_dev_button"
                    title="개발자 테스트 센터"
                    onClick={() => {
                        set_dev_open(true);
                    }}
                >
                    <Terminal size={17} />

                    <span>DEV</span>
                </button>
            )}

            <ThemeToggle />

            {!participant_page && (
                <button
                    type="button"
                    className="global_tool_button global_system_button"
                    title="시스템 테마 사용"
                    aria-label="시스템 테마 사용"
                    aria-pressed={theme === "system"}
                    onClick={() => {
                        set_theme("system");
                    }}
                >
                    AUTO
                </button>
            )}
        </div>
    );

    return (
        <>
            {header
                ? createPortal(tools, header)
                : tools}

            {super_admin
                && dashboard_page
                && dev_open && (
                    <DevPanel
                        on_close={() => {
                            set_dev_open(false);
                        }}
                    />
                )}
        </>
    );
}