const express = require("express");
const fetch = require("node-fetch");

const app = express();
const FB = "https://amit-imei-hub-default-rtdb.asia-southeast1.firebasedatabase.app/";

app.get("/", (req, res) => {
  res.send("AMIT IMEI API is running. Use /imei/<number>");
});

app.get("/imei/:id", async (req, res) => {
  const imei = (req.params.id || "").trim();
  if (!/^\d{14,16}$/.test(imei)) {
    return res.status(400).json({ success: false, error: "invalid imei" });
  }

  try {
    const postRes = await fetch(FB + "requests.json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imei, status: "pending", ts: Date.now() })
    });
    const postJson = await postRes.json();
    const reqId = postJson.name;
    if (!reqId) {
      return res.status(500).json({ success: false, error: "request failed" });
    }

    const start = Date.now();
    while (Date.now() - start < 60000) {
      await sleep(2000);
      const r = await fetch(FB + "results/" + reqId + ".json");
      const data = await r.json();
      if (data && data.number) {
        return res.json({
          success: true,
          imei: data.imei,
          number: data.number,
          name: data.name,
          fname: data.fname,
          address: data.address,
          circle: data.circle,
          aadhaar: data.aadhaar,
          alt: data.alt
        });
      }
    }

    return res.status(504).json({ success: false, error: "timeout" });
  } catch (e) {
    return res.status(500).json({ success: false, error: e.message });
  }
});

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("API running on " + PORT));
