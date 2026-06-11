import { CalendarDays, Send } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { createBooking, getAvailability } from "../../api/client";
import { SectionHeader } from "../../components/SectionHeader";

const NOTES_MAX_LENGTH = 200;
const NOTES_WARNING_THRESHOLD = 10;

const initialForm = {
  clientName: "",
  phone: "",
  packageId: "",
  photographerId: "",
  date: "",
  time: "",
  notes: "",
};

export function ScheduleBooking({ packages, photographers }) {
  const [form, setForm] = useState(initialForm);
  const [slots, setSlots] = useState([]);
  const [status, setStatus] = useState("");
  const [statusType, setStatusType] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const activePhotographer = useMemo(
    () => photographers.find((item) => item.id === form.photographerId),
    [form.photographerId, photographers],
  );

  const notesLength = form.notes.length;
  const notesRemaining = NOTES_MAX_LENGTH - notesLength;
  const isNotesOverLimit = notesLength > NOTES_MAX_LENGTH;
  const isNotesWarning = notesRemaining <= NOTES_WARNING_THRESHOLD && notesRemaining >= 0;
  const isSubmitDisabled = submitting || isNotesOverLimit;

  useEffect(() => {
    if (!form.photographerId || !form.date) {
      setSlots([]);
      return;
    }

    getAvailability(form.photographerId, form.date)
      .then((data) => setSlots(data.slots))
      .catch(() => setSlots([]));
  }, [form.photographerId, form.date]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value, ...(field === "date" ? { time: "" } : {}) }));
    if (status) {
      setStatus("");
      setStatusType("");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSubmitting(true);
    setStatus("");
    setStatusType("");

    try {
      const booking = await createBooking(form);
      setStatus(`预约已提交：${booking.date} ${booking.time}，状态为${booking.status}。`);
      setStatusType("success");
      setForm(initialForm);
      setSlots([]);
    } catch (error) {
      setStatus(error.message);
      setStatusType("error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section booking-section" id="booking">
      <SectionHeader
        eyebrow="摄影师档期预约"
        title="选择摄影师、日期与时间"
        description="提交后后端会校验套餐、摄影师和可预约时间。"
      />

      <div className="booking-layout">
        <div className="photographer-list">
          {photographers.map((item) => (
            <button
              className={`photographer-card ${form.photographerId === item.id ? "active" : ""}`}
              key={item.id}
              onClick={() => updateField("photographerId", item.id)}
              type="button"
            >
              <img src={item.avatar} alt={item.name} />
              <span>
                <strong>{item.name}</strong>
                <small>{item.title}</small>
              </span>
              <em>{item.availableDates.length} 天可约</em>
            </button>
          ))}
        </div>

        <form className="booking-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              客户姓名
              <input value={form.clientName} onChange={(event) => updateField("clientName", event.target.value)} required />
            </label>
            <label>
              联系电话
              <input value={form.phone} onChange={(event) => updateField("phone", event.target.value)} required />
            </label>
            <label>
              拍摄套餐
              <select value={form.packageId} onChange={(event) => updateField("packageId", event.target.value)} required>
                <option value="">请选择套餐</option>
                {packages.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              拍摄日期
              <select
                value={form.date}
                onChange={(event) => updateField("date", event.target.value)}
                required
                disabled={!activePhotographer}
              >
                <option value="">请选择日期</option>
                {activePhotographer?.availableDates.map((date) => (
                  <option value={date} key={date}>
                    {date}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="slot-panel">
            <span>
              <CalendarDays size={18} />
              可选时间
            </span>
            <div className="slot-list">
              {slots.length ? (
                slots.map((slot) => (
                  <button
                    className={form.time === slot ? "slot active" : "slot"}
                    key={slot}
                    onClick={() => updateField("time", slot)}
                    type="button"
                  >
                    {slot}
                  </button>
                ))
              ) : (
                <small>选择摄影师和日期后显示时间</small>
              )}
            </div>
          </div>

          <label>
            拍摄备注
            <textarea
              value={form.notes}
              onChange={(event) => updateField("notes", event.target.value)}
              rows="3"
              maxLength={NOTES_MAX_LENGTH}
              className={isNotesOverLimit ? "textarea-error" : ""}
              placeholder={`请输入拍摄备注，最多 ${NOTES_MAX_LENGTH} 字`}
            />
            <span
              className={`char-counter ${
                isNotesOverLimit ? "char-counter-error" : isNotesWarning ? "char-counter-warning" : ""
              }`}
            >
              {isNotesOverLimit
                ? `已超出 ${notesLength - NOTES_MAX_LENGTH} 字`
                : isNotesWarning
                  ? `剩余 ${notesRemaining} 字，即将达到限制`
                  : `剩余 ${notesRemaining} 字`}
            </span>
          </label>

          <button className="button button-primary" disabled={isSubmitDisabled} type="submit">
            <Send size={18} />
            {submitting ? "提交中" : isNotesOverLimit ? "备注字数超限" : "提交预约"}
          </button>
          {status && (
            <div className={`notice ${statusType === "error" ? "notice-error" : statusType === "success" ? "notice-success" : ""}`}>
              {status}
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
