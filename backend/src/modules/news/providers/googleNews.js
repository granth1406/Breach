import axios from "axios";
import { parseRSS } from "../utils/rssParser.js";

const DEFAULT_FEED_URL = "https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en";

/**
 * Fetches articles from the Google News RSS feed and parses them.
 * @returns {Promise<Array<Object>>} List of raw article data.
 */
export const fetchArticles = async () => {
  const url = process.env.GOOGLE_NEWS_FEED_URL || DEFAULT_FEED_URL;
  
  const response = await axios.get(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    },
    timeout: 10000,
  });

  return parseRSS(response.data);
};
export default {
  fetchArticles,
};
