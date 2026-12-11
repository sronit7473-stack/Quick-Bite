import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import PublicLayout from "./layout/PublicLayout.jsx";
import CustomerLayout from "./layout/CustomerLayout.jsx";
import DashboardLayout from "./layout/DashboardLayout.jsx";
import ProtectedRoutes from "./route/ProtectedRoutes.jsx";
import PageLoader from "./component/PageLoader.jsx";
import ServerStatus from "./component/ServerStatus.jsx";

// Each page is its own chunk, so first load stays small
const Home = lazy(() => import("./page/Home.jsx"));
const Login = lazy(() => import("./page/Login.jsx"));
const Register = lazy(() => import("./page/Register.jsx"));
const Restaurants = lazy(() => import("./page/Restaurants.jsx"));
const RestaurantDetail = lazy(() => import("./page/RestaurantDetail.jsx"));
const Checkout = lazy(() => import("./page/Checkout.jsx"));
const OrderSuccess = lazy(() => import("./page/OrderSuccess.jsx"));
const OrderHistory = lazy(() => import("./page/OrderHistory.jsx"));
const TrackOrder = lazy(() => import("./page/TrackOrder.jsx"));
const Profile = lazy(() => import("./page/Profile.jsx"));
const RestaurantDashboard = lazy(() => import("./page/RestaurantDashboard.jsx"));
const RestaurantOrders = lazy(() => import("./page/RestaurantOrders.jsx"));
const MenuManagement = lazy(() => import("./page/MenuManagement.jsx"));
const RestaurantProfile = lazy(() => import("./page/RestaurantProfile.jsx"));
const RiderDashboard = lazy(() => import("./page/RiderDashboard.jsx"));
const AdminDashboard = lazy(() => import("./page/AdminDashboard.jsx"));
const NotFound = lazy(() => import("./page/NotFound.jsx"));

// wraps a page so only the given roles can open it
const guard = (roles, element) => <ProtectedRoutes allowedRoles={roles}>{element}</ProtectedRoutes>;

function App() {
  return (
    <>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* 1. Landing page (marketing) */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
          </Route>

          {/* sign in / sign up use their own full-screen design */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* 2. Customer ordering app */}
          <Route element={<CustomerLayout />}>
            <Route path="/restaurants" element={<Restaurants />} />
            <Route path="/restaurants/:id" element={<RestaurantDetail />} />
            <Route path="/checkout" element={guard(["customer"], <Checkout />)} />
            <Route path="/order-success/:id" element={guard(["customer"], <OrderSuccess />)} />
            <Route path="/orders" element={guard(["customer"], <OrderHistory />)} />
            <Route path="/orders/:id/track" element={guard(["customer"], <TrackOrder />)} />
            <Route path="/profile" element={guard(["customer"], <Profile />)} />
          </Route>

          {/* 3. Back-office console: restaurant owners, riders, admins */}
          <Route element={guard(["restaurant", "rider", "admin"], <DashboardLayout />)}>
            <Route path="/restaurant/dashboard" element={guard(["restaurant"], <RestaurantDashboard />)} />
            <Route path="/restaurant/orders" element={guard(["restaurant"], <RestaurantOrders />)} />
            <Route path="/restaurant/menu" element={guard(["restaurant"], <MenuManagement />)} />
            <Route path="/restaurant/profile" element={guard(["restaurant"], <RestaurantProfile />)} />
            <Route path="/rider/dashboard" element={guard(["rider"], <RiderDashboard />)} />
            <Route path="/admin/dashboard" element={guard(["admin"], <AdminDashboard />)} />
            <Route path="/account" element={<Profile />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <ServerStatus />
    </>
  );
}

export default App;
