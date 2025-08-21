const { Scraper } = require('./dist/default/cjs/index.js');

async function testMentionsType() {
  const scraper = new Scraper();
  
  try {
    // Login with whiz_chain
    console.log('Logging in...');
    await scraper.login('whiz_chain', 'lfg123!@#', 'adekemi363@gmail.com');
    console.log('✅ Logged in successfully\n');
    
    // Test with raw getNotifications using Mentions type
    console.log('Getting Mentions timeline type notifications...');
    const mentionNotifications = await scraper.getNotifications(10, undefined, 'Mentions');
    console.log(`Got ${mentionNotifications.length} mention notifications`);
    
    if (mentionNotifications.length > 0) {
      console.log('\nFirst mention notification structure:');
      console.log(JSON.stringify(mentionNotifications[0], null, 2).substring(0, 1000));
    }
    
    // Now test getMentions
    console.log('\n\nTesting getMentions()...');
    const mentions = await scraper.getMentions(10);
    console.log(`Got ${mentions.length} parsed mentions`);
    
    if (mentions.length > 0) {
      const firstMention = mentions[0];
      console.log('\nFirst parsed mention:');
      console.log('- id:', firstMention.id);
      console.log('- text:', firstMention.text?.substring(0, 100));
      console.log('- username:', firstMention.username);
      console.log('- isReply:', firstMention.isReply);
      console.log('- conversationId:', firstMention.conversationId);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }
}

testMentionsType();