import QRCode from "qrcode";

export function create_participant_url(access_token) {
    const url = new URL(window.location.href);

    url.search = "";
    url.hash = `/join/${encodeURIComponent(access_token)}`;

    return url.toString();
}

export async function generate_qr(url) {
    return QRCode.toDataURL(url, {
        width: 1024,
        margin: 4,
        errorCorrectionLevel: "M",
        color: {
            dark: "#252431",
            light: "#ffffff"
        }
    });
}