// /api/post26.js
// Serverless handler — proxies Growx "48de1aa9c2e822b7d42319c6545c1d70" post (SSDI CPA EM).
export default async function handler(req, res) {
  try {
    const body = req.body || {};

    const required = [
      "ping_id",
      "caller_id",
      "first_name",
      "last_name",
      "email",
      "address",
      "city",
      "state",
      "zip",
      "dob",
      "trusted_form_cert_url",
    ];
    const missing = required.filter(
      (k) => body[k] === undefined || body[k] === null || String(body[k]).trim() === ""
    );
    if (missing.length) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Missing required fields: " + missing.join(", ")],
      });
    }

    const callerId = String(body.caller_id).trim();
    if (!/^\+1\d{10}$/.test(callerId)) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Invalid caller_id. Expected +1XXXXXXXXXX"],
      });
    }

    const zip = String(body.zip).trim();
    if (!/^\d{5}$/.test(zip)) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Invalid zip. Expected 5-digit US ZIP code"],
      });
    }

    const payload = {
      ping_id: String(body.ping_id).trim(),
      caller_id: callerId,
      first_name: String(body.first_name).trim(),
      last_name: String(body.last_name).trim(),
      email: String(body.email).trim(),
      address: String(body.address).trim(),
      city: String(body.city).trim(),
      state: String(body.state).trim(),
      zip,
      dob: String(body.dob).trim(),
      trusted_form_cert_url: String(body.trusted_form_cert_url).trim(),
      trackdrive_number: body.trackdrive_number || process.env.TRACKDRIVE_NUMBER_26 || "+18445113661",
      traffic_source_id: body.traffic_source_id || process.env.TRAFFIC_SOURCE_ID_26 || "1000",
    };

    if (body.address2 && String(body.address2).trim()) {
      payload.address2 = String(body.address2).trim();
    }

    const apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/post/48de1aa9c2e822b7d42319c6545c1d70";

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (error) {
    console.error("Error in post26 API:", error);
    return res.status(500).json({
      success: false,
      status: "error",
      errors: ["Server error: " + error.message],
    });
  }
}
