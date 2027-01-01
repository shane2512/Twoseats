import assert from "node:assert/strict";
import {walletActivity} from "../.test-build/server/activity.js";

// Read the confirmed public walkthrough, without connecting to or signing for any wallet.
const base="/events/67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924";
const pid="cc4e0238ec2cae975907146688843b9c2fbed79b2b2d12a708bac5186b1904be";
const roles={
  organizer:"GB4QFT3VX7E4BMA5LDDLSECRE7BZDH4QWYWB5TPY7LEBHATVDV6QNXJR",
  vendor:"GAV663NW44P3Z3W77LTZSVP3OZ3MYKYHYEAFH7PUU4TUHTTAHHGJC2BN",
  Alpha:"GAKH7W2CQIOGACPPVPEKQXUDS4SPNOEPS5WEFP7UPQYPUHECJVPT4REV",
  Beta:"GBC3ELR72GIAGNDRJSDNDKUQZFQZYFQGKGI22QU4G4XCHAADVCP7IOGI",
  sent:"GAO2DKYKDPBD2HBF3YQ5OUIG2VW6SAG3OISNBIGBRHKXGHANEFYG4PPC",
  incoming:"GALAS3T5OBCIBE4CEGRA2ASW3WUQACUMXETTMLDTHYTFXUOLHMSUXJDU"
};
for(const [role,address] of Object.entries(roles)){
  const {lists,partial,ledger}=await walletActivity(address);
  assert.equal(partial,false);
  assert.equal(lists.events.filter(e=>e.href===base).length,1);
  for(const direction of ["sent","incoming"]){
    const match=lists[direction].find(e=>e.href===base+"/pairs/"+pid);
    assert.equal(match?.status,direction===role?"Accepted":undefined);
  }
  const voucher=lists.vouchers.find(e=>e.href===base+"/vouchers/"+pid);
  const attendee=role==="sent"||role==="incoming";
  assert.equal(voucher?.status,attendee||role==="vendor"?"Redeemed":undefined);
  if(voucher)assert.match(voucher.detail,/1\.0000000 test XLM/);
  assert.equal(lists.joined.some(e=>e.href===base),attendee);
  const community=lists.communities.find(e=>e.href.startsWith(base+"/"));
  if(community)assert.equal(community.closed,lists.events.find(e=>e.href===base).status==="Closed");
  if(attendee)assert.equal(community.title,role==="sent"?"Alpha":"Beta");
  if(role==="Alpha"||role==="Beta"){
    assert.equal(community.title,role);
    assert.match(community.href,/\/manage$/);
  }
  console.log(role,"PASS at ledger",ledger);
}
