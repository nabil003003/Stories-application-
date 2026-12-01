import React from "react";
import ReactDOM from "react-dom/client";
const hosted = import.meta.env.MODE === "hosted";

if ((hosted || import.meta.env.MODE === "phone") && import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/phone-sw.js").catch((error: unknown) => {
      console.warn("StoryForge could not prepare offline access.", error);
    });
  });
}

const entry = hosted
  ? import("./HostedStudio")
  : Promise.all([import("./App"), import("./index.css")]).then(([app]) => app);

void entry.then(({ default: App }) => {
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode><App /></React.StrictMode>,
  );
});
