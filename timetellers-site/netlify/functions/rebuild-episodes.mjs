// Runs on a schedule (see `config.schedule` below) and pings a Netlify
// Build Hook, which triggers a fresh build. Because episodes.js re-fetches
// the RSS feed on every build, this is what makes new episodes show up
// automatically without Dan ever touching the site.
//
// Setup (one-time):
//   1. Netlify site dashboard > Build & deploy > Build hooks > Add build hook
//   2. Name it "Rebuild episodes", pick the main branch, save
//   3. Copy the generated URL into an env var called BUILD_HOOK_URL
//      (Site settings > Environment variables)
// That's it — no netlify.toml edits needed, no code changes needed later.

export default async () => {
  const hookUrl = process.env.BUILD_HOOK_URL;

  if (!hookUrl) {
    console.warn(
      "BUILD_HOOK_URL is not set — skipping scheduled rebuild. " +
      "Add a Netlify Build Hook and set BUILD_HOOK_URL in env vars to enable auto-updates."
    );
    return new Response("BUILD_HOOK_URL not configured", { status: 200 });
  }

  try {
    const res = await fetch(hookUrl, { method: "POST" });
    if (!res.ok) {
      console.error(`Build hook responded with ${res.status}`);
      return new Response(`Build hook error: ${res.status}`, { status: 200 });
    }
    console.log("Triggered rebuild to pick up new Time Tellers episodes.");
    return new Response("Rebuild triggered", { status: 200 });
  } catch (err) {
    console.error("Failed to trigger build hook:", err.message);
    return new Response("Failed to trigger build hook", { status: 200 });
  }
};

// Runs once a day at 9am UTC. Adjust the cron if you want episodes to
// appear sooner after a new drop — this just needs to run sometime after
// your usual publish time.
export const config = {
  schedule: "0 9 * * *",
};
