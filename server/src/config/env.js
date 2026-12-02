import dotenv from "dotenv";

dotenv.config();

const required_keys = [
    "SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY"
];

for (const key of required_keys) {
    if (!process.env[key]) {
        throw new Error(`Missing environment variable: ${key}`);
    }
}

export const env = Object.freeze({
    port: Number(process.env.PORT || 3001),
    node_env: process.env.NODE_ENV || "development",
    client_url: process.env.CLIENT_URL || "http://localhost:5173",
    supabase_url: process.env.SUPABASE_URL,
    supabase_service_role_key: process.env.SUPABASE_SERVICE_ROLE_KEY
});