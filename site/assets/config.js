// Firebase web config is public by design; access control is the rules in the HOA portal repo.
export const firebaseConfig = {
  apiKey: "AIzaSyC9-lfNCg11ggLEu_yzioeZYTsHH5xDrS4",
  authDomain: "island-creek-hoa.firebaseapp.com",
  projectId: "island-creek-hoa",
  storageBucket: "island-creek-hoa.firebasestorage.app",
  messagingSenderId: "401637653875",
  appId: "1:401637653875:web:f1782cd09cc889dfbbd906",
};

// The HOA portal keeps its own address. Owners log in and publish there.
export const PORTAL = "https://tiddnet.github.io/island-creek-hoa-app/";

// A local preview doesn't touch the live database unless you add ?live=1.
export const OWNER_CONTENT =
  !["localhost", "127.0.0.1"].includes(location.hostname) || new URLSearchParams(location.search).has("live");
