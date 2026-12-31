const assert = require('node:assert/strict');
const {Keypair, TransactionBuilder, Networks, scValToNative, xdr} = require('@stellar/stellar-sdk');
const {Server} = require('@stellar/stellar-sdk/rpc');
const {Client} = require('../.test-build/stellar/v2/client.js');
(async () => {
 const hash='04cf2696e0dd3ae3456771a675c5437fc91d4736fbbb4ace046930cf897005b5';
 const account='GB4QFT3VX7E4BMA5LDDLSECRE7BZDH4QWYWB5TPY7LEBHATVDV6QNXJR';
 const contract='CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV';
 const id='b8fafc7b24662407fbe6ef271b8471dcc4ee03798b05fa450ccaa289d22f8a63';
 const rpc=new Server('https://soroban-testnet.stellar.org');
 const result=await rpc.getTransaction(hash);
 assert.equal(result.status,'SUCCESS'); assert.equal(result.ledger,6524717);
 const tx=TransactionBuilder.fromXDR(result.envelopeXdr.toXDR('base64'),Networks.TESTNET);
 assert.equal(tx.source,account); assert.equal(Buffer.from(tx.hash()).toString('hex'),hash);
 assert(tx.signatures.some(s=>Keypair.fromPublicKey(account).verify(tx.hash(),s.signature)));
 assert.equal(Buffer.from(scValToNative(result.returnValue)).toString('hex'),id);
 const client=new Client({contractId:contract,publicKey:account,networkPassphrase:Networks.TESTNET,rpcUrl:'https://soroban-testnet.stellar.org'});
 const event=(await client.read_event({event_id:Buffer.from(id,'hex')})).result.unwrap();
 assert.equal(event.organizer,account); assert.equal(event.vendor,'GDQT7ZBUNTQ7HJH5BLTCJI7VXSNW5KQRCMQ7EJIVAW2GXPIQEE3W2SCU');
 assert.equal(event.price,10000000n); assert.equal(event.funded,0n);
 console.log(JSON.stringify({status:result.status,ledger:result.ledger,hash,event:id,organizer:event.organizer,vendor:event.vendor,price:String(event.price),funded:String(event.funded),fee:String(result.resultXdr.feeCharged),signatureVerified:true}));
})().catch(e=>{console.error(e);process.exitCode=1});





