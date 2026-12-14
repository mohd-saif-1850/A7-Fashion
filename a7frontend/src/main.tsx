import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { UserProvider } from "./context/UserContext";
import "./index.css";
import App from "./App";
import { Analytics } from "@vercel/analytics/react"

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <UserProvider>
            <App />
            <Analytics />
        </UserProvider>
    </StrictMode>
);