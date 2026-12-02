const displayEl = document.getElementById("display");
const statusEl = document.getElementById("statusBadge");

function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function render(state) {
  if (!state) return;
  displayEl.textContent = formatTime(state.elapsedMs || 0);

  if (!state.userStarted) {
    statusEl.textContent = "Stopped";
    statusEl.className = "badge";
  } else if (state.isCounting) {
    statusEl.textContent = "Counting";
    statusEl.className = "badge running";
  } else {
    statusEl.textContent = `Paused (${state.pauseReason || "Inactive"})`;
    statusEl.className = "badge paused";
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