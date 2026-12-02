import display_routes from "./routes/display_routes.js";
import claim_routes from "./routes/claim_routes.js";
import draw_routes from "./routes/draw_routes.js";
import schedule_routes from "./routes/schedule_routes.js";
import event_routes from "./routes/event_routes.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { createServer } from "node:http";
import { Server } from "socket.io";

import { env } from "./config/env.js";

import {
    check_database_connection
} from "./config/supabase.js";

import {
    error_middleware
} from "./middlewares/error_middleware.js";

import {
    initialize_sockets
} from "./sockets/index.js";

import auth_routes from "./routes/auth_routes.js";
import invite_routes from "./routes/invite_routes.js";
import admin_routes from "./routes/admin_routes.js";

const app = express();

const http_server = createServer(app);

const cors_options = {
    origin: env.client_url,
    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE"
    ],
    credentials: true
};

const io = new Server(http_server, {
    cors: cors_options,
    pingInterval: 10000,
    pingTimeout: 15000
});

app.disable("x-powered-by");

app.use(helmet());

app.use(cors(cors_options));

app.use(express.json({
    limit: "100kb"
}));

app.get("/", (req, res) => {
    return res.json({
        success: true,
        service: "LUCKY DRAW",
        version: "0.1.0"
    });
});

app.get("/api/health", async (req, res) => {
    try {
        await check_database_connection();

        return res.json({
            success: true,
            server: "connected",
            database: "connected",
            socket: "ready",
            server_time: new Date().toISOString()
        });
    } catch (error) {
        console.error("[DATABASE]", error.message);

        return res.status(503).json({
            success: false,
            server: "connected",
            database: "disconnected",
            socket: "ready"
        });
    }
});

app.use("/api/auth", auth_routes);

app.use("/api/invites", invite_routes);

app.use("/api/admin", admin_routes);
app.use("/api/events", event_routes);
app.use("/api/event_schedule", schedule_routes);
app.use("/api/draws", draw_routes);
app.use("/api/claims", claim_routes);
app.use("/api/display", display_routes);

app.set("io", io);
initialize_sockets(io);

app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Route not found."
    });
});

app.use(error_middleware);

async function start_server() {
    try {
        await check_database_connection();

        console.log("[DATABASE] Supabase connected.");

        http_server.listen(env.port, "0.0.0.0", () => {
            console.log("");
            console.log("========================================");
            console.log(" LUCKY DRAW SERVER");
            console.log("========================================");
            console.log(`[SERVER] Port: ${env.port}`);
            console.log(`[SERVER] Environment: ${env.node_env}`);
            console.log("[AUTH] Authentication API ready.");
            console.log("[INVITE] Invitation API ready.");
            console.log("[ADMIN] Administrator API ready.");
            console.log("[SCHEDULE] Reservation API ready.");
    console.log("[SOCKET] Socket.IO ready.");
            console.log("========================================");
        });
    } catch (error) {
        console.error("[STARTUP FAILED]", error.message);

        process.exit(1);
    }
}

start_server();