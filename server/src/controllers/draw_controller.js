import {
    start_draw,
    verify_event_owner,
    get_draw_state,
    get_winners
} from "../services/draw_service.js";

import {
    broadcast_draw_state
} from "../sockets/draw_socket.js";

export async function start_event_draw(
    req,
    res,
    next
) {
    try {
        const result = await start_draw(
            req.params.event_id,
            req.user.id
        );

        const io = req.app.get("io");

        if (io) {
            try {
                await broadcast_draw_state(
                    io,
                    req.params.event_id
                );
            } catch (error) {
                console.error(
                    "[DRAW BROADCAST]",
                    error.message
                );
            }
        }

        res.json({
            success: true,
            draw: result
        });
    } catch (error) {
        next(error);
    }
}

export async function get_event_draw(
    req,
    res,
    next
) {
    try {
        await verify_event_owner(
            req.params.event_id,
            req.user.id
        );

        const state = await get_draw_state(
            req.params.event_id
        );

        res.json({
            success: true,
            state
        });
    } catch (error) {
        next(error);
    }
}

export async function get_event_winners(
    req,
    res,
    next
) {
    try {
        const winners = await get_winners(
            req.params.event_id,
            req.user.id
        );

        res.json({
            success: true,
            winners
        });
    } catch (error) {
        next(error);
    }
}