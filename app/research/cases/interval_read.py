"""Retrieve the currently committed events. Never edit a QML object here."""
import json

from PySide6.QtQml import qmlEngine

from lab import check
from research.cases.appointments import Event


# Use each app's own stored fields. Some apps hardcode their 60 and
# 30 minute durations. Verify those lengths separately from the displayed times.
READ = {
    'strip': """
        const items = w.dates.map((day,i) =>
            [day,w.starts[i],w.starts[i]+60,w.story,w.place(day)]);
        if (w.hasCall) items.push([11,w.callAt,w.callAt+30,w.phoneName,""]);
        return items;
    """,
    'ledger': """
        const items = w.dates.map((day,i) =>
            [day,w.saved.starts[i],w.saved.starts[i]+60,w.book,w.locationName(i)]);
        if (w.callSet) items.push([w.dates[w.monday],w.saved.phone,w.saved.phone+30,w.talk,""]);
        return items;
    """,
    'slots': """
        return w.events.map(e => [e.day,e.start*30,(e.start+e.span)*30,e.name,e.place]);
    """,
    'ribbon': """
        return w.entries.map(e => [e.day,e.start,e.start+e.length,e.name,e.call ? "" : e.place]);
    """,
    'spread': """
        const items = w.days.map(day =>
            [day,w.starts[day],w.starts[day]+60,w.book,w.place(day)]);
        if (w.booked) items.push([11,w.callTime,w.callTime+30,w.phoneTitle,""]);
        return items;
    """,
    'slip': """
        const items = [];
        for (const d of w.readings) {
            for (const e of w.events(d)) {
                items.push([d,e.start,e.start+e.minutes,e.name,e.call ? "" : e.place]);
            }
        }
        return items;
    """,
}


def value(window, expression):
    engine = qmlEngine(window)
    program = engine.evaluate("(function(w) {return JSON.stringify((function(){" +
                              expression + "})());})")
    check(program.isCallable(), program.toString())
    result = program.call([engine.newQObject(window)])
    check(not result.isError() and result.isString(), result.toString())
    return json.loads(result.toString())


def read(window, style):
    return tuple(sorted(Event(*raw) for raw in value(window, READ[style])))
