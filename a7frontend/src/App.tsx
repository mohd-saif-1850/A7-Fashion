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
import Promotions from "./pages/admin/Promotions";
import Checkout from "./pages/Checkout";
import MyOrders from "./pages/MyOrders";
import AdminOrders from "./pages/admin/AllOrders";
import SearchResults from "./pages/SearchResults";
import ReferAndEarn from "./pages/ReferAndEarn";
import NewArrivals from "./pages/NewArrivals";
import ContactUs from "./pages/ContactUs";
import AboutUs from "./pages/AboutUs";
import ReturnPolicy from "./pages/ReturnPolicy";
import TermsAndConditions from "./pages/TandC";
import Wishlist from "./pages/Wishlist";
import AdminUserRoles from "./pages/admin/AdminUserRoles";
import Analytics from "./pages/admin/Analytics";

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
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/orders" element={<MyOrders />} />
                    <Route path="/search" element={<SearchResults />} />
                    <Route path="/refer-and-earn" element={<ReferAndEarn />} />
                    <Route path="/new-arrivals" element={<NewArrivals />} />
                    <Route path="/wishlist" element={<Wishlist />} />
                    <Route path="/contact" element={<ContactUs />} />
                    <Route path="/about" element={<AboutUs />} />
                    <Route path="/return-policy" element={<ReturnPolicy />} />
                    <Route path="/terms-and-conditions" element={<TermsAndConditions />} />

                    <Route path="/admin" element={<Admin />} />
                    <Route path="/admin/categories" element={<Categories />} />
                    <Route path="/admin/products" element={<Products />} />
                    <Route path="/admin/promotions" element={<Promotions />} />
                    <Route path="/admin/orders" element={<AdminOrders />} />
                    <Route path="/admin/users" element={<AdminUserRoles />} />
                    <Route path="/admin/analytics" element={<Analytics />} />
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