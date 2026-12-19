// api/publish.js (Vercel Serverless Function)
// index.html と同じトピックURLを設定してください
const NTFY_TOPIC_URL = "https://ntfy.sh/josefu_val_overlay_2026_secret_middle";
const MAX_PAYLOAD_BYTES = 4096;

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed. Use POST." });
  }

  try {
    let bodyString = "";
    if (typeof req.body === "string") {
      bodyString = req.body;
    } else if (Buffer.isBuffer(req.body)) {
      bodyString = req.body.toString("utf8");
    } else if (req.body && typeof req.body === "object") {
      bodyString = JSON.stringify(req.body);
    } else {
      return res.status(400).json({ error: "Empty request body." });
    }

    try {
      JSON.parse(bodyString);
    } catch (e) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }

    const byteLength = Buffer.byteLength(bodyString, "utf8");
    if (byteLength > MAX_PAYLOAD_BYTES) {
      return res.status(413).json({
        error: "Payload exceeds ntfy.sh 4KB limit.",
        bytes: byteLength,
        limit: MAX_PAYLOAD_BYTES
      });
    }

    // ntfy.sh のトピックURLへサーバー側からPOST送信（text/plainで本文をそのままメッセージ化）
    const ntfyRes = await fetch(NTFY_TOPIC_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain; charset=utf-8"
      },
      body: bodyString
    });

    if (!ntfyRes.ok) {
      const errText = await ntfyRes.text().catch(() => "");
      return res.status(ntfyRes.status).json({
        error: "ntfy.sh publish failed.",
        status: ntfyRes.status,
        detail: errText.slice(0, 300)
      });
    }

    const ntfyData = await ntfyRes.json().catch(() => ({}));
    return res.status(200).json({
      ok: true,
      id: ntfyData.id || null,
      bytes: byteLength,
      topic: NTFY_TOPIC_URL
    });
  } catch (err) {
    return res.status(500).json({
      error: "Internal server error while publishing to ntfy.sh.",
      detail: err && err.message ? err.message : String(err)
    });
  }
};
