const { Scraper } = require('./dist/default/cjs/index.js');

async function testNotificationsDebug() {
  const scraper = new Scraper();
  
  try {
    // Login with Ellen_preha
    console.log('Logging in...');
    await scraper.login('Ellen_preha', 'lfg123!@#', 'ellen04758436@gmail.com');
    console.log('✅ Logged in successfully\n');
    
    // Get raw notifications to debug
    console.log('Getting raw notifications to debug...');
    const notifications = await scraper.getNotifications(10);
    
    console.log(`Got ${notifications.length} notifications\n`);
    
    // Check each notification for tweet content
    for (let i = 0; i < Math.min(3, notifications.length); i++) {
      const entry = notifications[i];
      console.log(`\nNotification ${i + 1}:`);
      console.log('- Entry ID:', entry.entryId);
      console.log('- Has itemContent:', !!entry.content?.itemContent);
      
      if (entry.content?.itemContent) {
        console.log('- itemType:', entry.content.itemContent.itemType);
        console.log('- Has tweet_results:', !!entry.content.itemContent.tweet_results);
        console.log('- Has notification:', !!entry.content.itemContent.notification);
        
        if (entry.content.itemContent.notification) {
          console.log('  - Notification ID:', entry.content.itemContent.notification.id);
          console.log('  - Has details:', !!entry.content.itemContent.notification.details);
          console.log('  - Has tweet in details:', !!entry.content.itemContent.notification.details?.tweet_results);
        }
        
        // Check for tweet data
        const tweetResult = entry.content?.itemContent?.tweet_results?.result || 
                          entry.content?.itemContent?.notification?.details?.tweet_results?.result;
        
        if (tweetResult) {
          console.log('\n  Found tweet result!');
          console.log('  - __typename:', tweetResult.__typename);
          console.log('  - rest_id:', tweetResult.rest_id);
          console.log('  - Has legacy:', !!tweetResult.legacy);
          console.log('  - Has core:', !!tweetResult.core);
          
          if (tweetResult.legacy) {
            console.log('  - Tweet text:', tweetResult.legacy.full_text?.substring(0, 100));
          }
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }
}

testNotificationsDebug();