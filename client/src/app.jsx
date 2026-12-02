import DisplayPage from "./pages/display_page.jsx";
import React, {
    useEffect
} from "react";

import {
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import LoginPage from "./pages/login_page.jsx";
import RegisterPage from "./pages/register_page.jsx";
import DashboardPage from "./pages/dashboard_page.jsx";
import ParticipantPage from "./pages/participant_page.jsx";

import Loading from "./components/common/loading.jsx";

import {
    use_auth_store
} from "./stores/auth_store.js";

export default function App() {
    const profile = use_auth_store(
        (state) => state.profile
    );

    const initialized = use_auth_store(
        (state) => state.initialized
    );

    const initialize = use_auth_store(
        (state) => state.initialize
    );

    useEffect(() => {
        initialize();
    }, [initialize]);

    if (!initialized) {
        return <Loading />;
    }

    return (
        <Routes>
            <Route
                path="/display/:access_token"
                element={<DisplayPage />}
            />
            <Route
                path="/login"
                element={
                    profile
                        ? <Navigate to="/dashboard" replace />
                        : <LoginPage />
                }
            />

            <Route
                path="/register"
                element={
                    profile
                        ? <Navigate to="/dashboard" replace />
                        : <RegisterPage />
                }
            />

            <Route
                path="/dashboard"
                element={
                    profile
                        ? <DashboardPage />
                        : <Navigate to="/login" replace />
                }
            />

            <Route
                path="/join/:access_token"
                element={<ParticipantPage />}
            />

            <Route
                path="*"
                element={
                    <Navigate
                        to={
                            profile
                                ? "/dashboard"
                                : "/login"
                        }
                        replace
                    />
                }
            />
        </Routes>
    );
}