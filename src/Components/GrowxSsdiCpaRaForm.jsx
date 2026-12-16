import React, { useEffect, useState } from "react";

const TRACKDRIVE_NUMBER = "+18444416101";
const TRAFFIC_SOURCE_ID = "1000";

const INITIAL_FORM = {
  CallerId: "",
  InboundZipCode: "",
  first_name: "",
  last_name: "",
  email: "",
  lead_id: "",
};

function extractPingId(data) {
  return (
    data?.buyers?.[0]?.ping_id ||
    data?.try_all_buyers_ping_id ||
    data?.try_all_buyers?.ping_id ||
    ""
  );
}

function formatErrors(data, fallback) {
  if (Array.isArray(data?.errors) && data.errors.length) {
    return data.errors.join(", ");
  }

  if (data?.errors && typeof data.errors === "object") {
    return Object.entries(data.errors)
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : value}`)
      .join("; ");
  }

  return data?.message || data?.error || data?.status || fallback;
}

export default function GrowxSsdiCpaRaForm() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [forwardingNumber, setForwardingNumber] = useState("");

  const isValidPhone = (phone) => /^\+1\d{10}$/.test(String(phone).trim());

  const handlePhoneChange = (e) => {
    let input = e.target.value;
    if (!input.startsWith("+") && input.length > 0) input = "+" + input;
    const value = input.replace(/(?!^\+)\D/g, "").slice(0, 12);
    setFormData((prev) => ({ ...prev, CallerId: value }));
    setError(null);
    setSuccess(false);
  };

  const handleZipChange = (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 5);
    setFormData((prev) => ({ ...prev, InboundZipCode: value }));
    setError(null);
    setSuccess(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
    setSuccess(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setForwardingNumber("");

    const payload = {
      CallerId: formData.CallerId.trim(),
      InboundZipCode: formData.InboundZipCode.trim(),
      first_name: formData.first_name.trim(),
      last_name: formData.last_name.trim(),
      email: formData.email.trim(),
      lead_id: formData.lead_id.trim(),
    };

    if (!isValidPhone(payload.CallerId)) {
      setError("Please enter a valid US phone number in format: +1XXXXXXXXXX.");
      return;
    }

    if (!payload.first_name || !payload.last_name) {
      setError("First name and last name are required.");
      return;
    }

    if (!payload.email) {
      setError("Email address is required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!/^\d{5}$/.test(payload.InboundZipCode)) {
      setError("Please enter a valid 5-digit ZIP code.");
      return;
    }

    if (!payload.lead_id) {
      setError("Trusted Form URL (lead_id) is required.");
      return;
    }

    setIsSubmitting(true);

    try {
      // Trackdrive accepts snake_case; also send buyer-required aliases.
      const pingParams = new URLSearchParams({
        trackdrive_number: TRACKDRIVE_NUMBER,
        traffic_source_id: TRAFFIC_SOURCE_ID,
        caller_id: payload.CallerId,
        zip: payload.InboundZipCode,
        CallerId: payload.CallerId,
        InboundZipCode: payload.InboundZipCode,
        first_name: payload.first_name,
        last_name: payload.last_name,
        email: payload.email,
        lead_id: payload.lead_id,
      });

      const pingResponse = await fetch(`/api/ping25?${pingParams.toString()}`);
      const pingData = await pingResponse.json();

      if (!pingResponse.ok || !pingData.success) {
        throw new Error(formatErrors(pingData, "No SSDI buyers are available at the moment."));
      }

      const pingId = extractPingId(pingData);
      if (!pingId) {
        throw new Error("Buyer accepted the ping but did not return a ping_id.");
      }

      const postBody = {
        trackdrive_number: TRACKDRIVE_NUMBER,
        traffic_source_id: TRAFFIC_SOURCE_ID,
        ping_id: pingId,
        caller_id: payload.CallerId,
        zip: payload.InboundZipCode,
        CallerId: payload.CallerId,
        InboundZipCode: payload.InboundZipCode,
        first_name: payload.first_name,
        last_name: payload.last_name,
        email: payload.email,
        lead_id: payload.lead_id,
      };

      const postResponse = await fetch("/api/post25", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(postBody),
      });
      const postData = await postResponse.json();

      if (!postResponse.ok || !postData.success) {
        throw new Error(formatErrors(postData, "Submission failed. Please try again."));
      }

      setSuccess(true);
      setForwardingNumber(
        postData.forwarding_number ||
          postData.data?.forwarding_number ||
          postData.buyers?.[0]?.forwarding_number ||
          TRACKDRIVE_NUMBER
      );
      setFormData(INITIAL_FORM);
    } catch (err) {
      setError(err.message || "An unknown error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => setSuccess(false), 8000);
    return () => clearTimeout(timer);
  }, [success]);

  const inputClass =
    "block w-full rounded-lg border border-gray-300 shadow-sm p-3 focus:border-blue-600 focus:ring-2 focus:ring-blue-500 transition";

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="w-full max-w-lg mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100">
        <div className="bg-gradient-to-r from-blue-700 to-indigo-900 py-7 px-6 text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            SSDI CPA RA
          </h2>
          <div className="h-1 w-16 bg-blue-300 mx-auto mt-3 rounded-full"></div>
        </div>

        {error && (
          <div className="mx-6 mt-6 p-4 bg-red-50 border-l-4 border-red-600 rounded-r-lg shadow-sm">
            <p className="text-sm font-semibold text-red-800">{error}</p>
          </div>
        )}

        {success && (
          <div className="mx-6 mt-6 p-5 bg-green-50 border border-green-200 rounded-xl shadow-sm text-center">
            <p className="text-lg font-bold text-green-900">Buyer Available</p>
            <p className="text-green-700 text-sm mt-1">Lead submitted successfully.</p>
            {forwardingNumber && (
              <div className="mt-4 bg-white px-6 py-3 rounded-xl border-2 border-green-400 shadow-sm">
                <p className="text-xs text-green-700 font-semibold uppercase tracking-wider mb-1">
                  Forwarding number
                </p>
                <p className="text-xl font-bold text-green-950">{forwardingNumber}</p>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="px-8 py-8 space-y-6" autoComplete="off">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                className={inputClass}
                placeholder="John"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                className={inputClass}
                placeholder="Smith"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              CallerId <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              name="CallerId"
              value={formData.CallerId}
              onChange={handlePhoneChange}
              className={inputClass}
              placeholder="+17194451111"
              required
            />
            <p className="mt-2 text-xs text-gray-500">Format: +1XXXXXXXXXX</p>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={inputClass}
              placeholder="first-and-last-name@gmail.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              InboundZipCode <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="InboundZipCode"
              value={formData.InboundZipCode}
              onChange={handleZipChange}
              maxLength={5}
              className={inputClass}
              placeholder="80301"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              lead_id (Trusted Form URL) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="lead_id"
              value={formData.lead_id}
              onChange={handleChange}
              className={inputClass}
              placeholder="https://cert.trustedform.com/..."
              required
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full flex justify-center py-4 px-4 border border-transparent rounded-xl shadow-lg text-base font-bold text-white ${
                isSubmitting
                  ? "bg-blue-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              } transition duration-150`}
            >
              {isSubmitting ? "Submitting..." : "Submit Lead"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
