import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { UserPublic } from "../../types";
import { clearStoredAuth, getStoredToken, getStoredUserJson, setStoredAuth } from "../../utils/storage";

export interface AuthState {
  token: string | null;
  user: UserPublic | null;
  hydrated: boolean;
}

function parseStoredUser(): UserPublic | null {
  const raw = getStoredUserJson();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserPublic;
  } catch {
    return null;
  }
}

const initialState: AuthState = {
  token: null,
  user: null,
  hydrated: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    hydrate(state) {
      state.token = getStoredToken();
      state.user = parseStoredUser();
      state.hydrated = true;
    },
    setCredentials(state, action: PayloadAction<{ token: string; user: UserPublic }>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      setStoredAuth(action.payload.token, JSON.stringify(action.payload.user));
    },
    setUser(state, action: PayloadAction<UserPublic>) {
      state.user = action.payload;
      const token = state.token ?? getStoredToken();
      if (token) {
        setStoredAuth(token, JSON.stringify(action.payload));
      }
    },
    logout(state) {
      state.token = null;
      state.user = null;
      clearStoredAuth();
    },
  },
});

export const { hydrate, setCredentials, setUser, logout } = authSlice.actions;
export default authSlice.reducer;
