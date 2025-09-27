import React from "react";
import { RouterProvider } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster } from "react-hot-toast";
import router from "./router";
import AuthProvider from "./context/AuthContext";

const App = () => {
    return (
        <AuthProvider>
        <ThemeProvider attribute="class">
            <Toaster position="top-right" reverseOrder={false} />
            <RouterProvider router={router} />
        </ThemeProvider>
        </AuthProvider>
    );
};

export default App;
