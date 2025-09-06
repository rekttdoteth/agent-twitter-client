import { addApiFeatures, requestApi } from './api';
import { TwitterAuth } from './auth';
import { Tweet } from './tweets';
import { SearchTimeline, parseSearchTimelineTweets } from './timeline-search';
import { QueryTweetsResponse } from './timeline-v1';
import stringify from 'json-stable-stringify';

/**
 * Get replies to a specific user
 * @param username The username to get replies for (without @)
 * @param maxReplies Maximum number of replies to fetch (max 40)
 * @param auth Twitter authentication
 * @param cursor Optional cursor for pagination
 * @returns Promise with tweet replies
 */
export async function getReplies(
  username: string,
  maxReplies: number = 40,
  auth: TwitterAuth,
  cursor?: string,
): Promise<QueryTweetsResponse> {
  if (!auth.isLoggedIn()) {
    throw new Error('Scraper is not logged-in for fetching replies.');
  }

  if (maxReplies > 40) {
    maxReplies = 40;
  }

  // Construct the search query for replies to the user
  const rawQuery = `(to:${username}) filter:replies`;

  const variables: Record<string, any> = {
    rawQuery,
    count: maxReplies,
    querySource: 'typed_query',
    product: 'Latest',
    withGrokTranslatedBio: false,
  };

  if (cursor != null && cursor != '') {
    variables['cursor'] = cursor;
  }

  // Features configuration based on the curl request
  const features = addApiFeatures({
    rweb_video_screen_enabled: false,
    payments_enabled: false,
    rweb_xchat_enabled: true,
    profile_label_improvements_pcf_label_in_post_enabled: true,
    rweb_tipjar_consumption_enabled: true,
    verified_phone_label_enabled: false,
    creator_subscriptions_tweet_preview_api_enabled: true,
    responsive_web_graphql_timeline_navigation_enabled: true,
    responsive_web_graphql_skip_user_profile_image_extensions_enabled: false,
    premium_content_api_read_enabled: false,
    communities_web_enable_tweet_community_results_fetch: true,
    c9s_tweet_anatomy_moderator_badge_enabled: true,
    responsive_web_grok_analyze_button_fetch_trends_enabled: false,
    responsive_web_grok_analyze_post_followups_enabled: true,
    responsive_web_jetfuel_frame: true,
    responsive_web_grok_share_attachment_enabled: true,
    articles_preview_enabled: true,
    responsive_web_edit_tweet_api_enabled: true,
    graphql_is_translatable_rweb_tweet_is_translatable_enabled: true,
    view_counts_everywhere_api_enabled: true,
    longform_notetweets_consumption_enabled: true,
    responsive_web_twitter_article_tweet_consumption_enabled: true,
    tweet_awards_web_tipping_enabled: false,
    responsive_web_grok_show_grok_translated_post: false,
    responsive_web_grok_analysis_button_from_backend: true,
    creator_subscriptions_quote_tweet_preview_enabled: false,
    freedom_of_speech_not_reach_fetch_enabled: true,
    standardized_nudges_misinfo: true,
    tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled: true,
    longform_notetweets_rich_text_read_enabled: true,
    longform_notetweets_inline_media_enabled: true,
    responsive_web_grok_image_annotation_enabled: true,
    responsive_web_grok_imagine_annotation_enabled: true,
    responsive_web_grok_community_note_auto_translation_is_enabled: false,
    responsive_web_enhance_cards_enabled: false,
  });

  const params = new URLSearchParams();
  params.set('variables', stringify(variables));
  params.set('features', stringify(features));

  // Using the specific GraphQL endpoint for SearchTimeline with replies
  // Note: The endpoint ID from the curl is -kENEUDlvUecax0ICPVi8A
  const res = await requestApi<SearchTimeline>(
    `https://api.twitter.com/graphql/-kENEUDlvUecax0ICPVi8A/SearchTimeline?${params.toString()}`,
    auth,
  );

  if (!res.success) {
    throw res.err;
  }

  return parseSearchTimelineTweets(res.value);
}

/**
 * Get replies to a specific user as an async generator
 * @param username The username to get replies for (without @)
 * @param maxReplies Maximum number of replies to fetch
 * @param auth Twitter authentication
 * @returns AsyncGenerator of Tweet replies
 */
export async function* getRepliesIterator(
  username: string,
  maxReplies: number,
  auth: TwitterAuth,
): AsyncGenerator<Tweet, void> {
  let cursor: string | undefined;
  let repliesFetched = 0;

  while (repliesFetched < maxReplies) {
    const response = await getReplies(
      username,
      Math.min(40, maxReplies - repliesFetched),
      auth,
      cursor,
    );

    if (!response.tweets || response.tweets.length === 0) {
      break;
    }

    for (const tweet of response.tweets) {
      yield tweet;
      repliesFetched++;
      if (repliesFetched >= maxReplies) {
        return;
      }
    }

    cursor = response.next;
    if (!cursor) {
      break;
    }
  }
}