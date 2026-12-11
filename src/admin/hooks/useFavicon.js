import { useEffect } from "react";

/**
 * Custom hook to dynamically update favicon from API
 * Uses the company logo from the authenticated user's data
 */
const useFavicon = () => {
  useEffect(() => {
    let favicon = document.querySelector("link[rel='icon']");
    
    if (!favicon) {
      favicon = document.createElement("link");
      favicon.rel = "icon";
      document.head.appendChild(favicon);
    }

    const version = Date.now();
    favicon.href = `/favicon.ico?v=${version}`;
    favicon.type = "image/x-icon";
  }, []);
};

export default useFavicon;
