import type { CapacitorConfig } from "@capacitor/cli";

// Two apps from the same code. GOEATS_APP says which one: scripts/build-app.mjs sets it.
// The ids can't change once published
const APPS = {
  goeats: { appId: "ec.goeats.app", appName: "GoEats" },
  socios: { appId: "ec.goeats.socios", appName: "GoEats Socios" },
};
const app = process.env.GOEATS_APP;
if (app !== "goeats" && app !== "socios") throw new Error("Falta decir qué app: usa npm run app -- goeats, o npm run app -- socios");

const config: CapacitorConfig = {
  ...APPS[app],
  webDir: `dist-app/${app}`,
  backgroundColor: "#ffffff",
  loggingBehavior: "debug",
  zoomEnabled: false,
  android: { path: `apps/${app}/android` },
  // Only with --prueba: a server of this computer has no https. The permission is in app/src/debug;
  // never set "cleartext" here, it would write it in the files of the store
  ...(process.env.GOEATS_LOCAL ? { server: { androidScheme: "http" } } : {}),
  plugins: {
    SplashScreen: { launchAutoHide: false, backgroundColor: "#ffffff", showSpinner: false },
    SystemBars: { style: "LIGHT" },
    Keyboard: { resizeOnFullScreen: true },
  },
};
export default config;
