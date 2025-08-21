import { requestApi } from './api';
import { TwitterAuth } from './auth';
import { TimelineInstruction, parseLegacyTweet } from './timeline-v2';
import { Tweet } from './tweets';

export interface NotificationsTimelineResponse {
  data?: {
    viewer_v2?: {
      user_results?: {
        result?: {
          __typename: string;
          rest_id: string;
          notification_timeline?: {
            id: string;
            timeline?: {
              instructions?: TimelineInstruction[];
            };
          };
        };
      };
    };
  };
}

export interface NotificationEntry {
  entryId: string;
  sortIndex: string;
  content: {
    entryType: string;
    __typename: string;
    itemContent?: {
      itemType: string;
      __typename: string;
      tweet_results?: {
        result?: Tweet;
      };
      notification?: {
        id: string;
        timestamp_ms: string;
        icon?: {
          id: string;
        };
        message?: {
          text: string;
        };
        details?: {
          tweet_results?: {
            result?: Tweet;
          };
        };
      };
    };
  };
}

export async function fetchNotifications(
  count: number,
  cursor: string | undefined,
  auth: TwitterAuth,
  timelineType: string = 'All'
): Promise<NotificationEntry[]> {
  const variables: any = {
    timeline_type: timelineType,
    count,
  };
  
  if (cursor) {
    variables.cursor = cursor;
  }

  const features = {
    rweb_video_screen_enabled: false,
    payments_enabled: false,
    rweb_xchat_enabled: false,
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
    responsive_web_enhance_cards_enabled: false
  };

  const url = `https://x.com/i/api/graphql/l6ovGrjBwVobgU4puBCycg/NotificationsTimeline?variables=${encodeURIComponent(
    JSON.stringify(variables)
  )}&features=${encodeURIComponent(JSON.stringify(features))}`;

  const response = await requestApi<NotificationsTimelineResponse>(url, auth);

  if (!response.success) {
    throw response.err;
  }

  if (!response.value?.data?.viewer_v2?.user_results?.result?.notification_timeline?.timeline?.instructions) {
    throw new Error('Invalid notifications response structure');
  }

  const instructions = response.value.data.viewer_v2.user_results.result.notification_timeline.timeline.instructions;
  const entries: NotificationEntry[] = [];

  for (const instruction of instructions) {
    if (instruction.type === 'TimelineAddEntries' && instruction.entries) {
      for (const entry of instruction.entries) {
        if (entry.entryId && !entry.entryId.startsWith('cursor-')) {
          entries.push(entry as NotificationEntry);
        }
      }
    }
  }

  return entries;
}

/**
 * Fetches mentions from notifications (tweets where user is mentioned)
 */
export async function fetchMentions(
  count: number,
  cursor: string | undefined,
  auth: TwitterAuth
): Promise<Tweet[]> {
  // Use 'Mentions' to get only mention notifications
  const notifications = await fetchNotifications(count, cursor, auth, 'Mentions');
  const tweets: Tweet[] = [];

  for (const entry of notifications) {
    // Extract tweet from notification entry
    let tweetResult: any = null;
    
    if (entry.content?.itemContent?.tweet_results?.result) {
      tweetResult = entry.content.itemContent.tweet_results.result;
    } else if (entry.content?.itemContent?.notification?.details?.tweet_results?.result) {
      tweetResult = entry.content.itemContent.notification.details.tweet_results.result;
    }
    
    if (tweetResult) {
      // Handle TweetWithVisibilityResults wrapper
      if (tweetResult.__typename === 'TweetWithVisibilityResults' && tweetResult.tweet) {
        tweetResult = tweetResult.tweet;
      }
      
      // Parse the legacy tweet format
      const parsedTweet = parseLegacyTweet(
        tweetResult?.core?.user_results?.result?.legacy,
        tweetResult?.legacy
      );
      
      if (parsedTweet.success && parsedTweet.tweet) {
        // Add views if available
        if (!parsedTweet.tweet.views && tweetResult?.views?.count) {
          const views = parseInt(tweetResult.views.count);
          if (!isNaN(views)) {
            parsedTweet.tweet.views = views;
          }
        }
        
        // Add rest_id as id if not set
        if (!parsedTweet.tweet.id && tweetResult.rest_id) {
          parsedTweet.tweet.id = tweetResult.rest_id;
        }
        
        // Add username from core if not set
        if (!parsedTweet.tweet.username && tweetResult?.core?.user_results?.result?.core?.screen_name) {
          parsedTweet.tweet.username = tweetResult.core.user_results.result.core.screen_name;
        }
        
        // Add userId from core if not set
        if (!parsedTweet.tweet.userId && tweetResult?.core?.user_results?.result?.rest_id) {
          parsedTweet.tweet.userId = tweetResult.core.user_results.result.rest_id;
        }
        
        // Add name from core if not set
        if (!parsedTweet.tweet.name && tweetResult?.core?.user_results?.result?.core?.name) {
          parsedTweet.tweet.name = tweetResult.core.user_results.result.core.name;
        }
        
        tweets.push(parsedTweet.tweet);
      }
    }
  }

  return tweets;
}

/**
 * Generator function to fetch mentions as an async iterator
 */
export async function* fetchMentionsGenerator(
  maxTweets: number,
  auth: TwitterAuth
): AsyncGenerator<Tweet> {
  let cursor: string | undefined = undefined;
  let tweetsReturned = 0;
  
  while (tweetsReturned < maxTweets) {
    const batchSize = Math.min(40, maxTweets - tweetsReturned);
    const tweets = await fetchMentions(batchSize, cursor, auth);
    
    if (tweets.length === 0) {
      break;
    }
    
    for (const tweet of tweets) {
      if (tweetsReturned >= maxTweets) break;
      yield tweet;
      tweetsReturned++;
    }
    
    // TODO: Extract cursor from response for pagination
    // For now, just fetch one batch
    break;
  }
}