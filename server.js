require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(express.static(path.join(__dirname, "public")));
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());


const hasSupabase = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const supabase = hasSupabase
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
  : null;

function requireSupabase(req, res, next) {
  if (!supabase) return res.status(503).json({
    error: "Supabase is not configured. Copy .env.example to .env and add your project credentials."
  });
  next();
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", databaseConfigured: hasSupabase });
});

// Products
app.get("/api/products", requireSupabase, async (req, res) => {
  const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post("/api/products", requireSupabase, async (req, res) => {
  const { name, description, price, billing_cycle, image_url } = req.body;
  if (!name || price === undefined || Number(price) < 0) return res.status(400).json({ error: "Product name and a valid price are required." });
  const { data, error } = await supabase.from("products").insert([{
    name, description: description || "", price: Number(price),
    billing_cycle: billing_cycle || "monthly", image_url: image_url || ""
  }]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

app.delete("/api/products/:id", requireSupabase, async (req, res) => {
  const { error } = await supabase.from("products").delete().eq("id", req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: "Product deleted." });
});

// Subscribers
app.get("/api/subscribers", requireSupabase, async (req, res) => {
  const { data, error } = await supabase.from("subscribers")
    .select("*, products(name, price, billing_cycle)")
    .order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post("/api/subscribers", requireSupabase, async (req, res) => {
  const { full_name, email, product_id, delivery_address, status } = req.body;
  if (!full_name || !email || !product_id) return res.status(400).json({ error: "Name, email and product are required." });
  const { data, error } = await supabase.from("subscribers").insert([{
    full_name, email, product_id, delivery_address: delivery_address || "", status: status || "active"
  }]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

app.patch("/api/subscribers/:id/status", requireSupabase, async (req, res) => {
  const allowed = ["active", "paused", "cancelled"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ error: "Invalid subscriber status." });
  const { data, error } = await supabase.from("subscribers")
    .update({ status: req.body.status }).eq("id", req.params.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// Payments (record keeping only; connect a payment provider for real transactions)
app.get("/api/payments", requireSupabase, async (req, res) => {
  const { data, error } = await supabase.from("payments")
    .select("*, subscribers(full_name, email), products(name)")
    .order("paid_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post("/api/payments", requireSupabase, async (req, res) => {
  const { subscriber_id, product_id, amount, status, payment_reference } = req.body;
  if (!subscriber_id || !product_id || amount === undefined) return res.status(400).json({ error: "Subscriber, product and amount are required." });
  const { data, error } = await supabase.from("payments").insert([{
    subscriber_id, product_id, amount: Number(amount), status: status || "pending",
    payment_reference: payment_reference || ""
  }]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// Delivery management
app.get("/api/deliveries", requireSupabase, async (req, res) => {
  const { data, error } = await supabase.from("deliveries")
    .select("*, subscribers(full_name, email), products(name)")
    .order("scheduled_for", { ascending: true });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post("/api/deliveries", requireSupabase, async (req, res) => {
  const { subscriber_id, product_id, scheduled_for, delivery_address, status } = req.body;
  if (!subscriber_id || !product_id || !scheduled_for) return res.status(400).json({ error: "Subscriber, product and delivery date are required." });
  const { data, error } = await supabase.from("deliveries").insert([{
    subscriber_id, product_id, scheduled_for, delivery_address: delivery_address || "",
    status: status || "scheduled"
  }]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

app.patch("/api/deliveries/:id/status", requireSupabase, async (req, res) => {
  const allowed = ["scheduled", "in_transit", "delivered", "delayed"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ error: "Invalid delivery status." });
  const { data, error } = await supabase.from("deliveries")
    .update({ status: req.body.status }).eq("id", req.params.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

if (require.main === module) {
  app.listen(PORT, () =>
    console.log(`Subscription Hub running at http://localhost:${PORT}`)
  );
}

module.exports = app;
