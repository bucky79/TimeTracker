const displayEl = document.getElementById("display");
const statusEl = document.getElementById("statusBadge");
const summaryBox = document.getElementById("summaryBox");
const activeTotalEl = document.getElementById("activeTotal");
const inactiveTotalEl = document.getElementById("inactiveTotal");

function formatTime(ms) {
  const totalSeconds = Math.floor((ms || 0) / 1000);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function render(state) {
  if (!state) return;
  displayEl.textContent = formatTime(state.elapsedMs);

  if (!state.userStarted) {
    statusEl.textContent = state.showSummary ? "Paused" : "Stopped";
    statusEl.className = "badge";
  } else if (state.isCounting) {
    statusEl.textContent = "Counting";
    statusEl.className = "badge running";
  } else {
    statusEl.textContent = `Auto-Paused (${state.pauseReason || "Inactive"})`;
    statusEl.className = "badge paused";
  }

  // Show breakdown when user clicks Pause
  if (state.showSummary) {
    activeTotalEl.textContent = formatTime(state.elapsedMs);
    inactiveTotalEl.textContent = formatTime(state.inactiveMs);
    summaryBox.classList.add("visible");
  } else {
    summaryBox.classList.remove("visible");
  }
}

function refresh() {
  chrome.storage.local.get(["trackerState"], (res) => render(res.trackerState));
}

document.getElementById("startBtn").addEventListener("click", () => {
  chrome.runtime.sendMessage({ action: "START" }, render);
});

document.getElementById("pauseBtn").addEventListener("click", () => {
  chrome.runtime.sendMessage({ action: "PAUSE" }, render);
});

document.getElementById("resetBtn").addEventListener("click", () => {
  chrome.runtime.sendMessage({ action: "RESET" }, render);
});

refresh();
setInterval(refresh, 500);