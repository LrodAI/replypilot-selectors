const { chromium } = require('@playwright/test');
const fs = require('fs');

/**
 * Test all selectors against live X.com
 * Updates selectors.json if better strategies are found
 */
async function testSelectors() {
  console.log('🔍 Testing ReplyPilot selectors on x.com...\n');

  // Load current config
  const config = JSON.parse(fs.readFileSync('selectors.json', 'utf8'));
  const results = {};
  let updated = false;

  // Launch browser
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  try {
    // Visit a public profile with tweets
    console.log('📡 Visiting x.com...');
    await page.goto('https://x.com/elonmusk', { 
      waitUntil: 'networkidle',
      timeout: 30000 
    });

    // Wait for page to fully load
    await page.waitForTimeout(3000);

    // Test each selector category
    for (const [key, strategies] of Object.entries(config.selectors)) {
      console.log(`\nTesting: ${key}`);
      let workingSelector = null;

      for (let i = 0; i < strategies.length; i++) {
        const selector = strategies[i];
        try {
          const elements = await page.$$(selector);
          if (elements.length > 0) {
            console.log(`  ✅ Strategy ${i + 1}: ${selector} (${elements.length} matches)`);
            workingSelector = selector;
            results[key] = { 
              working: true, 
              selector, 
              strategyIndex: i,
              matches: elements.length 
            };
            break;
          } else {
            console.log(`  ⚠️  Strategy ${i + 1}: ${selector} (no matches)`);
          }
        } catch (error) {
          console.log(`  ❌ Strategy ${i + 1}: ${selector} (error: ${error.message})`);
        }
      }

      if (!workingSelector) {
        console.log(`  🚨 FAILED: No working selector found for ${key}`);
        results[key] = { working: false };
      }

      // If the working selector isn't first, reorder strategies
      if (workingSelector && results[key].strategyIndex > 0) {
        console.log(`  📝 Reordering strategies (moving working selector to front)`);
        const reordered = [workingSelector, ...strategies.filter(s => s !== workingSelector)];
        config.selectors[key] = reordered;
        updated = true;
      }
    }

    // Update health status
    const failingSelectors = Object.entries(results)
      .filter(([_, r]) => !r.working)
      .map(([key, _]) => key);

    config.health = {
      lastCheck: new Date().toISOString(),
      status: failingSelectors.length === 0 ? 'healthy' : 'degraded',
      failingSelectors
    };

    if (updated) {
      config.lastUpdated = new Date().toISOString();
      config.version = incrementVersion(config.version);
    }

    // Write updated config
    fs.writeFileSync('selectors.json', JSON.stringify(config, null, 2));

    // Print summary
    console.log('\n' + '='.repeat(50));
    console.log('📊 Summary:');
    console.log('='.repeat(50));
    const passing = Object.values(results).filter(r => r.working).length;
    const total = Object.keys(results).length;
    console.log(`Passing: ${passing}/${total}`);
    console.log(`Status: ${config.health.status}`);
    console.log(`Updated: ${updated ? 'YES' : 'NO'}`);
    
    if (failingSelectors.length > 0) {
      console.log(`\n⚠️  Failing selectors: ${failingSelectors.join(', ')}`);
    }

    // Exit with error if critical selectors are failing
    const criticalSelectors = ['tweet', 'tweetText', 'tweetAuthor'];
    const criticalFailures = failingSelectors.filter(s => criticalSelectors.includes(s));
    
    if (criticalFailures.length > 0) {
      console.error(`\n🚨 CRITICAL: Essential selectors failing: ${criticalFailures.join(', ')}`);
      process.exit(1);
    }

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    config.health = {
      lastCheck: new Date().toISOString(),
      status: 'error',
      failingSelectors: ['all'],
      error: error.message
    };
    fs.writeFileSync('selectors.json', JSON.stringify(config, null, 2));
    process.exit(1);
  } finally {
    await browser.close();
  }

  console.log('\n✅ Selector check complete!');
}

function incrementVersion(version) {
  const parts = version.split('.');
  parts[2] = String(Number(parts[2]) + 1);
  return parts.join('.');
}

// Run tests
testSelectors().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
