import { Outlet } from "react-router-dom";
import { Nav } from "./components/Nav/Nav";
import styles from "./layout.module.scss";

export const AppLayout = () => {
  return (
    <>
      <Nav />
      <main className={styles.pageShell}>
        <Outlet />
      </main>
    </>
  );
};
