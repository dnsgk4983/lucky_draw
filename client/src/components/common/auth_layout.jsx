import React, {
    useLayoutEffect,
    useRef
} from "react";

import gsap from "gsap";

import {
    Sparkles,
    Ticket,
    ArrowUpRight
} from "lucide-react";

export default function AuthLayout({
    children,
    title,
    description,
    mode
}) {
    const container_ref = useRef(null);

    useLayoutEffect(() => {
        if (
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            return;
        }

        const context = gsap.context(() => {
            gsap.from(".auth_content", {
                opacity: 0,
                y: 18,
                duration: 0.55,
                ease: "power3.out"
            });

            gsap.from(".auth_art_ticket", {
                opacity: 0,
                y: 24,
                rotation: -14,
                duration: 0.8,
                ease: "power3.out"
            });
        }, container_ref);

        return () => {
            context.revert();
        };
    }, []);

    return (
        <main
            className="auth_page"
            ref={container_ref}
        >
            <section className="auth_visual">
                <div className="brand">
                    <span className="brand_symbol">
                        <Sparkles size={22} />
                    </span>

                    <span>lucky draw.</span>
                </div>

                <div className="auth_visual_content">
                    <span className="visual_eyebrow">
                        MAKE IT MEMORABLE
                    </span>

                    <h2>
                        설렘이
                        <br />
                        행운이 되는 순간.
                    </h2>

                    <p>
                        누구나 함께 즐길 수 있는
                        <br />
                        실시간 이벤트 추첨 서비스.
                    </p>

                    <div className="auth_art">
                        <div className="auth_art_ticket">
                            <div className="ticket_top">
                                <Ticket size={30} />

                                <ArrowUpRight size={24} />
                            </div>

                            <span className="ticket_caption">
                                YOUR LUCKY MOMENT
                            </span>

                            <strong>GOOD LUCK!</strong>

                            <div className="ticket_bottom">
                                <span>LUCKY DRAW</span>

                                <Sparkles size={20} />
                            </div>
                        </div>
                    </div>
                </div>

                <footer className="visual_footer">
                    REAL-TIME EVENT EXPERIENCE
                </footer>
            </section>

            <section className="auth_main">
                <div className="auth_content">
                    <div className="mobile_brand">
                        <Sparkles size={22} />

                        lucky draw.
                    </div>

                    <div className="auth_form_scene" key={mode}>
                    <header className="auth_heading">
                        <span className="auth_eyebrow">
                            ARTIST STUDIO
                        </span>

                        <h1>{title}</h1>

                        <p>{description}</p>
                    </header>

                    {children}
                    </div>
                </div>

                <footer className="auth_footer">
                    © {new Date().getFullYear()} Lucky Draw
                </footer>
            </section>
        </main>
    );
}