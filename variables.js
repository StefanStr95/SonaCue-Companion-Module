/** Seconds as m:ss, or h:mm:ss from an hour on. Remaining time is rounded up,
 * elapsed down, by the caller choosing `Math.ceil`/`Math.floor` — here it is
 * whole seconds as given. */
function formatTime(seconds, round = Math.floor) {
	const total = Math.max(0, round(Number(seconds) || 0))
	const h = Math.floor(total / 3600)
	const m = Math.floor((total % 3600) / 60)
	const s = String(total % 60).padStart(2, '0')
	return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

const { READY_VARIABLE_STATIONS, readyVariables } = require('./ready')
const { PAD_VARIABLES, padVariables } = require('./pads')

module.exports = function (self) {
	const readyStationDefinitions = []
	for (let n = 1; n <= READY_VARIABLE_STATIONS; n++) {
		readyStationDefinitions.push(
			{ variableId: `ready_${n}`, name: `Ready Light Station ${n} Ready (Yes/No)` },
			{ variableId: `ready_${n}_name`, name: `Ready Light Station ${n} Name ("" for no station)` },
		)
	}

	const padDefinitions = []
	for (let n = 1; n <= PAD_VARIABLES; n++) {
		padDefinitions.push({ variableId: `pad_${n}_name`, name: `Pad ${n} of the Bank on Screen: Name ("" for no pad)` })
	}

	self.setVariableDefinitions([
		{ variableId: 'playing', name: 'Playing (Yes/No)' },
		{ variableId: 'current_track_name', name: 'Current Track Name' },
		{ variableId: 'current_track_index', name: 'Current Track Index (1-based)' },
		{ variableId: 'next_track_name', name: 'Next Track Name (what GO plays next)' },
		{ variableId: 'next_track_index', name: 'Next Track Index (1-based, 0 = none)' },
		{ variableId: 'title_name', name: 'Playlist Title Playing ("" outside a playlist cue)' },
		{ variableId: 'title_index', name: 'Playlist Title Index (1-based, 0 = none)' },
		{ variableId: 'title_count', name: 'Playlist Title Count (0 outside a playlist cue)' },
		{ variableId: 'mode', name: 'Mode (edit/show)' },
		{ variableId: 'track_count', name: 'Track Count' },
		{ variableId: 'section_name', name: 'Current Section Name' },
		{ variableId: 'section_index', name: 'Current Section Index (1-based, 0 = none)' },
		{ variableId: 'elapsed', name: 'Elapsed Time (m:ss)' },
		{ variableId: 'remaining', name: 'Remaining Time (m:ss)' },
		{ variableId: 'elapsed_seconds', name: 'Elapsed Time (seconds)' },
		{ variableId: 'remaining_seconds', name: 'Remaining Time (seconds)' },
		{ variableId: 'setlist_name', name: 'Setlist Showing ("All Cues" for none)' },
		{ variableId: 'setlist_index', name: 'Setlist Index (1-based, 0 = All Cues)' },
		{ variableId: 'click', name: 'Click of the Selected Cue (On/Off/No grid)' },
		{ variableId: 'chase', name: 'Chase (On/Off)' },
		{ variableId: 'chase_status', name: 'Chase Status (locked, freewheel, suspended, no signal, waiting, off)' },
		{ variableId: 'link_role', name: 'SonaCue Link Role (off, main, backup)' },
		{
			variableId: 'link_status',
			name: 'SonaCue Link Status (main: waiting, followed; backup: searching, needspin, connecting, following, suspended, ready, denied, mainlost; problem, off)',
		},
		{ variableId: 'ready_count', name: 'Ready Light: Stations Ready' },
		{ variableId: 'ready_station_count', name: 'Ready Light: Stations in All (0 = light off)' },
		{ variableId: 'ready_light', name: 'Ready Light Colour (off, red, yellow, green)' },
		...readyStationDefinitions,
		{ variableId: 'pad_bank_name', name: 'Pads: Name of the Bank on Screen' },
		{ variableId: 'pad_bank', name: 'Pads: Bank on Screen (1-based, 0 = no pads)' },
		{ variableId: 'pads_playing', name: 'Pads: How Many Are Playing' },
		...padDefinitions,
	])

	self.setVariableValues({
		playing: self.playing ? 'Yes' : 'No',
		current_track_name: self.currentTrackName,
		current_track_index: self.currentTrackIndex,
		next_track_name: self.nextTrackName,
		next_track_index: self.nextTrackIndex,
		title_name: self.titleName,
		title_index: self.titleIndex,
		title_count: self.titleCount,
		mode: self.mode,
		track_count: self.trackCount,
		section_name: self.currentSectionName,
		section_index: self.currentSectionIndex,
		elapsed: formatTime(self.elapsed),
		remaining: formatTime(self.remaining, Math.ceil),
		elapsed_seconds: Math.floor(self.elapsed || 0),
		remaining_seconds: Math.ceil(self.remaining || 0),
		setlist_name: self.setlistName,
		setlist_index: self.setlistIndex,
		click: !self.clickAvailable ? 'No grid' : self.clickOn ? 'On' : 'Off',
		chase: self.chaseEnabled ? 'On' : 'Off',
		chase_status: self.chaseStatus,
		link_role: self.linkRole,
		link_status: self.linkStatus,
		...readyVariables(self),
		...padVariables(self),
	})
}

module.exports.formatTime = formatTime
