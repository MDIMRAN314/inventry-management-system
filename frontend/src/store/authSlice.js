import { createSlice } from "@reduxjs/toolkit";

const STORAGE_KEY = "inventory-auth";

function readStoredAuth() {
  if (typeof window === "undefined") {
    return { accessToken: null, user: null };
  }

  try {
    const storedValue = window.localStorage.getItem(STORAGE_KEY);
    return storedValue
      ? JSON.parse(storedValue)
      : { accessToken: null, user: null };
  } catch {
    return { accessToken: null, user: null };
  }
}

function persistAuth(state) {
  if (typeof window === "undefined") {
    return;
  }

  if (!state.accessToken) {
    window.localStorage.removeItem(STORAGE_KEY);
    return;
  }

  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ accessToken: state.accessToken, user: state.user })
  );
}

const initialState = readStoredAuth();

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials(state, action) {
      state.accessToken = action.payload.access_token;
      state.user = action.payload.user;
      persistAuth(state);
    },
    setCurrentUser(state, action) {
      state.user = action.payload;
      persistAuth(state);
    },
    logout(state) {
      state.accessToken = null;
      state.user = null;
      persistAuth(state);
    },
  },
});

export const { logout, setCredentials, setCurrentUser } = authSlice.actions;

export default authSlice.reducer;
