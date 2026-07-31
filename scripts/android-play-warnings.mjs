#!/usr/bin/env node
/**
 * Fixes the Play Console pre-launch warnings for the generated Android project
 * (works for both a Capacitor `android/` folder and a PWABuilder/Bubblewrap TWA project).
 *
 * Run it from the root of the Android project (or of this repo when `android/` exists):
 *   node scripts/android-play-warnings.mjs [pathToAndroidProject]
 *
 * It applies:
 *  1. Edge-to-edge: enables `windowOptOutEdgeToEdgeEnforcement=false` behaviour by making the
 *     theme transparent-bar friendly (no deprecated setStatusBarColor / setNavigationBarColor).
 *  2. Removes `android:screenOrientation` locks and adds `android:resizeableActivity="true"`
 *     so the app supports large screens / foldables / free-form windows.
 *  3. Enables R8 full mode: `minifyEnabled`, `shrinkResources`, `android.enableR8.fullMode=true`.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.cwd(), process.argv[2] ?? "android");
if (!existsSync(root)) {
  console.error(`Android project not found at ${root}. Run \`npx cap add android\` (or unzip your PWABuilder project) first.`);
  process.exit(1);
}

const patch = (relPath, fn) => {
  const file = resolve(root, relPath);
  if (!existsSync(file)) {
    console.warn(`- skipped (missing): ${relPath}`);
    return;
  }
  const before = readFileSync(file, "utf8");
  const after = fn(before);
  if (after !== before) {
    writeFileSync(file, after);
    console.log(`✔ patched ${relPath}`);
  } else {
    console.log(`= already ok ${relPath}`);
  }
};

/* 1 + 2 — AndroidManifest: no orientation lock, resizeable, edge-to-edge friendly */
patch("app/src/main/AndroidManifest.xml", (xml) => {
  let out = xml.replace(/\s*android:screenOrientation="[^"]*"/g, "");
  out = out.replace(/<activity([^>]*?)>/g, (m, attrs) => {
    if (attrs.includes("android:resizeableActivity")) return m;
    return `<activity${attrs} android:resizeableActivity="true">`;
  });
  if (!out.includes("android.max_aspect")) {
    out = out.replace(
      /<\/application>/,
      `    <meta-data android:name="android.max_aspect" android:value="2.4" />\n    </application>`,
    );
  }
  return out;
});

/* 1 — Theme: transparent system bars instead of deprecated Window color setters */
patch("app/src/main/res/values/styles.xml", (xml) => {
  if (xml.includes("android:windowOptOutEdgeToEdgeEnforcement")) return xml;
  return xml.replace(
    /(<style[^>]*name="AppTheme[^"]*"[^>]*>)/g,
    `$1\n        <item name="android:statusBarColor">@android:color/transparent</item>\n        <item name="android:navigationBarColor">@android:color/transparent</item>\n        <item name="android:windowDrawsSystemBarBackgrounds">true</item>\n        <item name="android:enforceStatusBarContrast">false</item>\n        <item name="android:enforceNavigationBarContrast">false</item>`,
  );
});

/* 3 — R8 optimization + resource shrinking */
patch("app/build.gradle", (gradle) => {
  let out = gradle;
  if (/buildTypes\s*\{[\s\S]*?release\s*\{/.test(out)) {
    out = out.replace(/(release\s*\{)([\s\S]*?)(\n\s*\})/, (m, open, body, close) => {
      let b = body;
      b = /minifyEnabled/.test(b)
        ? b.replace(/minifyEnabled\s+\w+/, "minifyEnabled true")
        : `\n            minifyEnabled true${b}`;
      b = /shrinkResources/.test(b)
        ? b.replace(/shrinkResources\s+\w+/, "shrinkResources true")
        : `\n            shrinkResources true${b}`;
      if (!/proguardFiles/.test(b)) {
        b = `${b}\n            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'`;
      }
      return `${open}${b}${close}`;
    });
  }
  return out;
});

patch("gradle.properties", (props) => {
  let out = props;
  if (!out.includes("android.enableR8.fullMode")) out += "\nandroid.enableR8.fullMode=true\n";
  if (!out.includes("android.nonTransitiveRClass")) out += "android.nonTransitiveRClass=true\n";
  return out;
});

console.log("\nDone. Rebuild the release bundle and upload a new version.");
