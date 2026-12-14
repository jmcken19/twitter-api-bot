const { readFile, stat } = require("node:fs/promises");
const { extname } = require("node:path");
const { parseArgs } = require("node:util");
const { TwitterApi } = require("twitter-api-v2");
const { twitterCredentials } = require("./config");

const imageTypes = new Map([
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
]);

async function readImage(filename) {
  const mediaType = imageTypes.get(extname(filename).toLowerCase());
  if (!mediaType) throw new Error("Choose a JPEG or PNG image.");

  const file = await stat(filename);
  if (!file.isFile() || file.size === 0 || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a nonempty image file no larger than 5 MiB.");
  }
  return { bytes: await readFile(filename), mediaType };
}

async function main() {
  const { values } = parseArgs({
    options: {
      text: { type: "string" },
      image: { type: "string" },
      publish: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });

  if (values.help) {
    console.log('Usage: npm start -- --text "Your post" [--image ./image.png] [--publish]');
    return;
  }

  const text = (values.text ?? process.env.TWITTER_POST_TEXT ?? "").trim();
  if (!text) throw new Error("Provide post text with --text or TWITTER_POST_TEXT.");
  const image = values.image === undefined ? null : await readImage(values.image);

  if (!values.publish) {
    console.log("Preview only. Run with --publish to post to X.");
    console.log(text);
    if (image) console.log(`Image: ${values.image}`);
    return;
  }

  const client = new TwitterApi(twitterCredentials()).readWrite;
  const payload = { text };
  try {
    if (image) {
      const mediaId = await client.v2.uploadMedia(image.bytes, {
        media_type: image.mediaType,
        media_category: "tweet_image",
      });
      payload.media = { media_ids: [mediaId] };
    }

    const { data } = await client.v2.tweet(payload);
    console.log(`Published: https://x.com/i/web/status/${data.id}`);
  } catch (error) {
    // Keep request headers and authentication details out of deployment logs.
    const status = Number.isInteger(error.code) ? ` (HTTP ${error.code})` : "";
    throw new Error(`X API request failed${status}.`, { cause: error });
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
