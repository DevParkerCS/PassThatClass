import { Outlet } from "react-router-dom";
import { Nav } from "./components/Nav/Nav";

export const AppLayout = () => {
  return (
    <>
      <Nav />
      <Outlet />
    </>
  );
};
