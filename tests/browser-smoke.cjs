const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve('www');
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml' };
const server = http.createServer((req,res)=>{
  const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep) && file !== path.join(root,'index.html')) { res.writeHead(403).end(); return; }
  fs.readFile(file,(err,data)=>{ if(err){res.writeHead(404).end();return;} res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(data); });
});
(async()=>{
  let browser;
  try {
    await new Promise(resolve=>server.listen(4173,'127.0.0.1',resolve));
    browser=await chromium.launch({headless:true,args:['--no-sandbox']});
    const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
    if(!(await page.locator('#titleScreen').isVisible())) throw new Error('Title screen did not appear');
    await page.getByRole('button',{name:'Begin New Journey'}).click();
    await page.waitForTimeout(900);
    const state=await page.evaluate(()=>{
      const c=document.querySelector('#game'),g=c.getContext('2d');
      const pixels=g.getImageData(0,0,c.width,c.height).data;
      const colors=new Set(); let visible=0;
      for(let i=0;i<pixels.length;i+=4){const key=(pixels[i]>>3)+','+(pixels[i+1]>>3)+','+(pixels[i+2]>>3);colors.add(key);if(pixels[i+3]>0)visible++;}
      return {width:c.width,height:c.height,colors:colors.size,visiblePixels:visible,titleHidden:!document.querySelector('#titleScreen').classList.contains('show'),hud:document.querySelector('#heroName').textContent};
    });
    if(!state.titleHidden) throw new Error('Title overlay remained after starting a new journey');
    if(state.width<=state.height) throw new Error('Smoke-test viewport was not landscape');
    if(state.colors<20 || state.visiblePixels<state.width*state.height*.9) throw new Error('Canvas world did not render meaningful pixels: '+JSON.stringify(state));
    if(!state.hud.includes('Wanderer')) throw new Error('Player HUD did not initialize: '+state.hud);
    const presentation=await page.evaluate(()=>({
      canvasRendering:getComputedStyle(document.querySelector('#game')).imageRendering,
      hudBorder:getComputedStyle(document.querySelector('.hudbox')).borderStyle,
      titleFont:getComputedStyle(document.querySelector('.title-card h1')).fontFamily
    }));
    if(presentation.canvasRendering!=='pixelated' && presentation.canvasRendering!=='crisp-edges') throw new Error('Pixel rendering mode missing: '+JSON.stringify(presentation));
    fs.mkdirSync('artifacts',{recursive:true});
    await page.screenshot({path:'artifacts/asteria-redesign-preview.png'});
    await page.locator('#menuBtn').click();
    await page.locator('[data-tab="map"]').click();
    if(!(await page.locator('.world-map-frame').isVisible())) throw new Error('Connected world map did not render');
    await page.screenshot({path:'artifacts/asteria-world-map-preview.png'});
    if(errors.length) throw new Error('Browser runtime errors: '+errors.join(' | '));
    console.log('BROWSER_SMOKE_OK '+JSON.stringify(state));
  } catch(e) { console.error(e); process.exitCode=1; }
  finally { if(browser) await browser.close(); server.close(); }
})();
