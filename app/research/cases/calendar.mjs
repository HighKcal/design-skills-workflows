/** Real time-grid views, synthetic appointments. No Google or Apple service is involved. */
import { fileURLToPath } from 'node:url';
import { mobile } from '../mobile.mjs';

const documentSource = `<!doctype html>
<html lang="ko">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>짧은 두 일정 사이</title>
<style>
body { margin:12px; font:14px/1.35 "Noto Sans CJK KR", sans-serif; color:#163632 }
.calendar .fc-timegrid-slot { height:var(--slot) }
</style>
<main class="calendar"><div id="grid"></div></main></html>`;

export async function openCalendar(browser, width = 360) {
  const client = await mobile(browser, documentSource, { width, height: 568 });
  for (const name of ['core', 'daygrid', 'timegrid']) {
    const script = new URL(`../../node_modules/@fullcalendar/${name}/index.global.min.js`, import.meta.url);
    await client.page.addScriptTag({ path: fileURLToPath(script) });
  }
  return client;
}

export const endings = ['13:59', '14:00', '14:01'];

export async function render(page, end, {
  pixels = 1, minimum, overlap = true, displayEnd, start = '13:50',
} = {}) {
  return page.evaluate(async ({ pixels, minimum, overlap, displayEnd, start, end }) => {
    window.calendar?.destroy();
    window.pressed = [];
    const host = document.querySelector('#grid');
    host.style.setProperty('--slot', (30 * pixels) + 'px');
    const prefix = '2026-12-03T';
    const clock = { hour: '2-digit', minute: '2-digit', hour12: false };
    const app = window.calendar = new FullCalendar.Calendar(host, {
      initialView: 'timeGridDay', initialDate: '2026-12-03', headerToolbar: false,
      dayHeaders: false, allDaySlot: false, height: 'auto', slotMinTime: '13:30:00',
      slotMaxTime: '15:00:00', slotDuration: '00:30:00', slotEventOverlap: overlap,
      ...(minimum == null ? {} : { eventMinHeight: minimum }),
      ...(displayEnd == null ? {} : { displayEventEnd: displayEnd }),
      slotLabelFormat: clock, eventTimeFormat: clock,
      eventDidMount: ({ event, el }) => { el.dataset.appointment = event.id; },
      eventClick: ({ event }) => { window.pressed.push([event.id, event.endStr.slice(11, 16)]); },
      events: [
        { id: 'a', title: '도면 확인', start: prefix + start, end: prefix + end },
        { id: 'b', title: '실측', start: prefix + '14:00', end: prefix + '14:30' },
      ],
    });
    app.render();
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    const read = id => {
      const link = host.querySelector('[data-appointment="' + id + '"]');
      const harness = link.closest('.fc-timegrid-event-harness').getBoundingClientRect();
      const button = link.getBoundingClientRect();
      const title = link.querySelector('.fc-event-title');
      const range = document.createRange();
      range.selectNodeContents(title);
      const box = range.getBoundingClientRect();
      return {
        y: harness.top, bottom: harness.bottom, width: harness.width,
        hitHeight: button.height, time: link.querySelector('.fc-event-time').textContent,
        titleInside: box.top >= button.top && box.bottom <= button.bottom,
      };
    };
    const a = read('a'), b = read('b');
    return {
      version: FullCalendar.version, px: host.querySelector('.fc-timegrid-slot').getBoundingClientRect().height / 30,
      minimum: app.getOption('eventMinHeight'), a, b, gap: b.y - a.bottom,
      paintedGap: b.y - a.y - a.hitHeight,
    };
  }, { pixels, minimum, overlap, displayEnd, start, end });
}

export async function pressBoth(page) {
  for (const id of ['a', 'b']) {
    const link = page.locator(`[data-appointment="${id}"]`);
    const r = await link.boundingBox();
    await page.touchscreen.tap(r.x + r.width / 4, r.y + r.height / 2);
  }
  return page.evaluate(() => window.pressed);
}
