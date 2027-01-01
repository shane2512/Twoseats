import type {Coverage} from "../../lib/server/activity-index";

export function CoverageNote({coverage}:{coverage:Coverage}){
  const gap=coverage.gaps[0];
  return <p role={coverage.complete?"status":"alert"}>
    {coverage.checked?"History checked "+new Date(coverage.checked*1000).toUTCString()+". ":"History unavailable. "}
    {coverage.head>0 && <>Contiguous through ledger {coverage.through} of {coverage.head}. </>}
    {gap && <>Missing ledgers {gap[0]}–{gap[1]}{coverage.gaps.length>1?" and other ranges":""}. </>}
    {!coverage.complete && "This list is incomplete. Use a direct lookup or refresh."}
  </p>;
}
