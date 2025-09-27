import { createBrowserRouter } from "react-router-dom";
import Login from "./components/primary/Login";
import Register from "./components/primary/Register";
import Profile from "./components/Main/Profile";
import Room from "./components/Room";
import CreateRoom from "./components/Main/CreateRoom";
import RoomList from "./components/RoomList";
import MainLayout from "./components/Main/MainLayout";
import Settings from "./components/Settings";
import UserProfile from "./components/UserProfile";
import Help from "./components/primary/Help";
import Chat from "./components/Main/Chat";
import Sidebar from "./components/Sidebar";
import VideoPlayer from "./components/VideoPlayer";
import ThemeSwitcher from "./components/ThemeSwitcher";
import Modal from "./components/Main/Modal";
import SettingsModal from "./components/SettingsModal";
import BaseLayout from "./components/primary/BaseLayout";
import ForgotPassword from "./components/primary/ForgotPassword";
import ResetPassword from "./components/primary/ResetPassword";

const router = createBrowserRouter([
    {
        path: "/",
        element: <MainLayout />,
        children: [
            { index: true, element: <RoomList /> },
            { path: "create-room", element: <CreateRoom /> },
            { path: "rooms/:id", element: <Room /> },
            { path: "settings", element: <Settings /> },
            { path: "chat", element: <Chat /> },
            { path: "sidebar", element: <Sidebar /> },
            { path: "video", element: <VideoPlayer /> },
            { path: "theme-switcher", element: <ThemeSwitcher /> },
            { path: "modal", element: <Modal /> },
            { path: "settings-modal", element: <SettingsModal /> },
            { path: "profile", element: <Profile /> },
        ],
    },

    {
        path: "/",
        element: <BaseLayout />,
        children: [
            { path: "login", element: <Login /> },
            { path: "register", element: <Register /> },
            { path: "profile/:username", element: <UserProfile /> },
            { path: "help", element: <Help /> },
            { path: "forgot-password", element: <ForgotPassword /> },
            { path: "reset-password/:token", element: <ResetPassword /> },
            { path: "reset-password", element: <ResetPassword /> },
        ],

    }

]);

export default router;
