import {
  SIGN_UP_RESULT_KEY,
  type SignUpResult,
} from "@/lib/browser/sign-up-window";

export interface MessageResponse {
  success?: boolean;
  data?: any | null;
  error?: string;
}

export interface ShowBadgeMessage {
  type: "SHOW_BADGE";
}

export interface OpenSignUpMessage {
  type: "OPEN_SIGN_UP";
}

export interface SignUpConnectedMessage {
  type: "SIGN_UP_CONNECTED";
  address: string;
  walletName: string;
}

export type ChromeMessage =
  | ShowBadgeMessage
  | OpenSignUpMessage
  | SignUpConnectedMessage;

const SIGN_UP_URL = import.meta.env.VITE_CONNECT_URL;
const SIGN_UP_WINDOW_KEY = "pear:sign-up-window";
const SIGN_UP_WIDTH = 380;
const SIGN_UP_HEIGHT = 560;

// Where the sign-up page is open, so its result can be trusted and it can be
// closed afterwards. A tab is used instead of a small window when Chrome is
// full screen, because macOS would otherwise open the window as its own
// full-screen space.
interface SignUpWindow {
  tabId: number;
  windowId?: number;
  returnTabId?: number;
}

async function getSignUpWindow(): Promise<SignUpWindow | null> {
  const stored = await chrome.storage.session.get(SIGN_UP_WINDOW_KEY);
  return (stored[SIGN_UP_WINDOW_KEY] as SignUpWindow | undefined) ?? null;
}

async function finishSignUp(result: SignUpResult) {
  const signUpWindow = await getSignUpWindow();
  await chrome.storage.session.remove(SIGN_UP_WINDOW_KEY);
  await chrome.storage.local.set({ [SIGN_UP_RESULT_KEY]: result });
  if (!signUpWindow || result.status === "closed") return;

  if (signUpWindow.windowId !== undefined) {
    await chrome.windows.remove(signUpWindow.windowId).catch(() => {});
  } else {
    await chrome.tabs.remove(signUpWindow.tabId).catch(() => {});
  }
  if (signUpWindow.returnTabId !== undefined) {
    await chrome.tabs
      .update(signUpWindow.returnTabId, { active: true })
      .catch(() => {});
  }
}

async function openSignUp() {
  const existing = await getSignUpWindow();
  if (existing) {
    if (existing.windowId !== undefined) {
      const focused = await chrome.windows
        .update(existing.windowId, { focused: true })
        .catch(() => null);
      if (focused) return;
    } else {
      const shown = await chrome.tabs
        .update(existing.tabId, { active: true })
        .catch(() => null);
      if (shown) return;
    }
  }

  const current = await chrome.windows.getLastFocused();
  const [activeTab] = await chrome.tabs.query({
    active: true,
    windowId: current.id,
  });

  if (current.state === "fullscreen") {
    const tab = await chrome.tabs.create({
      url: SIGN_UP_URL,
      windowId: current.id,
    });
    await chrome.storage.session.set({
      [SIGN_UP_WINDOW_KEY]: { tabId: tab.id, returnTabId: activeTab?.id },
    });
    return;
  }

  const created = await chrome.windows.create({
    url: SIGN_UP_URL,
    type: "popup",
    width: SIGN_UP_WIDTH,
    height: SIGN_UP_HEIGHT,
    left: Math.round(
      (current.left ?? 0) + ((current.width ?? SIGN_UP_WIDTH) - SIGN_UP_WIDTH) / 2,
    ),
    top: Math.round((current.top ?? 0) + 80),
  });
  await chrome.storage.session.set({
    [SIGN_UP_WINDOW_KEY]: {
      tabId: created.tabs?.[0]?.id,
      windowId: created.id,
    },
  });
}

chrome.runtime.onMessage.addListener(
  (message: ChromeMessage, sender, sendResponse) => {
    if (message.type === "SHOW_BADGE") {
      chrome.action.setBadgeText({ text: "✓" });
      chrome.action.setBadgeBackgroundColor({ color: "#4CAF50" });
      sendResponse({ success: true });
    }

    if (message.type === "OPEN_SIGN_UP") {
      openSignUp().then(() => sendResponse({ success: true }));
      return true;
    }

    if (message.type === "SIGN_UP_CONNECTED") {
      getSignUpWindow().then((signUpWindow) => {
        // Only the sign-up page Pear opened may finish sign-up.
        if (!signUpWindow || sender.tab?.id !== signUpWindow.tabId) return;
        finishSignUp({
          status: "connected",
          address: message.address,
          walletName: message.walletName,
        });
      });
    }

    return false;
  },
);

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const signUpWindow = await getSignUpWindow();
  if (signUpWindow?.tabId === tabId) finishSignUp({ status: "closed" });
});

chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ tabId: tab.id, windowId: tab.windowId }, () => {});
});
