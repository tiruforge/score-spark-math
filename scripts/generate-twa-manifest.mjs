#!/usr/bin/env node
/**
 * Generates `twa-manifest.json` for Bubblewrap (the engine behind PWABuilder)
 * from the app's own web manifest, so CI never has to click through PWABuilder.
 *
 * Usage:
 *   node scripts/generate-twa-manifest.mjs <outputDir>
 *
 * Env vars (all optional except the first two in CI):
 *   SITE_URL          e.g. https://score-spark-math.lovable.app
 *   APP_ID            e.g. com.tirumalarao.mathmatch2
 *   VERSION_CODE      integer, e.g. 7
 *   VERSION_NAME      e.g. 1.0.0.6
 *   KEYSTORE_PATH     path to the .keystore used for signing
 *   KEY_ALIAS         signing key alias
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const outDir = resolve(process.cwd(), process.argv[2] ?? "twa");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

const siteUrl = (process.env.SITE_URL ?? "https://score-spark-math.lovable.app").replace(/\/$/, "");
const host = new URL(siteUrl).host;
const appId = process.env.APP_ID ?? "com.tirumalarao.mathmatch2";
const versionCode = Number(process.env.VERSION_CODE ?? 1);
const versionName = process.env.VERSION_NAME ?? `1.0.${versionCode}`;

const webManifest = JSON.parse(readFileSync(resolve(process.cwd(), "public/manifest.json"), "utf8"));
const iconUrl = (src) => `${siteUrl}${src}`;
const pickIcon = (purpose) =>
  webManifest.icons.find((i) => i.purpose === purpose && i.sizes === "512x512") ??
  webManifest.icons.find((i) => i.sizes === "512x512");

const twaManifest = {
  packageId: appId,
  host,
  name: webManifest.name,
  launcherName: webManifest.short_name,
  display: "standalone",
  // "any" keeps the app resizable for large screens / foldables (Play Console requirement)
  orientation: "any",
  themeColor: webManifest.theme_color,
  themeColorDark: webManifest.theme_color,
  navigationColor: "#00000000",
  navigationColorDark: "#00000000",
  navigationDividerColor: "#00000000",
  navigationDividerColorDark: "#00000000",
  backgroundColor: webManifest.background_color,
  enableNotifications: false,
  startUrl: webManifest.start_url ?? "/",
  iconUrl: iconUrl(pickIcon("any").src),
  maskableIconUrl: iconUrl(pickIcon("maskable").src),
  splashScreenFadeOutDuration: 300,
  signingKey: {
    path: process.env.KEYSTORE_PATH ?? "./android.keystore",
    alias: process.env.KEY_ALIAS ?? "android",
  },
  appVersionName: versionName,
  appVersionCode: versionCode,
  shortcuts: (webManifest.shortcuts ?? []).map((s) => ({
    name: s.name,
    short_name: s.short_name,
    url: s.url,
    chosenIconUrl: iconUrl(s.icons?.[0]?.src ?? pickIcon("any").src),
  })),
  generatorApp: "lovable-ci",
  webManifestUrl: `${siteUrl}/manifest.json`,
  fallbackType: "customtabs",
  features: {},
  alphaDependencies: { enabled: false },
  enableSiteSettingsShortcut: true,
  isChromeOSOnly: false,
  isMetaQuest: false,
  fullScopeUrl: `${siteUrl}/`,
  minSdkVersion: 23,
  // Android 16
  compileSdkVersion: 36,
  targetSdkVersion: 36,
  appVersion: versionName,
  additionalTrustedOrigins: [],
  retainedBundles: [],
  protocolHandlers: [],
  fileHandlers: [],
  launchHandlerClientMode: "",
  shareTarget: undefined,
  orientationLocked: false,
};

const outFile = resolve(outDir, "twa-manifest.json");
writeFileSync(outFile, JSON.stringify(twaManifest, null, 2));
console.log(`✔ wrote ${outFile} (versionCode ${versionCode}, versionName ${versionName})`);
