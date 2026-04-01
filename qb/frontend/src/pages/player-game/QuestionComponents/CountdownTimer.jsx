import { useState, useEffect, useRef } from "react";
import "../PlayerQuestionPage.css";

export default function CountdownTimer({
  duration,
  startTime,
  onTimeUp,
  autoFire = true,
}) {
  const [timeLeft, setTimeLeft] = useState(duration ?? 0);
  const hasFiredRef = useRef(false);
  const onTimeUpRef = useRef(onTimeUp);

  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  }, [onTimeUp]);

  useEffect(() => {
     console.log("CountdownTimer effect ran", { duration, startTime, autoFire });
    if (duration == null || !startTime) return;

    const startMs = new Date(startTime).getTime();
    if (Number.isNaN(startMs)) {
      console.error("Invalid startTime:", startTime);
      return;
    }

    hasFiredRef.current = false;

    function tick() {
      const elapsed = (Date.now() - startMs) / 1000;
      const remaining = Math.max(0, duration - elapsed);

      setTimeLeft(Math.ceil(remaining));

      if (autoFire && remaining <= 0 && !hasFiredRef.current) {
        hasFiredRef.current = true;
        onTimeUpRef.current?.();
      }
    }

    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [duration, startTime, autoFire]);

  if (duration == null || !startTime) return null;

  const pct = duration > 0 ? Math.max(0, (timeLeft / duration) * 100) : 0;

  console.log("CountdownTimer render", { duration, startTime });

  return (
    <div className="countdown-timer">
      <span className="countdown-number">{timeLeft}</span>
      <div className="countdown-track">
        <div className="countdown-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}