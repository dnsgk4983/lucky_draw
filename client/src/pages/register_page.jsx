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
    Ticket,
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

export default function RegisterPage() {
    const navigate = useNavigate();

    const register = use_auth_store(
        (state) => state.register
    );

    const [account_id, set_account_id] = useState("");
    const [password, set_password] = useState("");
    const [password_confirm, set_password_confirm] = useState("");
    const [invite_code, set_invite_code] = useState("");
    const [error, set_error] = useState("");
    const [loading, set_loading] = useState(false);

    async function handle_submit(event) {
        event.preventDefault();

        if (loading) {
            return;
        }

        set_error("");

        if (!/^[a-z0-9_]{4,20}$/.test(account_id)) {
            set_error(
                "아이디는 영문 소문자, 숫자, 언더바 4~20자로 입력해 주세요."
            );

            return;
        }

        if (
            password.length < 8
            || new TextEncoder().encode(password).length > 72
        ) {
            set_error(
                "비밀번호는 8자 이상, 72바이트 이하로 입력해 주세요."
            );

            return;
        }

        if (password !== password_confirm) {
            set_error("비밀번호가 일치하지 않습니다.");

            return;
        }

        if (!/^[A-F0-9]{12}$/.test(invite_code)) {
            set_error("12자리 초대코드를 확인해 주세요.");

            return;
        }

        set_loading(true);

        try {
            await register(
                account_id,
                password,
                invite_code
            );

            navigate("/login", {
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
            title="새로운 행운을 시작해요."
            description="초대코드를 입력하고 작가 계정을 만들어 주세요."
        >
            <form
                className="auth_form"
                onSubmit={handle_submit}
            >
                <Input
                    label="초대코드"
                    icon={Ticket}
                    placeholder="12자리 초대코드"
                    value={invite_code}
                    maxLength={12}
                    autoComplete="off"
                    required
                    onChange={(event) => {
                        set_invite_code(
                            event.target.value
                                .toUpperCase()
                                .replace(/[^A-F0-9]/g, "")
                        );
                    }}
                />

                <Input
                    label="아이디"
                    icon={UserRound}
                    placeholder="영문 소문자, 숫자 4~20자"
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
                    placeholder="8자 이상 입력"
                    autoComplete="new-password"
                    value={password}
                    required
                    onChange={(event) => {
                        set_password(event.target.value);
                    }}
                />

                <Input
                    label="비밀번호 확인"
                    type="password"
                    icon={LockKeyhole}
                    placeholder="비밀번호 재입력"
                    autoComplete="new-password"
                    value={password_confirm}
                    required
                    onChange={(event) => {
                        set_password_confirm(
                            event.target.value
                        );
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
                    계정 만들기
                </Button>
            </form>

            <div className="auth_bottom">
                이미 계정이 있으신가요?

                <Link to="/login">
                    로그인
                </Link>
            </div>
        </AuthLayout>
    );
}