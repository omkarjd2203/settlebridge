import {trips} from "../app/trips";
import {sensitive,type Snapshot,type Row} from "./ledger";
import {gate} from "./triage";

function key(r:Row){
 return JSON.stringify([r.id,r.friend,r.amount,r.date,r.ready,r.label,r.recorded]);
}
// No custom rows, recorded notes, prior actions or follow-up answers in the pilot.
export function eligibleDemo(v:Omit<Snapshot,"consent">){
 const text=v.note.trim();
 const exception=/\b(?:paid|pay|payment|sent|wired|transferred|received|gave|cash|upi|counted|share|split|included|excluded|owe|owed|pending|refund|dispute|wrong|unclear|twice|duplicate|eat|attend|participate|charged|bhej\w*|diya|diye|paisa|paise|mila|nahi)\b/i;
 if(!text||!exception.test(text)||text.length>400||v.answers.length||v.events.length||v.corrections?.length||v.concern||
   gate(v)!=="review"||/^(all clear|all agree and no discrepancy|no funds|funds unavailable|can['’]t pay)[.!]?$/i.test(text)||
   sensitive(text)||/(?:\d\D{0,4}){9}|[a-zA-Z0-9_-]{24,}|[\u0000-\u001f\u007f\u200b-\u200f]|(?:https?|www)\b|\b(?:phone|mobile|bank account|upi id|card number|aadhaar|secret|passphrase|email|address|cvv)\b/i.test(text))return false;
 const d=v.role==="I owe money"?"owed":"incoming";
 return trips.some(t=>v.rows.length>0&&v.rows.every(r=>t[d].some(x=>key(r)===key(x))));
}
