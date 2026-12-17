const STORAGE_KEY = "trackerState";
const SLEEP_THRESHOLD_MS = 5000;

let state = {
  elapsedMs: 0,
  inactiveMs: 0,
  userStarted: false,
  isCounting: false,
  pauseReason: null,
  lastTick: null,
  showSummary: false,
};

let idleState = "active";
let tickTimer = null;

// --- Storage & Badge Helpers ---
function saveState() {
  chrome.storage.local.set({ [STORAGE_KEY]: state });
  updateBadge();
}

function updateBadge() {
  if (!state.userStarted) {
    chrome.action.setBadgeText({ text: "" });
    return;
  }

  const totalMinutes = Math.floor(state.elapsedMs / 60000);
  const text = totalMinutes >= 60 ? `${Math.floor(totalMinutes / 60)}h` : `${totalMinutes}m`;

  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({
    color: state.isCounting ? "#16a34a" : "#dc2626", // Green = active, Red = auto-paused
  });
}

// --- Core Decision Engine ---
function stopLoop() {
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

function pauseInternal(reason) {
  const now = Date.now();
  if (state.lastTick && !state.isCounting) {
    state.inactiveMs += Math.max(0, now - state.lastTick);
  }
  state.isCounting = false;
  state.pauseReason = reason;
  state.lastTick = now;
  saveState();
}

function evaluateState() {
  if (!state.userStarted) {
    stopLoop();
    state.isCounting = false;
    state.pauseReason = null;
    saveState();
    return;
  }

  // Pause ONLY when the screen is actually locked (ignores offline & screen dim)
  if (idleState === "locked") {
    pauseInternal("Screen Locked");
    startLoop();
    return;
  }

  // Keep counting for active, idle/dimmed, and offline states
  const now = Date.now();
  if (!state.isCounting && state.lastTick) {
    state.inactiveMs += Math.max(0, now - state.lastTick);
  }

  state.isCounting = true;
  state.pauseReason = null;
  state.lastTick = now;
  saveState();
  startLoop();
}

// --- 1-Second Tick Loop ---
function startLoop() {
  if (tickTimer) return;

  tickTimer = setInterval(() => {
    const now = Date.now();
    const delta = state.lastTick ? Math.max(0, now - state.lastTick) : 0;
    state.lastTick = now;

    if (!state.userStarted) {
      stopLoop();
      return;
    }

    if (!state.isCounting) {
      state.inactiveMs += delta;
    } else if (delta > SLEEP_THRESHOLD_MS) {
      // Laptop slept or lid was closed -> route gap to inactiveMs
      state.inactiveMs += delta;
      evaluateState();
    } else {
      state.elapsedMs += delta;
    }

    saveState();
  }, 1000);
}

// --- Restore State on Startup / Wake ---
chrome.storage.local.get([STORAGE_KEY], (result) => {
  const saved = result[STORAGE_KEY];
  const now = Date.now();

  if (saved) {
    if (saved.userStarted && saved.lastTick) {
      const gap = now - saved.lastTick;
      if (gap > SLEEP_THRESHOLD_MS) {
        saved.inactiveMs = (saved.inactiveMs || 0) + gap;
      }
    }
    state = { ...state, ...saved };
  }

  chrome.idle.queryState(120, (currentIdle) => {
    idleState = currentIdle || "active";
    evaluateState();
  });
});

// --- System Listeners ---
chrome.idle.setDetectionInterval(120);

chrome.idle.onStateChanged.addListener((newState) => {
  idleState = newState;
  evaluateState();
});

// --- Keep-Alive Alarm (every 1 minute) ---
chrome.alarms.create("keepAlive", { periodInMinutes: 1 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "keepAlive" && state.userStarted) {
    const now = Date.now();
    if (state.lastTick) {
      const gap = now - state.lastTick;
      if (gap > SLEEP_THRESHOLD_MS) {
        state.inactiveMs += gap;
        state.lastTick = now;
      }
    }
    chrome.idle.queryState(120, (currentIdle) => {
      idleState = currentIdle || "active";
      evaluateState();
    });
  }
});

// --- Messages from popup.js ---
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const now = Date.now();

  if (message.action === "START") {
    state.userStarted = true;
    state.showSummary = false;
    state.lastTick = now;
    chrome.idle.queryState(120, (currentIdle) => {
      idleState = currentIdle || "active";
      evaluateState();
      sendResponse(state);
    });
    return true;
  }

  if (message.action === "PAUSE") {
    if (!state.isCounting && state.lastTick) {
      state.inactiveMs += Math.max(0, now - state.lastTick);
    }
    state.userStarted = false;
    state.isCounting = false;
    state.pauseReason = null;
    state.showSummary = true;
    state.lastTick = null;
    stopLoop();
    saveState();
    sendResponse(state);
    return;
  }

  if (message.action === "RESET") {
    stopLoop();
    state = {
      elapsedMs: 0,
      inactiveMs: 0,
      userStarted: false,
      isCounting: false,
      pauseReason: null,
      lastTick: null,
      showSummary: false,
    };
    saveState();
    sendResponse(state);
  }
});