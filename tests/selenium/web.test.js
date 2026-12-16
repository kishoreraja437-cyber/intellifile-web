const fs = require('fs');
const path = require('path');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const WEB_URL = process.env.WEB_BASE_URL || 'http://localhost:5173';
const SHOT_DIR = path.join(__dirname, '..', '..', 'reports', 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function run() {
  const options = new chrome.Options();
  options.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1440,900');

  let driver;
  const results = [];
  const check = async (id, name, fn) => {
    try {
      await fn();
      results.push({ id, name, status: 'PASSED' });
      console.log(`PASS ${id}: ${name}`);
    } catch (err) {
      results.push({ id, name, status: 'FAILED', error: err.message });
      console.error(`FAIL ${id}: ${name} -> ${err.message}`);
    }
  };

  try {
    driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();

    await check('WEB-001', 'Root URL loads IntelliFile app', async () => {
      await driver.get(WEB_URL);
      await driver.wait(until.elementLocated(By.css('#root')), 15000);
      await driver.sleep(800);
      const html = await driver.findElement(By.css('#root')).getAttribute('innerHTML');
      if (html.length < 50) throw new Error('Root rendered empty HTML');
      fs.writeFileSync(path.join(SHOT_DIR, 'WEB-001_root.png'), await driver.takeScreenshot(), 'base64');
    });

    await check('WEB-002', 'Login page renders email and password inputs', async () => {
      await driver.get(`${WEB_URL}/login`);
      const inputs = await driver.wait(until.elementsLocated(By.css('input')), 15000);
      if (inputs.length < 2) throw new Error(`Expected >= 2 inputs, got ${inputs.length}`);
      fs.writeFileSync(path.join(SHOT_DIR, 'WEB-002_login.png'), await driver.takeScreenshot(), 'base64');
    });

    await check('WEB-003', 'Signup page renders without crashing', async () => {
      await driver.get(`${WEB_URL}/signup`);
      await driver.wait(until.elementLocated(By.css('#root')), 15000);
      await driver.sleep(500);
      const text = await driver.findElement(By.tagName('body')).getText();
      if (text.length < 10) throw new Error('Signup body empty');
    });

    await check('WEB-004', 'Mobile viewport has no horizontal overflow', async () => {
      await driver.manage().window().setRect({ width: 390, height: 844 });
      await driver.get(`${WEB_URL}/login`);
      await driver.sleep(500);
      const overflow = await driver.executeScript(
        'return document.documentElement.scrollWidth > window.innerWidth + 2;'
      );
      if (overflow) throw new Error('Horizontal overflow detected on 390px viewport');
      fs.writeFileSync(path.join(SHOT_DIR, 'WEB-004_mobile.png'), await driver.takeScreenshot(), 'base64');
    });

    await check('WEB-005', 'AI route handles unauthenticated access cleanly', async () => {
      await driver.manage().window().setRect({ width: 1440, height: 900 });
      await driver.get(`${WEB_URL}/ai`);
      await driver.sleep(600);
      const html = await driver.findElement(By.css('#root')).getAttribute('innerHTML');
      if (html.length < 20) throw new Error('AI route crashed or rendered empty');
    });
  } finally {
    if (driver) await driver.quit();
  }

  fs.mkdirSync(path.join(__dirname, '..', '..', 'reports'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', '..', 'reports', 'selenium-results.json'), JSON.stringify(results, null, 2));
  const failed = results.filter((r) => r.status === 'FAILED').length;
  if (failed > 0) process.exit(1);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
