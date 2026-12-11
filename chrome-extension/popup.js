// Where Joey runs. Change it (and host_permissions in manifest.json) if it isn't on localhost:3000.
const JOEY = "http://localhost:3000";

const button = document.getElementById("add");
const status = document.getElementById("status");

button.addEventListener("click", async () => {
  button.disabled = true;
  status.textContent = "Adding…";
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const res = await fetch(`${JOEY}/api/reading-list`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: tab.url }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
    status.textContent = body.added ? "Added." : `Already on the list (${body.item?.status ?? "added before"}).`;
  } catch (err) {
    status.textContent = `Failed: ${err.message}`;
    button.disabled = false;
  }
});
