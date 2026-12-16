// /api/ping25.js
// Serverless handler — proxies Growx "check_for_ssdi_buyers" ping (SSDI CPA RA).
export default async function handler(req, res) {
  try {
    const {
      trackdrive_number,
      traffic_source_id,
      caller_id,
      CallerId,
      zip,
      InboundZipCode,
      first_name,
      last_name,
      email,
      lead_id,
    } = req.query;

    const td = trackdrive_number || process.env.TRACKDRIVE_NUMBER_25 || "+18444416101";
    const ts = traffic_source_id || process.env.TRAFFIC_SOURCE_ID_25 || "1000";
    const resolvedCallerId = String(CallerId || caller_id || "").trim();
    const resolvedZip = String(InboundZipCode || zip || "").trim();

    if (!resolvedCallerId) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Missing required parameter: CallerId"],
      });
    }

    const normalizedCallerId = resolvedCallerId.replace(/(?!^\+)\D/g, "");
    if (!/^\+1\d{10}$/.test(normalizedCallerId)) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Invalid CallerId. Expected +1XXXXXXXXXX"],
      });
    }

    let apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/ping/check_for_ssdi_buyers" +
      `?trackdrive_number=${encodeURIComponent(td)}` +
      `&traffic_source_id=${encodeURIComponent(ts)}` +
      `&caller_id=${encodeURIComponent(normalizedCallerId)}` +
      `&CallerId=${encodeURIComponent(normalizedCallerId)}`;

    if (first_name) apiUrl += `&first_name=${encodeURIComponent(first_name)}`;
    if (last_name) apiUrl += `&last_name=${encodeURIComponent(last_name)}`;
    if (email) apiUrl += `&email=${encodeURIComponent(email)}`;
    if (resolvedZip) {
      apiUrl += `&zip=${encodeURIComponent(resolvedZip)}`;
      apiUrl += `&InboundZipCode=${encodeURIComponent(resolvedZip)}`;
    }
    if (lead_id) apiUrl += `&lead_id=${encodeURIComponent(lead_id)}`;

    const response = await fetch(apiUrl);
    const data = await response.json();

    return res.status(response.status).json(data);
  } catch (error) {
    console.error("Error in ping25 API:", error);
    return res.status(500).json({
      success: false,
      status: "error",
      errors: ["Server error: " + error.message],
    });
  }
}
