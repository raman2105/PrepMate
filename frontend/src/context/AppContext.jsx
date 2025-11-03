// src/context/AppContext.jsx
import React, { createContext, useEffect, useState } from "react";
import axios from "axios";

export const AppContent = createContext();

export const AppContextProvider = (props) => {
  // Local-first: use env if present, otherwise default to localhost
  const backendUrl = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:5000";

  // One axios instance for the whole app
  const api = axios.create({
    baseURL: backendUrl,
    withCredentials: true, // keep cookies during local dev
  });

  const [isLoggedin, setisLoggedin] = useState(false);
  const [userData, setUserData] = useState(null);
  const [loadingUser, setLoadingUser] = useState(false);
  const [initializing, setInitializing] = useState(true); // initial hydrate state

  const getUserData = async () => {
    try {
      setLoadingUser(true);
      const { data } = await api.get("/api/user/data");
      if (data?.success) {
        setUserData(data.userData || data.user || null);
        setisLoggedin(true);
      } else {
        setUserData(null);
        setisLoggedin(false);
      }
      return data;
    } catch (error) {
      console.error("getUserData error:", error);
      setUserData(null);
      setisLoggedin(false);
      return { success: false, error };
    } finally {
      setLoadingUser(false);
    }
  };

  // Hydrate once on mount (no hosting heuristics, just a simple try)
  useEffect(() => {
    const hydrate = async () => {
      setInitializing(true);
      try {
        await getUserData();
      } catch (e) {
        console.error("hydrate failed:", e);
      } finally {
        setInitializing(false);
      }
    };
    hydrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = {
    backendUrl,
    api,
    isLoggedin,
    setisLoggedin,
    userData,
    setUserData,
    getUserData,
    loadingUser,
    initializing,
  };

  return <AppContent.Provider value={value}>{props.children}</AppContent.Provider>;
};
