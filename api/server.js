// api/server.js (ESM) — Auto LN + SSDI CPA CS New + SSDI CPA RA + SSDI CPA EM ping/post + optional static serve
import express from "express";
import axios from "axios";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const CORS_ORIGIN = "*";
const PORT = 5001;

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: "200kb" }));

async function axiosWithTimeout(url, opts = {}, timeoutMs = 8000) {
  const source = axios.CancelToken.source();
  const timer = setTimeout(() => {
    source.cancel(`Timeout after ${timeoutMs}ms`);
  }, timeoutMs);

  try {
    const response = await axios({
      url,
      cancelToken: source.token,
      ...opts,
    });
    clearTimeout(timer);
    return response;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

// ------------ Auto LN (GrowxAutoLnForm) ping and post endpoints -------------
const TRACKDRIVE_NUMBER_23 = "+18446163653";
const TRAFFIC_SOURCE_ID_23 = "1000";

// GET /api/ping23 — proxies check_for_available_auto_ins_buyers ping (Auto LN)
app.get("/api/ping23", async (req, res) => {
  try {
    if (!TRACKDRIVE_NUMBER_23 || !TRAFFIC_SOURCE_ID_23) {
      console.error("Missing TRACKDRIVE_NUMBER_23 or TRAFFIC_SOURCE_ID_23");
      return res.status(500).json({
        success: false,
        status: "error",
        errors: ["Server misconfiguration"],
      });
    }

    const {
      caller_id,
      first_name,
      last_name,
      email,
      address,
      city,
      state,
      zip,
      dob,
      marital_status,
      gender,
      residence_status,
      vehicle1_year,
      vehicle1_make,
      vehicle1_model,
      ip_address,
      jornaya_leadid,
      trusted_form_cert_url,
      original_lead_submit_date,
      age,
    } = req.query;

    if (!caller_id || !/^\+1\d{10}$/.test(String(caller_id))) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Invalid or missing caller_id. Expected +1XXXXXXXXXX"],
      });
    }

    let apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/ping/check_for_available_auto_ins_buyers" +
      `?trackdrive_number=${encodeURIComponent(TRACKDRIVE_NUMBER_23)}` +
      `&traffic_source_id=${encodeURIComponent(TRAFFIC_SOURCE_ID_23)}` +
      `&caller_id=${encodeURIComponent(caller_id)}`;

    if (first_name) apiUrl += `&first_name=${encodeURIComponent(first_name)}`;
    if (last_name) apiUrl += `&last_name=${encodeURIComponent(last_name)}`;
    if (email) apiUrl += `&email=${encodeURIComponent(email)}`;
    if (address) apiUrl += `&address=${encodeURIComponent(address)}`;
    if (city) apiUrl += `&city=${encodeURIComponent(city)}`;
    if (state) apiUrl += `&state=${encodeURIComponent(state)}`;
    if (zip) apiUrl += `&zip=${encodeURIComponent(zip)}`;
    if (dob) apiUrl += `&dob=${encodeURIComponent(dob)}`;
    if (marital_status) apiUrl += `&marital_status=${encodeURIComponent(marital_status)}`;
    if (gender) apiUrl += `&gender=${encodeURIComponent(gender)}`;
    if (residence_status) apiUrl += `&residence_status=${encodeURIComponent(residence_status)}`;
    if (vehicle1_year) apiUrl += `&vehicle1_year=${encodeURIComponent(vehicle1_year)}`;
    if (vehicle1_make) apiUrl += `&vehicle1_make=${encodeURIComponent(vehicle1_make)}`;
    if (vehicle1_model) apiUrl += `&vehicle1_model=${encodeURIComponent(vehicle1_model)}`;
    if (ip_address) apiUrl += `&ip_address=${encodeURIComponent(ip_address)}`;
    if (jornaya_leadid) apiUrl += `&jornaya_leadid=${encodeURIComponent(jornaya_leadid)}`;
    if (trusted_form_cert_url) {
      apiUrl += `&trusted_form_cert_url=${encodeURIComponent(trusted_form_cert_url)}`;
    }
    if (original_lead_submit_date) {
      apiUrl += `&original_lead_submit_date=${encodeURIComponent(original_lead_submit_date)}`;
    }
    if (age) apiUrl += `&age=${encodeURIComponent(age)}`;

    console.log("Ping23 upstream URL:", apiUrl);
    const upstream = await axiosWithTimeout(apiUrl, { method: "GET" }, 8000);
    return res.status(upstream.status).json(upstream.data);
  } catch (err) {
    console.error("Ping23 upstream error:", err.message || err);

    if (axios.isCancel(err)) {
      return res.status(504).json({
        success: false,
        status: "timeout",
        errors: ["Upstream request timed out"],
      });
    }

    if (err.response) {
      let errors;
      if (typeof err.response.data?.errors === "object" && !Array.isArray(err.response.data?.errors)) {
        errors = Object.entries(err.response.data.errors).map(([key, messages]) =>
          Array.isArray(messages) ? `${key}: ${messages.join(", ")}` : `${key}: ${messages}`
        );
      } else {
        errors = err.response.data?.errors || [`Upstream status ${err.response.status}`];
      }
      return res.status(err.response.status || 502).json({
        success: false,
        status: "upstream_error",
        errors,
      });
    }

    return res.status(500).json({
      success: false,
      status: "error",
      errors: ["Server error: " + (err.message || "unknown")],
    });
  }
});

// POST /api/post23 — proxies check_for_available_auto_ins_buyers post (Auto LN)
app.post("/api/post23", async (req, res) => {
  if (!TRACKDRIVE_NUMBER_23 || !TRAFFIC_SOURCE_ID_23) {
    console.error("Missing TRACKDRIVE_NUMBER_23 or TRAFFIC_SOURCE_ID_23");
    return res.status(500).json({ success: false, status: "error", errors: ["Server misconfiguration"] });
  }

  try {
    const body = req.body || {};

    const required = ["ping_id", "caller_id", "first_name", "last_name", "city", "state", "zip"];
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
      city: String(body.city).trim(),
      state: String(body.state).trim(),
      zip,
      trackdrive_number: TRACKDRIVE_NUMBER_23,
      traffic_source_id: TRAFFIC_SOURCE_ID_23,
    };

    const optional = [
      "email",
      "address",
      "dob",
      "marital_status",
      "gender",
      "residence_status",
      "vehicle1_year",
      "vehicle1_make",
      "vehicle1_model",
      "ip_address",
      "jornaya_leadid",
      "trusted_form_cert_url",
      "original_lead_submit_date",
      "age",
    ];
    for (const key of optional) {
      if (body[key] !== undefined && body[key] !== null && String(body[key]).trim() !== "") {
        payload[key] = String(body[key]).trim();
      }
    }

    const apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/post/check_for_available_auto_ins_buyers";

    console.log("Post23 upstream URL:", apiUrl);
    const upstream = await axiosWithTimeout(
      apiUrl,
      { method: "POST", headers: { "Content-Type": "application/json" }, data: JSON.stringify(payload) },
      10000
    );

    return res.status(upstream.status).json(upstream.data);
  } catch (err) {
    console.error("Post23 upstream error:", err.message || err);
    if (axios.isCancel(err)) {
      return res.status(504).json({ success: false, status: "timeout", errors: ["Upstream request timed out"] });
    }
    if (err.response) {
      let errors;
      if (typeof err.response.data?.errors === "object" && !Array.isArray(err.response.data?.errors)) {
        errors = Object.entries(err.response.data.errors).map(([key, messages]) =>
          Array.isArray(messages) ? `${key}: ${messages.join(", ")}` : `${key}: ${messages}`
        );
      } else {
        errors = err.response.data?.errors || [`Upstream status ${err.response.status}`];
      }
      return res.status(err.response.status || 502).json({ success: false, status: "upstream_error", errors });
    }
    return res.status(500).json({ success: false, status: "error", errors: ["Server error: " + (err.message || "unknown")] });
  }
});

// ------------ SSDI CPA CS New (GrowxSsdiCpaCsNewForm) ping and post endpoints -------------
const TRACKDRIVE_NUMBER_24 = "+18444345333";
const TRAFFIC_SOURCE_ID_24 = "1000";
const CENTER_CODE_24 = "LISA136";

// GET /api/ping24 — proxies check_for_available_buyers ping (SSDI CPA CS New)
app.get("/api/ping24", async (req, res) => {
  try {
    if (!TRACKDRIVE_NUMBER_24 || !TRAFFIC_SOURCE_ID_24) {
      console.error("Missing TRACKDRIVE_NUMBER_24 or TRAFFIC_SOURCE_ID_24");
      return res.status(500).json({
        success: false,
        status: "error",
        errors: ["Server misconfiguration"],
      });
    }

    const {
      caller_id,
      first_name,
      last_name,
      email,
      address,
      address2,
      city,
      state,
      zip,
      dob,
      trusted_form_cert_url,
    } = req.query;

    if (!caller_id || !/^\+1\d{10}$/.test(String(caller_id))) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Invalid or missing caller_id. Expected +1XXXXXXXXXX"],
      });
    }

    let apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/ping/check_for_available_buyers" +
      `?trackdrive_number=${encodeURIComponent(TRACKDRIVE_NUMBER_24)}` +
      `&traffic_source_id=${encodeURIComponent(TRAFFIC_SOURCE_ID_24)}` +
      `&caller_id=${encodeURIComponent(caller_id)}`;

    if (first_name) apiUrl += `&first_name=${encodeURIComponent(first_name)}`;
    if (last_name) apiUrl += `&last_name=${encodeURIComponent(last_name)}`;
    if (email) apiUrl += `&email=${encodeURIComponent(email)}`;
    if (address) apiUrl += `&address=${encodeURIComponent(address)}`;
    if (address2) apiUrl += `&address2=${encodeURIComponent(address2)}`;
    if (city) apiUrl += `&city=${encodeURIComponent(city)}`;
    if (state) apiUrl += `&state=${encodeURIComponent(state)}`;
    if (zip) apiUrl += `&zip=${encodeURIComponent(zip)}`;
    if (dob) apiUrl += `&dob=${encodeURIComponent(dob)}`;
    if (trusted_form_cert_url) {
      apiUrl += `&trusted_form_cert_url=${encodeURIComponent(trusted_form_cert_url)}`;
    }
    apiUrl += `&center_code=${encodeURIComponent(CENTER_CODE_24)}`;

    console.log("Ping24 upstream URL:", apiUrl);
    const upstream = await axiosWithTimeout(apiUrl, { method: "GET" }, 8000);
    return res.status(upstream.status).json(upstream.data);
  } catch (err) {
    console.error("Ping24 upstream error:", err.message || err);

    if (axios.isCancel(err)) {
      return res.status(504).json({
        success: false,
        status: "timeout",
        errors: ["Upstream request timed out"],
      });
    }

    if (err.response) {
      let errors;
      if (typeof err.response.data?.errors === "object" && !Array.isArray(err.response.data?.errors)) {
        errors = Object.entries(err.response.data.errors).map(([key, messages]) =>
          Array.isArray(messages) ? `${key}: ${messages.join(", ")}` : `${key}: ${messages}`
        );
      } else {
        errors = err.response.data?.errors || [`Upstream status ${err.response.status}`];
      }
      return res.status(err.response.status || 502).json({
        success: false,
        status: "upstream_error",
        errors,
      });
    }

    return res.status(500).json({
      success: false,
      status: "error",
      errors: ["Server error: " + (err.message || "unknown")],
    });
  }
});

// POST /api/post24 — proxies check_for_available_buyers post (SSDI CPA CS New)
app.post("/api/post24", async (req, res) => {
  if (!TRACKDRIVE_NUMBER_24 || !TRAFFIC_SOURCE_ID_24) {
    console.error("Missing TRACKDRIVE_NUMBER_24 or TRAFFIC_SOURCE_ID_24");
    return res.status(500).json({ success: false, status: "error", errors: ["Server misconfiguration"] });
  }

  try {
    const body = req.body || {};

    const required = ["ping_id", "caller_id", "first_name", "last_name", "email", "address", "city", "state", "zip", "dob"];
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
      trackdrive_number: TRACKDRIVE_NUMBER_24,
      traffic_source_id: TRAFFIC_SOURCE_ID_24,
      center_code: CENTER_CODE_24,
    };

    if (body.address2 && String(body.address2).trim()) {
      payload.address2 = String(body.address2).trim();
    }

    if (body.trusted_form_cert_url) {
      payload.trusted_form_cert_url = String(body.trusted_form_cert_url).trim();
    }

    const apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/post/check_for_available_buyers";

    console.log("Post24 upstream URL:", apiUrl);
    const upstream = await axiosWithTimeout(
      apiUrl,
      { method: "POST", headers: { "Content-Type": "application/json" }, data: JSON.stringify(payload) },
      10000
    );

    return res.status(upstream.status).json(upstream.data);
  } catch (err) {
    console.error("Post24 upstream error:", err.message || err);
    if (axios.isCancel(err)) {
      return res.status(504).json({ success: false, status: "timeout", errors: ["Upstream request timed out"] });
    }
    if (err.response) {
      let errors;
      if (typeof err.response.data?.errors === "object" && !Array.isArray(err.response.data?.errors)) {
        errors = Object.entries(err.response.data.errors).map(([key, messages]) =>
          Array.isArray(messages) ? `${key}: ${messages.join(", ")}` : `${key}: ${messages}`
        );
      } else {
        errors = err.response.data?.errors || [`Upstream status ${err.response.status}`];
      }
      return res.status(err.response.status || 502).json({ success: false, status: "upstream_error", errors });
    }
    return res.status(500).json({ success: false, status: "error", errors: ["Server error: " + (err.message || "unknown")] });
  }
});

// ------------ SSDI CPA RA (GrowxSsdiCpaRaForm) ping and post endpoints -------------
const TRACKDRIVE_NUMBER_25 = "+18444416101";
const TRAFFIC_SOURCE_ID_25 = "1000";

// GET /api/ping25 — proxies check_for_ssdi_buyers ping (SSDI CPA RA)
app.get("/api/ping25", async (req, res) => {
  try {
    if (!TRACKDRIVE_NUMBER_25 || !TRAFFIC_SOURCE_ID_25) {
      console.error("Missing TRACKDRIVE_NUMBER_25 or TRAFFIC_SOURCE_ID_25");
      return res.status(500).json({
        success: false,
        status: "error",
        errors: ["Server misconfiguration"],
      });
    }

    const {
      caller_id,
      CallerId,
      zip,
      InboundZipCode,
      first_name,
      last_name,
      email,
      lead_id,
    } = req.query;

    const resolvedCallerId = String(CallerId || caller_id || "").trim();
    const resolvedZip = String(InboundZipCode || zip || "").trim();

    if (!resolvedCallerId || !/^\+1\d{10}$/.test(resolvedCallerId)) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Invalid or missing CallerId. Expected +1XXXXXXXXXX"],
      });
    }

    let apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/ping/check_for_ssdi_buyers" +
      `?trackdrive_number=${encodeURIComponent(TRACKDRIVE_NUMBER_25)}` +
      `&traffic_source_id=${encodeURIComponent(TRAFFIC_SOURCE_ID_25)}` +
      `&caller_id=${encodeURIComponent(resolvedCallerId)}` +
      `&CallerId=${encodeURIComponent(resolvedCallerId)}`;

    if (first_name) apiUrl += `&first_name=${encodeURIComponent(first_name)}`;
    if (last_name) apiUrl += `&last_name=${encodeURIComponent(last_name)}`;
    if (email) apiUrl += `&email=${encodeURIComponent(email)}`;
    if (resolvedZip) {
      apiUrl += `&zip=${encodeURIComponent(resolvedZip)}`;
      apiUrl += `&InboundZipCode=${encodeURIComponent(resolvedZip)}`;
    }
    if (lead_id) apiUrl += `&lead_id=${encodeURIComponent(lead_id)}`;

    console.log("Ping25 upstream URL:", apiUrl);
    const upstream = await axiosWithTimeout(apiUrl, { method: "GET" }, 8000);
    return res.status(upstream.status).json(upstream.data);
  } catch (err) {
    console.error("Ping25 upstream error:", err.message || err);

    if (axios.isCancel(err)) {
      return res.status(504).json({
        success: false,
        status: "timeout",
        errors: ["Upstream request timed out"],
      });
    }

    if (err.response) {
      let errors;
      if (typeof err.response.data?.errors === "object" && !Array.isArray(err.response.data?.errors)) {
        errors = Object.entries(err.response.data.errors).map(([key, messages]) =>
          Array.isArray(messages) ? `${key}: ${messages.join(", ")}` : `${key}: ${messages}`
        );
      } else {
        errors = err.response.data?.errors || [`Upstream status ${err.response.status}`];
      }
      return res.status(err.response.status || 502).json({
        success: false,
        status: "upstream_error",
        errors,
      });
    }

    return res.status(500).json({
      success: false,
      status: "error",
      errors: ["Server error: " + (err.message || "unknown")],
    });
  }
});

// POST /api/post25 — proxies check_for_ssdi_buyers post (SSDI CPA RA)
app.post("/api/post25", async (req, res) => {
  if (!TRACKDRIVE_NUMBER_25 || !TRAFFIC_SOURCE_ID_25) {
    console.error("Missing TRACKDRIVE_NUMBER_25 or TRAFFIC_SOURCE_ID_25");
    return res.status(500).json({ success: false, status: "error", errors: ["Server misconfiguration"] });
  }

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
      CallerId: callerId,
      InboundZipCode: inboundZip,
      first_name: firstName,
      last_name: lastName,
      email,
      lead_id: leadId,
      caller_id: callerId,
      zip: inboundZip,
      trackdrive_number: TRACKDRIVE_NUMBER_25,
      traffic_source_id: TRAFFIC_SOURCE_ID_25,
    };

    const apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/post/check_for_ssdi_buyers";

    console.log("Post25 upstream URL:", apiUrl);
    const upstream = await axiosWithTimeout(
      apiUrl,
      { method: "POST", headers: { "Content-Type": "application/json" }, data: JSON.stringify(payload) },
      10000
    );

    return res.status(upstream.status).json(upstream.data);
  } catch (err) {
    console.error("Post25 upstream error:", err.message || err);
    if (axios.isCancel(err)) {
      return res.status(504).json({ success: false, status: "timeout", errors: ["Upstream request timed out"] });
    }
    if (err.response) {
      let errors;
      if (typeof err.response.data?.errors === "object" && !Array.isArray(err.response.data?.errors)) {
        errors = Object.entries(err.response.data.errors).map(([key, messages]) =>
          Array.isArray(messages) ? `${key}: ${messages.join(", ")}` : `${key}: ${messages}`
        );
      } else {
        errors = err.response.data?.errors || [`Upstream status ${err.response.status}`];
      }
      return res.status(err.response.status || 502).json({ success: false, status: "upstream_error", errors });
    }
    return res.status(500).json({ success: false, status: "error", errors: ["Server error: " + (err.message || "unknown")] });
  }
});

// ------------ SSDI CPA EM (GrowxSsdiCpaEmForm) ping and post endpoints -------------
const TRACKDRIVE_NUMBER_26 = "+18445113661";
const TRAFFIC_SOURCE_ID_26 = "1000";

// GET /api/ping26 — proxies 48de1aa9c2e822b7d42319c6545c1d70 ping (SSDI CPA EM)
app.get("/api/ping26", async (req, res) => {
  try {
    if (!TRACKDRIVE_NUMBER_26 || !TRAFFIC_SOURCE_ID_26) {
      console.error("Missing TRACKDRIVE_NUMBER_26 or TRAFFIC_SOURCE_ID_26");
      return res.status(500).json({
        success: false,
        status: "error",
        errors: ["Server misconfiguration"],
      });
    }

    const {
      caller_id,
      first_name,
      last_name,
      email,
      address,
      address2,
      city,
      state,
      zip,
      dob,
      trusted_form_cert_url,
    } = req.query;

    if (!caller_id || !/^\+1\d{10}$/.test(String(caller_id))) {
      return res.status(400).json({
        success: false,
        status: "error",
        errors: ["Invalid or missing caller_id. Expected +1XXXXXXXXXX"],
      });
    }

    let apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/ping/48de1aa9c2e822b7d42319c6545c1d70" +
      `?trackdrive_number=${encodeURIComponent(TRACKDRIVE_NUMBER_26)}` +
      `&traffic_source_id=${encodeURIComponent(TRAFFIC_SOURCE_ID_26)}` +
      `&caller_id=${encodeURIComponent(caller_id)}`;

    if (first_name) apiUrl += `&first_name=${encodeURIComponent(first_name)}`;
    if (last_name) apiUrl += `&last_name=${encodeURIComponent(last_name)}`;
    if (email) apiUrl += `&email=${encodeURIComponent(email)}`;
    if (address) apiUrl += `&address=${encodeURIComponent(address)}`;
    if (address2) apiUrl += `&address2=${encodeURIComponent(address2)}`;
    if (city) apiUrl += `&city=${encodeURIComponent(city)}`;
    if (state) apiUrl += `&state=${encodeURIComponent(state)}`;
    if (zip) apiUrl += `&zip=${encodeURIComponent(zip)}`;
    if (dob) apiUrl += `&dob=${encodeURIComponent(dob)}`;
    if (trusted_form_cert_url) {
      apiUrl += `&trusted_form_cert_url=${encodeURIComponent(trusted_form_cert_url)}`;
    }

    console.log("Ping26 upstream URL:", apiUrl);
    const upstream = await axiosWithTimeout(apiUrl, { method: "GET" }, 8000);
    return res.status(upstream.status).json(upstream.data);
  } catch (err) {
    console.error("Ping26 upstream error:", err.message || err);

    if (axios.isCancel(err)) {
      return res.status(504).json({
        success: false,
        status: "timeout",
        errors: ["Upstream request timed out"],
      });
    }

    if (err.response) {
      let errors;
      if (typeof err.response.data?.errors === "object" && !Array.isArray(err.response.data?.errors)) {
        errors = Object.entries(err.response.data.errors).map(([key, messages]) =>
          Array.isArray(messages) ? `${key}: ${messages.join(", ")}` : `${key}: ${messages}`
        );
      } else {
        errors = err.response.data?.errors || [`Upstream status ${err.response.status}`];
      }
      return res.status(err.response.status || 502).json({
        success: false,
        status: "upstream_error",
        errors,
      });
    }

    return res.status(500).json({
      success: false,
      status: "error",
      errors: ["Server error: " + (err.message || "unknown")],
    });
  }
});

// POST /api/post26 — proxies 48de1aa9c2e822b7d42319c6545c1d70 post (SSDI CPA EM)
app.post("/api/post26", async (req, res) => {
  if (!TRACKDRIVE_NUMBER_26 || !TRAFFIC_SOURCE_ID_26) {
    console.error("Missing TRACKDRIVE_NUMBER_26 or TRAFFIC_SOURCE_ID_26");
    return res.status(500).json({ success: false, status: "error", errors: ["Server misconfiguration"] });
  }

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
      trackdrive_number: TRACKDRIVE_NUMBER_26,
      traffic_source_id: TRAFFIC_SOURCE_ID_26,
    };

    if (body.address2 && String(body.address2).trim()) {
      payload.address2 = String(body.address2).trim();
    }

    const apiUrl =
      "https://growxmarketingservices.trackdrive.com/api/v1/inbound_webhooks/post/48de1aa9c2e822b7d42319c6545c1d70";

    console.log("Post26 upstream URL:", apiUrl);
    const upstream = await axiosWithTimeout(
      apiUrl,
      { method: "POST", headers: { "Content-Type": "application/json" }, data: JSON.stringify(payload) },
      10000
    );

    return res.status(upstream.status).json(upstream.data);
  } catch (err) {
    console.error("Post26 upstream error:", err.message || err);
    if (axios.isCancel(err)) {
      return res.status(504).json({ success: false, status: "timeout", errors: ["Upstream request timed out"] });
    }
    if (err.response) {
      let errors;
      if (typeof err.response.data?.errors === "object" && !Array.isArray(err.response.data?.errors)) {
        errors = Object.entries(err.response.data.errors).map(([key, messages]) =>
          Array.isArray(messages) ? `${key}: ${messages.join(", ")}` : `${key}: ${messages}`
        );
      } else {
        errors = err.response.data?.errors || [`Upstream status ${err.response.status}`];
      }
      return res.status(err.response.status || 502).json({ success: false, status: "upstream_error", errors });
    }
    return res.status(500).json({ success: false, status: "error", errors: ["Server error: " + (err.message || "unknown")] });
  }
});

// ----- Serve built frontend in production -----
const distPath = path.join(__dirname, "..", "dist");

if (fs.existsSync(distPath)) {
  console.log("Serving static files from:", distPath);
  app.use(express.static(distPath));

  app.get("/{*path}", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
} else {
  console.log("Dist folder not found; skipping static file serving (dev mode).");
}

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
