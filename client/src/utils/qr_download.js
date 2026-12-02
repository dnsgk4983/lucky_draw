export function download_qr(data_url, event_title) {
    const safe_title = String(event_title)
        .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
        .trim()
        .slice(0, 80);

    const link = document.createElement("a");

    link.href = data_url;
    link.download = `${safe_title || "event"}_qr.png`;

    document.body.appendChild(link);

    link.click();
    link.remove();
}