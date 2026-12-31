import {tester,availableTester} from "../../../../lib/tester";
export async function POST(req:Request){
 const c=tester(req);
 const ok=!!c&&await availableTester(c);
 return Response.json({ok},{status:ok?200:403,headers:{"Cache-Control":"no-store"}});
}
