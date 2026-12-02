import React, {
    useEffect,
    useId,
    useLayoutEffect,
    useRef
} from "react";

import {
    createPortal
} from "react-dom";

import gsap from "gsap";

import {
    X
} from "lucide-react";

export default function Modal({
    title,
    description,
    children,
    on_close,
    busy = false
}) {
    const overlay_ref = useRef(null);
    const panel_ref = useRef(null);
    const close_ref = useRef(on_close);
    const busy_ref = useRef(busy);

    const title_id = useId();
    const description_id = useId();

    useLayoutEffect(() => {
        close_ref.current = on_close;
        busy_ref.current = busy;
    }, [on_close, busy]);

    useLayoutEffect(() => {
        const previous_focus = document.activeElement;

        const previous_overflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        panel_ref.current?.focus({
            preventScroll: true
        });

        const context = gsap.context(() => {
            if (
                window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches
            ) {
                return;
            }

            const timeline = gsap.timeline();

            timeline.from(overlay_ref.current, {
                opacity: 0,
                duration: 0.18,
                ease: "power2.out"
            });

            timeline.from(panel_ref.current, {
                opacity: 0,
                y: 12,
                scale: 0.98,
                duration: 0.28,
                ease: "power3.out",
                clearProps: "transform,opacity"
            }, 0);
        });

        return () => {
            context.revert();

            document.body.style.overflow =
                previous_overflow;

            if (previous_focus?.isConnected) {
                previous_focus.focus({
                    preventScroll: true
                });
            }
        };
    }, []);

    useEffect(() => {
        function handle_key(event) {
            if (
                event.key === "Escape"
                && !busy_ref.current
            ) {
                event.preventDefault();

                close_ref.current();

                return;
            }

            if (event.key !== "Tab") {
                return;
            }

            const elements = Array.from(
                panel_ref.current?.querySelectorAll(
                    'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]'
                ) || []
            ).filter((element) => {
                return element.getClientRects().length > 0;
            });

            if (!elements.length) {
                event.preventDefault();

                return;
            }

            const first = elements[0];
            const last = elements[elements.length - 1];

            const current = document.activeElement;

            if (
                !panel_ref.current.contains(current)
                || current === panel_ref.current
            ) {
                event.preventDefault();

                if (event.shiftKey) {
                    last.focus();
                } else {
                    first.focus();
                }

                return;
            }

            if (event.shiftKey && current === first) {
                event.preventDefault();

                last.focus();
            } else if (
                !event.shiftKey
                && current === last
            ) {
                event.preventDefault();

                first.focus();
            }
        }

        window.addEventListener(
            "keydown",
            handle_key
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handle_key
            );
        };
    }, []);

    return createPortal(
        <div
            className="modal_overlay"
            ref={overlay_ref}
            onClick={(event) => {
                if (
                    event.target === event.currentTarget
                    && !busy
                ) {
                    on_close();
                }
            }}
        >
            <section
                className="modal_panel"
                ref={panel_ref}
                role="dialog"
                aria-modal="true"
                aria-labelledby={title_id}
                aria-describedby={
                    description
                        ? description_id
                        : undefined
                }
                tabIndex={-1}
            >
                <header className="modal_header">
                    <div>
                        <h2 id={title_id}>
                            {title}
                        </h2>

                        {description && (
                            <p id={description_id}>
                                {description}
                            </p>
                        )}
                    </div>

                    <button
                        className="icon_button"
                        type="button"
                        aria-label="닫기"
                        disabled={busy}
                        onClick={on_close}
                    >
                        <X size={22} />
                    </button>
                </header>

                <div className="modal_body">
                    {children}
                </div>
            </section>
        </div>,
        document.body
    );
}