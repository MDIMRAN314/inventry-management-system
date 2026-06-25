import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  accessToken: null,
  user: null,
  isSessionChecked: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials(state, action) {
      state.accessToken = action.payload.access_token;
      state.user = action.payload.user;
      state.isSessionChecked = true;
    },
    setCurrentUser(state, action) {
      state.user = action.payload;
    },
    markSessionChecked(state) {
      state.isSessionChecked = true;
    },
    logout(state) {
      state.accessToken = null;
      state.user = null;
      state.isSessionChecked = true;
    },
  },
});

export const { logout, markSessionChecked, setCredentials, setCurrentUser } =
  authSlice.actions;

export default authSlice.reducer;
