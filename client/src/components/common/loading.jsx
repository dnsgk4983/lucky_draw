import React from "react";

export default function Loading() {
    return (
        <div
            className="loading_screen"
            role="status"
        >
            <span className="loading_spinner" />

            <p>잠시만 기다려 주세요.</p>
        </div>
    );
}