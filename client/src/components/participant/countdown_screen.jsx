import {
    useLayoutEffect,
    useRef
} from "react";

import {
    Timer
} from "lucide-react";

import gsap from "gsap";

import DrawAnimation from "./draw_animation.jsx";

export default function CountdownScreen({
    remaining,
    duration
}) {
    const number_ref = useRef(null);

    const seconds = Math.max(
        0,
        Math.ceil(remaining / 1000)
    );

    const progress = Math.min(
        1,
        remaining / Math.max(
            1000,
            duration * 1000
        )
    );

    useLayoutEffect(() => {
        if (
            !number_ref.current
            || window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            return;
        }

        const animation = gsap.fromTo(
            number_ref.current,
            {
                scale: 1.12,
                opacity: 0.6
            },
            {
                scale: 1,
                opacity: 1,
                duration: 0.4,
                ease: "power3.out"
            }
        );

        return () => {
            animation.kill();
        };
    }, [seconds]);

    return (
        <section className="participant_draw_screen">
            {seconds > 0 ? (
                <>
                    <div className="participant_draw_eyebrow">
                        <Timer size={17} />

                        LIVE COUNTDOWN
                    </div>

                    <h2>곧 추첨이 시작됩니다!</h2>

                    <div className="participant_countdown_ring">
                        <svg
                            viewBox="0 0 200 200"
                            aria-hidden="true"
                        >
                            <circle
                                className="countdown_ring_track"
                                cx="100"
                                cy="100"
                                r="88"
                            />

                            <circle
                                className="countdown_ring_fill"
                                cx="100"
                                cy="100"
                                r="88"
                                pathLength="100"
                                strokeDasharray="100"
                                strokeDashoffset={
                                    100 - progress * 100
                                }
                            />
                        </svg>

                        <strong ref={number_ref}>
                            {seconds}
                        </strong>
                    </div>

                    <p>
                        행운의 주인공이 결정되기까지
                        잠시만 기다려 주세요.
                    </p>
                </>
            ) : (
                <>
                    <DrawAnimation />

                    <h2>행운의 주인공을 찾는 중</h2>

                    <p>
                        서버에서 당첨 결과를 확인하고 있습니다.
                    </p>
                </>
            )}

            <small>
                추첨이 끝날 때까지 화면을 유지해 주세요.
            </small>
        </section>
    );
}