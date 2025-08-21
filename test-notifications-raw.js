const { Scraper } = require('./dist/default/cjs/index.js');

async function testNotificationsRaw() {
  const scraper = new Scraper();
  
  try {
    // Login with Ellen_preha
    console.log('Logging in...');
    await scraper.login('Ellen_preha', 'lfg123!@#', 'ellen04758436@gmail.com');
    console.log('✅ Logged in successfully\n');
    
    // Get raw notifications to debug
    console.log('Getting raw notifications to see full structure...');
    const notifications = await scraper.getNotifications(5);
    
    console.log(`Got ${notifications.length} notifications\n`);
    
    // Print full structure of first notification
    if (notifications.length > 0) {
      console.log('First notification full structure:');
      console.log(JSON.stringify(notifications[0], null, 2));
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }
}

testNotificationsRaw();