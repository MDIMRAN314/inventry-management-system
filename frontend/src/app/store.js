import { configureStore } from "@reduxjs/toolkit";

import { inventoryApi } from "@/api/inventoryApi";
import authReducer from "@/store/authSlice";
import uiReducer from "@/store/uiSlice";

export const store = configureStore({
  reducer: {
    [inventoryApi.reducerPath]: inventoryApi.reducer,
    auth: authReducer,
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(inventoryApi.middleware),
});
