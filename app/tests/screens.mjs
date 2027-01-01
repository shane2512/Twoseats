import {chromium} from "playwright-core";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {eventClosed} from "./event-window.mjs";

// Public records from the six-wallet walkthrough in BUILD_REPORT.md. All reads go to the real app.
const id="67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924";
const voucher="cc4e0238ec2cae975907146688843b9c2fbed79b2b2d12a708bac5186b1904be";
const community="8a8394cb2a40d5b78ea00d991d4736d7d72126ca8a7237e30c3d05dded543fb8";
const base="/events/"+id;
const routes={
  events:"/events",create:"/events/new",overview:base,manage:base+"/manage",fund:base+"/fund",
  registration:base+"/communities/new",review:base+"/communities/review",
  members:base+"/communities/"+community+"/manage",join:base+"/join",matches:base+"/matches",
  pair:base+"/pairs/"+voucher,voucher:base+"/vouchers/"+voucher,redeem:base+"/vouchers/"+voucher+"/redeem",
  reclaim:base+"/reclaim",receipt:base+"/receipts/"+voucher,help:"/help"
};
const browser=await chromium.launch({channel:process.env.TWOSEATS_BROWSER || "chrome"});
const failures=[];
try{
  const page=await browser.newPage({baseURL:process.env.TWOSEATS_TEST_ORIGIN || "http://127.0.0.1:3000",reducedMotion:"reduce",permissions:["clipboard-read","clipboard-write"]});
  page.setDefaultTimeout(16000);
  if(process.env.TWOSEATS_TEST_ORIGIN) page.setDefaultNavigationTimeout(60000);
  page.on("pageerror",e=>failures.push(e.message));
  const consoleErrors=[];
  page.on("console",m=>{if(m.type()==="error") consoleErrors.push({url:m.location().url,message:m.text()});});
  const button=name=>page.getByRole("button",{name,exact:true});
  const capture=async(name,width)=>{
    if(!process.argv.includes("--capture"))return;
    await page.screenshot({fullPage:name!=="wallet",path:fileURLToPath(new URL("../../evidence/screens/after-"+name+"-"+width+".png",import.meta.url))});
  };
  for(const [name,route] of Object.entries(routes)){
    try {
      await page.setViewportSize({width:1280,height:800});
      await page.goto(route);
      await page.locator(".screen h1").waitFor();
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForLoadState("networkidle");
      if(["voucher","redeem","receipt"].includes(name)){
        await page.getByText("Redeemed",{exact:true}).first().waitFor();
        assert.equal(await button("Review redemption").count(),0);
      }
      if(name==="pair") await page.getByText("Accepted",{exact:true}).first().waitFor();
      if(name==="overview") await page.getByText("Voucher price",{exact:true}).waitFor();
      if(name==="manage") await page.getByText("Paid to vendor",{exact:true}).waitFor();
      if(name==="fund") await page.getByText("Available",{exact:true}).waitFor();
      if(name==="reclaim") await page.getByText("Recipient",{exact:true}).waitFor();
      assert.equal(await button("Connect wallet").count(),1);
      assert.equal(await button("Profile").count(),1);
      for(const width of [1280,360,320]){
        await page.setViewportSize({width,height:800});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"horizontal overflow at "+width);
        if(width<=600)assert.ok(await page.locator(".actions > a.button > span").evaluateAll(icons=>icons.every(icon=>{
          const box=icon.parentElement.getBoundingClientRect(), circle=icon.getBoundingClientRect();
          const arrow=icon.querySelector("svg").getBoundingClientRect();
          return Math.abs(circle.left-box.left-4)<1 && Math.abs(circle.top+circle.bottom-box.top-box.bottom)<2 &&
            Math.abs(arrow.left+arrow.right-circle.left-circle.right)<2 && Math.abs(arrow.top+arrow.bottom-circle.top-circle.bottom)<2;
        })),"misaligned arrow at "+width);
        if(width!==320) await capture(name,width);
      }
      if(name==="events"){
        assert.equal(await button("Active").getAttribute("aria-pressed"),"true");
        const cards=page.locator("#communities li.stack");
        assert.equal(await cards.getByText("Closed",{exact:true}).count(),0);
        for(const card of await cards.all()){
          const href=await card.getByText("View event",{exact:true}).getAttribute("href");
          assert.equal(await card.getByText("Create community",{exact:true}).getAttribute("href"),href+"/communities/new");
        }
        if(await cards.count()){
          const first=cards.first();
          const href=await first.getByText("View event",{exact:true}).getAttribute("href");
          const metadata=page.waitForResponse(r=>/\/api\/metadata\/[a-f0-9]{64}$/.test(r.url()));
          await first.getByText("Create community",{exact:true}).click();
          await button("Choose wallet").waitFor();
          const response=await metadata;
          if(response.status()===404 && new URL(page.url()).hostname==="127.0.0.1"){
            // Events created on the public host have no description in the separate local database.
            assert.deepEqual(await response.json(),{error:"Metadata not found."});
            assert.equal(await page.locator(".mast p").innerText(),"Event "+href.split("/").at(-1).slice(0,10)+"…");
            console.log("PASS missing local description displays the event ID");
          }else assert.equal(response.status(),200);
          await button("Copy registration link").click();
          await page.getByText("Link copied.",{exact:true}).waitFor();
          assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),new URL(href+"/communities/new",page.url()).href);
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
          await page.goto(href);
          assert.equal(await page.getByText("Create community",{exact:true}).getAttribute("href"),href+"/communities/new");
          await page.goto("/events");
          console.log("PASS active community registration and share link");
        }else console.log("No active listing. Community registration NOT VERIFIED.");
        await button("Closed").click();
        assert.equal(await cards.getByText("Create community",{exact:true}).count(),0);
        await button("Active").click();
        const known=page.locator("li").filter({has:page.locator('a[href="'+base+'"]')}).first();
        const groups=known.getByRole("button",{name:"Approved communities"});
        if(await groups.count()){
          await groups.click();
          await known.getByText("Alpha",{exact:true}).waitFor();
          await known.getByText("Beta",{exact:true}).waitFor();
          await known.getByRole("button",{name:"Hide communities"}).click();
          assert.equal(await groups.getAttribute("aria-expanded"),"false");
        }
        if(await button("Show more events").count()){
          const count=await page.getByText("View event",{exact:true}).count();
          await button("Show more events").click();
          assert.ok(await page.getByText("View event",{exact:true}).count()>count);
        }
        await button("Open").click();
        assert.equal(await button("Open").getAttribute("aria-pressed"),"true");
        await page.locator("#event-id").fill("incomplete");
        await button("Open event").click();
        await page.locator("#id-error").waitFor();
        await page.locator("#event-id").fill(id);
        await button("Open event").click();
        await page.waitForURL("**"+base);
      }
      if(name==="create"){
        await button("Connect wallet").click();
        await page.getByRole("button",{name:/Browser wallet/}).waitFor();
        await capture("wallet",320);
        await page.getByRole("button",{name:/Mobile wallet/}).click();
        if(page.url().startsWith("https://")){
          await page.getByAltText("WalletConnect pairing code").waitFor({timeout:30000});
          const launch=page.getByRole("link",{name:"Open Varial"});
          await launch.waitFor();
          assert.ok(await launch.evaluate(a=>{
            const link=new URL(a.href);
            return link.protocol==="freighterwallet:" && link.host==="wc-redirect" && link.pathname==="/wc" &&
              /^wc:[a-f0-9]{64}@2\?/.test(link.searchParams.get("uri")) && a.referrerPolicy==="no-referrer";
          }),"Missing Varial handoff");
          await page.getByRole("button",{name:"Cancel connection"}).click();
          await launch.waitFor({state:"detached"});
          await page.waitForFunction(()=>!document.querySelector('[alt="WalletConnect pairing code"]'));
        } else await page.getByRole("dialog").getByText(/^Mobile wallet connection (is not configured|requires the published HTTPS site)\.$/).waitFor();
        await page.getByRole("button",{name:/Browser wallet/}).click();
        await page.getByRole("dialog").getByText(/extension enabled/).waitFor();
        await page.keyboard.press("Escape");
        assert.ok(await button("Connect wallet").evaluate(el=>el===document.activeElement));
      }
      if(name==="matches"){
        await button("Sign in to find people").click();
        await page.getByRole("dialog").waitFor();
        await page.keyboard.press("Escape");
      }
      if(name==="join" && await eventClosed(id)){
        await page.getByText("Event closed",{exact:true}).waitFor();
        assert.equal(await page.locator("#community-id").count(),0);
        assert.equal(await button("Choose wallet").count(),0);
        console.log("Closed event confirmed on Testnet. Open join is not verified here.");
      } else if(name==="review"||name==="join"){
        await page.locator("#community-id").fill(community);
        await button(name==="review"?"Look up community":"Find community").click();
        await page.getByText(/Admin.*G[A-Z2-7]{55}/).first().waitFor();
      }
      if(name==="receipt"){
        await page.reload();
        await page.getByText("Redeemed",{exact:true}).waitFor();
        console.log("Recent transaction links",await page.locator('a[href*="stellar.expert"]').evaluateAll(links=>links.map(a=>a.href)));
      }
      console.log("PASS",name);
    } catch(e){failures.push(name+" "+e.message);console.error(name,e.message);}
  }
  await page.goto("/events/invalid/join");
  await page.getByText("Invalid event ID").waitFor();
  // A fresh SQLite database lacks public descriptions on several routes.
  // Require the API's exact missing-record response, even on repeated reads.
  for(const error of consoleErrors){
    if(/^http:\/\/127\.0\.0\.1:\d+\/api\/metadata\/[a-f0-9]{64}$/.test(error.url) &&
       error.message.startsWith("Failed to load resource: the server responded with a status of 404")){
      const response=await page.request.get(error.url);
      assert.equal(response.status(),404);
      assert.deepEqual(await response.json(),{error:"Metadata not found."});
    }else failures.push(error);
  }
  assert.deepEqual(failures,[]);
}finally{await browser.close();}
