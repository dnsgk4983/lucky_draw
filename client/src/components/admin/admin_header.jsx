import React from "react";

import {
    Menu,
    UserRound
} from "lucide-react";

export default function AdminHeader({
    title,
    profile,
    on_menu
}) {
    return (
        <header className="workspace_header">
            <div className="workspace_header_title">
                <button
                    className="icon_button mobile_menu_button"
                    aria-label="메뉴 열기"
                    onClick={on_menu}
                >
                    <Menu size={24} />
                </button>

                <span>Artist Studio</span>

                <span className="header_separator">/</span>

                <strong>{title}</strong>
            </div>

            <div className="workspace_profile">
                <div className="profile_avatar">
                    <UserRound size={19} />
                </div>

                <div className="profile_information">
                    <strong>{profile.account_id}</strong>

                    <span>
                        {profile.role === "super_admin"
                            ? "총괄 관리자"
                            : "작가"}
                    </span>
                </div>
            </div>
        </header>
    );
}