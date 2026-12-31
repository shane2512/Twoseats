import VoucherScreen from "../voucher-screen";

export default async function Redeem({params}:{params:Promise<{id:string;voucherId:string}>}){
  return <VoucherScreen {...await params} redeem/>;
}
