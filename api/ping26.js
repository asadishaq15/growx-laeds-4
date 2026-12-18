// /api/ping26.js
// Serverless handler — proxies Growx "48de1aa9c2e822b7d42319c6545c1d70" ping (SSDI CPA EM).
export default async function handler(req, res) {
  try {
    const {
      trackdrive_number,
      traffic_source_id,
      caller_id,
      first_name,
      last_name,
      email,
      address,
      city,
      state,
      zip,
      dob,
      ip_address,
      trusted_form_cert_url,
    } = req.query;

    const td = trackdrive_number || process.env.TRACKDRIVE_NUMBER_26 || "+18445113661";
    const ts = traffic_source_id || process.env.TRAFFIC_SOURCE_ID_26 || "1000";

    if (!caller_id) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Missing required parameter: caller_id"],
      });
    }

    const normalizedCallerId = String(caller_id).replace(/(?!^\+)\D/g, "");
    if (!/^\+1\d{10}$/.test(normalizedCallerId)) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Invalid caller_id. Expected +1XXXXXXXXXX"],
      });
    }

    let apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/ping/48de1aa9c2e822b7d42319c6545c1d70" +
      `?trackdrive_number=${encodeURIComponent(td)}` +
      `&traffic_source_id=${encodeURIComponent(ts)}` +
      `&caller_id=${encodeURIComponent(normalizedCallerId)}`;

    if (first_name) apiUrl += `&first_name=${encodeURIComponent(first_name)}`;
    if (last_name) apiUrl += `&last_name=${encodeURIComponent(last_name)}`;
    if (email) apiUrl += `&email=${encodeURIComponent(email)}`;
    if (address) apiUrl += `&address=${encodeURIComponent(address)}`;
    if (city) apiUrl += `&city=${encodeURIComponent(city)}`;
    if (state) apiUrl += `&state=${encodeURIComponent(state)}`;
    if (zip) apiUrl += `&zip=${encodeURIComponent(zip)}`;
    if (dob) apiUrl += `&dob=${encodeURIComponent(dob)}`;
    if (ip_address) apiUrl += `&ip_address=${encodeURIComponent(ip_address)}`;
    if (trusted_form_cert_url) {
      apiUrl += `&trusted_form_cert_url=${encodeURIComponent(trusted_form_cert_url)}`;
    }

    const response = await fetch(apiUrl);
    const data = await response.json();

    return res.status(response.status).json(data);
  } catch (error) {
    console.error("Error in ping26 API:", error);
    return res.status(500).json({
      success: false,
      status: "error",
      errors: ["Server error: " + error.message],
    });
  }
}
