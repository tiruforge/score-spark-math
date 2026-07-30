#!/usr/bin/env node
/**
 * Forces the generated Capacitor Android project to compile/target Android 16 (API 36).
 * Run after `npx cap add android` and after every `npx cap sync android`:
 *   node scripts/android-target-sdk-36.mjs
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const SDK = 36;
const root = process.cwd();
const variablesPath = resolve(root, "android/variables.gradle");
const gradlePropsPath = resolve(root, "android/gradle.properties");

if (!existsSync(variablesPath)) {
  console.error(
    "android/variables.gradle not found. Run `npx cap add android` first, then re-run this script.",
  );
  process.exit(1);
}

let variables = readFileSync(variablesPath, "utf8");

const setVar = (name, value) => {
  const re = new RegExp(`${name}\\s*=\\s*[^\\n]+`);
  if (re.test(variables)) {
    variables = variables.replace(re, `${name} = ${value}`);
  } else {
    variables = variables.replace(/\}\s*$/, `    ${name} = ${value}\n}\n`);
  }
};

setVar("minSdkVersion", 23);
setVar("compileSdkVersion", SDK);
setVar("targetSdkVersion", SDK);
// AndroidX versions known-good with API 36 / AGP 8.7+
setVar("androidxActivityVersion", "'1.9.2'");
setVar("androidxAppCompatVersion", "'1.7.0'");
setVar("androidxCoreVersion", "'1.15.0'");
setVar("androidxFragmentVersion", "'1.8.4'");
setVar("coreSplashScreenVersion", "'1.0.1'");
setVar("androidxWebkitVersion", "'1.12.1'");

writeFileSync(variablesPath, variables);
console.log(`✔ android/variables.gradle → compileSdk/targetSdk = ${SDK}`);

if (existsSync(gradlePropsPath)) {
  let props = readFileSync(gradlePropsPath, "utf8");
  if (!props.includes("android.suppressUnsupportedCompileSdk")) {
    props += `\n# Allow building against API ${SDK} with older AGP versions\nandroid.suppressUnsupportedCompileSdk=${SDK}\n`;
    writeFileSync(gradlePropsPath, props);
    console.log("✔ android/gradle.properties → suppressUnsupportedCompileSdk");
  }
}
