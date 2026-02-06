/**
 * PDF Generator — Renders HTML → PDF via Puppeteer
 */

import puppeteer from 'puppeteer';
import { writeFileSync } from 'fs';

export async function generatePdf(html, outputPath) {
  console.log('  🖨️  Launching Puppeteer for PDF...');
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1200, height: 900 });
    await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 });
    
    // Wait for fonts to load
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 2000)));

    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '10mm', right: '8mm', bottom: '10mm', left: '8mm' },
    });

    console.log(`  ✅ PDF generated: ${outputPath}`);
  } finally {
    await browser.close();
  }
}
