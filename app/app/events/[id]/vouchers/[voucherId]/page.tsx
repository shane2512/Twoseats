import VoucherScreen from "./voucher-screen";

export default async function VoucherPage({params}:{params:Promise<{id:string;voucherId:string}>}){
  return <VoucherScreen {...await params} redeem={false}/>;
}
