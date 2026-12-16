// /api/post25.js
// Serverless handler — proxies Growx "check_for_ssdi_buyers" post (SSDI CPA RA).
export default async function handler(req, res) {
  try {
    const body = req.body || {};

    const callerId = String(body.CallerId || body.caller_id || "").trim();
    const inboundZip = String(body.InboundZipCode || body.zip || "").trim();
    const firstName = String(body.first_name || "").trim();
    const lastName = String(body.last_name || "").trim();
    const email = String(body.email || "").trim();
    const leadId = String(body.lead_id || "").trim();
    const pingId = String(body.ping_id || "").trim();

    const missing = [];
    if (!pingId) missing.push("ping_id");
    if (!callerId) missing.push("CallerId");
    if (!firstName) missing.push("first_name");
    if (!lastName) missing.push("last_name");
    if (!email) missing.push("email");
    if (!inboundZip) missing.push("InboundZipCode");
    if (!leadId) missing.push("lead_id");

    if (missing.length) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Missing required fields: " + missing.join(", ")],
      });
    }

    if (!/^\+1\d{10}$/.test(callerId)) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Invalid CallerId. Expected +1XXXXXXXXXX"],
      });
    }

    if (!/^\d{5}$/.test(inboundZip)) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Invalid InboundZipCode. Expected 5-digit US ZIP code"],
      });
    }

    const payload = {
      ping_id: pingId,
      // Buyer-required names
      CallerId: callerId,
      InboundZipCode: inboundZip,
      first_name: firstName,
      last_name: lastName,
      email,
      lead_id: leadId,
      // Trackdrive aliases so the webhook still resolves core fields
      caller_id: callerId,
      zip: inboundZip,
      trackdrive_number: body.trackdrive_number || process.env.TRACKDRIVE_NUMBER_25 || "+18444416101",
      traffic_source_id: body.traffic_source_id || process.env.TRAFFIC_SOURCE_ID_25 || "1000",
    };

    const apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/post/check_for_ssdi_buyers";

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (error) {
    console.error("Error in post25 API:", error);
    return res.status(500).json({
      success: false,
      status: "error",
      errors: ["Server error: " + error.message],
    });
  }
}
