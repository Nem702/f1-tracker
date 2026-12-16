import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter/wght.css";
import "../../index.css";
import "./car-page.css";
import { CarPage } from "./CarPage";

// The /car page (car.html): its own entry, so the home page never carries
// the car drawing. It shares the navbar, theme and styles with the home page.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CarPage />
  </StrictMode>,
);
