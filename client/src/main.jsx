import GlobalTools from "./components/common/global_tools.jsx";
import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";

import App from "./app.jsx";

import "./styles/main.scss";

createRoot(
    document.getElementById("root")
).render(
    <React.StrictMode>
        <HashRouter>
            <>
                <App />
                <GlobalTools />
            </>
        </HashRouter>
    </React.StrictMode>
);