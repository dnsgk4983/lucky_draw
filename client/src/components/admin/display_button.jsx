import {
    MonitorPlay
} from "lucide-react";

import Button from "../common/button.jsx";

export default function DisplayButton({
    event
}) {
    function open_display() {
        const url = new URL(
            window.location.href
        );

        url.search = "";

        url.hash =
            `/display/${encodeURIComponent(event.access_token)}`;

        window.open(
            url.toString(),
            "_blank",
            "noopener,noreferrer"
        );
    }

    return (
        <Button
            variant="secondary"
            disabled={!event.access_token}
            onClick={open_display}
        >
            <MonitorPlay size={17} />

            현장 화면 열기
        </Button>
    );
}