import React from "react";
import Navbar from "./navbar"; // ✅ lowercase match
import Login from "./login";   // ✅ lowercase match

const LoginPage = () => {
  return (
    <div className="flex flex-col h-screen">
      <Navbar />
      <div className="flex flex-1 justify-center items-center bg-base-100 overflow-auto">
        <Login />
      </div>
    </div>
  );
};

export default LoginPage;
