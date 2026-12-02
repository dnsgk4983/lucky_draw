import { supabase } from "../src/config/supabase.js";

async function create_admin() {
    const account_id = (
        process.env.ADMIN_ACCOUNT_ID || ""
    ).trim().toLowerCase();

    const password = process.env.ADMIN_PASSWORD || "";

    if (!/^[a-z0-9_]{4,20}$/.test(account_id)) {
        throw new Error(
            "ID must contain 4 to 20 lowercase letters, numbers or underscores."
        );
    }

    if (password.length < 8) {
        throw new Error(
            "Password must contain at least 8 characters."
        );
    }

    const {
        data: existing_profile,
        error: lookup_error
    } = await supabase
        .from("profiles")
        .select("id")
        .eq("account_id", account_id)
        .maybeSingle();

    if (lookup_error) {
        throw new Error(
            `[PROFILE LOOKUP] ${lookup_error.message}`
        );
    }

    if (existing_profile) {
        throw new Error("This account ID already exists.");
    }

    const email = `${account_id}@lucky-draw.example.com`;

    const {
        data,
        error
    } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true
    });

    if (error) {
        throw new Error(
            `[AUTH CREATE] ${error.message}`
        );
    }

    const user_id = data.user.id;

    const {
        error: profile_error
    } = await supabase
        .from("profiles")
        .insert({
            id: user_id,
            account_id,
            role: "super_admin",
            is_active: true
        });

    if (profile_error) {
        const {
            error: rollback_error
        } = await supabase.auth.admin.deleteUser(user_id);

        if (rollback_error) {
            console.error(
                "[ROLLBACK FAILED]",
                rollback_error.message
            );

            console.error(
                "Manual cleanup required:",
                user_id
            );
        }

        throw new Error(
            `[PROFILE CREATE] ${profile_error.message}`
        );
    }

    console.log("");
    console.log("========================================");
    console.log(" SUPER ADMIN CREATED");
    console.log("========================================");
    console.log(`Account ID: ${account_id}`);
    console.log("Role: super_admin");
    console.log("Status: active");
    console.log("========================================");
}

try {
    await create_admin();
} catch (error) {
    console.error("[FAILED]", error.message);

    process.exitCode = 1;
} finally {
    delete process.env.ADMIN_ACCOUNT_ID;
    delete process.env.ADMIN_PASSWORD;
}