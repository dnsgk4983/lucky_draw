import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";

export const supabase = createClient(
    env.supabase_url,
    env.supabase_service_role_key,
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
            detectSessionInUrl: false
        }
    }
);

export async function check_database_connection() {
    const { error } = await supabase
        .from("events")
        .select("id")
        .limit(1);

    if (error) {
        throw new Error(error.message);
    }

    return true;
}