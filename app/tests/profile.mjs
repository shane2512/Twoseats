import {chromium} from "playwright-core";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";

const baseURL=process.env.TWOSEATS_TEST_ORIGIN || "http://127.0.0.1:3000";
const labels=["My Events","Incoming invitations","Sent invitations","My Vouchers","My Communities","Joined events"];
const browser=await chromium.launch({channel:process.env.TWOSEATS_BROWSER || "chrome"});
try{
  const page=await browser.newPage({baseURL,reducedMotion:"reduce"});
  page.setDefaultTimeout(8000);
  if(process.env.TWOSEATS_TEST_ORIGIN) page.setDefaultNavigationTimeout(60000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
  const api=await page.request.get("/api/activity",{headers:{"X-Wallet":"GAO2DKYKDPBD2HBF3YQ5OUIG2VW6SAG3OISNBIGBRHKXGHANEFYG4PPC"}});
  assert.equal(api.status(),401);
  assert.match(api.headers()["cache-control"],/no-store/);
  const icon=page.getByRole("button",{name:"Profile",exact:true});
  const menu=page.locator("#profile-menu");
  const capture=async(name,width)=>{
    if(process.argv.includes("--capture") && [1280,360].includes(width))await page.screenshot({
      path:fileURLToPath(new URL("../../evidence/screens/profile-"+name+"-"+width+".png",import.meta.url))
    });
  };
  for(const [width,height] of [[1280,800],[360,800],[320,640],[844,390],[401,800],[431,800],[901,800]]){
    await page.setViewportSize({width,height});
    await page.goto("/");
    await page.waitForSelector(".ts-home[data-ready]");
    await page.evaluate(()=>document.fonts.ready);
    const logo=await page.locator(".home-mark").boundingBox();
    const nav=await page.locator(".home-nav").boundingBox();
    assert.ok(logo.x+logo.width<=nav.x,"logo overlapped at "+width);
    const iconWidth=await icon.locator("svg").boundingBox();
    assert.ok(iconWidth.width>=20);
    await icon.focus();
    await page.keyboard.press("Enter");
    await menu.waitFor();
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),labels[0]);
    await page.keyboard.press("Escape");
    assert.ok(await icon.evaluate(el=>document.activeElement===el));
    await icon.click();
    await capture("menu",width);
    assert.deepEqual(await menu.locator("a").allTextContents(),[...labels,"Help & privacy"]);
    await menu.getByText("My Events",{exact:true}).click();
    await page.getByRole("heading",{name:"My Events"}).waitFor();
    const brand=await page.locator("header .brand").boundingBox();
    const account=await page.locator(".account").boundingBox();
    assert.ok(Math.abs(brand.y+brand.height/2-account.y-account.height/2)<3,"header wrapping at "+width);
    await capture("tabs",width);
    for(const label of labels.slice(1)){
      await icon.click();
      await menu.getByText(label,{exact:true}).click();
      await page.getByRole("heading",{name:label}).waitFor();
      if(label==="My Communities")assert.equal(await page.getByRole("link",{name:"Create community"}).getAttribute("href"),"/events#communities");
      assert.equal(await menu.isVisible(),false);
      assert.equal(await page.locator(".profile-tabs [aria-current]").textContent(),label);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await page.reload();
    await page.getByRole("heading",{name:"Joined events"}).waitFor();
    await page.locator(".profile-tabs").getByText("My Vouchers").click();
    await page.getByRole("heading",{name:"My Vouchers"}).waitFor();
    await page.getByRole("button",{name:"Choose wallet"}).click();
    await page.getByRole("dialog").getByText("Browser wallet").waitFor();
    await page.keyboard.press("Escape");
    await icon.click();
    await menu.getByText("Wallet options").click();
    await page.getByRole("dialog").getByText("Mobile wallet").waitFor();
    await page.keyboard.press("Escape");
    await icon.click();
    await page.mouse.click(3,3);
    assert.equal(await menu.isVisible(),false);
    console.log("Profile PASS",width);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
