import { configureStore } from "@reduxjs/toolkit";
import cartReducer from "./cartSlice";

// A new store is created per request/client via this factory (recommended for
// the Next.js App Router so server renders don't share state across requests).
export const makeStore = () =>
  configureStore({
    reducer: {
      cart: cartReducer,
    },
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
