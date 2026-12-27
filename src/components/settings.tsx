"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useGame } from "../runtime/game-context";
import { useSettings } from "../runtime/settings-context";
import { Icon, Modal } from "./ui";
import { GamepadNavigation } from "./gamepad-navigation";
import { PromotionEditor } from "./promotion-editor";
import { GamepadEditor } from "./gamepad-editor";
import { SwitchProfileButton } from "./profiles";
import { BrandLogo } from "./brand-logo";

const autoTactics = [
  {id: "safe", label: "An toàn", note: "Dựng khiên sớm, cứu đồng đội và giữ MP."},
  {id: "balanced", label: "Cân bằng", note: "Dùng buff, sát thương và bảo vệ theo tình hình."},
  {id: "all_in", label: "Dồn sát thương", note: "Ưu tiên buff tấn công và tung chiêu mạnh. Chấp nhận rủi ro cao hơn."},
] as const;

function SettingsDialog() {
  const { audio, entered, campaign, openSaveDirectory } = useGame();
  const { preferences, update, open, setOpen, connection, storageError } =
    useSettings();
  const [tab, setTab] = useState("audio");
  if (!open) return null;
  return (
    <Modal
      title="Settings"
      onClose={() => setOpen(false)}
      initialFocus=".settings-tabs [aria-selected=true]"
      footer={
        <>
          {entered && (
            <Link href="/bestiary" className="button" onNavigate={() => setOpen(false)}>
              <Icon name="book" /> Bách Khoa Quái Vật
            </Link>
          )}
          <button onClick={() => setOpen(false)}>Đóng Settings</button>
        </>
      }
    >
      <div className="settings-tabs" role="tablist" aria-label="Thiết lập">
        <button
          role="tab"
          aria-selected={tab === "audio"}
          aria-controls="settings-audio"
          onClick={() => setTab("audio")}
        >
          <Icon name="sound" />
          Âm thanh
        </button>
        <button
          role="tab"
          aria-selected={tab === "controls"}
          aria-controls="settings-controls"
          onClick={() => setTab("controls")}
        >
          <Icon name="gamepad" />
          Điều khiển
        </button>
        <button role="tab" aria-selected={tab === "appearance"} aria-controls="settings-appearance" onClick={() => setTab("appearance")}>
          <Icon name="prism" /> Giao diện
        </button>
        <button role="tab" aria-selected={tab === "combat"} aria-controls="settings-combat" onClick={() => setTab("combat")}>
          <Icon name="sword" /> Chiến đấu
        </button>
      </div>
      {tab === "audio" ? (
        <section
          id="settings-audio"
          role="tabpanel"
          className="settings-panel"
          aria-label="Âm thanh"
        >
          <div className="settings-row">
            <div>
              <h3>Nhạc nền</h3>
              <p>Nhạc quán trọ, chiến đấu và chiến thắng.</p>
            </div>
            <button
              className="audio-toggle"
              aria-pressed={preferences.musicEnabled}
              onClick={() =>
                update({
                  musicEnabled:
                    audio.blocked || audio.error
                      ? true
                      : !preferences.musicEnabled,
                })
              }
            >
              {audio.blocked || audio.error
                ? "Phát nhạc"
                : preferences.musicEnabled
                  ? "Đang bật"
                  : "Đang tắt"}
            </button>
          </div>
          <label className="settings-volume">
            Âm lượng nhạc nền{" "}
            <strong>{Math.round(preferences.musicVolume * 100)}%</strong>
            <input
              className="volume"
              type="range"
              min="0"
              max="1"
              step=".05"
              value={preferences.musicVolume}
              onChange={(event) =>
                update({ musicVolume: Number(event.target.value) })
              }
            />
          </label>
          {audio.blocked && (
            <p className="settings-notice">
              Bấm Phát nhạc để cho phép phát âm thanh.
            </p>
          )}
        </section>
      ) : tab === "controls" ? (
        <section
          id="settings-controls"
          role="tabpanel"
          className="settings-panel"
          aria-label="Điều khiển"
        >
          <fieldset>
            <legend>Phương thức điều khiển</legend>
            <div className="control-modes">
              <button
                aria-pressed={preferences.controlMode === "mouse"}
                onClick={() => update({ controlMode: "mouse" })}
              >
                <Icon name="mouse" />
                Chuột
              </button>
              <button
                aria-pressed={preferences.controlMode === "gamepad"}
                onClick={() => update({ controlMode: "gamepad" })}
              >
                <Icon name="gamepad" />
                Tay cầm Xbox
              </button>
            </div>
          </fieldset>
          <div
            className={`controller-status ${connection.supported ? "connected" : ""}`}
            role="status"
          >
            <span>
              {connection.supported
                ? "● Đã kết nối tay cầm"
                : connection.connected
                  ? "● Tay cầm chưa có bố trí nút chuẩn"
                  : "○ Chưa kết nối tay cầm"}
            </span>
            <small>
              {connection.connected
                ? connection.id
                : "Kết nối tay cầm rồi bấm một nút để nhận diện."}
            </small>
          </div>
          <label className="settings-check">
            <input
              type="checkbox"
              checked={preferences.showHints}
              onChange={(event) => update({ showHints: event.target.checked })}
            />
            Hiện hướng dẫn nút ở góc dưới bên phải
          </label>
          <label className="settings-check">
            <input
              type="checkbox"
              checked={preferences.rumble}
              onChange={(event) => update({ rumble: event.target.checked })}
            />
            Rung khi xác nhận{" "}
            <small>
              {connection.haptics ? "Tay cầm có hỗ trợ" : "Nếu tay cầm hỗ trợ"}
            </small>
          </label>
          <div
            className="controller-diagram"
            aria-label="Sơ đồ điều khiển Xbox"
          >
            {[
              ["D-pad / LS", "Di chuyển"],
              ["A", "Chọn / Xác nhận"],
              ["B", "Hủy / Trở về"],
              ["X", "Hành động phụ"],
              ["Y", "Chi tiết / Bộ lọc"],
              ["LB / RB", "Chuyển tab / đội"],
              ["RS", "Cuộn nội dung"],
              ["☰", "Settings"],
            ].map(([key, text]) => (
              <div key={key}>
                <kbd>{key}</kbd>
                <span>{text}</span>
              </div>
            ))}
          </div>
          <p className="settings-notice">
            Chuột luôn dùng được. Trong combat: A chọn chiêu → chọn mục tiêu → A
            thực hiện. B quay lại chọn chiêu.
          </p>
        </section>
      ) : tab === "combat" ? (
        <section id="settings-combat" role="tabpanel" className="settings-panel" aria-label="Chiến đấu">
          <h3>Chiến thuật AI</h3>
          <p>Áp dụng cho Tự động và Farm lặp lại trong PvE.</p>
          <div className="auto-tactics" role="group" aria-label="Chiến thuật AI">
            {autoTactics.map(({id,label,note}) => (
              <button key={id} type="button" aria-label={label} aria-describedby={"auto-tactic-"+id}
                aria-pressed={preferences.autoTactic === id} onClick={() => update({autoTactic:id})}>
                <strong>{label}</strong>
                <span id={"auto-tactic-"+id}>{note}</span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section id="settings-appearance" role="tabpanel" className="settings-panel" aria-label="Giao diện">
          <div className="settings-row"><div><h3>Nhật ký chiến đấu</h3><p>Hiện hoặc ẩn Battle Logs trong trận và ở màn kết quả.</p></div><button role="switch" aria-label="Battle Logs" aria-checked={preferences.battleLogs} onClick={()=>update({battleLogs:!preferences.battleLogs})}>{preferences.battleLogs?'Đang bật':'Đang tắt'}</button></div>
          <div className="settings-row"><div><h3>Nhật ký khám phá</h3><p>Hiện hoặc ẩn lịch sử hoạt động riêng trong phiên pháo đài.</p></div><button role="switch" aria-label="Nhật ký khám phá" aria-checked={preferences.chronicleLogs} onClick={()=>update({chronicleLogs:!preferences.chronicleLogs})}>{preferences.chronicleLogs?'Đang bật':'Đang tắt'}</button></div>
          <fieldset className="logo-style-fieldset">
            <legend>Kiểu logo</legend>
            <p>Chọn dấu ấn của hành trình. Áp dụng ngay và lưu trên thiết bị này.</p>
            <div className="logo-style-options">
              {(["en","jp"] as const).map(style=><button key={style} type="button" className="logo-style-option" aria-label={style==="en"?"EN — Logo tiếng Anh":"JP — Logo tiếng Nhật"} aria-pressed={preferences.logoStyle===style} onClick={()=>update({logoStyle:style})}>
                <BrandLogo compact variant={style}/>
                <span><strong>{style.toUpperCase()}</strong><small>{style==="en"?"Tiếng Anh":"日本語 · Tiếng Nhật"}</small></span>
              </button>)}
            </div>
          </fieldset>
        </section>
      )}
      {entered && <p>Mã save <code>{campaign.save_id}</code></p>}
      <div className="profile-dialog-actions">
        {entered && <PromotionEditor />}
        <button onClick={openSaveDirectory}>
          <Icon name="folder" /> Mở thư mục lưu dữ liệu game
        </button>
        {entered && (
          <SwitchProfileButton className="" onLeave={() => setOpen(false)} />
        )}
      </div>
      {storageError && (
        <p className="warning" role="status">
          {storageError}
        </p>
      )}
    </Modal>
  );
}
function BattleLeaveDialog() {
  const {
    pendingBattleId,
    pendingDungeon,
    content,
    cancelNewBattle,
    confirmNewBattle,
    busy,
  } = useGame();
  const router = useRouter();
  if (!pendingBattleId && !pendingDungeon) return null;
  return (
    <Modal
      title="Bắt đầu trận mới?"
      onClose={cancelNewBattle}
      footer={
        <>
          <button onClick={cancelNewBattle}>Hủy</button>
          <button
            className="gold"
            disabled={busy}
            onClick={() => {
              if (confirmNewBattle()) router.push("/battle");
            }}
          >
            Bắt đầu trận mới
          </button>
        </>
      }
    >
      <p>
        Rời trận đang chơi để bắt đầu{" "}
        <strong>
          {pendingDungeon
            ? content.dungeons[pendingDungeon.typeId].name
            : content.encounters[pendingBattleId!].name}
        </strong>
        ? Tiến độ của trận đang chơi sẽ kết thúc.
      </p>
    </Modal>
  );
}
export function ControllerLayer() {
  const { ready } = useGame();
  if (!ready) return null;
  return (
    <>
      <GamepadNavigation />
      <SettingsDialog />
      <BattleLeaveDialog />
      <GamepadEditor />
    </>
  );
}
