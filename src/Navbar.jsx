
import React from "react";
import { Home, ReceiptText, LogIn, UserPlus } from "lucide-react";
import "./Navbar.css";

export default function Navbar({ activePage = "home", onNavigate }) {
  const links = [
    { id: "home", label: "Home", icon: Home },
    { id: "billing", label: "Billing", icon: ReceiptText },
    { id: "login", label: "Login", icon: LogIn },
    { id: "signup", label: "Sign Up", icon: UserPlus },
  ];

  return (
    <header className="navbar">
      <div className="nav-container">

        <div className="nav-brand" onClick={() => onNavigate("home")}>
          <div className="nav-logo">C</div>
          <div>
            <h2>CrumbPilot</h2>
            <span>Sales & Billing Desk</span>
          </div>
        </div>

        <nav className="nav-links">
          {links.map(link => {
            const Icon = link.icon;

            return (
              <button
                key={link.id}
                className={`nav-link ${
                  activePage === link.id ? "selected" : ""
                }`}
                onClick={() => onNavigate(link.id)}
              >
                <Icon size={17} />
                {link.label}
              </button>
            );
          })}

          <button
            className="signup-btn"
            onClick={() => onNavigate("signup")}
          >
            <UserPlus size={17} />
            Sign Up
          </button>
        </nav>

      </div>
    </header>
  );
}
