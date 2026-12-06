import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Heart,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { IOSBottomSheet } from "@/components/IOSBottomSheet";
import { API_BASE_URL } from "@/config/api";
import { formatPrice } from "@/data/products";

async function accountRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api${path}`, {
      credentials: "include",
      ...options,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      const endpoint = API_BASE_URL || `${window.location.origin}/api`;
      throw new Error(
        `Cannot reach the AURA account API at ${endpoint}. Verify that the backend is deployed and VITE_API_URL is configured.`,
      );
    }
    throw error;
  }
  let result;
  try {
    result = await response.json();
  } catch {
    if (response.status === 404) {
      throw new Error(
        "The account API route was not found. Check the backend deployment and VITE_API_URL.",
      );
    }
    throw new Error(`The account API returned an invalid response (HTTP ${response.status}).`);
  }
  if (!response.ok) {
    const message = result.detail || (
      response.status === 404
        ? "The AURA account API was not found. Verify the backend deployment and VITE_API_URL."
        : "Could not complete the account request."
    );
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return result;
}

function uniqueIds(ids) {
  return [...new Set(ids)];
}

function createAddressId() {
  return globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `address-${Date.now()}`;
}

function formatOrderDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function AccountMenuItem({ icon: Icon, title, detail, onClick }) {
  return (
    <button className="account-menu-item" type="button" onClick={onClick}>
      <span className="account-menu-icon"><Icon size={17} aria-hidden="true" /></span>
      <span className="account-menu-copy">
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <ArrowRight size={16} aria-hidden="true" />
    </button>
  );
}

export function ProfileSheet({
  open,
  onOpenChange,
  products,
  favorites,
  cartCount,
  onOpenBag,
  onNavigateProduct,
  onQuickAddFavorite,
  onFavoriteIdsChange,
}) {
  const [user, setUser] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState(null);
  const [view, setView] = useState("overview");
  const [authMode, setAuthMode] = useState("login");
  const [accountChecked, setAccountChecked] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [addressEditing, setAddressEditing] = useState(null);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const favoritesRef = useRef(favorites);
  const onFavoriteIdsChangeRef = useRef(onFavoriteIdsChange);
  const lastSavedWishlistRef = useRef(null);

  favoritesRef.current = favorites;
  onFavoriteIdsChangeRef.current = onFavoriteIdsChange;

  const favoriteProducts = products.filter((product) =>
    favorites.includes(product.id),
  );

  const applyProfile = (profile) => {
    setUser(profile.user);
    setAddresses(profile.saved_addresses || []);
    const mergedFavorites = uniqueIds([
      ...(profile.wishlist_product_ids || []),
      ...favoritesRef.current,
    ]);
    lastSavedWishlistRef.current = (profile.wishlist_product_ids || []).join(",");
    onFavoriteIdsChangeRef.current(mergedFavorites);
    setProfileReady(true);
    setAccountChecked(true);
    setView("overview");
  };

  useEffect(() => {
    if (!open || accountChecked) return undefined;
    let active = true;

    const loadAccount = async () => {
      setIsLoading(true);
      setMessage("");
      try {
        let profile;
        try {
          profile = await accountRequest("/auth/profile");
        } catch (error) {
          if (error.status !== 401) throw error;
          try {
            await accountRequest("/auth/refresh", { method: "POST" });
          } catch (refreshError) {
            if (refreshError.status === 401) {
              if (active) {
                setAccountChecked(true);
                setProfileReady(false);
              }
              return;
            }
            throw refreshError;
          }
          profile = await accountRequest("/auth/profile");
        }
        if (active) applyProfile(profile);
      } catch (error) {
        if (active) {
          setMessage(
            error instanceof Error ? error.message : "Could not load your account.",
          );
          setAccountChecked(true);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadAccount();
    return () => {
      active = false;
    };
  }, [open, accountChecked]);

  useEffect(() => {
    if (!user || !profileReady) return;
    const wishlistKey = favorites.join(",");
    if (wishlistKey === lastSavedWishlistRef.current) return;
    lastSavedWishlistRef.current = wishlistKey;
    accountRequest("/auth/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wishlist_product_ids: favorites }),
    }).catch((error) => {
      lastSavedWishlistRef.current = null;
      setMessage(
        error instanceof Error ? error.message : "Could not save your wishlist.",
      );
    });
  }, [favorites, profileReady, user]);

  const submitAuthentication = async (event) => {
    event.preventDefault();
    setIsLoading(true);
    setMessage("");
    const formData = new FormData(event.currentTarget);
    const input = {
      email: formData.get("email"),
      password: formData.get("password"),
    };
    if (authMode === "register") input.name = formData.get("name");

    try {
      await accountRequest(`/auth/${authMode === "register" ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      applyProfile(await accountRequest("/auth/profile"));
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not sign in to your account.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    const formData = new FormData(event.currentTarget);
    try {
      const profile = await accountRequest("/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          phone: formData.get("phone"),
        }),
      });
      setUser(profile.user);
      setAddresses(profile.saved_addresses || []);
      setMessage("Profile updated.");
      setView("overview");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not update your profile.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const saveAddress = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    const formData = new FormData(event.currentTarget);
    const values = Object.fromEntries(formData.entries());
    const address = {
      id: addressEditing?.id || createAddressId(),
      label: values.label,
      full_name: values.full_name,
      phone: values.phone,
      line1: values.line1,
      city: values.city,
      state: values.state,
      pincode: values.pincode,
    };
    const nextAddresses = addressEditing
      ? addresses.map((saved) => saved.id === address.id ? address : saved)
      : [...addresses, address];

    try {
      const profile = await accountRequest("/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ saved_addresses: nextAddresses }),
      });
      setAddresses(profile.saved_addresses || []);
      setAddressFormOpen(false);
      setAddressEditing(null);
      setMessage("Address saved.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save this address.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const deleteAddress = async (addressId) => {
    setIsSaving(true);
    setMessage("");
    try {
      const profile = await accountRequest("/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          saved_addresses: addresses.filter((address) => address.id !== addressId),
        }),
      });
      setAddresses(profile.saved_addresses || []);
      setMessage("Address removed.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not remove this address.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const openOrders = async () => {
    setView("orders");
    setOrdersLoading(true);
    setMessage("");
    try {
      setOrders(await accountRequest("/orders"));
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not load your orders.",
      );
    } finally {
      setOrdersLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    setMessage("");
    try {
      await accountRequest("/auth/logout", { method: "POST" });
      setUser(null);
      setAddresses([]);
      setOrders(null);
      setProfileReady(false);
      setAccountChecked(true);
      setView("overview");
      lastSavedWishlistRef.current = null;
      onFavoriteIdsChangeRef.current([]);
      setMessage("You have been logged out.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not log out. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const openAddressForm = (address = null) => {
    setAddressEditing(address);
    setAddressFormOpen(true);
    setMessage("");
  };

  const titleByView = {
    overview: user ? "Your account" : "Welcome to AURA",
    orders: "My orders",
    wishlist: "Wishlist",
    profile: "Edit profile",
    addresses: "Saved addresses",
  };

  return (
    <IOSBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      eyebrow="AURA ACCOUNT"
      title={titleByView[view]}
      description={user ? `Signed in as ${user.email}` : "Sign in or create an account to manage your details."}
      maxWidth="480px"
    >
      <div className="profile-sheet-content account-sheet-content">
        {isLoading && !user ? (
          <p className="account-status-note" role="status">Checking your account...</p>
        ) : !user ? (
          <>
            <div className="account-auth-tabs" role="tablist" aria-label="Account access">
              <button
                type="button"
                role="tab"
                aria-selected={authMode === "login"}
                className={authMode === "login" ? "is-active" : ""}
                onClick={() => {
                  setAuthMode("login");
                  setMessage("");
                }}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === "register"}
                className={authMode === "register" ? "is-active" : ""}
                onClick={() => {
                  setAuthMode("register");
                  setMessage("");
                }}
              >
                Create account
              </button>
            </div>
            <form className="account-form" onSubmit={submitAuthentication}>
              {authMode === "register" && (
                <label>
                  Full name
                  <input autoComplete="name" maxLength={60} minLength={2} name="name" required />
                </label>
              )}
              <label>
                Email
                <input autoComplete="email" name="email" required type="email" />
              </label>
              <label>
                Password
                <input
                  autoComplete={authMode === "register" ? "new-password" : "current-password"}
                  minLength={authMode === "register" ? 8 : undefined}
                  name="password"
                  required
                  type="password"
                />
              </label>
              <button className="button button-dark sheet-primary-cta" disabled={isLoading} type="submit">
                {isLoading
                  ? "Please wait..."
                  : authMode === "register"
                    ? "Create account"
                    : "Sign in"}
                {!isLoading && <ArrowRight size={15} />}
              </button>
            </form>
          </>
        ) : (
          <>
            {view !== "overview" && (
              <button className="account-back-button" type="button" onClick={() => {
                setView("overview");
                setAddressFormOpen(false);
                setAddressEditing(null);
                setMessage("");
              }}>
                <ArrowLeft size={15} aria-hidden="true" /> Account menu
              </button>
            )}

            {view === "overview" && (
              <>
                <div className="account-welcome">
                  <span className="account-avatar"><UserRound size={20} aria-hidden="true" /></span>
                  <div>
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>
                </div>
                <div className="profile-stats-row">
                  <div className="profile-stat-card">
                    <Heart size={16} aria-hidden="true" />
                    <strong>{favoriteProducts.length}</strong>
                    <span>Wishlist</span>
                  </div>
                  <div className="profile-stat-card">
                    <ShoppingBag size={16} aria-hidden="true" />
                    <strong>{cartCount}</strong>
                    <span>In bag</span>
                  </div>
                  <div className="profile-stat-card">
                    <MapPin size={16} aria-hidden="true" />
                    <strong>{addresses.length}</strong>
                    <span>Addresses</span>
                  </div>
                </div>
                <div className="account-menu-list">
                  <AccountMenuItem icon={Box} title="My orders" detail="View your order history" onClick={openOrders} />
                  <AccountMenuItem icon={Heart} title="Wishlist" detail="Your saved pieces" onClick={() => setView("wishlist")} />
                  <AccountMenuItem icon={Pencil} title="Edit profile" detail="Update your personal details" onClick={() => setView("profile")} />
                  <AccountMenuItem icon={MapPin} title="Saved addresses" detail="Manage delivery addresses" onClick={() => setView("addresses")} />
                </div>
                <button className="account-logout-button" disabled={isLoading} type="button" onClick={logout}>
                  <LogOut size={16} aria-hidden="true" />
                  {isLoading ? "Logging out..." : "Logout"}
                </button>
                <button className="account-open-bag" type="button" onClick={() => {
                  onOpenChange(false);
                  onOpenBag();
                }}>
                  Open bag ({cartCount}) <ArrowRight size={15} aria-hidden="true" />
                </button>
              </>
            )}

            {view === "orders" && (
              <section className="account-section">
                {ordersLoading ? (
                  <p className="account-status-note" role="status">Loading your orders...</p>
                ) : orders?.length ? (
                  <div className="account-orders-list">
                    {orders.map((order) => (
                      <article className="account-order-card" key={order.id}>
                        <div className="account-order-heading">
                          <strong>{order.order_no}</strong>
                          <span>{formatOrderDate(order.created_at)}</span>
                        </div>
                        <p>{order.items.map((item) => `${item.name} × ${item.qty}`).join(", ")}</p>
                        <div className="account-order-footer">
                          <span>{order.status?.replaceAll("_", " ") || "Processing"}</span>
                          <strong>{formatPrice(order.total)}</strong>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="profile-empty-note">
                    {orders ? "No orders are linked to this account yet." : "Your order history will appear here."}
                  </p>
                )}
              </section>
            )}

            {view === "wishlist" && (
              <section className="profile-wishlist-section">
                {favoriteProducts.length === 0 ? (
                  <p className="profile-empty-note">
                    Your wishlist is empty. Tap the heart on a piece to save it here.
                  </p>
                ) : (
                  <div className="profile-wishlist-list">
                    {favoriteProducts.map((item) => (
                      <div key={item.id} className="profile-wishlist-item">
                        <img src={item.image} alt={item.name} />
                        <div className="profile-wishlist-meta">
                          <button
                            type="button"
                            className="profile-item-link"
                            onClick={() => {
                              onOpenChange(false);
                              onNavigateProduct(item.id);
                            }}
                          >
                            {item.name}
                          </button>
                          <span>{formatPrice(item.price)}</span>
                        </div>
                        <button
                          className="size-pill is-selected"
                          type="button"
                          onClick={(event) => onQuickAddFavorite(item, event)}
                        >
                          Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {view === "profile" && (
              <form className="account-form" onSubmit={saveProfile}>
                <label>
                  Full name
                  <input autoComplete="name" defaultValue={user.name} maxLength={60} minLength={2} name="name" required />
                </label>
                <label>
                  Email
                  <input autoComplete="email" defaultValue={user.email} disabled name="email" type="email" />
                </label>
                <label>
                  Phone
                  <input autoComplete="tel" defaultValue={user.phone || ""} inputMode="tel" maxLength={15} minLength={10} name="phone" required type="tel" />
                </label>
                <button className="button button-dark sheet-primary-cta" disabled={isSaving} type="submit">
                  {isSaving ? "Saving..." : "Save profile"}
                </button>
              </form>
            )}

            {view === "addresses" && (
              <section className="account-section">
                {addresses.length > 0 && (
                  <div className="account-address-list">
                    {addresses.map((address) => (
                      <article className="account-address-card" key={address.id}>
                        <div>
                          <strong>{address.label}</strong>
                          <p>{address.full_name} · {address.phone}</p>
                          <p>{address.line1}, {address.city}, {address.state} {address.pincode}</p>
                        </div>
                        <div className="account-address-actions">
                          <button type="button" onClick={() => openAddressForm(address)}>Edit</button>
                          <button disabled={isSaving} type="button" onClick={() => deleteAddress(address.id)}>Remove</button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {addressFormOpen ? (
                  <form className="account-form" onSubmit={saveAddress}>
                    <label>
                      Address label
                      <input defaultValue={addressEditing?.label || "Home"} maxLength={30} name="label" required />
                    </label>
                    <label>
                      Full name
                      <input autoComplete="name" defaultValue={addressEditing?.full_name || user.name} maxLength={60} minLength={2} name="full_name" required />
                    </label>
                    <label>
                      Phone
                      <input autoComplete="tel" defaultValue={addressEditing?.phone || user.phone || ""} inputMode="tel" maxLength={15} minLength={10} name="phone" required type="tel" />
                    </label>
                    <label>
                      Street address
                      <input autoComplete="street-address" defaultValue={addressEditing?.line1 || ""} minLength={5} name="line1" required />
                    </label>
                    <div className="checkout-field-row">
                      <label>
                        City
                        <input autoComplete="address-level2" defaultValue={addressEditing?.city || ""} name="city" required />
                      </label>
                      <label>
                        State
                        <input autoComplete="address-level1" defaultValue={addressEditing?.state || ""} name="state" required />
                      </label>
                      <label>
                        PIN code
                        <input autoComplete="postal-code" defaultValue={addressEditing?.pincode || ""} inputMode="numeric" maxLength={10} minLength={5} name="pincode" required />
                      </label>
                    </div>
                    <div className="account-form-actions">
                      <button className="sheet-secondary-btn" type="button" onClick={() => {
                        setAddressFormOpen(false);
                        setAddressEditing(null);
                      }}>
                        Cancel
                      </button>
                      <button className="button button-dark sheet-primary-cta" disabled={isSaving} type="submit">
                        {isSaving ? "Saving..." : "Save address"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    className="account-add-address"
                    disabled={addresses.length >= 10}
                    type="button"
                    onClick={() => openAddressForm()}
                  >
                    <Plus size={16} aria-hidden="true" />
                    {addresses.length >= 10 ? "Address limit reached" : "Add a new address"}
                  </button>
                )}
              </section>
            )}
          </>
        )}

        {message && (
          <p className="account-feedback" role="status">
            {message}
          </p>
        )}
      </div>
    </IOSBottomSheet>
  );
}
