import { createBrowserRouter } from "react-router";
import { LoginPage } from "./pages/login-page";
import { DashboardPage } from "./pages/dashboard-page";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: LoginPage,
  },
  {
    path: "/dashboard",
    Component: DashboardPage,
  },
]);
