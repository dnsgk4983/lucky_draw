import {
    get_artists,
    update_artist_status
} from "../services/admin_service.js";

export async function list_artists(req, res, next) {
    try {
        const artists = await get_artists();

        return res.json({
            success: true,
            artists
        });
    } catch (error) {
        return next(error);
    }
}

export async function update_status(req, res, next) {
    try {
        const artist = await update_artist_status(
            req.params.user_id,
            req.body?.is_active
        );

        return res.json({
            success: true,
            artist
        });
    } catch (error) {
        return next(error);
    }
}