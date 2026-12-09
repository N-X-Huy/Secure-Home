import { useEffect } from "react";
import { Routes, Route, useLocation, useMatch } from "react-router-dom";

import Header from "./components/Header";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import CustomerDashboard from "./pages/CustomerDashboard";
import StaffDashboard from "./pages/StaffDashboard";
import StaffCatalog from "./pages/StaffCatalog";
import StaffAdmin from "./pages/StaffAdmin";
import StaffSettings from "./pages/StaffSettings";
import Unauthorized from "./pages/Unauthorized";
import Products from "./pages/Products";
import About from "./pages/About";
import Contact from "./pages/Contact";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";

// Về đầu trang mỗi khi chuyển trang (trừ khi chỉ đổi bộ lọc/trang trong cùng danh sách).
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function App() {
  const staffPage = useMatch("/staff/*");
  return (
    <>
      <ScrollToTop />
      {!staffPage && <Header />}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />

        {/* Public Product Routes */}
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetail />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<Profile />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
          <Route path="/account" element={<CustomerDashboard />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-success" element={<OrderSuccess />} />
          <Route
            path="/order-success/:id"
            element={<OrderSuccess confirmation />}
          />
          <Route path="/account/orders/:id" element={<OrderSuccess />} />
        </Route>

        <Route
          element={<ProtectedRoute allowedRoles={["employee", "admin"]} />}
        >
          <Route path="/staff" element={<StaffDashboard />} />
          <Route path="/staff/orders" element={<StaffDashboard />} />
          <Route path="/staff/orders/:id" element={<StaffDashboard />} />
          <Route path="/staff/products" element={<StaffCatalog />} />
          <Route path="/staff/products/:id" element={<StaffCatalog />} />
          <Route path="/staff/catalog" element={<StaffCatalog />} />
          <Route path="/staff/inventory" element={<StaffCatalog />} />
          <Route path="/staff/inventory/:id" element={<StaffCatalog />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/staff/reports" element={<StaffAdmin />} />
          <Route path="/staff/employees" element={<StaffAdmin />} />
          <Route path="/staff/settings" element={<StaffSettings />} />
        </Route>

        <Route
          path="*"
          element={
            <main className="workspace-page">
              <div className="container empty-state">
                <h1>404 – Không tìm thấy trang</h1>
                <p>Đường dẫn bạn truy cập không tồn tại.</p>
              </div>
            </main>
          }
        />
      </Routes>

      {!staffPage && <Footer />}
    </>
  );
}

export default App;
