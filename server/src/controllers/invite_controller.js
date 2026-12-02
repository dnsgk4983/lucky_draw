import {
    create_invite,
    get_invites,
    disable_invite,
    register_artist
} from "../services/invite_service.js";

export async function create(req, res, next) {
    try {
        const {
            max_uses,
            valid_hours
        } = req.body || {};

        const invite = await create_invite(
            max_uses,
            valid_hours
        );

        return res.status(201).json({
            success: true,
            invite
        });
    } catch (error) {
        return next(error);
    }
}

export async function list(req, res, next) {
    try {
        const invites = await get_invites();

        return res.json({
            success: true,
            invites
        });
    } catch (error) {
        return next(error);
    }
}

export async function disable(req, res, next) {
    try {
        const invite = await disable_invite(
            req.params.invite_id
        );

        return res.json({
            success: true,
            invite
        });
    } catch (error) {
        return next(error);
    }
}

export async function register(req, res, next) {
    try {
        const {
            account_id,
            password,
            invite_code
        } = req.body || {};

        const profile = await register_artist(
            account_id,
            password,
            invite_code
        );

        return res.status(201).json({
            success: true,
            profile
        });
    } catch (error) {
        return next(error);
    }
}