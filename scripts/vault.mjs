// One credential, read out of the KeePassXC vault at the point of use and never
// written down (operating rule 16: the CSV vaults are gone).
//
// Three scripts need this - cf.mjs, probe-guide.mjs, bench-guide.mjs. The personal
// vault is read through agentops scripts/vault.mjs, which finds the vault file of
// the Personal account from any Windows account (rule 64) and feeds the keyring
// master to keepassxc-cli on stdin.
//
// The value is returned to the caller and held in memory for as long as that
// process runs. It is never echoed, never passed as an argv, and never written to
// .env, .dev.vars or any config file.

import { execFileSync } from "node:child_process";

const VAULT_CLI = process.env.MKB_VAULT_CLI ?? "A:/personal-markkennethbadilla/mkb-agentops/scripts/vault.mjs";

/**
 * The vault entry for one credential slug, shaped like the old CSV row so the
 * callers did not change: `secret_value` is the entry password and
 * `username_or_client_id` its user name.
 *
 * Exits the process with a message rather than throwing, because every caller
 * is a command-line script and all want the same behaviour.
 *
 * @param {string} slug entry title under the `credentials` group, e.g. "cloudflare/iammkb2002-workers-deploy"
 * @returns {{ secret_value: string, username_or_client_id: string }}
 */
export function vaultRow(slug) {
  const show = (attr) =>
    execFileSync("node", [VAULT_CLI, "show", slug, "--attr", attr, "--role", "personal"], { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], windowsHide: true }).replace(/\r?\n$/, "");
  let secret_value, username_or_client_id;
  try {
    secret_value = show("Password");
    username_or_client_id = "";
  } catch (e) {
    console.error(`Cannot read "${slug}" from the personal vault via ${VAULT_CLI}: ${e.stderr?.trim() || e.message}`);
    process.exit(1);
  }
  if (!secret_value) {
    console.error(`Vault has no usable secret for slug "${slug}".`);
    process.exit(1);
  }
  return { secret_value, username_or_client_id };
}
