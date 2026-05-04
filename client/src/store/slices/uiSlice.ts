import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

const THEME_KEY = "sm_theme";

export type ThemeMode = "dark" | "light";

function readTheme(): ThemeMode {
  const v = localStorage.getItem(THEME_KEY);
  if (v === "light" || v === "dark") return v;
  return "dark";
}

export interface UiState {
  theme: ThemeMode;
}

const uiSlice = createSlice({
  name: "ui",
  initialState: { theme: readTheme() } satisfies UiState,
  reducers: {
    initializeTheme(state) {
      state.theme = readTheme();
      document.documentElement.classList.toggle("dark", state.theme === "dark");
    },
    toggleTheme(state) {
      state.theme = state.theme === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_KEY, state.theme);
      document.documentElement.classList.toggle("dark", state.theme === "dark");
    },
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
      localStorage.setItem(THEME_KEY, state.theme);
      document.documentElement.classList.toggle("dark", state.theme === "dark");
    },
  },
});

export const { initializeTheme, toggleTheme, setTheme } = uiSlice.actions;
export default uiSlice.reducer;
