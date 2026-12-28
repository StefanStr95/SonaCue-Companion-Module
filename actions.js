const { READY_MAX_STATIONS } = require('./ready')
const { MAX_BANKS, MAX_PADS, SHOWN_BANK, resolveBank, resolvePad } = require('./pads')

module.exports = function (self) {
	const indexOption = (label) => ({
		type: 'number',
		id: 'index',
		label,
		min: 1,
		max: 999,
		default: 1,
		required: true,
	})

	const bankOption = {
		type: 'number',
		id: 'bank',
		label: `Bank # (1–${MAX_BANKS}, 0 = the bank on screen)`,
		min: SHOWN_BANK,
		max: MAX_BANKS,
		default: SHOWN_BANK,
		required: true,
	}
	const padOption = (label, min) => ({
		type: 'number',
		id: 'pad',
		label,
		min,
		max: MAX_PADS,
		default: 1,
		required: true,
	})
	// "The bank on screen" is known from SonaCue's feedback alone: a guess
	// could fire the wrong sound.
	const unknownBank = () =>
		self.log('warn', 'No bank known yet: switch on Send Status Feedback in SonaCue → Settings → OSC')

	self.setActionDefinitions({
		go: {
			name: 'GO',
			description: 'Start the selected track, or leave the current loop if already playing inside one.',
			options: [],
			callback: async () => {
				self.sendOsc('/sonacue/go')
			},
		},
		stop: {
			name: 'Stop',
			description: 'Stop with the fade-out set in SonaCue.',
			options: [],
			callback: async () => {
				self.sendOsc('/sonacue/stop')
			},
		},
		play_pause: {
			name: 'Play / Pause',
			options: [],
			callback: async () => {
				self.sendOsc('/sonacue/playPause')
			},
		},
		next: {
			name: 'Next Track',
			options: [],
			callback: async () => {
				self.sendOsc('/sonacue/next')
			},
		},
		previous: {
			name: 'Previous Track',
			options: [],
			callback: async () => {
				self.sendOsc('/sonacue/previous')
			},
		},
		panic: {
			name: 'Panic',
			description: 'Stop everything at once — no fade — and send All Notes Off.',
			options: [],
			callback: async () => {
				self.sendOsc('/sonacue/panic')
			},
		},
		select_track: {
			name: 'Select Track by Index',
			description: 'Selects the track without firing it.',
			options: [indexOption('Track # (1-based)')],
			callback: async (event) => {
				self.sendOsc('/sonacue/track/select', [{ type: 'i', value: parseInt(event.options.index, 10) }])
			},
		},
		go_track: {
			name: 'GO Track by Index',
			description: 'Selects the track at this position and fires it — like pressing GO on that cue.',
			options: [indexOption('Track # (1-based)')],
			callback: async (event) => {
				self.sendOsc('/sonacue/track/go', [{ type: 'i', value: parseInt(event.options.index, 10) }])
			},
		},
		section_next: {
			name: 'Next Section',
			description: 'Jump to the next section of the playing cue, on the next bar.',
			options: [],
			callback: async () => {
				self.sendOsc('/sonacue/section/next')
			},
		},
		section_previous: {
			name: 'Previous Section',
			description: 'A little way into a section: back to its top. At its start: the section before.',
			options: [],
			callback: async () => {
				self.sendOsc('/sonacue/section/previous')
			},
		},
		section_jump: {
			name: 'Jump to Section by Index',
			description: 'Jump to section N of the playing cue, on the next bar (or beat).',
			options: [indexOption('Section # (1-based)')],
			callback: async (event) => {
				self.sendOsc('/sonacue/section/jump', [{ type: 'i', value: parseInt(event.options.index, 10) }])
			},
		},
		chase: {
			name: 'Timecode Chase',
			description:
				'Switch following timecode on or off, or toggle it. After an Escape, Stop or Panic, "On" and "Toggle" resume following the master. A locked show only resumes.',
			options: [
				{
					type: 'dropdown',
					id: 'state',
					label: 'Chase',
					choices: [
						{ id: 'toggle', label: 'Toggle' },
						{ id: 'on', label: 'On' },
						{ id: 'off', label: 'Off' },
					],
					default: 'toggle',
				},
			],
			callback: async (event) => {
				const state = event.options.state
				if (state === 'on') self.sendOsc('/sonacue/chase', [{ type: 'i', value: 1 }])
				else if (state === 'off') self.sendOsc('/sonacue/chase', [{ type: 'i', value: 0 }])
				else self.sendOsc('/sonacue/chase')
			},
		},
		click: {
			name: 'Click',
			description:
				"Switch the selected cue's click (the metronome beside the BPM) on or off, or toggle it — heard at once. A cue without a beat grid has no click.",
			options: [
				{
					type: 'dropdown',
					id: 'state',
					label: 'Click',
					choices: [
						{ id: 'toggle', label: 'Toggle' },
						{ id: 'on', label: 'On' },
						{ id: 'off', label: 'Off' },
					],
					default: 'toggle',
				},
			],
			callback: async (event) => {
				const state = event.options.state
				if (state === 'on') self.sendOsc('/sonacue/click', [{ type: 'i', value: 1 }])
				else if (state === 'off') self.sendOsc('/sonacue/click', [{ type: 'i', value: 0 }])
				else self.sendOsc('/sonacue/click')
			},
		},
		setlist: {
			name: 'Show Setlist',
			description:
				'Show a setlist: its number (1-based, in the order of the setlist menu) or its name. Leave it empty for All Cues. GO, the track numbers and Next/Previous follow it at once.',
			options: [
				{
					type: 'textinput',
					id: 'setlist',
					label: 'Setlist number or name (empty = All Cues)',
					default: '1',
					useVariables: true,
				},
			],
			callback: async (event, context) => {
				const raw = event.options.setlist ?? ''
				const value = String(context?.parseVariablesInString ? await context.parseVariablesInString(raw) : raw).trim()
				if (value === '') self.sendOsc('/sonacue/setlist/all')
				else if (/^\d+$/.test(value)) self.sendOsc('/sonacue/setlist', [{ type: 'i', value: parseInt(value, 10) }])
				else self.sendOsc('/sonacue/setlist', [{ type: 's', value }])
			},
		},
		ready_station: {
			name: 'Ready Light: Station Ready',
			description:
				"Report a Ready Light station (its number in SonaCue's Settings → Ready Light) ready or not ready, or toggle it. Use Toggle for a push button: a Not Ready always counts.",
			options: [
				{
					type: 'number',
					id: 'station',
					label: `Station # (1–${READY_MAX_STATIONS})`,
					min: 1,
					max: READY_MAX_STATIONS,
					default: 1,
					required: true,
				},
				{
					type: 'dropdown',
					id: 'state',
					label: 'State',
					choices: [
						{ id: 'toggle', label: 'Toggle' },
						{ id: 'ready', label: 'Ready' },
						{ id: 'not_ready', label: 'Not Ready' },
					],
					default: 'toggle',
				},
			],
			callback: async (event) => {
				const station = Number(event.options.station)
				if (!Number.isInteger(station) || station < 1 || station > READY_MAX_STATIONS) return
				const address = `/sonacue/ready/${station}`
				const state = event.options.state
				if (state === 'ready') self.sendOsc(address, [{ type: 'i', value: 1 }])
				else if (state === 'not_ready') self.sendOsc(address, [{ type: 'i', value: 0 }])
				else self.sendOsc(address)
			},
		},
		ready_all: {
			name: 'Ready Light: All Stations',
			description: 'Set every Ready Light station ready at once, or none — the operator taking over.',
			options: [
				{
					type: 'dropdown',
					id: 'state',
					label: 'Stations',
					choices: [
						{ id: 'ready', label: 'All Ready' },
						{ id: 'not_ready', label: 'None Ready' },
					],
					default: 'ready',
				},
			],
			callback: async (event) => {
				// Nothing for an unknown state: "all ready" is what lets GO through.
				const state = event.options.state
				if (state === 'ready') self.sendOsc('/sonacue/ready/all', [{ type: 'i', value: 1 }])
				else if (state === 'not_ready') self.sendOsc('/sonacue/ready/all', [{ type: 'i', value: 0 }])
			},
		},
		pad_press: {
			name: 'Pads: Press a Pad',
			description:
				'Press a pad by its place on the grid, counted from the top left, row by row. What a press does is set in SonaCue (toggle, trigger, hold). Put Press on the button down and Let Go on its release, so a Hold pad sounds while the button is held; other pads ignore the release.',
			options: [
				bankOption,
				padOption('Pad # (its place on the grid)', 1),
				{
					type: 'dropdown',
					id: 'state',
					label: 'Button',
					choices: [
						{ id: 'press', label: 'Press' },
						{ id: 'release', label: 'Let Go' },
						{ id: 'tap', label: 'Tap (press only: a Hold pad stops with the next one)' },
					],
					default: 'press',
				},
			],
			callback: async (event) => {
				const { state, pad } = event.options
				// The release goes to the pad this button pressed: another bank
				// may have come on screen while it was held.
				const button = `${event.controlId ?? ''}#${event.options.bank}/${pad}`
				let target = resolvePad(self, event.options)
				if (state === 'release') {
					// "The bank on screen" without a press of its own: there
					// is nothing this button holds.
					target = self.padsDown[button] ?? (Number(event.options.bank) === SHOWN_BANK ? null : target)
					delete self.padsDown[button]
					if (!target) return
				} else if (state === 'press' && target) {
					self.padsDown[button] = target
				}
				if (!target) {
					if (Number(event.options.bank) === SHOWN_BANK) unknownBank()
					return
				}
				const address = `/sonacue/pad/${target}`
				if (state === 'tap') self.sendOsc(address)
				else self.sendOsc(address, [{ type: 'i', value: state === 'release' ? 0 : 1 }])
			},
		},
		pads_stop: {
			name: 'Pads: Stop All',
			description: 'Fades every pad over its own stop fade. The cue plays on.',
			options: [],
			callback: async () => {
				self.sendOsc('/sonacue/pads/stop')
			},
		},
		pad_bank: {
			name: 'Pads: Show Bank',
			description: 'Brings a bank on screen: its number (1-based) or its name.',
			options: [
				{
					type: 'textinput',
					id: 'bank',
					label: 'Bank number or name',
					default: '1',
					useVariables: true,
				},
			],
			callback: async (event, context) => {
				const raw = event.options.bank ?? ''
				const value = String(context?.parseVariablesInString ? await context.parseVariablesInString(raw) : raw).trim()
				if (value === '') return
				if (/^\d+$/.test(value)) self.sendOsc('/sonacue/pads/bank', [{ type: 'i', value: parseInt(value, 10) }])
				else self.sendOsc('/sonacue/pads/bank', [{ type: 's', value }])
			},
		},
		pad_bank_next: {
			name: 'Pads: Next Bank',
			options: [],
			callback: async () => {
				self.sendOsc('/sonacue/pads/bank/next')
			},
		},
		pad_bank_previous: {
			name: 'Pads: Previous Bank',
			options: [],
			callback: async () => {
				self.sendOsc('/sonacue/pads/bank/previous')
			},
		},
		pad_level: {
			name: 'Pads: Fader',
			description:
				'Moves the fader over a pad, or over a whole bank. 100 is the level set in SonaCue, 0 silence — a fader only takes away.',
			options: [
				bankOption,
				padOption('Pad # (0 = the whole bank)', 0),
				{
					type: 'textinput',
					id: 'level',
					label: 'Fader (0–100)',
					default: '100',
					useVariables: true,
				},
			],
			callback: async (event, context) => {
				const raw = event.options.level ?? ''
				const text = String(context?.parseVariablesInString ? await context.parseVariablesInString(raw) : raw).trim()
				const level = Number(text)
				// An empty variable is no level: read as 0 it silenced the bank.
				if (text === '' || !Number.isFinite(level)) return
				const target =
					Number(event.options.pad) === 0 ? resolveBank(self, event.options.bank) : resolvePad(self, event.options)
				if (!target) {
					if (Number(event.options.bank) === SHOWN_BANK) unknownBank()
					return
				}
				const value = Math.min(100, Math.max(0, level)) / 100
				self.sendOsc(`/sonacue/pad/${target}/level`, [{ type: 'f', value }])
			},
		},
		set_mode: {
			name: 'Set Mode',
			options: [
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Mode',
					choices: [
						{ id: 'edit', label: 'Edit' },
						{ id: 'show', label: 'Show' },
					],
					default: 'show',
				},
			],
			callback: async (event) => {
				self.sendOsc('/sonacue/mode', [{ type: 's', value: event.options.mode }])
			},
		},
	})
}
