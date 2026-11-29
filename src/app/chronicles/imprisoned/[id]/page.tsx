import {UnrecordedTrialPage} from '@/components/unrecorded-trials';
import {getContent} from '@/runtime/content';
export const dynamicParams=false;
export function generateStaticParams(){return Object.values(getContent().trials).filter((d:any)=>d.family==='imprisoned_god').map((d:any)=>({id:d.id}));}
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <UnrecordedTrialPage id={id}/>;}
