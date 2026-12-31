import {Screen} from "../../../../components/screen";
import Registrations from "./registrations";

export default async function ReviewCommunity({params}: {params:Promise<{id:string}>}) {
  const {id}=await params;
  return <Screen title="Review communities" label="Organizer · 03 / 03" back={["/events/"+id+"/manage","Dashboard"]} lead="Check the admin wallet with the group before approving. A wallet alone cannot verify identity." art={3}>
    <Registrations id={id}/>
  </Screen>;
}
