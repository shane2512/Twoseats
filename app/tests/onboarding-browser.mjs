import {chromium} from "playwright-core";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {eventClosed} from "./event-window.mjs";
const baseURL=process.env.TWOSEATS_TEST_ORIGIN || "http://127.0.0.1:3000";
const event=process.env.TWOSEATS_TEST_EVENT || "67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924";
const base="/events/"+event;
const cid=process.env.TWOSEATS_TEST_COMMUNITY || "8a8394cb2a40d5b78ea00d991d4736d7d72126ca8a7237e30c3d05dded543fb8";
assert.match(cid,/^[a-f0-9]{64}$/);
const closed=await eventClosed(event);
const invite=base+"/join?community="+cid;
const expired="/events/88e9e71407e8579f55a833195336d956100d8c860d3892a09f2db39a9c779b74/join?community=1a9b7b72bab0e172e03b648012b5f418656eb8d77ae735dc2369cb734c67a807";
const browser=await chromium.launch({channel:process.env.TWOSEATS_BROWSER || "chrome"});
try{
  for(const width of [1280,360]){
    const page=await browser.newPage({viewport:{width,height:800},hasTouch:width<600,isMobile:width<600,baseURL,reducedMotion:"reduce",permissions:["clipboard-read","clipboard-write"]});
    page.setDefaultTimeout(16000);
    if(process.env.TWOSEATS_TEST_ORIGIN) page.setDefaultNavigationTimeout(60000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const capture=async name=>{
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Overflow "+name);
      if(process.argv.includes("--capture"))await page.screenshot({fullPage:true,path:fileURLToPath(new URL("../../evidence/onboarding/after-"+name+"-"+width+".png",import.meta.url))});
    };
    const label=text=>page.getByText(text,{exact:true}).first();
    async function measure(name,path,actions,until){
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const start=Date.now();
      let routes=0;
      for(const action of actions){
        const previous=page.url();
        if(action==="Choose wallet" && name==="registration")await page.locator("#community-name").fill("Alpha");
        await label(action).waitFor();
        if(action===actions.at(-1) && !until)await capture(name);
        await label(action).click();
        if(page.url().split("#")[0]!==previous.split("#")[0])routes++;
      }
      if(until){await page.getByText(until).first().waitFor();await capture(name);}
      else await page.getByRole("dialog").waitFor();
      console.log(JSON.stringify({width,name,clicks:actions.length,routes,ms:Date.now()-start}));
      if(!until)await page.keyboard.press("Escape");
    }
    if(closed){
      await page.goto(invite);
      await label("Event closed").waitFor();
      assert.equal(await label("Choose wallet").count(),0);
      await page.goto(base+"/communities/"+cid+"/manage");
      await label("Event closed").waitFor();
      assert.equal(await label("Copy invite link").count(),0);
      assert.equal(await page.locator(".invite-code").count(),0);
      console.log("Closed invitation and admin controls verified. Active onboarding NOT VERIFIED.");
    }else{
      await measure("registration",base,["Register a community","Choose wallet"]);
      await measure("join",base,["Join "+(process.env.TWOSEATS_TEST_GROUP_NAME || "Alpha"),"Choose wallet"]);
      await measure("direct",invite,["Choose wallet"]);
      assert.equal(page.url(),baseURL+invite);
      await page.reload();
      await label("Request membership").waitFor();
      await label("Choose wallet").focus();
      await page.keyboard.press("Enter");
      await page.getByRole("dialog").getByText("Mobile wallet").click();
      if(page.url().startsWith("https://")){
        await page.getByAltText("WalletConnect pairing code").waitFor({timeout:30000});
        await page.getByRole("button",{name:"Cancel connection"}).click();
        await page.waitForFunction(()=>!document.querySelector('[alt="WalletConnect pairing code"]'));
      } else await page.getByRole("dialog").getByText(/HTTPS/).waitFor();
      await page.keyboard.press("Escape");
      assert.equal(page.url(),baseURL+invite);
      assert.ok(await label("Choose wallet").evaluate(el=>document.activeElement===el));
      await measure("organizer",base+"/manage",["Inspect registration"],/Admin.*G[A-Z2-7]{55}/);
      await measure("members",base+"/communities/"+cid+"/manage",["Choose admin wallet"]);
      await label("Copy invite link").click();
      await label("Link copied.").waitFor();
      assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),baseURL+invite);
      assert.ok(await page.locator(".invite-code").evaluate(img=>img.naturalWidth>0));
      await label("Open invitation").click();
      await label("Request membership").waitFor();
      assert.equal(page.url(),baseURL+invite);
    }
    await measure("matching",base+"/matches",["Sign in to find people"]);
    for(const [name,path] of [["invalid",base+"/join?community=bad"],["duplicate",invite+"&community="+cid],["mismatch",base+"/join?community="+expired.split("=")[1]],["closed",expired]]){
      await page.goto(path);
      await page.getByText(name==="closed"?/Event closed/:/Invalid invitation/).first().waitFor();
      assert.equal(await label("Request to join").count(),0);
      assert.equal(await label("Choose wallet").count(),0);
      if(name==="closed"||name==="invalid")await capture(name);
    }
    const recent="/events/7e37a8b9509d282b7dad2a8071cc475d5767873314aa20eb2a731971ea7d2af6";
    const voucher="3b05d0346299180752c01b3a2807bf256cb14d8c2ecaa8065d18356cefe56f29";
    await page.goto(recent+"/receipts/"+voucher);
    await label("Redeemed").waitFor();
    assert.equal(await page.locator('a[href*="d6abcabf2719ebc23bb5298c1bf224ab43bbd61fee4470ba199c1e9cd294254d"]').count(),1);
    await capture("receipt");
    assert.deepEqual(errors,[]);
    console.log("PASS",width);
    await page.close();
  }
}finally{await browser.close();}
