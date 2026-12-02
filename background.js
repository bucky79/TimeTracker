const STORAGE_KEY = "trackerState";
const SLEEP_THRESHOLD_MS = 5000; // Any gap > 5s means laptop slept or lid closed

let state = {
  elapsedMs: 0,
  userStarted: false,
  isCounting: false,
  pauseReason: "",
  lastTick: null
};

let idleState = "active"; // "active" | "idle" | "locked"
let tickTimer = null;

// Load saved state on service worker startup
chrome.storage.local.get([STORAGE_KEY], (res) => {
  if (res[STORAGE_KEY]) {
    state = { ...state, ...res[STORAGE_KEY], lastTick: Date.now() };
  }
  evaluateState();
});

function saveState() {
  chrome.storage.local.set({ [STORAGE_KEY]: state });
  updateBadge();
}

function updateBadge() {
  if (!state.userStarted) {
    chrome.action.setBadgeText({ text: "" });
    return;
  }
  const mins = Math.floor(state.elapsedMs / 60000);
  const label = mins >= 60 ? `${Math.floor(mins / 60)}h` : `${mins}m`;
  chrome.action.setBadgeText({ text: label });
  chrome.action.setBadgeBackgroundColor({
    color: state.isCounting ? "#059669" : "#dc2626"
  });
}

function evaluateState() {
  if (!state.userStarted) {
    state.isCounting = false;
    state.pauseReason = "";
    stopLoop();
    saveState();
    return;
  }

  if (!navigator.onLine) {
    pauseInternal("Offline");
    return;
  }

  if (idleState === "locked" || idleState === "idle") {
    pauseInternal(idleState === "locked" ? "Screen Locked" : "Idle / AFK");
    return;
  }

  if (!state.isCounting) {
    state.isCounting = true;
    state.pauseReason = "";
    state.lastTick = Date.now();
    startLoop();
  }
  saveState();
}

function pauseInternal(reason) {
  state.isCounting = false;
  state.pauseReason = reason;
  stopLoop();
  saveState();
}

function startLoop() {
  if (tickTimer) return;
  tickTimer = setInterval(() => {
    if (!state.isCounting) return;

    const now = Date.now();
    const delta = now - (state.lastTick || now);
    state.lastTick = now;

    // Discard sleep / lid-close gaps
    if (delta > SLEEP_THRESHOLD_MS) {
      evaluateState();
      return;
    }

    if (!navigator.onLine) {
      pauseInternal("Offline");
      return;
    }

    state.elapsedMs += delta;
    saveState();
  }, 1000);
}

function stopLoop() {
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

// OS Screen Lock & AFK detection (120 seconds threshold)
chrome.idle.setDetectionInterval(120);
chrome.idle.onStateChanged.addListener((newState) => {
  idleState = newState;
  evaluateState();
});

// Keep-alive alarm every 1 minute so service worker wakes after sleep/idle
chrome.alarms.create("keepAlive", { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(() => {
  chrome.idle.queryState(120, (currentIdle) => {
    idleState = currentIdle;
    evaluateState();
  });
});

// Network listeners
self.addEventListener("online", () => evaluateState());
self.addEventListener("offline", () => pauseInternal("Offline"));

// Messages from popup UI
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === "START") {
    state.userStarted = true;
    state.lastTick = Date.now();
    evaluateState();
  } else if (msg.action === "PAUSE") {
    state.userStarted = false;
    evaluateState();
  } else if (msg.action === "RESET") {
    state = {
      elapsedMs: 0,
      userStarted: false,
      isCounting: false,
      pauseReason: "",
      lastTick: null
    };
    stopLoop();
    saveState();
  }
  sendResponse(state);
});