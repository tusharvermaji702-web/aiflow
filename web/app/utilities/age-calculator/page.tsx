"use client";

import { useState } from "react";
import UtilityShell, { ResultBox, inputStyle } from "@/components/UtilityShell";

function calcAge(birth: Date, today: Date) {
  let years = today.getFullYear() - birth.getFullYear();
  let months = today.getMonth() - birth.getMonth();
  let days = today.getDate() - birth.getDate();
  if (days < 0) {
    months -= 1;
    days += new Date(today.getFullYear(), today.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const totalDays = Math.floor((today.getTime() - birth.getTime()) / 86400000);
  const next = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
  if (next < new Date(today.getFullYear(), today.getMonth(), today.getDate())) next.setFullYear(today.getFullYear() + 1);
  const untilBirthday = Math.ceil((next.getTime() - today.getTime()) / 86400000);
  return { years, months, days, totalDays, untilBirthday };
}

export default function AgeCalculator() {
  const [dob, setDob] = useState("");
  const birth = dob ? new Date(dob + "T00:00:00") : null;
  const today = new Date();
  const valid = birth && !isNaN(birth.getTime()) && birth <= today;
  const r = valid && birth ? calcAge(birth, today) : null;

  return (
    <UtilityShell title="Age Calculator" description="Enter a date of birth to see an exact age.">
      <div className="field">
        <label htmlFor="dob">Date of birth</label>
        <input id="dob" type="date" value={dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDob(e.target.value)} style={inputStyle} />
      </div>
      {dob && !valid && <p style={{ marginTop: 12, color: "#8a3a3a", fontSize: 14 }}>Please choose a date that is not in the future.</p>}
      {r && (
        <ResultBox>
          <p style={{ fontSize: 22, fontWeight: 600 }}>{r.years} years, {r.months} months, {r.days} days</p>
          <p style={{ fontSize: 14, marginTop: 6 }}>That is {r.totalDays.toLocaleString()} days in total.</p>
          <p style={{ fontSize: 14, marginTop: 4 }}>
            {r.untilBirthday === 0 ? "Happy birthday today!" : `Next birthday in ${r.untilBirthday} days.`}
          </p>
        </ResultBox>
      )}
    </UtilityShell>
  );
}
