import { createSlice, nanoid } from "@reduxjs/toolkit";

const THEME_KEY = "inventory-theme";

function readStoredTheme() {
  if (typeof window === "undefined") {
    return "light";
  }

  return window.localStorage.getItem(THEME_KEY) || "light";
}

const initialState = {
  sidebarOpen: false,
  toasts: [],
  theme: readStoredTheme(),
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    openSidebar(state) {
      state.sidebarOpen = true;
    },
    closeSidebar(state) {
      state.sidebarOpen = false;
    },
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setTheme(state, action) {
      state.theme = action.payload;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(THEME_KEY, action.payload);
      }
    },
    toggleTheme(state) {
      state.theme = state.theme === "dark" ? "light" : "dark";
      if (typeof window !== "undefined") {
        window.localStorage.setItem(THEME_KEY, state.theme);
      }
    },
    showToast: {
      reducer(state, action) {
        state.toasts.push(action.payload);
      },
      prepare({ type = "info", message }) {
        return {
          payload: {
            id: nanoid(),
            type,
            message,
            duration: 3500,
          },
        };
      },
    },
    dismissToast(state, action) {
      state.toasts = state.toasts.filter((toast) => toast.id !== action.payload);
    },
  },
});

export const {
  openSidebar,
  closeSidebar,
  toggleSidebar,
  setTheme,
  toggleTheme,
  showToast,
  dismissToast,
} = uiSlice.actions;

export default uiSlice.reducer;
