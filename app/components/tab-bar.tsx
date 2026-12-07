import { NavLink } from "react-router";

const links = [
  { to: "/home", label: "Home", icon: "tab-home" },
  { to: "/leaderboard", label: "Leaderboard", icon: "tab-trophy" },
  { to: "/quests", label: "Quests", icon: "tab-target" },
];

const comingSoon = [
  { label: "Profile", icon: "tab-user" },
];

export function TabBar() {
  return (
    <nav className="tab-bar" aria-label="Main">
      {links.map((link) => (
        <NavLink key={link.to} to={link.to} end>
          {({ isActive }) => (
            <>
              <span className="tab-pill">
                <img
                  src={`/home/${link.icon}${isActive ? "-active" : ""}.svg`}
                  alt=""
                  width="22"
                  height="22"
                />
              </span>
              {link.label}
            </>
          )}
        </NavLink>
      ))}
      {comingSoon.map((tab) => (
        <button key={tab.label} type="button">
          <span className="tab-pill">
            <img src={`/home/${tab.icon}.svg`} alt="" width="22" height="22" />
          </span>
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
