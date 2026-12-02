import * as event_service from "../services/event_service.js";

export async function get_events(req, res, next) {
    try {
        const events = await event_service.get_events(
            req.user
        );

        res.json({
            success: true,
            events
        });
    } catch (error) {
        next(error);
    }
}

export async function get_event(req, res, next) {
    try {
        const event = await event_service.get_event(
            req.user,
            req.params.event_id
        );

        res.json({
            success: true,
            event
        });
    } catch (error) {
        next(error);
    }
}

export async function create_event(req, res, next) {
    try {
        const event = await event_service.create_event(
            req.user,
            req.body
        );

        res.status(201).json({
            success: true,
            event
        });
    } catch (error) {
        next(error);
    }
}

export async function update_event(req, res, next) {
    try {
        const event = await event_service.update_event(
            req.user,
            req.params.event_id,
            req.body
        );

        res.json({
            success: true,
            event
        });
    } catch (error) {
        next(error);
    }
}

export async function change_event_status(
    req,
    res,
    next
) {
    try {
        const event =
            await event_service.change_event_status(
                req.user,
                req.params.event_id,
                req.body.action
            );

        res.json({
            success: true,
            event
        });
    } catch (error) {
        next(error);
    }
}

export async function delete_event(req, res, next) {
    try {
        await event_service.delete_event(
            req.user,
            req.params.event_id
        );

        res.json({
            success: true
        });
    } catch (error) {
        next(error);
    }
}