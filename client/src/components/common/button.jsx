import React from "react";

export default function Button({
    children,
    variant = "primary",
    type = "button",
    loading = false,
    disabled = false,
    className = "",
    ...props
}) {
    return (
        <button
            {...props}
            type={type}
            className={
                `common_button common_button__${variant} ${className}`
            }
            disabled={disabled || loading}
            aria-busy={loading}
        >
            {loading && (
                <span className="button_spinner" />
            )}

            <span>{children}</span>
        </button>
    );
}