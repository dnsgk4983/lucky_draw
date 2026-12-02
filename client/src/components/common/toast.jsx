import React, {
    useEffect
} from "react";

import {
    CheckCircle2,
    AlertCircle,
    X
} from "lucide-react";

export default function Toast({
    message,
    type = "success",
    on_close
}) {
    useEffect(() => {
        const timer = window.setTimeout(
            on_close,
            4000
        );

        return () => {
            window.clearTimeout(timer);
        };
    }, [message, on_close]);

    const Icon = type === "error"
        ? AlertCircle
        : CheckCircle2;

    return (
        <div
            className={`common_toast common_toast__${type}`}
            role={type === "error" ? "alert" : "status"}
        >
            <Icon size={20} />

            <span>{message}</span>

            <button
                className="icon_button"
                aria-label="알림 닫기"
                onClick={on_close}
            >
                <X size={17} />
            </button>
        </div>
    );
}