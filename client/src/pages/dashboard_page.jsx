import React, {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState
} from "react";

import gsap from "gsap";

import {
    CalendarDays,
    Radio,
    Trophy,
    Clock3,
    Plus,
    Search,
    Ticket,
    RefreshCw
} from "lucide-react";

import AdminSidebar from "../components/admin/admin_sidebar.jsx";
import AdminHeader from "../components/admin/admin_header.jsx";
import EventCard from "../components/admin/event_card.jsx";
import EventSettings from "../components/admin/event_settings.jsx";
import ArtistManager from "../components/admin/artist_manager.jsx";
import InviteManager from "../components/admin/invite_manager.jsx";
import EventPage from "./event_page.jsx";

import Button from "../components/common/button.jsx";
import Toast from "../components/common/toast.jsx";

import {
    use_auth_store
} from "../stores/auth_store.js";

import api, {
    get_error_message
} from "../services/api.js";

const page_titles = {
    dashboard: "대시보드",
    events: "이벤트 관리",
    artists: "작가 관리",
    invites: "초대코드 관리"
};

export default function DashboardPage() {
    const profile = use_auth_store(
        (state) => state.profile
    );

    const logout = use_auth_store(
        (state) => state.logout
    );

    const content_ref = useRef(null);

    const [active, set_active] = useState("dashboard");
    const [events, set_events] = useState([]);
    const [loading, set_loading] = useState(true);
    const [error, set_error] = useState("");
    const [selected_id, set_selected_id] = useState(null);
    const [settings, set_settings] = useState(null);
    const [mobile_open, set_mobile_open] = useState(false);
    const [search, set_search] = useState("");
    const [filter, set_filter] = useState("all");
    const [toast, set_toast] = useState(null);

    const selected_event = events.find((event) => {
        return event.id === selected_id;
    });

    const notify = useCallback((message, type = "success") => {
        set_toast({
            message,
            type
        });
    }, []);

    const close_toast = useCallback(() => {
        set_toast(null);
    }, []);

    const load_events = useCallback(async () => {
        set_loading(true);
        set_error("");

        try {
            const { data } = await api.get("/events");

            set_events(data.events);
        } catch (error) {
            set_error(
                get_error_message(error)
            );
        } finally {
            set_loading(false);
        }
    }, []);

    useEffect(() => {
        load_events();
    }, [load_events]);

    useLayoutEffect(() => {
        if (
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            return;
        }

        const context = gsap.context(() => {
            gsap.from(".workspace_content_inner", {
                opacity: 0,
                y: 10,
                duration: 0.3,
                ease: "power2.out"
            });
        }, content_ref);

        return () => {
            context.revert();
        };
    }, [active, selected_id]);

    function select_page(page) {
        if (
            ["artists", "invites"].includes(page)
            && profile.role !== "super_admin"
        ) {
            return;
        }

        set_active(page);
        set_selected_id(null);
        set_search("");
        set_filter("all");
    }

    function save_event(event) {
        set_events((current) => {
            const exists = current.some((item) => {
                return item.id === event.id;
            });

            if (!exists) {
                return [
                    event,
                    ...current
                ];
            }

            return current.map((item) => {
                return item.id === event.id
                    ? event
                    : item;
            });
        });
    }

    function open_event(event) {
        set_active("events");
        set_selected_id(event.id);
    }

    function delete_event(event_id) {
        set_events((current) => {
            return current.filter((event) => {
                return event.id !== event_id;
            });
        });

        set_selected_id(null);

        notify("이벤트를 삭제했습니다.");
    }

    const filtered_events = events.filter((event) => {
        const keyword = search.trim().toLowerCase();

        const matches_search = [
            event.title,
            event.description
        ].some((value) => {
            return String(value || "")
                .toLowerCase()
                .includes(keyword);
        });

        return matches_search
            && (
                filter === "all"
                || event.status === filter
            );
    });

    const statistics = [
        {
            label: "전체 이벤트",
            value: events.length,
            icon: CalendarDays,
            tone: "purple"
        },
        {
            label: "참여 모집 중",
            value: events.filter((event) => {
                return event.status === "open";
            }).length,
            icon: Radio,
            tone: "green"
        },
        {
            label: "준비 중",
            value: events.filter((event) => {
                return event.status === "created";
            }).length,
            icon: Clock3,
            tone: "orange"
        },
        {
            label: "추첨 완료",
            value: events.filter((event) => {
                return event.status === "completed";
            }).length,
            icon: Trophy,
            tone: "blue"
        }
    ];

    function render_events(items) {
        if (loading) {
            return (
                <div className="workspace_empty">
                    <span className="loading_spinner" />

                    이벤트를 불러오는 중입니다.
                </div>
            );
        }

        if (error) {
            return (
                <div className="workspace_empty">
                    <p>{error}</p>

                    <Button
                        variant="secondary"
                        onClick={load_events}
                    >
                        다시 시도
                    </Button>
                </div>
            );
        }

        if (!items.length) {
            return (
                <div className="workspace_empty">
                    <div className="empty_symbol">
                        <Ticket size={30} />
                    </div>

                    <h3>
                        {events.length
                            ? "검색 결과가 없습니다."
                            : "아직 등록된 이벤트가 없습니다."}
                    </h3>

                    <p>
                        {events.length
                            ? "검색어 또는 필터를 변경해 주세요."
                            : "첫 번째 이벤트를 만들어 보세요."}
                    </p>

                    {!events.length && (
                        <Button
                            onClick={() => {
                                set_settings({
                                    event: null
                                });
                            }}
                        >
                            <Plus size={17} />

                            새 이벤트
                        </Button>
                    )}
                </div>
            );
        }

        return (
            <div className="event_card_grid">
                {items.map((event) => (
                    <EventCard
                        key={event.id}
                        event={event}
                        on_open={open_event}
                    />
                ))}
            </div>
        );
    }

    function render_content() {
        if (active === "artists") {
            return (
                <ArtistManager notify={notify} />
            );
        }

        if (active === "invites") {
            return (
                <InviteManager notify={notify} />
            );
        }

        if (selected_event) {
            return (
                <EventPage
                    key={selected_event.id}
                    event={selected_event}
                    notify={notify}
                    on_back={() => {
                        set_selected_id(null);
                    }}
                    on_edit={() => {
                        set_settings({
                            event: selected_event
                        });
                    }}
                    on_updated={save_event}
                    on_deleted={delete_event}
                />
            );
        }

        return (
            <>
                <header className="page_heading">
                    <div>
                        <span className="auth_eyebrow">
                            ARTIST STUDIO
                        </span>

                        <h1>
                            {active === "dashboard"
                                ? "이벤트 대시보드"
                                : "이벤트 관리"}
                        </h1>

                        <p>
                            이벤트를 만들고 운영 현황을 관리해 보세요.
                        </p>
                    </div>

                    <Button
                        onClick={() => {
                            set_settings({
                                event: null
                            });
                        }}
                    >
                        <Plus size={20} />

                        새 이벤트
                    </Button>
                </header>

                {active === "dashboard" && (
                    <div className="statistics_grid">
                        {statistics.map((item) => {
                            const Icon = item.icon;

                            return (
                                <article
                                    className="statistic_card"
                                    key={item.label}
                                >
                                    <span
                                        className={
                                            `statistic_icon statistic_icon__${item.tone}`
                                        }
                                    >
                                        <Icon size={22} />
                                    </span>

                                    <span>{item.label}</span>

                                    <strong>
                                        {loading || error
                                            ? "-"
                                            : item.value}
                                    </strong>
                                </article>
                            );
                        })}
                    </div>
                )}

                <section className="event_list_section">
                    <header className="section_heading">
                        <div>
                            <h2>
                                {active === "dashboard"
                                    ? "최근 이벤트"
                                    : "전체 이벤트"}
                            </h2>

                            <p>
                                {loading || error
                                    ? "이벤트 목록"
                                    : `총 ${events.length}개의 이벤트`}
                            </p>
                        </div>

                        {active === "dashboard" ? (
                            <Button
                                variant="secondary"
                                onClick={() => {
                                    select_page("events");
                                }}
                            >
                                전체 보기
                            </Button>
                        ) : (
                            <Button
                                variant="secondary"
                                loading={loading}
                                onClick={load_events}
                            >
                                <RefreshCw size={16} />

                                새로고침
                            </Button>
                        )}
                    </header>

                    {active === "events" && (
                        <div className="event_filters">
                            <div className="event_search">
                                <Search size={18} />

                                <input
                                    value={search}
                                    aria-label="이벤트 검색"
                                    placeholder="이벤트 검색"
                                    onChange={(event) => {
                                        set_search(event.target.value);
                                    }}
                                />
                            </div>

                            <select
                                value={filter}
                                aria-label="이벤트 상태 필터"
                                onChange={(event) => {
                                    set_filter(event.target.value);
                                }}
                            >
                                <option value="all">전체 상태</option>
                                <option value="created">준비 중</option>
                                <option value="open">모집 중</option>
                                <option value="closed">모집 마감</option>
                                <option value="countdown">카운트다운</option>
                                <option value="drawing">추첨 중</option>
                                <option value="completed">추첨 완료</option>
                                <option value="cancelled">취소됨</option>
                            </select>
                        </div>
                    )}

                    {render_events(
                        active === "dashboard"
                            ? events.slice(0, 6)
                            : filtered_events
                    )}
                </section>
            </>
        );
    }

    return (
        <main className="workspace">
            <AdminSidebar
                active={active}
                profile={profile}
                mobile_open={mobile_open}
                on_select={select_page}
                on_close={() => {
                    set_mobile_open(false);
                }}
                on_logout={logout}
            />

            <div className="workspace_main">
                <AdminHeader
                    title={page_titles[active]}
                    profile={profile}
                    on_menu={() => {
                        set_mobile_open(true);
                    }}
                />

                <div
                    className="workspace_content"
                    ref={content_ref}
                >
                    <div className="workspace_content_inner">
                        {render_content()}
                    </div>
                </div>
            </div>

            {settings && (
                <EventSettings
                    event={settings.event}
                    on_close={() => {
                        set_settings(null);
                    }}
                    on_saved={(event) => {
                        save_event(event);

                        notify(
                            settings.event
                                ? "이벤트를 수정했습니다."
                                : "새 이벤트를 생성했습니다."
                        );

                        set_settings(null);
                        open_event(event);
                    }}
                />
            )}

            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    on_close={close_toast}
                />
            )}
        </main>
    );
}