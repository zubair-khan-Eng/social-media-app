import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { Toaster } from "react-hot-toast";
import "./index.css";
import App from "./App.tsx";
import { store } from "./store/store";
import { hydrate } from "./store/slices/authSlice";
import { initializeTheme } from "./store/slices/uiSlice";
import { useAppDispatch, useAppSelector } from "./store/hooks";
import { setUser } from "./store/slices/authSlice";
import * as authApi from "./api/auth";

store.dispatch(hydrate());
store.dispatch(initializeTheme());

function AuthRefresher(): null {
  const dispatch = useAppDispatch();
  const token = useAppSelector((s) => s.auth.token);
  useEffect(() => {
    if (!token) return;
    void authApi
      .fetchMe()
      .then((r) => dispatch(setUser(r.user)))
      .catch(() => undefined);
  }, [dispatch, token]);
  return null;
}

function Root(): React.ReactElement {
  return (
    <Provider store={store}>
      <AuthRefresher />
      <Toaster
        position="top-center"
        toastOptions={{
          className: "!text-sm !shadow-xl !backdrop-blur-md",
          style: {
            border: "1px solid var(--ui-border)",
            color: "var(--text-primary)",
            background: "var(--glass-card-bg)",
          },
        }}
      />
      <App />
    </Provider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
