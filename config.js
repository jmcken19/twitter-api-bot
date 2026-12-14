require("dotenv").config({ quiet: true });

function twitterCredentials() {
  const names = {
    appKey: "TWITTER_API_KEY",
    appSecret: "TWITTER_API_SECRET",
    accessToken: "TWITTER_ACCESS_TOKEN",
    accessSecret: "TWITTER_ACCESS_SECRET",
  };
  const missing = Object.values(names).filter((name) => !process.env[name]?.trim());
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }

  return Object.fromEntries(
    Object.entries(names).map(([key, name]) => [key, process.env[name].trim()])
  );
}

module.exports = { twitterCredentials };
