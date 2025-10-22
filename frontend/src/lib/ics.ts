function pad(n: number) { return String(n).padStart(2, "0") }

export function toICSDate(dateISO: string, time?: string) {
  const [year, month, day] = dateISO.split('-').map(Number);
  
  let hours = 9, minutes = 0;
  
  if (time) {
    const m = time.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*([ap]m)$/i);
    if (m) {
      hours = parseInt(m[1], 10);
      minutes = m[2] ? parseInt(m[2], 10) : 0;
      const ap = m[3].toLowerCase();
      if (ap === "pm" && hours < 12) hours += 12;
      if (ap === "am" && hours === 12) hours = 0;
    }
  }
  
  const localDate = new Date(year, month - 1, day, hours, minutes);
  const utcDate = new Date(localDate.getTime() + (localDate.getTimezoneOffset() * 60000));
  
  const y = utcDate.getUTCFullYear();
  const m = pad(utcDate.getUTCMonth() + 1);
  const d = pad(utcDate.getUTCDate());
  const h = pad(utcDate.getUTCHours());
  const min = pad(utcDate.getUTCMinutes());
  
  return `${y}${m}${d}T${h}${min}00Z`;
}

export function toICSDateAllDay(dateISO: string) {
  const [year, month, day] = dateISO.split('-').map(Number);
  return `${year}${pad(month)}${pad(day)}`;
}

export function buildTaskICS(task: { title?: string; dueDate?: string; startTime?: string; endTime?: string; note?: string; course?: string; }) {
  const uid = crypto.randomUUID();
  const now = new Date();
  const dtstamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth()+1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const summary = task.course ? `${task.course}: ${task.title}` : task.title;
  const desc = (task.note || "").replace(/\n/g, "\\n");

  let body = `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//DeadlineDigest//EN\nBEGIN:VEVENT\nUID:${uid}\nDTSTAMP:${dtstamp}\nSUMMARY:${summary}\nDESCRIPTION:${desc}\n`;

  if (!task.startTime && !task.endTime) {
    const dtstart = toICSDateAllDay(task.dueDate || new Date().toISOString().split('T')[0]);
    body += `DTSTART;VALUE=DATE:${dtstart}\nDTEND;VALUE=DATE:${dtstart}\n`;
  } else {
    const dtstart = toICSDate(task.dueDate || new Date().toISOString().split('T')[0], task.startTime);
    const dtend = task.endTime ? toICSDate(task.dueDate || new Date().toISOString().split('T')[0], task.endTime) : dtstart;
    body += `DTSTART:${dtstart}\nDTEND:${dtend}\n`;
  }

  body += `END:VEVENT\nEND:VCALENDAR\n`;
  return body;
}

export function buildCourseICS(courseCode: string, tasks: Array<any>) {
  const events = tasks.map((t) => {
    let dtstart, dtend;
    
    if (!t.startTime && !t.endTime) {
      dtstart = toICSDateAllDay(t.dueDate);
      dtend = dtstart;
    } else {
      dtstart = toICSDate(t.dueDate, t.startTime);
      dtend = t.endTime ? toICSDate(t.dueDate, t.endTime) : dtstart;
    }
    
    const summary = `${courseCode}: ${t.title}`;
    const desc = t.note ? t.note.replace(/\n/g, "\\n") : "";
    const uid = crypto.randomUUID();
    const dtstamp = toICSDate(new Date().toISOString().split('T')[0], "12:00 pm");
    
    return `BEGIN:VEVENT\nUID:${uid}\nDTSTAMP:${dtstamp}\nDTSTART:${!t.startTime && !t.endTime ? `;VALUE=DATE:${dtstart}` : dtstart}\nDTEND:${!t.startTime && !t.endTime ? `;VALUE=DATE:${dtend}` : dtend}\nSUMMARY:${summary}\nDESCRIPTION:${desc}\nEND:VEVENT`;
  }).join("\n");

  return `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//DeadlineDigest//EN\n${events}\nEND:VCALENDAR\n`;
}

export function downloadICS(filename: string, ics: string) {
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
