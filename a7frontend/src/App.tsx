import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";

import Navbar from "./components/Navbar";

import Home from "./pages/Home";
import NotFound from "./components/NotFound";
import Login from "./pages/Login";
import Profile from "./pages/Profile";

const MainLayout = () => {
    return (
        <div className="min-h-screen bg-white">
            <Navbar />
            <main>
                <Outlet />
            </main>
        </div>
    );
};

const AuthLayout = () => {
    return (
        <main className="min-h-screen bg-white">
            <Outlet />
        </main>
    );
};

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<MainLayout />}>
                    <Route path="/" element={<Home />} />
                    <Route path="/account" element={<Profile />} />
                </Route>

                <Route element={<AuthLayout />}>
                    <Route path="/login" element={<Login />} />
                </Route>

                <Route path="*" element={<NotFound />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;