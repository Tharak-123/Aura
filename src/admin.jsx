import { useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { LogOut, Package, Plus, RefreshCw, ShoppingBag, Tag, X } from "lucide-react";
import { API_BASE_URL } from "@/config/api";
import "./admin.css";

const emptyProduct = {
  name: "",
  category: "Men",
  type: "T-shirts",
  price: "",
  old_price: "",
  label: "",
  image: "",
  secondary_image: "",
  sizes_text: "S, M, L, XL",
  default_size: "M",
  stock_by_size: { S: 0, M: 0, L: 0, XL: 0 },
  description: "",
  fabric_care: "",
  fit_note: "",
  active: true,
};

const emptyCoupon = {
  code: "",
  discount_type: "percent",
  amount: "",
  minimum_subtotal: 0,
  maximum_discount: "",
  max_uses: "",
  expires_at: "",
  active: true,
};

async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api${path}`, {
      credentials: "include",
      ...options,
      headers,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Cannot reach the AURA API. Check its URL and deployment.");
    }
    throw error;
  }
  const result = response.status === 204 ? {} : await response.json();
  if (!response.ok) {
    const requestError = new Error(
      result.detail || (
        response.status === 404
          ? "The AURA API route was not found. Verify the backend deployment and VITE_API_URL."
          : "The request could not be completed."
      ),
    );
    requestError.status = response.status;
    throw requestError;
  }
  return result;
}

function formFromProduct(product) {
  if (!product) return { ...emptyProduct };
  return {
    ...product,
    price: String(product.price),
    old_price: product.old_price == null ? "" : String(product.old_price),
    sizes_text: (product.sizes || []).join(", "),
    stock_by_size: { ...(product.stock_by_size || {}) },
  };
}

function formatPrice(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function AdminApp() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [section, setSection] = useState("products");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [productForm, setProductForm] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [secondaryImageFile, setSecondaryImageFile] = useState(null);
  const [couponForm, setCouponForm] = useState(null);
  const [orderStatuses, setOrderStatuses] = useState({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    const [productRows, orderRows, couponRows] = await Promise.all([
      api("/admin/products"),
      api("/admin/orders"),
      api("/admin/coupons"),
    ]);
    setProducts(productRows);
    setOrders(orderRows);
    setCoupons(couponRows);
  }, []);

  const checkSession = useCallback(async () => {
    try {
      const current = await api("/auth/me");
      if (current.role === "admin") {
        setUser(current);
        await loadData();
      } else {
        setMessage("This account does not have administrator access.");
      }
    } catch (error) {
      if (error.status !== 401) {
        setMessage(error.message);
      }
    } finally {
      setCheckingSession(false);
    }
  }, [loadData]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const activeProducts = useMemo(
    () => products.filter((product) => product.active),
    [products],
  );
  const totalUnits = useMemo(
    () =>
      products.reduce(
        (sum, product) =>
          sum +
          Object.values(product.stock_by_size || {}).reduce(
            (stock, quantity) => stock + Number(quantity || 0),
            0,
          ),
        0,
      ),
    [products],
  );

  const signIn = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const account = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (account.role !== "admin") {
        await api("/auth/logout", { method: "POST" });
        throw new Error("This account does not have administrator access.");
      }
      setUser(account);
      setPassword("");
      await loadData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    try {
      await api("/auth/logout", { method: "POST" });
      setUser(null);
      setProducts([]);
      setOrders([]);
      setCoupons([]);
      setMessage("");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const uploadImage = async (file) => {
    if (!file) return "";
    if (file.size > 10 * 1024 * 1024) {
      throw new Error("Each product image must be 10 MB or smaller.");
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new Error("Choose a JPEG, PNG, or WebP product image.");
    }
    const body = new FormData();
    body.append("image", file);
    const result = await api("/admin/images", { method: "POST", body });
    return result.url;
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const sizes = [...new Set(
        productForm.sizes_text
          .split(",")
          .map((size) => size.trim())
          .filter(Boolean),
      )];
      if (!sizes.length) throw new Error("Add at least one size.");
      const stockBySize = Object.fromEntries(
        sizes.map((size) => {
          const quantity = Number(productForm.stock_by_size[size] ?? 0);
          if (!Number.isInteger(quantity) || quantity < 0) {
            throw new Error(`Enter a whole, non-negative stock quantity for ${size}.`);
          }
          return [size, quantity];
        }),
      );
      const [uploadedImage, uploadedSecondary] = await Promise.all([
        uploadImage(imageFile),
        uploadImage(secondaryImageFile),
      ]);
      const payload = {
        name: productForm.name.trim(),
        category: productForm.category,
        type: productForm.type.trim(),
        price: Number(productForm.price),
        old_price: productForm.old_price ? Number(productForm.old_price) : null,
        label: productForm.label.trim() || null,
        image: uploadedImage || productForm.image.trim(),
        secondary_image:
          uploadedSecondary || productForm.secondary_image.trim() || null,
        sizes,
        default_size: sizes.includes(productForm.default_size)
          ? productForm.default_size
          : sizes[0],
        stock_by_size: stockBySize,
        description: productForm.description.trim(),
        fabric_care: productForm.fabric_care.trim(),
        fit_note: productForm.fit_note.trim(),
        active: Boolean(productForm.active),
      };
      const isEditing = Boolean(productForm.id);
      const saved = await api(
        isEditing ? `/admin/products/${productForm.id}` : "/admin/products",
        {
          method: isEditing ? "PUT" : "POST",
          body: JSON.stringify(payload),
        },
      );
      setProducts((current) =>
        isEditing
          ? current.map((product) => (product.id === saved.id ? saved : product))
          : [saved, ...current],
      );
      setProductForm(null);
      setImageFile(null);
      setSecondaryImageFile(null);
      setMessage(`Saved ${saved.name}.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const archiveProduct = async (product) => {
    setBusy(true);
    setMessage("");
    try {
      await api(`/admin/products/${product.id}`, { method: "DELETE" });
      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, active: false } : item,
        ),
      );
      setMessage(`${product.name} is no longer visible in the storefront.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const saveCoupon = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const payload = {
        code: couponForm.code.trim().toUpperCase(),
        discount_type: couponForm.discount_type,
        amount: Number(couponForm.amount),
        minimum_subtotal: Number(couponForm.minimum_subtotal || 0),
        maximum_discount:
          couponForm.discount_type === "percent" && couponForm.maximum_discount
            ? Number(couponForm.maximum_discount)
            : null,
        max_uses: couponForm.max_uses ? Number(couponForm.max_uses) : null,
        expires_at: couponForm.expires_at
          ? new Date(couponForm.expires_at).toISOString()
          : null,
        active: Boolean(couponForm.active),
      };
      const saved = await api("/admin/coupons", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setCoupons((current) => [
        saved,
        ...current.filter((coupon) => coupon.code !== saved.code),
      ]);
      setCouponForm(null);
      setMessage(`Saved coupon ${saved.code}.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const disableCoupon = async (coupon) => {
    setBusy(true);
    setMessage("");
    try {
      await api(`/admin/coupons/${encodeURIComponent(coupon.code)}`, {
        method: "DELETE",
      });
      setCoupons((current) =>
        current.map((item) =>
          item.code === coupon.code ? { ...item, active: false } : item,
        ),
      );
      setMessage(`${coupon.code} has been disabled.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const updateOrder = async (order) => {
    const status = orderStatuses[order.order_no];
    if (!status) return;
    setBusy(true);
    setMessage("");
    try {
      const updated = await api(`/admin/orders/${encodeURIComponent(order.order_no)}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setOrders((current) =>
        current.map((item) =>
          item.order_no === updated.order_no ? updated : item,
        ),
      );
      setOrderStatuses((current) => {
        const next = { ...current };
        delete next[order.order_no];
        return next;
      });
      setMessage(`Order ${order.order_no} updated.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  if (checkingSession) {
    return <main className="admin-login"><p>Connecting to AURA Studio...</p></main>;
  }

  if (!user) {
    return (
      <main className="admin-login">
        <form className="admin-login-card" onSubmit={signIn}>
          <a className="admin-wordmark" href="/">AURA <span>STUDIO</span></a>
          <p className="admin-eyebrow">PRIVATE WORKSPACE</p>
          <h1>Sign in to manage your store.</h1>
          <label>
            Admin email
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {message && <p className="admin-message is-error" role="alert">{message}</p>}
          <button className="admin-primary" type="submit" disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </button>
          <a className="admin-back-link" href="/">Back to storefront</a>
        </form>
      </main>
    );
  }

  const startNewProduct = () => {
    setImageFile(null);
    setSecondaryImageFile(null);
    setProductForm({ ...emptyProduct });
  };

  const updateStockSizes = (value) => {
    const sizes = [...new Set(value.split(",").map((size) => size.trim()).filter(Boolean))];
    setProductForm((current) => ({
      ...current,
      sizes_text: value,
      stock_by_size: Object.fromEntries(
        sizes.map((size) => [size, current.stock_by_size[size] ?? 0]),
      ),
    }));
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-wordmark" href="/">AURA <span>STUDIO</span></a>
        <p className="admin-eyebrow">STORE MANAGEMENT</p>
        <nav aria-label="Admin sections">
          <button className={section === "products" ? "is-active" : ""} onClick={() => setSection("products")}>
            <Package size={17} /> Products & stock
          </button>
          <button className={section === "orders" ? "is-active" : ""} onClick={() => setSection("orders")}>
            <ShoppingBag size={17} /> Orders
          </button>
          <button className={section === "coupons" ? "is-active" : ""} onClick={() => setSection("coupons")}>
            <Tag size={17} /> Discounts & coupons
          </button>
        </nav>
        <div className="admin-sidebar-footer">
          <span>{user.email}</span>
          <button type="button" onClick={signOut} disabled={busy}>
            <LogOut size={15} /> Sign out
          </button>
          <a href="/">View storefront <span aria-hidden="true">↗</span></a>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="admin-eyebrow">AURA / STUDIO</p>
            <h1>
              {section === "products"
                ? "Products & inventory"
                : section === "orders"
                  ? "Order management"
                  : "Promotions"}
            </h1>
          </div>
          <button
            type="button"
            className="admin-secondary"
            onClick={() => loadData().catch((error) => setMessage(error.message))}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </header>

        {message && (
          <div className="admin-message" role="status">
            {message}
            <button type="button" aria-label="Dismiss message" onClick={() => setMessage("")}>
              <X size={15} />
            </button>
          </div>
        )}

        <section className="admin-metrics" aria-label="Store overview">
          <article><span>Active products</span><strong>{activeProducts.length}</strong></article>
          <article><span>Units available</span><strong>{totalUnits}</strong></article>
          <article><span>Orders on record</span><strong>{orders.length}</strong></article>
        </section>

        {section === "products" && (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div><p className="admin-eyebrow">CATALOG</p><h2>Manage stock and pricing</h2></div>
              <button className="admin-primary admin-button-auto" type="button" onClick={startNewProduct}>
                <Plus size={16} /> Add product
              </button>
            </div>

            {productForm && (
              <form className="admin-product-form" onSubmit={saveProduct}>
                <div className="admin-form-heading">
                  <h3>{productForm.id ? `Edit ${productForm.name}` : "Add a new product"}</h3>
                  <button className="admin-icon-button" type="button" aria-label="Close form" onClick={() => setProductForm(null)}>
                    <X size={17} />
                  </button>
                </div>
                <div className="admin-form-grid">
                  <label>Product name<input value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} required minLength={2} maxLength={120} /></label>
                  <label>Category<select value={productForm.category} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })}><option>Men</option><option>Women</option><option>Accessories</option></select></label>
                  <label>Product type<input value={productForm.type} onChange={(event) => setProductForm({ ...productForm, type: event.target.value })} required maxLength={60} /></label>
                  <label>Sale price (₹)<input type="number" min="1" step="1" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} required /></label>
                  <label>Original price (₹)<input type="number" min="1" step="1" value={productForm.old_price} onChange={(event) => setProductForm({ ...productForm, old_price: event.target.value })} placeholder="Leave blank if not on sale" /></label>
                  <label>Badge<input value={productForm.label || ""} onChange={(event) => setProductForm({ ...productForm, label: event.target.value })} placeholder="JUST IN, SALE..." maxLength={24} /></label>
                  <label className="admin-field-wide">Sizes, comma separated<input value={productForm.sizes_text} onChange={(event) => updateStockSizes(event.target.value)} placeholder="XS, S, M, L, XL" required /></label>
                  <label>Default size<select value={productForm.default_size} onChange={(event) => setProductForm({ ...productForm, default_size: event.target.value })}>{productForm.sizes_text.split(",").map((size) => size.trim()).filter(Boolean).map((size) => <option key={size}>{size}</option>)}</select></label>
                  <label className="admin-field-wide">Stock by size</label>
                  <div className="admin-stock-grid admin-field-wide">
                    {Object.entries(productForm.stock_by_size).map(([size, quantity]) => (
                      <label key={size}>{size}<input type="number" min="0" step="1" value={quantity} onChange={(event) => setProductForm({ ...productForm, stock_by_size: { ...productForm.stock_by_size, [size]: event.target.value } })} /></label>
                    ))}
                  </div>
                  <label className="admin-field-wide">Main photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImageFile(event.target.files?.[0] || null)} /><small>{imageFile?.name || productForm.image || "Upload a JPEG, PNG, or WebP (10 MB max)"}</small></label>
                  <label className="admin-field-wide">Main photo URL<input type="url" value={productForm.image} onChange={(event) => setProductForm({ ...productForm, image: event.target.value })} placeholder="https://..." required={!imageFile} /></label>
                  <label className="admin-field-wide">Second photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setSecondaryImageFile(event.target.files?.[0] || null)} /><small>{secondaryImageFile?.name || productForm.secondary_image || "Optional alternate product image"}</small></label>
                  <label className="admin-field-wide">Second photo URL<input type="url" value={productForm.secondary_image || ""} onChange={(event) => setProductForm({ ...productForm, secondary_image: event.target.value })} placeholder="https://... (optional)" /></label>
                  <label className="admin-field-wide">Description<textarea value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} maxLength={2000} rows={3} /></label>
                  <label>Fabric & care<input value={productForm.fabric_care} onChange={(event) => setProductForm({ ...productForm, fabric_care: event.target.value })} maxLength={500} /></label>
                  <label>Fit note<input value={productForm.fit_note} onChange={(event) => setProductForm({ ...productForm, fit_note: event.target.value })} maxLength={500} /></label>
                  <label className="admin-checkbox admin-field-wide"><input type="checkbox" checked={Boolean(productForm.active)} onChange={(event) => setProductForm({ ...productForm, active: event.target.checked })} /> Visible in the customer storefront</label>
                </div>
                <div className="admin-form-actions">
                  <button className="admin-secondary" type="button" onClick={() => setProductForm(null)}>Discard</button>
                  <button className="admin-primary" type="submit" disabled={busy}>{busy ? "Saving..." : "Save product"}</button>
                </div>
              </form>
            )}

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Visibility</th><th>Actions</th></tr></thead>
                <tbody>
                  {products.map((product) => {
                    const units = Object.values(product.stock_by_size || {}).reduce((sum, quantity) => sum + Number(quantity || 0), 0);
                    return (
                      <tr key={product.id}>
                        <td><div className="admin-product-cell"><img src={product.image} alt="" /><span><strong>{product.name}</strong><small>{product.category} · {product.type}</small></span></div></td>
                        <td><strong>{formatPrice(product.price)}</strong>{product.old_price && <del>{formatPrice(product.old_price)}</del>}</td>
                        <td>{units} <small>{Object.entries(product.stock_by_size || {}).map(([size, count]) => `${size}: ${count}`).join(" · ")}</small></td>
                        <td><span className={`admin-status ${product.active ? "is-active" : ""}`}>{product.active ? "Live" : "Archived"}</span></td>
                        <td><div className="admin-actions"><button type="button" onClick={() => { setImageFile(null); setSecondaryImageFile(null); setProductForm(formFromProduct(product)); }}>Edit</button>{product.active && <button type="button" className="is-danger" onClick={() => archiveProduct(product)} disabled={busy}>Archive</button>}</div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!products.length && <p className="admin-empty">No products yet. Add your first product above.</p>}
            </div>
          </section>
        )}

        {section === "orders" && (
          <section className="admin-panel">
            <div className="admin-panel-heading"><div><p className="admin-eyebrow">FULFILLMENT</p><h2>Recent customer orders</h2></div></div>
            <div className="admin-order-list">
              {orders.map((order) => {
                const nextStatus = orderStatuses[order.order_no] || "";
                const waitingForPayment = order.payment_method !== "cod" && order.payment_status !== "PAID";
                return (
                  <article className="admin-order-card" key={order.order_no}>
                    <div className="admin-order-head"><div><strong>{order.order_no}</strong><span>{formatDate(order.created_at)}</span></div><b>{formatPrice(order.total)}</b></div>
                    <p>{order.items?.map((item) => `${item.name} · ${item.size} × ${item.qty}`).join(", ")}</p>
                    <div className="admin-order-meta"><span>{order.address?.full_name} · {order.address?.phone}</span><span>{order.address?.line1}, {order.address?.city}, {order.address?.state} {order.address?.pincode}</span><span>{order.payment_method?.toUpperCase()} · {order.payment_status || "—"}</span></div>
                    <div className="admin-order-actions">
                      <span className="admin-status">{order.status?.replaceAll("_", " ")}</span>
                      {!["cancelled", "delivered"].includes(order.status) && (
                        <>
                          <select
                            aria-label={`Next status for ${order.order_no}`}
                            value={nextStatus}
                            disabled={waitingForPayment}
                            onChange={(event) => setOrderStatuses({ ...orderStatuses, [order.order_no]: event.target.value })}
                          >
                            <option value="">Update order...</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancel</option>
                          </select>
                          <button type="button" className="admin-secondary" disabled={busy || waitingForPayment || !nextStatus} onClick={() => updateOrder(order)}>Save status</button>
                        </>
                      )}
                    </div>
                    {waitingForPayment && <small className="admin-help">Fulfillment is locked until Cashfree confirms payment.</small>}
                  </article>
                );
              })}
              {!orders.length && <p className="admin-empty">Customer orders will appear here.</p>}
            </div>
          </section>
        )}

        {section === "coupons" && (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div><p className="admin-eyebrow">PROMOTIONS</p><h2>Discount codes</h2></div>
              <button className="admin-primary admin-button-auto" type="button" onClick={() => setCouponForm({ ...emptyCoupon })}><Plus size={16} /> Create coupon</button>
            </div>
            {couponForm && (
              <form className="admin-coupon-form" onSubmit={saveCoupon}>
                <div className="admin-form-heading"><h3>{couponForm.id ? `Edit ${couponForm.code}` : "New coupon"}</h3><button className="admin-icon-button" type="button" aria-label="Close form" onClick={() => setCouponForm(null)}><X size={17} /></button></div>
                <div className="admin-form-grid">
                  <label>Coupon code<input value={couponForm.code} onChange={(event) => setCouponForm({ ...couponForm, code: event.target.value.toUpperCase() })} maxLength={32} required /></label>
                  <label>Discount type<select value={couponForm.discount_type} onChange={(event) => setCouponForm({ ...couponForm, discount_type: event.target.value })}><option value="percent">Percentage</option><option value="fixed">Fixed amount (₹)</option></select></label>
                  <label>{couponForm.discount_type === "percent" ? "Percent off" : "Amount off (₹)"}<input type="number" min="1" max={couponForm.discount_type === "percent" ? "100" : "100000"} value={couponForm.amount} onChange={(event) => setCouponForm({ ...couponForm, amount: event.target.value })} required /></label>
                  <label>Minimum subtotal (₹)<input type="number" min="0" value={couponForm.minimum_subtotal} onChange={(event) => setCouponForm({ ...couponForm, minimum_subtotal: event.target.value })} /></label>
                  {couponForm.discount_type === "percent" && <label>Maximum discount (₹)<input type="number" min="1" value={couponForm.maximum_discount} onChange={(event) => setCouponForm({ ...couponForm, maximum_discount: event.target.value })} placeholder="No cap" /></label>}
                  <label>Maximum uses<input type="number" min="1" value={couponForm.max_uses} onChange={(event) => setCouponForm({ ...couponForm, max_uses: event.target.value })} placeholder="Unlimited" /></label>
                  <label>Expires at<input type="datetime-local" value={couponForm.expires_at} onChange={(event) => setCouponForm({ ...couponForm, expires_at: event.target.value })} /></label>
                  <label className="admin-checkbox"><input type="checkbox" checked={Boolean(couponForm.active)} onChange={(event) => setCouponForm({ ...couponForm, active: event.target.checked })} /> Coupon is active</label>
                </div>
                <div className="admin-form-actions"><button className="admin-secondary" type="button" onClick={() => setCouponForm(null)}>Discard</button><button className="admin-primary" type="submit" disabled={busy}>{busy ? "Saving..." : "Save coupon"}</button></div>
              </form>
            )}
            <div className="admin-coupon-list">
              {coupons.map((coupon) => (
                <article className="admin-coupon-card" key={coupon.code}>
                  <div><strong>{coupon.code}</strong><span>{coupon.discount_type === "percent" ? `${coupon.amount}% off` : `${formatPrice(coupon.amount)} off`}</span><small>{coupon.uses || 0}{coupon.max_uses ? ` / ${coupon.max_uses}` : ""} uses · {coupon.expires_at ? `Expires ${formatDate(coupon.expires_at)}` : "No expiry"}</small></div>
                  <span className={`admin-status ${coupon.active ? "is-active" : ""}`}>{coupon.active ? "Active" : "Disabled"}</span>
                  <div className="admin-actions"><button type="button" onClick={() => setCouponForm({ ...coupon, amount: String(coupon.amount), minimum_subtotal: String(coupon.minimum_subtotal || 0), maximum_discount: coupon.maximum_discount ? String(coupon.maximum_discount) : "", max_uses: coupon.max_uses ? String(coupon.max_uses) : "", expires_at: coupon.expires_at ? new Date(coupon.expires_at).toISOString().slice(0, 16) : "" })}>Edit</button>{coupon.active && <button type="button" className="is-danger" disabled={busy} onClick={() => disableCoupon(coupon)}>Disable</button>}</div>
                </article>
              ))}
              {!coupons.length && <p className="admin-empty">No coupons configured yet.</p>}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById("admin-root")).render(<AdminApp />);
