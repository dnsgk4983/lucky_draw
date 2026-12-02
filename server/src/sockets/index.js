import { register_claim_socket } from "./claim_socket.js";
import { start_scheduler_service } from "../services/scheduler_service.js";
import { register_draw_socket } from "./draw_socket.js";
import {
    register_event_socket
} from "./event_socket.js";

import {
    register_participant_socket
} from "./participant_socket.js";

import {
    start_heartbeat_service
} from "../services/heartbeat_service.js";

export function initialize_sockets(io) {
    start_heartbeat_service(io);
    start_scheduler_service(io);

    io.on("connection", (socket) => {
        console.log(
            "[SOCKET] Connected:",
            socket.id
        );

        socket.emit(
            "connection_ready",
            {
                server_time: Date.now()
            }
        );

        register_event_socket(
            io,
            socket
        );

        register_participant_socket(
            io,
            socket
        );
        register_draw_socket(io, socket);
        register_claim_socket(io, socket);

        socket.on("disconnect", (reason) => {
            console.log(
                "[SOCKET] Disconnected:",
                socket.id,
                reason
            );
        });
    });
}