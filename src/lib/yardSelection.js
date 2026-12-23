// Tab-local, account-specific selection survives route changes and refreshes.
// Reload on scope changes to discard all module and Zustand caches, outstanding
// requests, modals and selected records from the previous yard.
const key = () => {
  try {
    const user = JSON.parse(localStorage.getItem("otli_user") || "null");
    return `otli_client_yard:${user?.id || user?._id || "guest"}`;
  } catch { return "otli_client_yard:guest"; }
};
export function getSelectedYard() {
  try { return sessionStorage.getItem(key()) || ""; } catch { return ""; }
}
export function setSelectedYard(value) {
  if (value === getSelectedYard()) return;
  try { sessionStorage.setItem(key(), value || ""); } catch { return; }
  window.location.reload();
}
