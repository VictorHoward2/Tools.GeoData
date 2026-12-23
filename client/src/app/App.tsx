import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import AuthContextProvider from "../contexts/AuthContext";
import Header from "./Header";
import { ERoutePath } from "../config/route";
import PageNotFound from "./common/PageNotFound";
import RequireAuth from "./common/RequireAuth";
import SocketContextProvider from "../contexts/SocketContext";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";
import { EUserRole } from "../data";
import RequireNotAuth from "./common/RequireNotAuth";
import LazyMainLoader from "./common/LazyMainLoader";

import { lazy } from "react";
import AppLoading from "./AppLoading";
import NavigationPage from "./navigate/NavigationPage";
import { createTheme, CssBaseline, ThemeProvider } from "@mui/material";
const Login = lazy(() => import("./Login/Login"));
const SignUp = lazy(() => import("./Login/SignUp"));
const Home = lazy(() => import("./Home/Home"));
const SeriDataViewer = lazy(() => import("./series/SeriDataViewer"));
const SeriDataHeatmapViewer = lazy(
  () => import("./series/SeriDataHeatMapViewer")
);
const AccountViewer = lazy(() => import("./account/AccountViewer"));
const AccountViewerNavigate = lazy(
  () => import("./account/AccountViewerNavigate")
);
const ManageBackup = lazy(() => import("./manage/manage-backup/ManageBackup"));
const ManageData = lazy(() => import("./manage/manage-data/ManageData"));
const ManageLogs = lazy(() => import("./manage/manage-logs/ManageLogs"));
const Guide = lazy(() => import("./guide/Guide"));
const ManageAccountRequest = lazy(
  () => import("./manage/manage-acc/ManageAccountRequest")
);
const ManageSeri = lazy(() => import("./manage/manage-seri/ManageSeri"));
const ManageUser = lazy(() => import("./manage/manage-user/ManageUser"));

const theme = createTheme({
  palette: {
    mode: "light",
  },
});

function App() {
  return (
    <div id="app">
      <CssBaseline />
      <ThemeProvider theme={theme}>
        <AuthContextProvider>
          <SocketContextProvider>
            <Router>
              <Header />
              <AppLoading />
              <Routes>
                <Route
                  path={ERoutePath.LOGIN}
                  element={
                    <RequireNotAuth>
                      <LazyMainLoader>
                        <Login />
                      </LazyMainLoader>
                    </RequireNotAuth>
                  }
                />
                <Route
                  path={ERoutePath.SIGNUP}
                  element={
                    <RequireNotAuth>
                      <LazyMainLoader>
                        <SignUp />
                      </LazyMainLoader>
                    </RequireNotAuth>
                  }
                />
                <Route
                  path={ERoutePath.HOME}
                  element={
                    <RequireAuth>
                      <LazyMainLoader>
                        <Home />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.SERI_VIEWER}
                  element={
                    <RequireAuth>
                      <LazyMainLoader>
                        <SeriDataViewer />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.SERI_HEATMAP_VIEWER}
                  element={
                    <RequireAuth>
                      <LazyMainLoader>
                        <SeriDataHeatmapViewer />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.MANAGE_USER}
                  element={
                    <RequireAuth role={EUserRole.ADMIN}>
                      <LazyMainLoader>
                        <ManageUser />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.MANAGE_SERI}
                  element={
                    <RequireAuth role={EUserRole.ADMIN}>
                      <LazyMainLoader>
                        <ManageSeri />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.MANAGE_ACCOUNT_REQUEST}
                  element={
                    <RequireAuth role={EUserRole.ADMIN}>
                      <LazyMainLoader>
                        <ManageAccountRequest />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.MANAGE_BACKUP}
                  element={
                    <RequireAuth role={EUserRole.ADMIN}>
                      <LazyMainLoader>
                        <ManageBackup />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.MANAGE_DATA}
                  element={
                    <RequireAuth role={EUserRole.ADMIN}>
                      <LazyMainLoader>
                        <ManageData />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.MANAGE_LOGS}
                  element={
                    <RequireAuth role={EUserRole.ADMIN}>
                      <LazyMainLoader>
                        <ManageLogs />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.GUIDE}
                  element={
                    <RequireAuth>
                      <LazyMainLoader>
                        <Guide />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.USER_VIEWER}
                  element={
                    <RequireAuth>
                      <LazyMainLoader>
                        <AccountViewer />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.USER_VIEWER_NAVIGATE}
                  element={
                    <RequireAuth>
                      <LazyMainLoader>
                        <AccountViewerNavigate />
                      </LazyMainLoader>
                    </RequireAuth>
                  }
                />
                <Route
                  path={ERoutePath.NAVIGATE_PAGE}
                  element={
                    <RequireAuth>
                      <NavigationPage />
                    </RequireAuth>
                  }
                />

                {/* Redirect all other routes to login */}
                <Route path="*" element={<PageNotFound />} />
              </Routes>
            </Router>
          </SocketContextProvider>
        </AuthContextProvider>
        <ToastContainer />
      </ThemeProvider>
    </div>
  );
}

export default App;
