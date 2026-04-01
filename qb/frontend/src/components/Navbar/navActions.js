export function navActions(user) {
  if (!user) return [];

  return [
    {
      key: "dashboard",
      tooltip: "Dashboard",
      path: "/dashboard",
      iconClass: "fa-solid fa-xl fa-bars",
    },
    {
      key: "global-leaderboard",
      tooltip: "Global Leaderboard",
      path: "/leaderboard/global",
      iconClass: "fa-solid fa-xl fa-trophy",
    },
    {
      key: "social-center",
      tooltip: "Social Center",
      path: "/search/users",
      iconClass: "fa-solid fa-xl fa-user-group",
    },
    {
      key: "search",
      tooltip: "Search",
      path: "/search",
      iconClass: "fa-solid fa-xl fa-magnifying-glass",
    },
    {
      key: "profile",
      tooltip: "Profile",
      path: `/profile`,
      iconClass: "fa-solid fa-xl fa-user",
    },
  ];
}
