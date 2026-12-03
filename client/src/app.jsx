import DisplayPage from "./pages/display_page.jsx";
import React, {
    useEffect
} from "react";

import {
    Routes,
    Route,
    Navigate,
    Outlet,
    useMatch
} from "react-router-dom";

import AuthLayout from "./components/common/auth_layout.jsx";
import LoginPage from "./pages/login_page.jsx";
import RegisterPage from "./pages/register_page.jsx";
import DashboardPage from "./pages/dashboard_page.jsx";
import ParticipantPage from "./pages/participant_page.jsx";

import Loading from "./components/common/loading.jsx";

import {
    use_auth_store
} from "./stores/auth_store.js";

function AuthRoutes() {
    const registering = Boolean(useMatch("/register"));
    return (
        <AuthLayout
            mode={registering ? "register" : "login"}
            title={registering ? "새로운 행운을 시작해요." : "다시 만나서 반가워요."}
            description={registering ? "초대코드를 입력하고 작가 계정을 만들어 주세요." : "작가 스튜디오에 로그인해 주세요."}
        >
            <Outlet />
        </AuthLayout>
    );
}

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
            <Route element={profile ? <Navigate to="/dashboard" replace /> : <AuthRoutes />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
            </Route>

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