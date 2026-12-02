import React from "react";

import {
    Sparkles,
    LayoutDashboard,
    CalendarDays,
    UsersRound,
    Ticket,
    LogOut,
    X
} from "lucide-react";

const workspace_items = [
    {
        id: "dashboard",
        label: "대시보드",
        icon: LayoutDashboard
    },
    {
        id: "events",
        label: "이벤트 관리",
        icon: CalendarDays
    }
];

const admin_items = [
    {
        id: "artists",
        label: "작가 관리",
        icon: UsersRound
    },
    {
        id: "invites",
        label: "초대코드 관리",
        icon: Ticket
    }
];

export default function AdminSidebar({
    active,
    profile,
    mobile_open,
    on_select,
    on_close,
    on_logout
}) {
    function render_items(items) {
        return items.map((item) => {
            const Icon = item.icon;

            return (
                <button
                    key={item.id}
                    className={
                        `sidebar_item ${
                            active === item.id
                                ? "is_active"
                                : ""
                        }`
                    }
                    onClick={() => {
                        on_select(item.id);
                        on_close();
                    }}
                >
                    <Icon size={19} />

                    <span>{item.label}</span>
                </button>
            );
        });
    }

    return (
        <>
            {mobile_open && (
                <button
                    className="sidebar_backdrop"
                    aria-label="메뉴 닫기"
                    onClick={on_close}
                />
            )}

            <aside
                className={
                    `workspace_sidebar ${
                        mobile_open ? "is_open" : ""
                    }`
                }
            >
                <div className="sidebar_brand">
                    <span className="brand_symbol">
                        <Sparkles size={22} />
                    </span>

                    <strong>lucky draw.</strong>

                    <button
                        className="icon_button sidebar_close"
                        aria-label="메뉴 닫기"
                        onClick={on_close}
                    >
                        <X size={22} />
                    </button>
                </div>

                <div className="sidebar_navigation">
                    <span className="sidebar_label">
                        WORKSPACE
                    </span>

                    {render_items(workspace_items)}

                    {profile.role === "super_admin" && (
                        <>
                            <span className="sidebar_label">
                                ADMINISTRATION
                            </span>

                            {render_items(admin_items)}
                        </>
                    )}
                </div>

                <div className="sidebar_footer">
                    <button
                        className="sidebar_item"
                        onClick={on_logout}
                    >
                        <LogOut size={19} />

                        로그아웃
                    </button>

                    <span>LUCKY DRAW STUDIO</span>
                </div>
            </aside>
        </>
    );
}