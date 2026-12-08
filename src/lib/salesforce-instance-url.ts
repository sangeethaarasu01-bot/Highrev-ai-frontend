export type NormalizeSalesforceInstanceUrlResult =
  | { ok: true; url: string; convertedFromLightning: boolean }
  | { ok: false; message: string };

export function normalizeSalesforceInstanceUrl(
  raw: string,
): NormalizeSalesforceInstanceUrlResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, message: "Enter your Salesforce organization URL." };
  }

  let withScheme = trimmed;
  if (!/^https?:\/\//i.test(withScheme)) {
    withScheme = `https://${withScheme}`;
  }

  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { ok: false, message: "Enter a valid URL." };
  }

  if (url.protocol !== "https:") {
    return { ok: false, message: "URL must start with https://." };
  }

  let host = url.hostname.toLowerCase();
  let convertedFromLightning = false;

  if (host.endsWith(".lightning.force.com")) {
    host = host.replace(/\.lightning\.force\.com$/i, ".my.salesforce.com");
    convertedFromLightning = true;
  } else if (
    host.endsWith(".my.salesforce.com") ||
    host.endsWith(".sandbox.my.salesforce.com") ||
    host === "login.salesforce.com" ||
    host === "test.salesforce.com" ||
    host.endsWith(".salesforce.com")
  ) {
    // ok
  } else if (host.endsWith(".force.com")) {
    return {
      ok: false,
      message:
        "Use your My Domain URL (…my.salesforce.com) from Setup → My Domain, not the browser Lightning address.",
    };
  } else {
    return { ok: false, message: "Enter a valid Salesforce My Domain URL." };
  }

  return {
    ok: true,
    url: `https://${host}`,
    convertedFromLightning,
  };
}

export function isDeveloperEditionInstanceUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host.includes("dev-ed") || host.includes("develop.my.salesforce.com");
  } catch {
    return false;
  }
}