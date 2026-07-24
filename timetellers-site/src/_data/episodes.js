const Parser = require("rss-parser");
const { hardSlugify } = require("../../.eleventy.js");

const FEED_URL = process.env.TIMETELLERS_RSS_URL || "https://feed.podbean.com/timetellers/feed.xml";

const parser = new Parser({
  customFields: {
    item: [
      ["itunes:season", "season"],
      ["itunes:episode", "episodeNumber"],
      ["itunes:episodeType", "episodeType"],
      ["itunes:duration", "duration"],
      ["itunes:image", "itunesImage", { keepArray: false }],
      ["podcast:transcript", "transcript", { keepArray: false }],
      ["podcast:chapters", "chapters", { keepArray: false }],
    ],
  },
});

// Build a stable, punctuation-safe slug for each episode. Falls back to the
// guid fragment if two titles ever collide.
function slugFor(item) {
  const base = hardSlugify(item.title);
  return base || hardSlugify(item.guid) || "episode";
}

function extractImage(item, channelImage) {
  if (item.itunesImage && item.itunesImage["$"] && item.itunesImage["$"].href) {
    return item.itunesImage["$"].href;
  }
  return channelImage || "";
}

async function fetchFeedXml(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Feed request failed with status ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function () {
  try {
    // For local dev/testing without network access to the feed host, set
    // TIMETELLERS_LOCAL_FEED_PATH to a local XML file instead of fetching.
    const xml = process.env.TIMETELLERS_LOCAL_FEED_PATH
      ? require("fs").readFileSync(process.env.TIMETELLERS_LOCAL_FEED_PATH, "utf8")
      : await fetchFeedXml(FEED_URL);
    const feed = await parser.parseString(xml);
    const channelImage = feed.image && feed.image.url ? feed.image.url : "";

    const seen = new Set();
    const episodes = (feed.items || []).map((item) => {
      let slug = slugFor(item);
      // Guard against duplicate slugs producing colliding output paths.
      if (seen.has(slug)) {
        slug = `${slug}-${hardSlugify(item.guid).slice(-6)}`;
      }
      seen.add(slug);

      return {
        title: item.title || "Untitled Episode",
        slug,
        pubDate: item.pubDate,
        description: item.content || item.contentSnippet || "",
        summary: item.contentSnippet || "",
        link: item.link || "",
        guid: item.guid || item.link,
        audioUrl: item.enclosure ? item.enclosure.url : "",
        audioType: item.enclosure ? item.enclosure.type : "audio/mpeg",
        image: extractImage(item, channelImage),
        season: item.season || null,
        episodeNumber: item.episodeNumber || null,
        episodeType: item.episodeType || "full",
        duration: item.duration || "",
        transcriptUrl:
          item.transcript && item.transcript["$"] ? item.transcript["$"].url : "",
        chaptersUrl:
          item.chapters && item.chapters["$"] ? item.chapters["$"].url : "",
      };
    });

    return episodes;
  } catch (err) {
    console.error("Failed to fetch/parse Time Tellers RSS feed:", err.message);
    // Never fail the whole build if the feed is briefly unreachable —
    // ship with an empty archive rather than blocking a deploy.
    return [];
  }
};
