# SonaCue

Controls [SonaCue](https://sona-cue.com) — a QLab-style macOS live-show
playback app — over OSC.

## Setup

In SonaCue: **Settings (⌘,) → OSC** → enable "Receive OSC Commands" (note the
Listen Port) and "Send Status Feedback" (set Host = this machine, note the
Feedback Port).

In this connection's config: set **SonaCue Host**, **Command Port** = SonaCue's
Listen Port, **Feedback Port** = SonaCue's Feedback Port.

## Actions

GO · Stop · Play/Pause · Next Track · Previous Track · Panic · Select Track by
Index · GO Track by Index · Next Section · Previous Section · Jump to Section by
Index · Timecode Chase (Toggle / On / Off) · Click (Toggle / On / Off) · Show
Setlist (number or name; empty = All Cues) · Set Mode (Edit/Show) · Ready
Light: Station Ready (Toggle / Ready / Not Ready) · Ready Light: All Stations
(All Ready / None Ready) · Pads: Press a Pad (Press / Let Go / Tap) · Pads: Stop
All · Pads: Show Bank, Next Bank, Previous Bank · Pads: Fader

Chase "On" and "Toggle" resume a chase that SonaCue suspended after an Escape,
Stop or Panic. In a locked show, chase can only be resumed, not switched.

## Feedbacks

Playing · Current Track Is · Current Section Is · Mode Is · Click On ·
Setlist Is · Remaining Time Below (seconds) · Chase On · Chase Status Is
(locked, freewheel, suspended, no signal, waiting, off) · Link: Main Lost ·
Link: Following · Playlist Cue Loaded · Ready Light Is (off, red, yellow,
green) · Ready Light: Station Ready · Pads: Pad Playing · Pads: Any Pad
Playing · Pads: Bank on Screen Is

## Variables

`playing`, `current_track_name`, `current_track_index`, `next_track_name`,
`next_track_index`, `track_count`, `mode`, `section_name`, `section_index`,
`elapsed`, `remaining` (m:ss), `elapsed_seconds`, `remaining_seconds`,
`setlist_name`, `setlist_index`, `click`, `chase`, `chase_status`, `link_role`,
`link_status`, `title_name`, `title_index`, `title_count` (the playlist cue's
title), `ready_count`, `ready_station_count`, `ready_light`, and for Ready Light
stations 1–8 `ready_N` (Yes/No) and `ready_N_name`; for the pads `pad_bank`,
`pad_bank_name`, `pads_playing` and `pad_1_name` … `pad_32_name` (the pads of the
bank on screen)

A Ready Light station's number is its place in SonaCue's Settings → Ready Light
(Settings → Show in SonaCue 2.2). Use Toggle on a push button: a Not Ready
always counts.

A pad's number is its place on the grid, counted from the top left, row by row.
Bank 0 is the bank SonaCue shows, so one page of buttons plays every bank. For a
Hold pad put Press on the button down and Let Go on its release, as the presets
do. The pad buttons need "Send Status Feedback".

Sections, panic, chase, click, setlists, the next cue and the time need SonaCue
2.0 or later; the Link status needs a SonaCue with SonaCue Link, the playlist title a SonaCue
with playlist cues, the Ready Light SonaCue 2.2 or later, the pads SonaCue 2.3 or later. Module
1.4.0 is for SonaCue 2.3.
