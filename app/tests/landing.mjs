import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright-core";

const url=(process.env.TWOSEATS_TEST_ORIGIN || "http://127.0.0.1:3000")+"/";
const browser=await chromium.launch({channel:process.env.TWOSEATS_BROWSER || "chrome",headless:true});
const errors=[];
try {
  for(const [width,height] of [[1280,800],[360,800],[768,900],[844,390],[320,640]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000});
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",msg=>{if(msg.type()==="error") errors.push(msg.location().url+" "+msg.text());});
    const shot=async name=>{
      if(process.argv.includes("--capture")) await page.screenshot({
        path:fileURLToPath(new URL("../../evidence/landing/"+name+".png",import.meta.url))
      });
    };
    const visible=selector=>page.waitForFunction(s=>{
      const el=document.querySelector(s);
      return getComputedStyle(el).opacity==="1" && getComputedStyle(el).visibility==="visible";
    },selector,{timeout:8000});
    await page.goto(url,{timeout:60000});
    await page.waitForSelector(".ts-home[data-playing]");
    await page.evaluate(()=>document.fonts.ready);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"horizontal overflow "+width);
    const title=await page.locator("h1").boundingBox();
    const offer=await page.locator(".offer").boundingBox();
    assert.ok(title.y+title.height<=offer.y || title.x>offer.x+offer.width,"headline overlaps offer "+width);
    if(width===1280 || width===360){
      await shot("after-"+width);
      await page.getByRole("button",{name:"Menu"}).click();
      const dialog=page.getByRole("dialog");
      assert.deepEqual(await dialog.locator("nav a").evaluateAll(links=>links.map(a=>a.getAttribute("href"))),
        ["/events","/events#event-id","/events/new","/help"]);
      await page.keyboard.press("Escape");
      assert.equal(await dialog.isVisible(),false);
      assert.equal(await page.evaluate(()=>document.activeElement.title),"Menu");
      await page.getByRole("button",{name:"Connect wallet"}).click();
      await dialog.getByText("Browser wallet").waitFor();
      await page.keyboard.press("Escape");
      await page.getByRole("button",{name:"Pause motion"}).click();
      await visible(".chapter");
      assert.equal(await page.locator(".stage").evaluate(el=>getComputedStyle(el).position),"relative");
      await page.getByRole("button",{name:"Resume motion"}).click();
      await page.mouse.move(width*.49,height*.59);
      await page.mouse.wheel(0,300);
      await page.waitForFunction(()=>document.querySelector("[data-roll]").getAttribute("transform")?.includes("-"));
      await page.waitForFunction(()=>!document.documentElement.classList.contains("lenis-scrolling"));
      if(width===1280){
        await page.evaluate(()=>scrollTo(0,720));
        await visible(".welcome");
        await shot("roles-1280");
      }
      const frames=[
        [5.44,".chapter:nth-child(2)","step"],
        [6.26,".chapter:nth-child(3)"],
        [7.12,".chapter:nth-child(4)"],
        [11.71,".pathway","transition"],
        [13.78,".print1","gallery"],
        [15.85,".destination","end"]
      ];
      for(const [time,selector,name] of frames){
        await page.evaluate(t=>{
          const section=document.querySelector(".journey");
          window.scrollTo(0,section.offsetTop+(section.offsetHeight-innerHeight)*(t-3.3)/12.55);
        },time);
        if(name==="transition"){
          await page.waitForFunction(()=>{
            const path=document.querySelector(".pathway");
            const pixels=path.getContext("2d").getImageData(0,0,24,24).data;
            return pixels.every((byte,i)=>i%4===3 || (byte>130 && byte<220));
          },null,{timeout:8000});
        }
        await visible(selector);
        if(name){
          await page.waitForTimeout(750);
          await shot(name+"-"+width);
        }
      }
      assert.deepEqual(await page.locator(".destination a").evaluateAll(links=>links.map(a=>a.getAttribute("href"))),["/events","/events/new"]);
      await page.locator(".home-mark").click();
      await page.waitForFunction(()=>scrollY<2,null,{timeout:8000});
    }
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.waitForSelector(".ts-home:not([data-playing])");
    const chapters=await page.locator(".chapter").evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect()));
    assert.ok(chapters.every((rect,i)=>rect.height>0 && (!i || rect.top>=chapters[i-1].bottom-1)));
    await visible(".destination");
    await page.close();
    console.log("PASS",width,height);
  }
  const plain=await browser.newPage({javaScriptEnabled:false});
  await plain.goto(url);
  assert.equal(await plain.locator(".chapter").count(),5);
  assert.ok(await plain.locator(".destination a").first().isVisible());
  assert.deepEqual(errors,[]);
  console.log("PASS static fallback and no browser errors");
} finally {
  await browser.close();
}
