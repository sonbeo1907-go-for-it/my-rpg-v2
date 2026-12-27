"use client";

import { useId, useState, type ComponentProps } from "react";
import { CurrencyAmount, Modal, fmt } from "./ui";

type Currency = ComponentProps<typeof CurrencyAmount>["kind"];

export function ShopExchange({
  label, accessibleLabel, title, sourceKind, sourceBalance, unitCost, targetKind, targetBalance, unitReward = 1,
  limit = Number.MAX_SAFE_INTEGER, busy, disabled = false, confirmLabel = "Xác nhận đổi", onExchange,
}: {
  label: string;
  accessibleLabel?: string;
  title: string;
  sourceKind: Currency;
  sourceBalance: number;
  unitCost: number;
  targetKind: Currency;
  targetBalance: number;
  unitReward?: number;
  limit?: number;
  busy: boolean;
  disabled?: boolean;
  confirmLabel?: string;
  onExchange: (quantity: number) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("1");
  const [exchangeFailed, setExchangeFailed] = useState(false);
  const formId = useId();
  const quantity = Number(input);
  const max = Math.min(limit, Math.floor(sourceBalance / unitCost),
    Math.floor((Number.MAX_SAFE_INTEGER - targetBalance) / unitReward));
  const isPositive = Number.isSafeInteger(quantity) && quantity > 0 &&
    Number.isSafeInteger(quantity * unitCost) && Number.isSafeInteger(quantity * unitReward);
  const canExchange = isPositive && quantity <= max && !busy && !disabled;

  function close() {
    if (!busy) setOpen(false);
  }

  return (
    <>
      <button className="gold" type="button" aria-label={accessibleLabel} disabled={busy || disabled} onClick={() => {
        setInput("1");
        setExchangeFailed(false);
        setOpen(true);
      }}>{label}</button>
      {open && (
        <Modal title={title} className="shop-exchange-dialog" initialFocus=".shop-exchange-input input"
          onClose={close} footer={
            <>
              <button type="button" disabled={busy} onClick={close}>Hủy</button>
              <button className="gold" type="submit" form={formId} disabled={!canExchange}>{confirmLabel}</button>
            </>
          }>
          <form id={formId} noValidate onSubmit={async event => {
            event.preventDefault();
            if (!canExchange) return;
            setExchangeFailed(false);
            if (await onExchange(quantity)) setOpen(false);
            else setExchangeFailed(true);
          }}>
            <div className="shop-exchange-balance">
              <span>Số dư</span>
              <CurrencyAmount kind={sourceKind} amount={sourceBalance} />
            </div>
            <div className="shop-exchange-quantity">
              <div className="shop-exchange-input">
                <label htmlFor={formId+"-qty"}>Số lượng</label>
                <div className="shop-exchange-stepper">
                  <button type="button" aria-label="Giảm số lượng" disabled={busy || max < 1 || !isPositive || quantity <= 1}
                    onClick={() => setInput(String(Math.min(max, quantity - 1)))}>−</button>
                  <input id={formId+"-qty"} type="number" inputMode="numeric" min="1" step="1" max={Math.max(1,max)}
                    disabled={busy} value={input} onChange={event => setInput(event.target.value)} />
                  <button type="button" aria-label="Tăng số lượng" disabled={busy || max < 1 || quantity >= max}
                    onClick={() => setInput(String(isPositive ? quantity + 1 : 1))}>+</button>
                </div>
              </div>
              <button type="button" disabled={busy || max < 1} onClick={() => setInput(String(max))}>Tối đa</button>
            </div>
            <small className="muted">Có thể đổi tối đa {fmt(max)} lượt.</small>
            <div className="shop-exchange-quote" aria-live="polite">
              <div><span>Chi phí</span><CurrencyAmount kind={sourceKind} amount={isPositive ? quantity * unitCost : 0} /></div>
              <div><span>Nhận</span><CurrencyAmount kind={targetKind} amount={isPositive ? quantity * unitReward : 0} /></div>
            </div>
            {exchangeFailed && <p className="warning" role="status">Đổi chưa thành công. Bạn có thể thử lại.</p>}
            {!isPositive ? <p className="warning">Nhập số nguyên dương.</p>
              : quantity > max && <p className="warning">{max===0 ? "Hiện chưa thể đổi." : "Số lượng vượt mức có thể đổi."}</p>}
          </form>
        </Modal>
      )}
    </>
  );
}
