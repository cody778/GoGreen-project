import { NavLink } from "react-router";

const tabs = [
  { to: "/home", label: "Home", icon: "tab-home" },
  { to: "/leaderboard", label: "Leaderboard", icon: "tab-trophy" },
  { to: "/quests", label: "Quests", icon: "tab-target" },
  { to: "/profile", label: "Profile", icon: "tab-user" },
];

export function TabBar() {
  return (
    <nav className="tab-bar" aria-label="Main">
      {tabs.map((tab) =>
        tab.to ? (
          <NavLink key={tab.label} to={tab.to} end>
            {({ isActive }) => (
              <>
                <span className="tab-pill">
                  <img
                    src={`/home/${tab.icon}${isActive ? "-active" : ""}.svg`}
                    alt=""
                    width="22"
                    height="22"
                  />
                </span>
                {tab.label}
              </>
            )}
          </NavLink>
        ) : (
          <button key={tab.label} type="button">
            <span className="tab-pill">
              <img src={`/home/${tab.icon}.svg`} alt="" width="22" height="22" />
            </span>
            {tab.label}
          </button>
        ),
      )}
    </nav>
  );
}
