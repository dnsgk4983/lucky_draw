import {
    useLayoutEffect,
    useRef
} from "react";

import gsap from "gsap";

export default function DrawAnimation() {
    const root_ref = useRef(null);

    useLayoutEffect(() => {
        if (
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            return;
        }

        const context = gsap.context(() => {
            gsap.to(
                ".participant_draw_orbit",
                {
                    rotation: 360,
                    duration: 4,
                    repeat: -1,
                    ease: "none"
                }
            );

            gsap.to(
                ".participant_draw_ticket",
                {
                    y: -8,
                    rotation: 5,
                    duration: 0.8,
                    repeat: -1,
                    yoyo: true,
                    ease: "sine.inOut"
                }
            );
        }, root_ref);

        return () => {
            context.revert();
        };
    }, []);

    return (
        <div
            ref={root_ref}
            className="participant_draw_animation"
            aria-hidden="true"
        >
            <div className="participant_draw_orbit">
                <i />
                <i />
                <i />
                <i />
            </div>

            <div className="participant_draw_ticket">
                <span>LUCKY</span>

                <strong>?</strong>

                <span>DRAW</span>
            </div>
        </div>
    );
}