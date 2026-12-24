"use client";
import { useState, createContext, useContext } from "react";
import {
  QueryClientProvider,
  QueryClient,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import TextField from "@mui/material/TextField";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#cefa16", contrastText: "#090909" },
    background: { default: "#090909", paper: "#181b17" },
    text: { primary: "#f5f3eb", secondary: "#aeaea7" },
  },
  shape: { borderRadius: 12 },
  typography: { fontFamily: '"DM Sans Variable", sans-serif' },
  components: {
    MuiTextField: {
      defaultProps: { fullWidth: true, margin: "normal", variant: "outlined" },
    },
    MuiButton: {
      styleOverrides: {
        root: { textTransform: "none", fontWeight: 650, minHeight: 44 },
      },
    },
  },
});
export const Context = createContext<any>({});
export const useStudio = () => useContext(Context);
export function Provider({ children }: any) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 15000 },
        },
      }),
  );
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <MotionConfig reducedMotion="user">
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        </MotionConfig>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
let refresh: Promise<Response> | undefined;
export async function api(
  path: string,
  data?: any,
  method = data ? "POST" : "GET",
  retry = true,
): Promise<any> {
  const form = data instanceof FormData;
  const r = await fetch("/api/" + path, {
    method,
    headers: form ? {} : { "Content-Type": "application/json" },
    body: form ? data : JSON.stringify(data),
  });
  if (r.status === 401 && retry && !["login", "register"].includes(path)) {
    refresh ??= fetch("/api/refresh", { method: "POST" }).finally(
      () => (refresh = undefined),
    );
    if ((await refresh).ok) return api(path, data, method, false);
    if (path === "me" || path === "session") return null;
  }
  const result = await r.json().catch(() => null);
  if (!r.ok) throw Error(result?.error || "Service unavailable");
  return result;
}
export function useSave() {
  const client = useQueryClient(),
    { notice } = useStudio();
  return useMutation({
    mutationFn: ({ url = "records", data = {}, method }: any) =>
      api(url, data, method),
    onSuccess: (_, x) => {
      client.invalidateQueries();
      if (x.to) location.assign(x.to);
      else notice("Saved");
    },
    onError: (e) => notice(e.message),
  });
}
export function Select({ label, items, value, onChange }: any) {
  return (
    <label>
      {label}
      <select value={value || ""} onChange={(e) => onChange(e.target.value)}>
        {items.map((x: any) => (
          <option key={x._id || x} value={x._id || x}>
            {x.title || x}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Field({ label, name, type = "text", value, ...props }: any) {
  return (
    <TextField
      label={label}
      name={name}
      type={type}
      defaultValue={value}
      required={props.required ?? true}
      slotProps={{
        htmlInput: { "aria-label": label, ...props },
        inputLabel: type === "date" ? { shrink: true } : undefined,
      }}
    />
  );
}
export function Clock({ seconds }: any) {
  return (
    <strong className="clock">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </strong>
  );
}
export const types = [
  "Academic Viva",
  "Job Interview",
  "Technical Interview",
  "HR Interview",
  "Project Defense",
  "Portfolio Review",
];
export const levels = [
  "Intern",
  "Entry level",
  "Junior",
  "Mid-level",
  "Senior",
  "Team Lead",
  "Principal",
  "Manager",
];
export const localDate = () => new Date().toISOString().slice(0, 10);
