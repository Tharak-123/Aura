function isLoopback(hostname) {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

function getApiBaseUrl() {
  const configuredUrl = import.meta.env.VITE_API_URL?.trim();
  if (!import.meta.env.DEV) {
    return (configuredUrl || "").replace(/\/+$/, "");
  }

  const pageHost = window.location.hostname || "localhost";
  if (!configuredUrl) {
    return `${window.location.protocol}//${pageHost}:8000`;
  }

  const url = new URL(configuredUrl, window.location.origin);
  if (isLoopback(url.hostname) && isLoopback(pageHost)) {
    url.hostname = pageHost;
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

export const API_BASE_URL = getApiBaseUrl();
