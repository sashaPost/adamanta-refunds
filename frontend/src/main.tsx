import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
 
import { App } from "./app";
import "./styles.css";

const qc = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (count, err) => {
       const status = typeof err === "object" && err && "status" in (err as any) ? Number((err as any).status) : null;
        if (status && [401, 403, 404].includes(status)) return false;
        return count < 2;
      },
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
