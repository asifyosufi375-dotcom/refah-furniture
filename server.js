// PHONE MONITOR 8 — demo server
// Transparent consent-only demo. Stores only demo registration and consent records.
const express = require("express");
const crypto = require("crypto");
const app = express();
app.use(express.json({limit:"20kb"}));
app.use(express.static("public"));

const devices = new Map();
const consents = new Map();

app.get("/health", (_req,res) => res.json({ok:true, app:"PHONE MONITOR demo"}));

app.post("/devices/register", (req,res) => {
  const { label, consentGiven } = req.body || {};
  if (consentGiven !== true) return res.status(403).json({error:"Owner consent is required"});
  const id = crypto.randomUUID();
  devices.set(id,{id,label:String(label || "My device").slice(0,40),createdAt:new Date().toISOString()});
  res.status(201).json({deviceId:id,message:"Demo device registered"});
});

app.post("/consents", (req,res) => {
  const {deviceId, allowedFields, consentGiven} = req.body || {};
  if (consentGiven !== true || !devices.has(deviceId))
    return res.status(403).json({error:"Valid device and owner consent required"});
  const permitted = Array.isArray(allowedFields)
    ? allowedFields.filter(x => ["batteryLevel","language"].includes(x))
    : [];
  const consentId = crypto.randomUUID();
  consents.set(consentId,{consentId,deviceId,allowedFields:permitted,createdAt:new Date().toISOString(),active:true});
  res.status(201).json({consentId,allowedFields:permitted,active:true});
});

app.delete("/consents/:consentId", (req,res) => {
  const record = consents.get(req.params.consentId);
  if (!record) return res.status(404).json({error:"Consent not found"});
  record.active = false;
  res.json({ok:true,active:false,message:"Consent disabled"});
});

app.get("/demo/summary", (_req,res) => {
  res.json({
    devices:[...devices.values()],
    consents:[...consents.values()].map(({consentId,deviceId,allowedFields,createdAt,active})=>({consentId,deviceId,allowedFields,createdAt,active}))
  });
});

const port = process.env.PORT || 3000;
app.listen(port,()=>console.log(`PHONE MONITOR demo: http://localhost:${port}`));
