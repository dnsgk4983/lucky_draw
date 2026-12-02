import React, {
    useId,
    useState
} from "react";

import {
    Eye,
    EyeOff
} from "lucide-react";

export default function Input({
    label,
    type = "text",
    icon: Icon,
    id,
    ...props
}) {
    const generated_id = useId();

    const input_id = id || generated_id;

    const [visible, set_visible] = useState(false);

    const is_password = type === "password";

    return (
        <div className="input_field">
            <label htmlFor={input_id}>
                {label}
            </label>

            <div className="input_wrapper">
                {Icon && (
                    <Icon
                        className="input_icon"
                        size={18}
                    />
                )}

                <input
                    {...props}
                    id={input_id}
                    type={
                        is_password && visible
                            ? "text"
                            : type
                    }
                />

                {is_password && (
                    <button
                        type="button"
                        className="input_toggle"
                        aria-label={
                            visible
                                ? "비밀번호 숨기기"
                                : "비밀번호 표시"
                        }
                        onClick={() => {
                            set_visible(!visible);
                        }}
                    >
                        {visible
                            ? <EyeOff size={18} />
                            : <Eye size={18} />
                        }
                    </button>
                )}
            </div>
        </div>
    );
}