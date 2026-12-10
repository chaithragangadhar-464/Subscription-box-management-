const API = "/api";
let products = [], subscribers = [], payments = [], deliveries = [];
const $ = (id) => document.getElementById(id);

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Something went wrong.");
  return body;
}
function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2800);
}
function showNotice(message) { $("notice").textContent = message; $("notice").classList.remove("hidden"); }
function showPage(page) {
  document.querySelectorAll(".page").forEach(el => el.classList.add("hidden"));
  $(`${page}-page`).classList.remove("hidden");
  document.querySelectorAll(".nav-link").forEach(el => el.classList.toggle("active", el.dataset.page === page));
  const titles = { overview: "Good morning, Alex ✿", products: "Products that make you bloom", subscribers: "Your community", payments: "Payment activity", deliveries: "Delivery planner" };
  $("page-title").textContent = titles[page] || "Bloomclub";
  if (location.hash !== `#${page}`) history.replaceState(null, "", `#${page}`);
}
document.querySelectorAll(".nav-link").forEach(link => link.addEventListener("click", e => { e.preventDefault(); showPage(link.dataset.page); }));
function openModal(id) { populateSelects(); $(id).classList.remove("hidden"); }
function closeModal(id) { $(id).classList.add("hidden"); }
document.querySelectorAll(".modal-backdrop").forEach(backdrop => backdrop.addEventListener("click", e => { if (e.target === backdrop) backdrop.classList.add("hidden"); }));
function escapeHTML(value = "") { return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c])); }
function money(value) { return "₹" + Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }); }
function date(value) { return value ? new Date(value).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" }) : "—"; }

async function loadAll() {
  try {
    const [p, s, pay, d] = await Promise.all([
      request("/products"), request("/subscribers"), request("/payments"), request("/deliveries")
    ]);
    products = p; subscribers = s; payments = pay; deliveries = d;
    renderAll();
  } catch (error) {
    showNotice(error.message + " The dashboard layout is ready; configure Supabase to load and save real records.");
    ["stat-subscribers","stat-products","stat-payments","stat-deliveries"].forEach(id => $(id).textContent = "—");
    $("products-list").innerHTML = `<div class="empty-state">Your products will appear here after Supabase is connected.</div>`;
  }
}
function renderAll() {
  $("stat-subscribers").textContent = subscribers.length;
  $("stat-products").textContent = products.length;
  $("stat-payments").textContent = payments.length;
  $("stat-deliveries").textContent = deliveries.filter(x => ["scheduled","in_transit"].includes(x.status)).length;
  renderProducts(); renderSubscribers(); renderPayments(); renderDeliveries(); renderRecent();
  populateSelects();
}
function renderProducts() {
  $("products-list").innerHTML = products.length ? products.map(p => `
    <article class="product-card">
      <div class="product-image" style="background-image:url('${escapeHTML(p.image_url || "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=700&q=80")}')"></div>
      <div class="product-info"><button class="delete-button" onclick="deleteProduct('${p.id}')">Delete ×</button>
      <h3>${escapeHTML(p.name)}</h3><p>${escapeHTML(p.description || "A lovely subscription, made for your customers.")}</p>
      <div class="product-price">${money(p.price)} <small>/ ${escapeHTML(p.billing_cycle)}</small></div></div>
    </article>`).join("") : `<div class="empty-state">No products yet. Add your first subscription plan.</div>`;
}
function renderSubscribers() {
  $("subscribers-table").innerHTML = subscribers.length ? subscribers.map(s => `<tr>
    <td><strong>${escapeHTML(s.full_name)}</strong></td><td>${escapeHTML(s.email)}</td>
    <td>${escapeHTML(s.products?.name || "—")}</td><td><span class="status ${s.status}">${escapeHTML(s.status)}</span></td>
    <td><select aria-label="Change subscriber status" onchange="updateSubscriberStatus('${s.id}',this.value)"><option value="">Update</option><option value="active">Active</option><option value="paused">Paused</option><option value="cancelled">Cancelled</option></select></td></tr>`).join("") : `<tr><td colspan="5" class="empty-state">No subscribers yet. Add your first subscriber.</td></tr>`;
}
function renderPayments() {
  $("payments-table").innerHTML = payments.length ? payments.map(p => `<tr><td><strong>${escapeHTML(p.subscribers?.full_name || "—")}</strong></td><td>${escapeHTML(p.products?.name || "—")}</td><td>${money(p.amount)}</td><td><span class="status ${p.status}">${escapeHTML(p.status)}</span></td><td>${date(p.paid_at || p.created_at)}</td></tr>`).join("") : `<tr><td colspan="5" class="empty-state">No payment records yet.</td></tr>`;
}
function renderDeliveries() {
  $("deliveries-table").innerHTML = deliveries.length ? deliveries.map(d => `<tr><td><strong>${escapeHTML(d.subscribers?.full_name || "—")}</strong></td><td>${escapeHTML(d.products?.name || "—")}</td><td>${date(d.scheduled_for)}</td><td>${escapeHTML(d.delivery_address || "—")}</td><td><select aria-label="Change delivery status" onchange="updateDeliveryStatus('${d.id}',this.value)"><option value="${d.status}">${d.status.replace("_"," ")}</option>${["scheduled","in_transit","delivered","delayed"].filter(x => x !== d.status).map(x => `<option value="${x}">${x.replace("_"," ")}</option>`).join("")}</select></td></tr>`).join("") : `<tr><td colspan="5" class="empty-state">No deliveries scheduled yet.</td></tr>`;
}
function renderRecent() {
  const recent = subscribers.slice(0,4);
  $("recent-subscribers").innerHTML = recent.length ? recent.map(s => `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-top:1px solid #f0f0eb"><div><strong style="font-size:11px">${escapeHTML(s.full_name)}</strong><div style="font-size:10px;color:#999;margin-top:4px">${escapeHTML(s.email)}</div></div><span class="status ${s.status}">${s.status}</span></div>`).join("") : "No subscribers yet — your first one could be right around the corner.";
}
function populateSelects() {
  const productOptions = products.map(p => `<option value="${p.id}">${escapeHTML(p.name)} — ${money(p.price)}</option>`).join("");
  const subscriberOptions = subscribers.map(s => `<option value="${s.id}">${escapeHTML(s.full_name)}</option>`).join("");
  ["subscriber-product","payment-product","delivery-product"].forEach(id => { if ($(id)) $(id).innerHTML = productOptions || '<option value="">Add a product first</option>'; });
  ["payment-subscriber","delivery-subscriber"].forEach(id => { if ($(id)) $(id).innerHTML = subscriberOptions || '<option value="">Add a subscriber first</option>'; });
}
async function submitForm(event, path, modalId, success) {
  event.preventDefault();
  const form = event.target, data = Object.fromEntries(new FormData(form).entries());
  try { await request(path, { method:"POST", body:JSON.stringify(data) }); closeModal(modalId); form.reset(); await loadAll(); toast(success); }
  catch (error) { toast(error.message); }
}
function createProduct(e) { submitForm(e, "/products", "product-modal", "Product added successfully."); }
function createSubscriber(e) { submitForm(e, "/subscribers", "subscriber-modal", "Subscriber added successfully."); }
function createPayment(e) { submitForm(e, "/payments", "payment-modal", "Payment record saved."); }
function createDelivery(e) { submitForm(e, "/deliveries", "delivery-modal", "Delivery scheduled."); }
async function deleteProduct(id) {
  if (!confirm("Delete this product? Products linked to subscribers may be protected by the database.")) return;
  try { await request(`/products/${id}`, { method:"DELETE" }); await loadAll(); toast("Product deleted."); } catch(e) { toast(e.message); }
}
async function updateSubscriberStatus(id, status) {
  if (!status) return;
  try { await request(`/subscribers/${id}/status`, { method:"PATCH", body:JSON.stringify({status}) }); await loadAll(); toast("Subscriber status updated."); } catch(e) { toast(e.message); }
}
async function updateDeliveryStatus(id, status) {
  try { await request(`/deliveries/${id}/status`, { method:"PATCH", body:JSON.stringify({status}) }); await loadAll(); toast("Delivery status updated."); } catch(e) { toast(e.message); }
}
const initialPage = location.hash.replace("#","") || "overview";
showPage(["overview","products","subscribers","payments","deliveries"].includes(initialPage) ? initialPage : "overview");
loadAll();
