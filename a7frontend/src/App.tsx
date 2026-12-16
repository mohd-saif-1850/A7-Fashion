import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";

import Navbar from "./components/Navbar";

import Home from "./pages/Home";
import NotFound from "./components/NotFound";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import Category from "./pages/Category";
import Shop from "./pages/Shop";
import Product from "./pages/Product";
import Admin from "./pages/admin/Admin";
import Cart from "./pages/Cart";
import Categories from "./pages/admin/Categories";
import Products from "./pages/admin/Products";
import Wallet from "./pages/Wallet";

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
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/category/:slug" element={<Category />} />
                    <Route path="/shop" element={<Shop />} />
                    <Route path="/product/:productId" element={<Product />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/wallet" element={<Wallet />} />

                    <Route path="/admin" element={<Admin />} />
                    <Route path="/admin/categories" element={<Categories />} />
                    <Route path="/admin/products" element={<Products />} />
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