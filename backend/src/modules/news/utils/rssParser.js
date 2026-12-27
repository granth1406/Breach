const extractTag = (xml, tag) => {
  const regex = new RegExp(`<${tag}>(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([\\s\\S]*?))</${tag}>`, "i");
  const match = xml.match(regex);
  if (!match) return "";
  return (match[1] || match[2] || "").trim();
};

const extractSource = (itemXml) => {
  const match = itemXml.match(/<source\s+[^>]*url="([^"]+)"[^>]*>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/source>/i);
  if (match) {
    return {
      url: match[1],
      name: (match[2] || match[3] || "").trim(),
    };
  }
  const name = extractTag(itemXml, "source");
  return name ? { name, url: "" } : null;
};

/**
 * Parses basic RSS XML feed into structured JavaScript objects.
 * @param {string} xmlString - The raw RSS XML string.
 * @returns {Array<Object>} List of parsed items.
 */
export const parseRSS = (xmlString) => {
  if (!xmlString || typeof xmlString !== "string") {
    return [];
  }

  // Extract all <item> blocks
  const itemMatches = xmlString.match(/<item>([\s\S]*?)<\/item>/gi);
  if (!itemMatches) {
    return [];
  }

  return itemMatches.map((itemXml) => {
    const title = extractTag(itemXml, "title");
    const link = extractTag(itemXml, "link");
    const description = extractTag(itemXml, "description");
    const pubDate = extractTag(itemXml, "pubDate");
    const author = extractTag(itemXml, "dc:creator") || extractTag(itemXml, "author") || extractTag(itemXml, "creator");
    const source = extractSource(itemXml);

    return {
      title,
      link,
      description,
      pubDate,
      author,
      source,
    };
  });
};
