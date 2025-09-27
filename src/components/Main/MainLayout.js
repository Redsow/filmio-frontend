import React from "react";
import Sidebar from "../Sidebar";
import { Outlet } from "react-router-dom";
import LightRope from "../LightRope";
import MessagePhone from "../primary/MessagePhone";

const MainLayout = () => {
    return (
        <div className="flex h-screen">
            {/*<LightRope />*/}
            <Sidebar />

            <div className="flex-1">
                <MessagePhone />
                <div className="hidden md:block">
                    <Outlet />
                </div>
            </div>
        </div>
    );
};

export default MainLayout;