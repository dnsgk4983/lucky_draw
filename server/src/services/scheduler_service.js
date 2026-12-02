import {
    get_due_draws,
    get_due_scheduled_events,
    start_scheduled_draw,
    execute_draw
} from "./draw_service.js";

import {
    broadcast_draw_state,
    broadcast_draw_result,
    broadcast_draw_failure
} from "../sockets/draw_socket.js";

let scheduler_timer = null;
let running = false;

async function process_scheduled_events(io) {
    const events =
        await get_due_scheduled_events();

    for (const event of events) {
        try {
            const result =
                await start_scheduled_draw(
                    event.event_id
                );

            if (result.success) {
                console.log(
                    "[SCHEDULER] Countdown started:",
                    event.event_id
                );

                await broadcast_draw_state(
                    io,
                    event.event_id
                );

                continue;
            }

            if (
                result.code
                === "NOT_ENOUGH_PARTICIPANTS"
            ) {
                broadcast_draw_failure(
                    io,
                    event.event_id,
                    result.code
                );

                await broadcast_draw_state(
                    io,
                    event.event_id
                );
            }
        } catch (error) {
            console.error(
                "[SCHEDULER START]",
                event.event_id,
                error.message
            );
        }
    }
}

async function process_due_draws(io) {
    const draws = await get_due_draws();

    for (const draw of draws) {
        try {
            const result = await execute_draw(
                draw.draw_id
            );

            if (result.success) {
                if (!result.already_completed) {
                    console.log(
                        "[DRAW] Completed:",
                        draw.draw_id
                    );
                }

                await broadcast_draw_result(
                    io,
                    draw.event_id
                );

                continue;
            }

            broadcast_draw_failure(
                io,
                draw.event_id,
                result.code
            );

            await broadcast_draw_state(
                io,
                draw.event_id
            );
        } catch (error) {
            console.error(
                "[SCHEDULER EXECUTE]",
                draw.draw_id,
                error.message
            );
        }
    }
}

async function run_scheduler(io) {
    if (running) {
        return;
    }

    running = true;

    try {
        await process_due_draws(io);
    } catch (error) {
        console.error(
            "[SCHEDULER DRAWS]",
            error.message
        );
    }

    try {
        await process_scheduled_events(io);
    } catch (error) {
        console.error(
            "[SCHEDULER EVENTS]",
            error.message
        );
    } finally {
        running = false;
    }
}

export function start_scheduler_service(io) {
    if (scheduler_timer) {
        return;
    }

    scheduler_timer = setInterval(
        () => {
            void run_scheduler(io);
        },
        1000
    );

    scheduler_timer.unref();

    void run_scheduler(io);

    console.log(
        "[SCHEDULER] Automatic draw service ready."
    );
}

export function stop_scheduler_service() {
    if (!scheduler_timer) {
        return;
    }

    clearInterval(scheduler_timer);

    scheduler_timer = null;
}