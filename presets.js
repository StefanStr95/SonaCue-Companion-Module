const { combineRgb } = require('@companion-module/base')
const { READY_VARIABLE_STATIONS } = require('./ready')
const { PAD_VARIABLES } = require('./pads')

module.exports = function (self) {
	const presets = {}

	presets['go'] = {
		type: 'button',
		category: 'Transport',
		name: 'GO',
		style: {
			text: 'GO',
			size: '24',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 102, 0), // always green; brightens while playing
		},
		steps: [{ down: [{ actionId: 'go', options: {} }], up: [] }],
		feedbacks: [
			{
				feedbackId: 'isPlaying',
				options: {},
				style: { bgcolor: combineRgb(0, 204, 0), color: combineRgb(255, 255, 255) },
			},
		],
	}

	presets['stop'] = {
		type: 'button',
		category: 'Transport',
		name: 'Stop',
		style: {
			text: 'STOP',
			size: '18',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(102, 0, 0),
		},
		steps: [{ down: [{ actionId: 'stop', options: {} }], up: [] }],
		feedbacks: [],
	}

	presets['next'] = {
		type: 'button',
		category: 'Transport',
		name: 'Next Track',
		style: {
			text: 'NEXT',
			size: '18',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [{ actionId: 'next', options: {} }], up: [] }],
		feedbacks: [],
	}

	presets['previous'] = {
		type: 'button',
		category: 'Transport',
		name: 'Previous Track',
		style: {
			text: 'PREV',
			size: '18',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [{ actionId: 'previous', options: {} }], up: [] }],
		feedbacks: [],
	}

	presets['mode_toggle'] = {
		type: 'button',
		category: 'Transport',
		name: 'Mode: Show',
		style: {
			text: 'SHOW\\nMODE',
			size: '14',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [{ actionId: 'set_mode', options: { mode: 'show' } }], up: [] }],
		feedbacks: [{ feedbackId: 'modeIs', options: { mode: 'show' } }],
	}

	presets['panic'] = {
		type: 'button',
		category: 'Transport',
		name: 'Panic',
		style: {
			text: 'PANIC',
			size: '18',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(153, 0, 0),
		},
		steps: [{ down: [{ actionId: 'panic', options: {} }], up: [] }],
		feedbacks: [],
	}

	presets['now_playing'] = {
		type: 'button',
		category: 'Status',
		name: 'Now: cue and section',
		style: {
			text: '$(sonacue:current_track_name)\\n$(sonacue:section_name)',
			size: '7',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [], up: [] }],
		feedbacks: [
			{
				feedbackId: 'isPlaying',
				options: {},
				style: { bgcolor: combineRgb(0, 102, 0) },
			},
		],
	}

	// The time left in the playing cue, red for its last 30 seconds.
	presets['countdown'] = {
		type: 'button',
		category: 'Status',
		name: 'Countdown: remaining time',
		style: {
			text: '$(sonacue:remaining)',
			size: '24',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [], up: [] }],
		feedbacks: [
			{
				feedbackId: 'remainingBelow',
				options: { seconds: 30 },
				style: { bgcolor: combineRgb(153, 0, 0), color: combineRgb(255, 255, 255) },
			},
		],
	}

	presets['elapsed'] = {
		type: 'button',
		category: 'Status',
		name: 'Elapsed time',
		style: {
			text: '$(sonacue:elapsed)',
			size: '24',
			color: combineRgb(160, 160, 160),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [], up: [] }],
		feedbacks: [],
	}

	presets['next_up'] = {
		type: 'button',
		category: 'Status',
		name: 'Next up',
		style: {
			text: 'NEXT\\n$(sonacue:next_track_name)',
			size: '7',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [], up: [] }],
		feedbacks: [],
	}

	// A playlist cue's title — lit while a playlist cue is loaded.
	presets['playlist_title'] = {
		type: 'button',
		category: 'Status',
		name: 'Playlist Title',
		style: {
			text: 'TITLE $(sonacue:title_index)/$(sonacue:title_count)\\n$(sonacue:title_name)',
			size: '7',
			color: combineRgb(160, 160, 160),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [], up: [] }],
		feedbacks: [
			{
				feedbackId: 'playlistLoaded',
				options: {},
				style: { bgcolor: combineRgb(204, 102, 85), color: combineRgb(255, 255, 255) },
			},
		],
	}

	// The selected cue's click — lit while it is on.
	presets['click_toggle'] = {
		type: 'button',
		category: 'Click',
		name: 'Click On / Off',
		style: {
			text: 'CLICK\\n$(sonacue:click)',
			size: '14',
			color: combineRgb(160, 160, 160),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [{ actionId: 'click', options: { state: 'toggle' } }], up: [] }],
		feedbacks: [
			{
				feedbackId: 'clickOn',
				options: {},
				style: { bgcolor: combineRgb(153, 102, 51), color: combineRgb(255, 255, 255) },
			},
		],
	}

	// All Cues plus the first four setlists, each lit while it is showing.
	presets['setlist_all'] = {
		type: 'button',
		category: 'Setlists',
		name: 'All Cues',
		style: {
			text: 'ALL\\nCUES',
			size: '14',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [{ actionId: 'setlist', options: { setlist: '' } }], up: [] }],
		feedbacks: [
			{
				feedbackId: 'setlistIs',
				options: { index: 0 },
				style: { bgcolor: combineRgb(0, 102, 204), color: combineRgb(255, 255, 255) },
			},
		],
	}
	for (let i = 1; i <= 4; i++) {
		presets[`setlist_${i}`] = {
			type: 'button',
			category: 'Setlists',
			name: `Setlist ${i}`,
			style: {
				text: `SETLIST ${i}`,
				size: '14',
				color: combineRgb(255, 255, 255),
				bgcolor: combineRgb(0, 0, 0),
			},
			steps: [{ down: [{ actionId: 'setlist', options: { setlist: String(i) } }], up: [] }],
			feedbacks: [
				{
					feedbackId: 'setlistIs',
					options: { index: i },
					style: { bgcolor: combineRgb(0, 102, 204), color: combineRgb(255, 255, 255) },
				},
			],
		}
	}

	presets['setlist_now'] = {
		type: 'button',
		category: 'Setlists',
		name: 'Setlist showing',
		style: {
			text: '$(sonacue:setlist_name)',
			size: '14',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [], up: [] }],
		feedbacks: [],
	}

	// Chase: dim when off, blue on, green locked, yellow freewheel, red
	// suspended (after Escape/Stop/Panic — pressing it again resumes).
	presets['chase_toggle'] = {
		type: 'button',
		category: 'Timecode',
		name: 'Chase On / Off',
		style: {
			text: 'CHASE\\n$(sonacue:chase_status)',
			size: '14',
			color: combineRgb(160, 160, 160),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [{ actionId: 'chase', options: { state: 'toggle' } }], up: [] }],
		feedbacks: [
			{
				feedbackId: 'chaseEnabled',
				options: {},
				style: { bgcolor: combineRgb(0, 51, 102), color: combineRgb(255, 255, 255) },
			},
			{ feedbackId: 'chaseStatusIs', options: { status: 'locked' }, style: { bgcolor: combineRgb(0, 128, 0) } },
			{ feedbackId: 'chaseStatusIs', options: { status: 'freewheel' }, style: { bgcolor: combineRgb(170, 130, 0) } },
			{ feedbackId: 'chaseStatusIs', options: { status: 'suspended' }, style: { bgcolor: combineRgb(153, 0, 0) } },
		],
	}

	// SonaCue Link: role and status, green while the link is up, red when a
	// backup has lost its main — the cue for the audio switcher to change over.
	presets['link_status'] = {
		type: 'button',
		category: 'Link',
		name: 'Link Status',
		style: {
			text: 'LINK $(sonacue:link_role)\\n$(sonacue:link_status)',
			size: '14',
			color: combineRgb(160, 160, 160),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [], up: [] }],
		feedbacks: [
			{
				feedbackId: 'linkFollowing',
				options: {},
				style: { bgcolor: combineRgb(0, 128, 0), color: combineRgb(255, 255, 255) },
			},
			{
				feedbackId: 'linkMainLost',
				options: {},
				style: { bgcolor: combineRgb(204, 0, 0), color: combineRgb(255, 255, 255) },
			},
		],
	}

	// The Ready Light: how many stations are ready, coloured as SonaCue shows it
	// — red, yellow while some are ready, green once all are; dark when off.
	presets['ready_light'] = {
		type: 'button',
		category: 'Ready Light',
		name: 'Ready Light',
		style: {
			text: 'READY\\n$(sonacue:ready_count)/$(sonacue:ready_station_count)',
			size: '14',
			color: combineRgb(160, 160, 160),
			bgcolor: combineRgb(0, 0, 0),
		},
		steps: [{ down: [], up: [] }],
		feedbacks: [
			{
				feedbackId: 'readyLightIs',
				options: { light: 'red' },
				style: { bgcolor: combineRgb(153, 0, 0), color: combineRgb(255, 255, 255) },
			},
			{
				feedbackId: 'readyLightIs',
				options: { light: 'yellow' },
				style: { bgcolor: combineRgb(170, 130, 0), color: combineRgb(255, 255, 255) },
			},
			{
				feedbackId: 'readyLightIs',
				options: { light: 'green' },
				style: { bgcolor: combineRgb(0, 128, 0), color: combineRgb(255, 255, 255) },
			},
		],
	}

	// A station's own button: press to toggle it ready, lit green while it is.
	for (let i = 1; i <= READY_VARIABLE_STATIONS; i++) {
		presets[`ready_${i}`] = {
			type: 'button',
			category: 'Ready Light',
			name: `Ready: Station ${i}`,
			style: {
				text: `READY\\n$(sonacue:ready_${i}_name)`,
				size: '14',
				color: combineRgb(255, 255, 255),
				bgcolor: combineRgb(51, 0, 0),
			},
			steps: [{ down: [{ actionId: 'ready_station', options: { station: i, state: 'toggle' } }], up: [] }],
			feedbacks: [
				{
					feedbackId: 'readyStation',
					options: { station: i },
					style: { bgcolor: combineRgb(0, 153, 0), color: combineRgb(255, 255, 255) },
				},
			],
		}
	}

	presets['ready_all'] = {
		type: 'button',
		category: 'Ready Light',
		name: 'All Stations Ready',
		style: {
			text: 'ALL\\nREADY',
			size: '14',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 51, 0),
		},
		steps: [{ down: [{ actionId: 'ready_all', options: { state: 'ready' } }], up: [] }],
		feedbacks: [
			{
				feedbackId: 'readyLightIs',
				options: { light: 'green' },
				style: { bgcolor: combineRgb(0, 128, 0), color: combineRgb(255, 255, 255) },
			},
		],
	}

	presets['ready_none'] = {
		type: 'button',
		category: 'Ready Light',
		name: 'No Station Ready',
		style: {
			text: 'NONE\\nREADY',
			size: '14',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(51, 0, 0),
		},
		steps: [{ down: [{ actionId: 'ready_all', options: { state: 'not_ready' } }], up: [] }],
		feedbacks: [],
	}

	// The bank on screen as a page of buttons: each shows its pad's name,
	// lights while it sounds and holds a Hold pad for as long as it is down.
	for (let i = 1; i <= PAD_VARIABLES; i++) {
		presets[`pad_${i}`] = {
			type: 'button',
			category: 'Pads',
			name: `Pad ${i} of the bank on screen`,
			style: {
				text: `$(sonacue:pad_${i}_name)`,
				size: 'auto',
				color: combineRgb(255, 255, 255),
				bgcolor: combineRgb(40, 40, 40),
			},
			steps: [
				{
					down: [{ actionId: 'pad_press', options: { bank: 0, pad: i, state: 'press' } }],
					up: [{ actionId: 'pad_press', options: { bank: 0, pad: i, state: 'release' } }],
				},
			],
			feedbacks: [
				{
					feedbackId: 'padPlaying',
					options: { bank: 0, pad: i },
					style: { bgcolor: combineRgb(0, 153, 0), color: combineRgb(255, 255, 255) },
				},
			],
		}
	}

	presets['pads_stop'] = {
		type: 'button',
		category: 'Pads',
		name: 'Stop All Pads',
		style: {
			text: 'STOP\\nPADS',
			size: '14',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(51, 0, 0),
		},
		steps: [{ down: [{ actionId: 'pads_stop', options: {} }], up: [] }],
		feedbacks: [
			{
				feedbackId: 'padsPlaying',
				options: {},
				style: { bgcolor: combineRgb(204, 0, 0), color: combineRgb(255, 255, 255) },
			},
		],
	}

	for (const [id, name, text] of [
		['pad_bank_previous', 'Previous Bank', '◀\\n$(sonacue:pad_bank_name)'],
		['pad_bank_next', 'Next Bank', '▶\\n$(sonacue:pad_bank_name)'],
	]) {
		presets[id] = {
			type: 'button',
			category: 'Pads',
			name,
			style: { text, size: '14', color: combineRgb(255, 255, 255), bgcolor: combineRgb(0, 0, 0) },
			steps: [{ down: [{ actionId: id, options: {} }], up: [] }],
			feedbacks: [],
		}
	}

	for (let i = 1; i <= 4; i++) {
		presets[`pad_bank_${i}`] = {
			type: 'button',
			category: 'Pads',
			name: `Bank ${i}`,
			style: {
				text: `BANK ${i}`,
				size: '14',
				color: combineRgb(255, 255, 255),
				bgcolor: combineRgb(0, 0, 0),
			},
			steps: [{ down: [{ actionId: 'pad_bank', options: { bank: String(i) } }], up: [] }],
			feedbacks: [
				{
					feedbackId: 'padBankIs',
					options: { bank: i },
					style: { bgcolor: combineRgb(0, 102, 204), color: combineRgb(255, 255, 255) },
				},
			],
		}
	}

	presets['section_previous'] = {
		type: 'button',
		category: 'Sections',
		name: 'Previous Section',
		style: {
			text: '◀ SECTION',
			size: '14',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 51, 51),
		},
		steps: [{ down: [{ actionId: 'section_previous', options: {} }], up: [] }],
		feedbacks: [],
	}

	presets['section_next'] = {
		type: 'button',
		category: 'Sections',
		name: 'Next Section',
		style: {
			text: 'SECTION ▶',
			size: '14',
			color: combineRgb(255, 255, 255),
			bgcolor: combineRgb(0, 51, 51),
		},
		steps: [{ down: [{ actionId: 'section_next', options: {} }], up: [] }],
		feedbacks: [],
	}

	// Section N of whatever cue is playing — lit while the song is in it.
	for (let i = 1; i <= 8; i++) {
		presets[`section_${i}`] = {
			type: 'button',
			category: 'Sections',
			name: `Section ${i}`,
			style: {
				text: `SECTION ${i}`,
				size: '14',
				color: combineRgb(255, 255, 255),
				bgcolor: combineRgb(0, 0, 0),
			},
			steps: [{ down: [{ actionId: 'section_jump', options: { index: i } }], up: [] }],
			feedbacks: [
				{
					feedbackId: 'currentSectionIs',
					options: { index: i },
					style: { bgcolor: combineRgb(0, 128, 128), color: combineRgb(255, 255, 255) },
				},
			],
		}
	}

	// One "Song" preset per known track (populated once SonaCue has reported
	// its track count via `/sonacue/status/trackCount`). Duplicate/re-index
	// these in Companion if you want direct-fire buttons for a specific show.
	const trackCount = self.trackCount || 8
	for (let i = 1; i <= trackCount; i++) {
		presets[`song_${i}`] = {
			type: 'button',
			category: 'Songs',
			name: `Song ${i}`,
			style: {
				text: `SONG ${i}`,
				size: '14',
				color: combineRgb(255, 255, 255),
				bgcolor: combineRgb(0, 0, 0),
			},
			steps: [{ down: [{ actionId: 'go_track', options: { index: i } }], up: [] }],
			feedbacks: [
				{
					feedbackId: 'currentTrackIs',
					options: { index: i },
					style: { bgcolor: combineRgb(0, 102, 204), color: combineRgb(255, 255, 255) },
				},
			],
		}
	}

	self.setPresetDefinitions(presets)
}
