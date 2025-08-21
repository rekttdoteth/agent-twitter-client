const { Scraper } = require('./dist/default/cjs/index.js');

async function testNotifications() {
  const scraper = new Scraper();
  
  try {
    // Login with whiz_chain
    console.log('Logging in...');
    await scraper.login('whiz_chain', 'lfg123!@#', 'adekemi363@gmail.com');
    console.log('✅ Logged in successfully\n');
    
    // Test getNotifications with different amounts
    console.log('Testing getNotifications() with different counts...');
    
    // Test with 40 (max per request)
    const notifications40 = await scraper.getNotifications(40);
    console.log(`✅ Requested 40, got ${notifications40.length} notifications`);
    
    // Test with 20 (default)
    const notifications20 = await scraper.getNotifications(20);
    console.log(`✅ Requested 20, got ${notifications20.length} notifications`);
    
    // Test with 10
    const notifications = await scraper.getNotifications(10);
    console.log(`✅ Requested 10, got ${notifications.length} notifications`);
    
    if (notifications.length > 0) {
      console.log('\nFirst notification:', JSON.stringify(notifications[0], null, 2).substring(0, 500) + '...');
    }
    
    // Test getMentions
    console.log('\n\nTesting getMentions()...');
    const mentions = await scraper.getMentions(5);
    console.log(`✅ Got ${mentions.length} mentions`);
    
    if (mentions.length > 0) {
      const firstMention = mentions[0];
      console.log('\nFirst mention:');
      console.log('- ID:', firstMention.id);
      console.log('- Text:', firstMention.text?.substring(0, 100));
      console.log('- Author:', firstMention.username);
      console.log('- Created:', firstMention.timeParsed);
    }
    
    // Test getMentionsIterator
    console.log('\n\nTesting getMentionsIterator()...');
    const mentionIterator = scraper.getMentionsIterator(3);
    let count = 0;
    
    for await (const tweet of mentionIterator) {
      count++;
      console.log(`Mention ${count}: @${tweet.username}: ${tweet.text?.substring(0, 50)}...`);
    }
    
    console.log(`✅ Iterator returned ${count} mentions`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }
}

testNotifications();