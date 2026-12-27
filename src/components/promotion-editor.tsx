"use client";
import {useEffect, useState} from "react";
import {inRateUpGroup, promotionalBanner, rateUpGroups} from "../core/rate-up.js";
import {useGame} from "../runtime/game-context";
import {Modal} from "./ui";
import {FactionArtwork, bannerStyle} from "./rate-up-banner";

type Config = {groupId:string, featured:string[] | null};

export function PromotionEditor({onSaved}:{onSaved:(id:string)=>void}) {
  const {content, desktop, activeProfile, campaign, checkDeveloperAccess, savePromotion} = useGame();
  const id = activeProfile?.id, saveId = campaign.save_id;
  const [allowed, setAllowed] = useState("");
  const [draft, setDraft] = useState<Config|null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setDraft(null);
    if (!desktop || id == null || !saveId) return;
    let mounted = true;
    void checkDeveloperAccess(id, saveId).then(ok => {
      if (mounted) setAllowed(ok ? id + ":" + saveId : "");
    });
    return () => { mounted = false; };
  }, [desktop, id, saveId, checkDeveloperAccess]);
  if (!desktop || allowed !== id + ":" + saveId) return null;
  if (!draft) return <button className="promotion-edit" onClick={()=>{
    setDraft(content.promotion);
    setError("");
  }}>Cấu hình ghim</button>;

  const groups = rateUpGroups(content);
  const group = groups.find((g:any)=>g.id===draft.groupId);
  const preview = promotionalBanner(content,draft);
  if (!preview) return null;
  const names = (key:string)=>content.characters[key].name;
  const options = [...preview.characterPool].sort((a:string,b:string)=>names(a).localeCompare(names(b),"vi"));
  function choose(index:number, value:string) {
    const selected = [...preview.featured];
    const previous = selected.indexOf(value);
    if (previous !== -1) selected[previous] = selected[index];
    selected[index] = value;
    setDraft({groupId:group.id,featured:selected});
  }
  async function save(config:Config) {
    setPending(true);
    try {
      await savePromotion(config);
      onSaved(preview.id);
      setDraft(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally { setPending(false); }
  }
  return <Modal title="Ghim banner Chiêu Mộ" initialFocus="#promotion-group"
    onClose={()=>{if(!pending)setDraft(null);}}
    footer={<>
      <button disabled={pending} onClick={()=>setDraft(null)}>Hủy</button>
      <button className="gold" disabled={pending} onClick={()=>save(draft)}>Lưu banner ghim</button>
    </>}>
    <div className="promotion-preview" style={bannerStyle(preview)}>
      <FactionArtwork banner={preview}/>
      <strong>{group.name}</strong>
      <span>{preview.featured.map(names).join(" · ")}</span>
    </div>
    <p>Hiển thị cho mọi người chơi cùng các đợt xoay định kỳ. Dùng chung bảo hiểm nhân vật.</p>
    <fieldset className="promotion-fields" disabled={pending}>
      <label>Chủ đề
        <select id="promotion-group" value={group.id} onChange={e=>setDraft({groupId:e.target.value,featured:null})}>
          {groups.map((g:any)=><option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </label>
      <label className="promotion-default">
        <input type="checkbox" checked={draft.featured===null} onChange={e=>{
          setDraft({groupId:group.id,featured:e.target.checked ? null : [...preview.featured]});
        }}/> Dùng bộ ba mặc định
      </label>
      {["Nhân vật chính · 25%", "Đồng hành 1 · 12,5%", "Đồng hành 2 · 12,5%"].map((label,index)=>
        <label key={label}>{label}
          <select value={preview.featured[index]} disabled={!draft.featured} onChange={e=>choose(index,e.target.value)}>
            {[true,false].map(own=><optgroup key={String(own)} label={own ? group.name : "Nhân vật khác"}>
              {options.filter(key=>inRateUpGroup(content.characters[key],group)===own)
                .map(key=><option key={key} value={key}>{names(key)}</option>)}
            </optgroup>)}
          </select>
        </label>)}
      <small>Tỷ lệ trong nhóm chính thức. Chọn người đã có trong bộ ba để đổi vị trí.</small>
    </fieldset>
    {error && <p role="alert">{error}</p>}
  </Modal>;
}
