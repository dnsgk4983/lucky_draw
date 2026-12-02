import React from "react";

import {
    CalendarDays,
    Trophy,
    Timer,
    ArrowUpRight
} from "lucide-react";

import Button from "../common/button.jsx";

import {
    format_time
} from "../../utils/format_time.js";

export const status_labels = {
    created: "준비 중",
    open: "모집 중",
    closed: "모집 마감",
    countdown: "카운트다운",
    drawing: "추첨 중",
    completed: "추첨 완료",
    cancelled: "취소됨"
};

export default function EventCard({
    event,
    on_open
}) {
    return (
        <article className="event_card">
            <div className="event_card_top">
                <span className="event_card_symbol">
                    <CalendarDays size={23} />
                </span>

                <span
                    className={`status_badge status_badge__${event.status}`}
                >
                    {status_labels[event.status] || event.status}
                </span>
            </div>

            <div className="event_card_heading">
                <h3>{event.title}</h3>

                <p>
                    {event.description || "등록된 설명이 없습니다."}
                </p>
            </div>

            <div className="event_card_metrics">
                <span>
                    <Trophy size={16} />

                    당첨 {event.winner_count}명
                </span>

                <span>
                    <Timer size={16} />

                    {event.countdown_seconds}초
                </span>
            </div>

            <footer className="event_card_footer">
                <span>
                    {format_time(event.created_at)}
                </span>

                <Button
                    variant="secondary"
                    onClick={() => {
                        on_open(event);
                    }}
                >
                    관리

                    <ArrowUpRight size={15} />
                </Button>
            </footer>
        </article>
    );
}