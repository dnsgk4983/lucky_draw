import {
    get_schedule,
    update_schedule
} from "../services/schedule_service.js";

export async function get_event_schedule(
    req,
    res,
    next
) {
    try {
        const schedule = await get_schedule(
            req.user,
            req.params.event_id
        );

        res.json({
            success: true,
            schedule
        });
    } catch (error) {
        next(error);
    }
}

export async function update_event_schedule(
    req,
    res,
    next
) {
    try {
        const event = await update_schedule(
            req.user,
            req.params.event_id,
            req.body
        );

        res.json({
            success: true,
            event,
            message: event.scheduled_at
                ? "예약 일정이 저장되었습니다."
                : "수동 추첨으로 변경되었습니다."
        });
    } catch (error) {
        next(error);
    }
}