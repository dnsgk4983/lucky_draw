import { io } from "socket.io-client";

export function create_socket() {
    return io(
        import.meta.env.VITE_SOCKET_URL,
        {
            autoConnect: false,
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 800,
            reconnectionDelayMax: 3000,
            timeout: 10000,
            forceNew: true
        }
    );
}

export function socket_request(
    socket,
    event_name,
    payload
) {
    return new Promise((resolve, reject) => {
        const callback = (error, response) => {
            if (error) {
                reject(error);
                return;
            }

            resolve(response);
        };

        if (payload === undefined) {
            socket.timeout(10000).emit(
                event_name,
                callback
            );

            return;
        }

        socket.timeout(10000).emit(
            event_name,
            payload,
            callback
        );
    });
}