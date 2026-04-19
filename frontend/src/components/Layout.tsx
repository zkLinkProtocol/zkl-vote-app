import { Link, Outlet } from "react-router-dom";
import { WalletButton } from "./WalletButton";

export function Layout() {
  return (
    <>
      <header className="header">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width={26} height={26} />
          <span>
            ZKL Governance
            <span className="brand-sub">on zkLink Nova</span>
          </span>
        </Link>
        <div className="header-right">
          <Link to="/new" className="btn btn-sm">New proposal</Link>
          <WalletButton />
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
