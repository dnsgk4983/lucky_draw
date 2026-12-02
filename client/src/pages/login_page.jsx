import React, {
    useState
} from "react";

import {
    Link,
    useNavigate
} from "react-router-dom";

import {
    UserRound,
    LockKeyhole,
    AlertCircle
} from "lucide-react";

import Button from "../components/common/button.jsx";
import Input from "../components/common/input.jsx";
import AuthLayout from "../components/common/auth_layout.jsx";

import {
    use_auth_store
} from "../stores/auth_store.js";

import {
    get_error_message
} from "../services/api.js";

export default function LoginPage() {
    const navigate = useNavigate();

    const login = use_auth_store(
        (state) => state.login
    );

    const [account_id, set_account_id] = useState("");
    const [password, set_password] = useState("");
    const [error, set_error] = useState("");
    const [loading, set_loading] = useState(false);

    async function handle_submit(event) {
        event.preventDefault();

        if (loading) {
            return;
        }

        set_error("");
        set_loading(true);

        try {
            await login(
                account_id,
                password
            );

            navigate("/dashboard", {
                replace: true
            });
        } catch (error) {
            set_error(
                get_error_message(error)
            );
        } finally {
            set_loading(false);
        }
    }

    return (
        <AuthLayout
            title="다시 만나서 반가워요."
            description="작가 스튜디오에 로그인해 주세요."
        >
            <form
                className="auth_form"
                onSubmit={handle_submit}
            >
                <Input
                    label="아이디"
                    icon={UserRound}
                    placeholder="아이디를 입력해 주세요."
                    autoComplete="username"
                    value={account_id}
                    maxLength={20}
                    required
                    onChange={(event) => {
                        set_account_id(
                            event.target.value.toLowerCase()
                        );
                    }}
                />

                <Input
                    label="비밀번호"
                    type="password"
                    icon={LockKeyhole}
                    placeholder="비밀번호를 입력해 주세요."
                    autoComplete="current-password"
                    value={password}
                    required
                    onChange={(event) => {
                        set_password(event.target.value);
                    }}
                />

                {error && (
                    <div
                        className="form_error"
                        role="alert"
                    >
                        <AlertCircle size={17} />

                        {error}
                    </div>
                )}

                <Button
                    type="submit"
                    loading={loading}
                >
                    로그인
                </Button>
            </form>

            <div className="auth_bottom">
                처음 방문하셨나요?

                <Link to="/register">
                    회원가입
                </Link>
            </div>
        </AuthLayout>
    );
}