import {
    useLayoutEffect,
    useRef
} from "react";

import {
    Sparkles,
    Ticket
} from "lucide-react";

import gsap from "gsap";
import Button from "../common/button.jsx";

export default function DrawReveal({
    on_complete
}) {
    const root_ref = useRef(null);
    const callback_ref = useRef(on_complete);
    const completed_ref = useRef(false);

    function finish() {
        if (!completed_ref.current) {
            completed_ref.current = true;
            callback_ref.current();
        }
    }

    useLayoutEffect(() => {
        callback_ref.current = on_complete;
    }, [on_complete]);

    useLayoutEffect(() => {
        if (
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            finish();
            return;
        }

        const context = gsap.context(() => {
            const timeline = gsap.timeline({
                onComplete: () => {
                    finish();
                }
            });

            timeline
                .fromTo(
                    ".draw_reveal_ticket",
                    {
                        scale: 0.8,
                        opacity: 0,
                        rotation: -12
                    },
                    {
                        scale: 1,
                        opacity: 1,
                        rotation: 0,
                        duration: 0.45,
                        ease: "back.out(1.4)"
                    }
                )
                .to(
                    ".draw_reveal_ticket",
                    {
                        rotation: 7,
                        duration: 0.12,
                        repeat: 9,
                        yoyo: true,
                        ease: "sine.inOut"
                    }
                )
                .fromTo(
                    ".draw_reveal_particle",
                    {
                        scale: 0,
                        opacity: 0
                    },
                    {
                        scale: 1,
                        opacity: 1,
                        duration: 0.35,
                        stagger: 0.025
                    },
                    0.5
                )
                .to(
                    ".draw_reveal_ticket",
                    {
                        scale: 1.16,
                        rotation: 0,
                        duration: 0.35,
                        ease: "power2.out"
                    }
                )
                .to(
                    ".draw_reveal_stage",
                    {
                        opacity: 0,
                        scale: 0.94,
                        duration: 0.3,
                        ease: "power2.inOut"
                    }
                );
        }, root_ref);

        return () => {
            context.revert();
        };
    }, []);

    return (
        <section
            ref={root_ref}
            className="participant_draw_screen draw_reveal"
            aria-live="polite"
        >
            <div className="draw_reveal_stage">
                <div className="draw_reveal_orbit">
                    {Array.from(
                        {
                            length: 12
                        },
                        (_, index) => (
                            <i
                                key={index}
                                className="draw_reveal_particle"
                                style={{
                                    "--particle_angle":
                                        `${index * 30}deg`
                                }}
                            />
                        )
                    )}
                </div>

                <div className="draw_reveal_ticket">
                    <Sparkles size={24} />

                    <Ticket size={62} />

                    <span>LUCKY DRAW</span>
                </div>
            </div>

            <div className="participant_draw_eyebrow">
                THE MOMENT OF LUCK
            </div>

            <h2>행운의 순간</h2>

            <p>
                추첨 결과를 공개합니다.
            </p>

            <Button variant="secondary" onClick={finish}>
                결과 바로 확인
            </Button>
        </section>
    );
}