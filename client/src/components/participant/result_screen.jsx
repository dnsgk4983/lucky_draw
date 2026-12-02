import {
    useLayoutEffect,
    useRef
} from "react";

import {
    Trophy,
    Ticket,
    CircleAlert
} from "lucide-react";

import gsap from "gsap";

export default function ResultScreen({
    result
}) {
    const root_ref = useRef(null);

    const winner = result.result === "winner";

    const eliminated =
        result.result === "eliminated";

    const number = String(
        result.participant_number ?? ""
    ).padStart(4, "0");

    const Icon = winner
        ? Trophy
        : eliminated
            ? CircleAlert
            : Ticket;

    useLayoutEffect(() => {
        if (
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            return;
        }

        const context = gsap.context(() => {
            gsap.fromTo(
                ".participant_result_symbol",
                {
                    scale: 0.65,
                    opacity: 0
                },
                {
                    scale: 1,
                    opacity: 1,
                    duration: 0.65,
                    ease: "back.out(1.5)"
                }
            );

            gsap.fromTo(
                ".participant_result_reveal",
                {
                    y: 14,
                    opacity: 0
                },
                {
                    y: 0,
                    opacity: 1,
                    duration: 0.5,
                    stagger: 0.12,
                    ease: "power2.out",
                    clearProps: "transform,opacity"
                }
            );

            if (winner) {
                gsap.fromTo(
                    ".participant_confetti",
                    {
                        x: 0,
                        y: 0,
                        scale: 0,
                        opacity: 1
                    },
                    {
                        x: (index) => {
                            return Math.cos(
                                index * 0.52
                            ) * 150;
                        },
                        y: (index) => {
                            return Math.sin(
                                index * 0.52
                            ) * 130;
                        },
                        rotation: (index) => {
                            return index * 57;
                        },
                        scale: 1,
                        opacity: 0,
                        duration: 1.7,
                        stagger: 0.025,
                        ease: "power2.out"
                    }
                );
            }
        }, root_ref);

        return () => {
            context.revert();
        };
    }, [winner]);

    return (
        <section
            ref={root_ref}
            className={
                `participant_draw_screen participant_result ${
                    winner ? "is_winner" : ""
                }`
            }
        >
            <div className="participant_result_art">
                {winner && Array.from(
                    {
                        length: 24
                    },
                    (_, index) => (
                        <i
                            key={index}
                            className="participant_confetti"
                        />
                    )
                )}

                <div className="participant_result_symbol">
                    <Icon size={48} />
                </div>
            </div>

            <div className="participant_result_reveal">
                <div className="participant_draw_eyebrow">
                    {winner
                        ? "CONGRATULATIONS"
                        : "DRAW RESULT"}
                </div>

                <h2>
                    {winner
                        ? "당첨을 축하합니다!"
                        : eliminated
                            ? "참여가 종료되었습니다."
                            : "아쉽지만 미당첨입니다."}
                </h2>
            </div>

            <div className="participant_result_ticket participant_result_reveal">
                <span>나의 참여 번호</span>

                <strong>{number}</strong>

                {winner && (
                    <small>
                        당첨 순번 {result.winner_order}번
                    </small>
                )}
            </div>

            <p className="participant_result_reveal">
                {winner
                    ? "당첨 화면을 유지하고 현장 운영진의 안내를 기다려 주세요."
                    : eliminated
                        ? "연결이 종료되어 추첨 대상에서 제외되었습니다."
                        : "이벤트에 함께해 주셔서 감사합니다."}
            </p>

            
        </section>
    );
}