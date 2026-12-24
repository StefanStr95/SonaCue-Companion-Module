// Smoke test exercising actions/feedbacks/variables/presets against a mock
// `self`, without needing Companion's full IPC runtime (`node test-module.js`).
const assert = require('assert')

function makeSelf() {
	const sent = []
	return {
		playing: false,
		currentTrackIndex: 0,
		currentTrackName: '',
		mode: 'edit',
		trackCount: 3,
		currentSectionIndex: 0,
		currentSectionName: '',
		chaseEnabled: false,
		chaseStatus: 'off',
		linkRole: 'off',
		linkStatus: 'off',
		nextTrackIndex: 0,
		nextTrackName: '',
		titleIndex: 0,
		titleCount: 0,
		titleName: '',
		setlistIndex: 0,
		setlistName: 'All Cues',
		clickOn: false,
		clickAvailable: false,
		elapsed: 0,
		remaining: 0,
		looping: false,
		readyCount: 0,
		readyStationCount: 0,
		readyLight: 'off',
		readyStations: {},
		padBank: 0,
		padBankName: '',
		pads: {},
		padsDown: {},
		log(level, text) {
			this._log = [...(this._log ?? []), { level, text }]
		},
		sendOsc(address, args) {
			sent.push({ address, args })
		},
		_sent: sent,
		setActionDefinitions(defs) {
			this.actions = defs
		},
		setFeedbackDefinitions(defs) {
			this.feedbacks = defs
		},
		setVariableDefinitions(defs) {
			this.variableDefs = defs
		},
		setVariableValues(vals) {
			this.variableValues = { ...(this.variableValues || {}), ...vals }
		},
		setPresetDefinitions(defs) {
			this.presets = defs
		},
	}
}

// actions.js
{
	const self = makeSelf()
	require('./actions')(self)
	assert(self.actions.go, 'go action defined')
	self.actions.go.callback({ options: {} })
	assert.strictEqual(self._sent[0].address, '/sonacue/go')

	self.actions.go_track.callback({ options: { index: '3' } })
	const goTrack = self._sent.find((m) => m.address === '/sonacue/track/go')
	assert.deepStrictEqual(goTrack.args, [{ type: 'i', value: 3 }])

	self.actions.set_mode.callback({ options: { mode: 'show' } })
	const mode = self._sent.find((m) => m.address === '/sonacue/mode')
	assert.deepStrictEqual(mode.args, [{ type: 's', value: 'show' }])
	self.actions.chase.callback({ options: { state: 'toggle' } })
	self.actions.chase.callback({ options: { state: 'on' } })
	self.actions.chase.callback({ options: { state: 'off' } })
	const chase = self._sent.filter((m) => m.address === '/sonacue/chase')
	assert.deepStrictEqual(
		chase.map((m) => m.args),
		[undefined, [{ type: 'i', value: 1 }], [{ type: 'i', value: 0 }]],
	)

	self.actions.section_jump.callback({ options: { index: '2' } })
	const jump = self._sent.find((m) => m.address === '/sonacue/section/jump')
	assert.deepStrictEqual(jump.args, [{ type: 'i', value: 2 }])
	for (const id of ['panic', 'section_next', 'section_previous']) assert(self.actions[id], id + ' defined')

	self.actions.click.callback({ options: { state: 'toggle' } })
	self.actions.click.callback({ options: { state: 'off' } })
	const click = self._sent.filter((m) => m.address === '/sonacue/click')
	assert.deepStrictEqual(
		click.map((m) => m.args),
		[undefined, [{ type: 'i', value: 0 }]],
	)

	// Ready Light: toggle sends no argument, Not Ready a 0 (always counted);
	// all needs its value; a station outside 1–32 sends nothing.
	self.actions.ready_station.callback({ options: { station: '2', state: 'toggle' } })
	self.actions.ready_station.callback({ options: { station: 3, state: 'ready' } })
	self.actions.ready_station.callback({ options: { station: 32, state: 'not_ready' } })
	self.actions.ready_station.callback({ options: { station: 33, state: 'ready' } })
	self.actions.ready_station.callback({ options: { station: 2.7, state: 'ready' } })
	self.actions.ready_station.callback({ options: { station: '3abc', state: 'ready' } })
	self.actions.ready_all.callback({ options: { state: 'ready' } })
	self.actions.ready_all.callback({ options: { state: 'not_ready' } })
	self.actions.ready_all.callback({ options: {} }) // unknown: nothing, never "all ready"
	assert.deepStrictEqual(
		self._sent.filter((m) => m.address.startsWith('/sonacue/ready/')),
		[
			{ address: '/sonacue/ready/2', args: undefined },
			{ address: '/sonacue/ready/3', args: [{ type: 'i', value: 1 }] },
			{ address: '/sonacue/ready/32', args: [{ type: 'i', value: 0 }] },
			{ address: '/sonacue/ready/all', args: [{ type: 'i', value: 1 }] },
			{ address: '/sonacue/ready/all', args: [{ type: 'i', value: 0 }] },
		],
	)
}

// The pads: a press names its bank or takes the one on screen, and the release
// goes to the pad the button pressed, whatever bank is up by then.
const padsTest = (async () => {
	const { applyPadStatus } = require('./pads')
	const self = makeSelf()
	require('./actions')(self)
	require('./feedbacks')(self)
	const press = (options, controlId = 'b1') => self.actions.pad_press.callback({ options, controlId })
	const i = (value) => ({ type: 'i', value })
	const status = (address, on, name) => applyPadStatus(self, address, [i(on), { type: 's', value: name }])

	await press({ bank: 0, pad: 2, state: 'press' })
	assert.deepStrictEqual(self._sent, [], 'no bank known: nothing fires')
	assert.strictEqual(self._log[0].level, 'warn')
	status('/sonacue/status/pads/bank', 1, 'Stings')
	await press({ bank: 0, pad: 2, state: 'release' })
	assert.deepStrictEqual(self._sent, [], 'a press that never went out lets nothing go')
	status('/sonacue/status/pads/bank', 1, 'Stings')
	await press({ bank: 0, pad: 2, state: 'press' })
	status('/sonacue/status/pads/bank', 3, 'Act 2')
	await press({ bank: 0, pad: 2, state: 'press' }, 'b2')
	await press({ bank: 0, pad: 2, state: 'release' })
	await press({ bank: 0, pad: 2, state: 'release' }, 'b2')
	await press({ bank: '2', pad: '14', state: 'tap' })
	for (const options of [
		{ bank: 17, pad: 1, state: 'press' },
		{ bank: 1, pad: 0, state: 'press' },
		{ bank: 1, pad: 1.5, state: 'press' },
	])
		await press(options)
	assert.deepStrictEqual(self._sent.splice(0), [
		{ address: '/sonacue/pad/1/2', args: [i(1)] },
		{ address: '/sonacue/pad/3/2', args: [i(1)] },
		{ address: '/sonacue/pad/1/2', args: [i(0)] },
		{ address: '/sonacue/pad/3/2', args: [i(0)] },
		{ address: '/sonacue/pad/2/14', args: undefined },
	])
	assert.deepStrictEqual(self.padsDown, {})

	const level = (options, context) => self.actions.pad_level.callback({ options }, context)
	await level({ bank: 2, pad: 4, level: '50' })
	await level({ bank: 0, pad: 0, level: '$(internal:fader)' }, { parseVariablesInString: async () => '130' })
	await level({ bank: 2, pad: 4, level: '' })
	await level({ bank: 2, pad: 4, level: 'loud' })
	await self.actions.pad_bank.callback({ options: { bank: ' 2 ' } })
	await self.actions.pad_bank.callback({ options: { bank: 'Act 2' } })
	await self.actions.pad_bank.callback({ options: { bank: '' } })
	self.actions.pads_stop.callback({ options: {} })
	self.actions.pad_bank_next.callback({ options: {} })
	self.actions.pad_bank_previous.callback({ options: {} })
	assert.deepStrictEqual(self._sent, [
		{ address: '/sonacue/pad/2/4/level', args: [{ type: 'f', value: 0.5 }] },
		{ address: '/sonacue/pad/3/level', args: [{ type: 'f', value: 1 }] },
		{ address: '/sonacue/pads/bank', args: [i(2)] },
		{ address: '/sonacue/pads/bank', args: [{ type: 's', value: 'Act 2' }] },
		{ address: '/sonacue/pads/stop', args: undefined },
		{ address: '/sonacue/pads/bank/next', args: undefined },
		{ address: '/sonacue/pads/bank/previous', args: undefined },
	])

	// What SonaCue reports: names and lamps follow the bank on screen.
	const lit = (bank, pad) => self.feedbacks.padPlaying.callback({ options: { bank, pad } })
	let r = status('/sonacue/status/pad/3/2', 1, 'Horn')
	assert.deepStrictEqual(r, {
		feedbacks: ['padPlaying', 'padsPlaying'],
		variables: { pads_playing: 1, pad_2_name: 'Horn' },
	})
	assert(lit(0, 2) && lit(3, '2') && !lit(1, 2) && !lit(0, 3))
	r = status('/sonacue/status/pad/1/2', 0, 'Rain')
	assert.deepStrictEqual(r.variables, { pads_playing: 1 }, 'a pad of a bank that is not on screen')
	r = status('/sonacue/status/pads/bank', 1, 'Stings')
	assert.strictEqual(r.variables.pad_2_name, 'Rain')
	assert.strictEqual(r.variables.pad_bank_name, 'Stings')
	assert(!lit(0, 2) && lit(3, 2) && self.feedbacks.padsPlaying.callback())
	assert(self.feedbacks.padBankIs.callback({ options: { bank: 1 } }))
	r = status('/sonacue/status/pad/3/2', 0, '')
	assert.deepStrictEqual(r.variables, { pads_playing: 0 })
	assert.deepStrictEqual(Object.keys(self.pads), ['1/2'], 'a pad that is gone')
	for (const address of [
		'/sonacue/status/pad/0/1',
		'/sonacue/status/pad/1',
		'/sonacue/status/pad/1/02',
		'/sonacue/status/pad/1/1/x',
		'/sonacue/status/playing',
	])
		assert.strictEqual(status(address, 1, 'x'), null, address)
	console.log('pads.js OK')
})()

// The setlist action: a number, a name, or empty for All Cues — awaited, since
// it parses variables first.
const setlistTest = (async () => {
	const self = makeSelf()
	require('./actions')(self)
	const context = { parseVariablesInString: async (s) => s.replace('$(internal:x)', '2') }
	await self.actions.setlist.callback({ options: { setlist: ' 3 ' } }, context)
	await self.actions.setlist.callback({ options: { setlist: 'Encore' } }, context)
	await self.actions.setlist.callback({ options: { setlist: '' } }, context)
	await self.actions.setlist.callback({ options: { setlist: '$(internal:x)' } }, context)
	assert.deepStrictEqual(self._sent, [
		{ address: '/sonacue/setlist', args: [{ type: 'i', value: 3 }] },
		{ address: '/sonacue/setlist', args: [{ type: 's', value: 'Encore' }] },
		{ address: '/sonacue/setlist/all', args: undefined },
		{ address: '/sonacue/setlist', args: [{ type: 'i', value: 2 }] },
	])
	console.log('setlist action OK')
})()

{
	const self = makeSelf()
	require('./actions')(self)
	console.log('actions.js OK —', Object.keys(self.actions).length, 'actions')
}

// feedbacks.js
{
	const self = makeSelf()
	require('./feedbacks')(self)
	assert(self.feedbacks.isPlaying)
	assert.strictEqual(self.feedbacks.isPlaying.callback(), false)
	self.playing = true
	assert.strictEqual(self.feedbacks.isPlaying.callback(), true)

	self.currentTrackIndex = 5
	assert.strictEqual(self.feedbacks.currentTrackIs.callback({ options: { index: 5 } }), true)
	assert.strictEqual(self.feedbacks.currentTrackIs.callback({ options: { index: 6 } }), false)

	self.mode = 'show'
	assert.strictEqual(self.feedbacks.modeIs.callback({ options: { mode: 'show' } }), true)
	assert.strictEqual(self.feedbacks.modeIs.callback({ options: { mode: 'edit' } }), false)
	self.chaseEnabled = true
	self.chaseStatus = 'locked'
	assert.strictEqual(self.feedbacks.chaseEnabled.callback(), true)
	assert.strictEqual(self.feedbacks.chaseStatusIs.callback({ options: { status: 'locked' } }), true)
	assert.strictEqual(self.feedbacks.chaseStatusIs.callback({ options: { status: 'suspended' } }), false)
	assert.strictEqual(self.feedbacks.linkMainLost.callback(), false)
	assert.strictEqual(self.feedbacks.linkFollowing.callback(), false)
	self.linkRole = 'backup'
	self.linkStatus = 'mainlost'
	assert.strictEqual(self.feedbacks.linkMainLost.callback(), true)
	assert.strictEqual(self.feedbacks.linkFollowing.callback(), false)
	self.linkStatus = 'following'
	assert.strictEqual(self.feedbacks.linkMainLost.callback(), false)
	assert.strictEqual(self.feedbacks.linkFollowing.callback(), true)
	self.linkRole = 'main'
	self.linkStatus = 'followed'
	assert.strictEqual(self.feedbacks.linkFollowing.callback(), true)
	self.linkStatus = 'mainlost'
	assert.strictEqual(self.feedbacks.linkMainLost.callback(), false, 'only a backup loses its main')
	self.linkStatus = 'waiting'
	assert.strictEqual(self.feedbacks.linkFollowing.callback(), false)
	assert.strictEqual(self.feedbacks.playlistLoaded.callback(), false)
	self.titleIndex = 2
	self.titleCount = 5
	assert.strictEqual(self.feedbacks.playlistLoaded.callback(), true)
	self.currentSectionIndex = 3
	assert.strictEqual(self.feedbacks.currentSectionIs.callback({ options: { index: '3' } }), true)
	self.clickOn = true
	assert.strictEqual(self.feedbacks.clickOn.callback(), false, 'no grid, no click')
	self.clickAvailable = true
	assert.strictEqual(self.feedbacks.clickOn.callback(), true)
	assert.strictEqual(self.feedbacks.setlistIs.callback({ options: { index: 0 } }), true)
	self.playing = true
	self.remaining = 12.4
	assert.strictEqual(self.feedbacks.remainingBelow.callback({ options: { seconds: 30 } }), true)
	assert.strictEqual(self.feedbacks.remainingBelow.callback({ options: { seconds: 10 } }), false)
	self.looping = true
	assert.strictEqual(
		self.feedbacks.remainingBelow.callback({ options: { seconds: 30 } }),
		false,
		'no warning in a vamp',
	)
	self.looping = false
	self.playing = false
	assert.strictEqual(self.feedbacks.remainingBelow.callback({ options: { seconds: 30 } }), false)
	assert.strictEqual(self.feedbacks.readyLightIs.callback({ options: { light: 'off' } }), true)
	self.readyLight = 'yellow'
	assert.strictEqual(self.feedbacks.readyLightIs.callback({ options: { light: 'yellow' } }), true)
	assert.strictEqual(self.feedbacks.readyLightIs.callback({ options: { light: 'green' } }), false)
	assert.strictEqual(self.feedbacks.readyStation.callback({ options: { station: 1 } }), false)
	self.readyStations[1] = { ready: true, name: 'Lights' }
	assert.strictEqual(self.feedbacks.readyStation.callback({ options: { station: '1' } }), true)
	assert.strictEqual(self.feedbacks.readyStation.callback({ options: { station: 2 } }), false)
	assert.strictEqual(self.feedbacks.readyStation.callback({ options: { station: 1.5 } }), false)
	console.log('feedbacks.js OK —', Object.keys(self.feedbacks).length, 'feedbacks')
}

// variables.js
{
	const self = makeSelf()
	require('./variables')(self)
	assert(self.variableDefs.some((v) => v.variableId === 'playing'))
	assert.strictEqual(self.variableValues.playing, 'No')
	assert.strictEqual(self.variableValues.chase, 'Off')
	assert.strictEqual(self.variableValues.link_role, 'off')
	assert.strictEqual(self.variableValues.link_status, 'off')
	assert.strictEqual(self.variableValues.title_name, '')
	assert.strictEqual(self.variableValues.title_index, 0)
	assert.strictEqual(self.variableValues.title_count, 0)
	assert(self.variableDefs.some((v) => v.variableId === 'section_name'))
	assert.strictEqual(self.variableValues.remaining, '0:00')
	assert.strictEqual(self.variableValues.setlist_name, 'All Cues')
	assert.strictEqual(self.variableValues.click, 'No grid')
	assert.strictEqual(self.variableValues.ready_light, 'off')
	assert.strictEqual(self.variableValues.ready_count, 0)
	assert.strictEqual(self.variableValues.ready_station_count, 0)
	assert.strictEqual(self.variableValues.ready_1, 'No')
	assert.strictEqual(self.variableValues.ready_8_name, '')
	assert(self.variableDefs.some((v) => v.variableId === 'ready_8_name'))
	assert(!self.variableDefs.some((v) => v.variableId === 'ready_9'))
	const { formatTime } = require('./variables')
	assert.strictEqual(formatTime(75.9), '1:15')
	assert.strictEqual(formatTime(75.1, Math.ceil), '1:16')
	assert.strictEqual(formatTime(3725), '1:02:05')
	assert.strictEqual(formatTime(-3), '0:00')
	console.log('variables.js OK —', self.variableDefs.length, 'variables')
}

// presets.js
{
	const self = makeSelf()
	require('./presets')(self)
	assert(self.presets.go)
	assert(self.presets.chase_toggle && self.presets.panic && self.presets.section_8)
	assert(self.presets.song_1 && self.presets.song_3 && !self.presets.song_4, 'song presets match trackCount=3')
	for (const id of [
		'countdown',
		'elapsed',
		'next_up',
		'click_toggle',
		'setlist_all',
		'setlist_4',
		'setlist_now',
		'link_status',
		'playlist_title',
		'ready_light',
		'ready_1',
		'ready_8',
		'ready_all',
		'ready_none',
		'pad_1',
		'pad_32',
		'pads_stop',
		'pad_bank_next',
		'pad_bank_4',
	])
		assert(self.presets[id], id + ' preset')
	console.log('presets.js OK —', Object.keys(self.presets).length, 'presets')
}

// ready.js — `/sonacue/status/ready i i s` and `/sonacue/status/ready/<n> i s`
// as main.js applies them.
{
	const { applyReadyStatus } = require('./ready')
	const self = makeSelf()
	const i = (value) => ({ type: 'i', value })
	const str = (value) => ({ type: 's', value })

	let r = applyReadyStatus(self, '/sonacue/status/ready', [i(1), i(3), str('yellow')])
	assert.deepStrictEqual(r, {
		feedbacks: ['readyLightIs'],
		variables: { ready_count: 1, ready_station_count: 3, ready_light: 'yellow' },
	})
	assert.strictEqual(self.readyLight, 'yellow')
	assert.strictEqual(
		applyReadyStatus(self, '/sonacue/status/ready', [i(0), i(0), str('blue')]).variables.ready_light,
		'off',
	)

	r = applyReadyStatus(self, '/sonacue/status/ready/2', [i(1), str('Lights')])
	assert.deepStrictEqual(r, { feedbacks: ['readyStation'], variables: { ready_2: 'Yes', ready_2_name: 'Lights' } })
	assert.deepStrictEqual(self.readyStations[2], { ready: true, name: 'Lights' })

	// A station that is gone: "not ready", no name, sent once.
	r = applyReadyStatus(self, '/sonacue/status/ready/2', [i(0), str('')])
	assert.deepStrictEqual(r.variables, { ready_2: 'No', ready_2_name: '' })

	// Stations past 8 have no variables but still drive the feedback.
	r = applyReadyStatus(self, '/sonacue/status/ready/20', [i(1), str('Pyro')])
	assert.deepStrictEqual(r, { feedbacks: ['readyStation'], variables: {} })
	assert.strictEqual(self.readyStations[20].ready, true)

	for (const address of [
		'/sonacue/status/ready/0',
		'/sonacue/status/ready/33',
		'/sonacue/status/ready/02',
		'/sonacue/status/ready/1.5',
		'/sonacue/status/ready/all',
		'/sonacue/status/readyx',
		'/sonacue/status/playing',
	])
		assert.strictEqual(applyReadyStatus(self, address, [i(1), str('x')]), null, address)
	console.log('ready.js OK')
}

// main.js, with Companion's base and the OSC port stood in for: the refresh
// on connecting, the Ready Light status routed through `handleOscMessage`, and
// a new host forgetting the last SonaCue's stations.
{
	const EventEmitter = require('events')
	const stub = (name, exports) => {
		const file = require.resolve(name)
		require.cache[file] = { id: file, filename: file, loaded: true, exports }
	}
	const ports = []
	class FakePort extends EventEmitter {
		constructor(options) {
			super()
			this.options = options
			this.sent = []
			ports.push(this)
		}
		open() {}
		close() {}
		send(message) {
			this.sent.push(message)
		}
	}
	let Instance
	const base = require('@companion-module/base')
	stub('@companion-module/base', {
		...base,
		InstanceBase: class {},
		runEntrypoint: (cls) => {
			Instance = cls
		},
	})
	stub('osc', { UDPPort: FakePort })
	require('./main')
	const inst = new Instance()
	const checked = []
	const values = {}
	Object.assign(inst, {
		log() {},
		updateStatus() {},
		checkFeedbacks: (...ids) => checked.push(...ids),
		setVariableValues: (v) => Object.assign(values, v),
		setActionDefinitions() {},
		setFeedbackDefinitions() {},
		setVariableDefinitions() {},
		setPresetDefinitions() {},
	})
	const config = { host: '127.0.0.1', port: 53000, receivePort: 53001 }
	inst.init(config)
	ports[0].emit('ready')
	assert.deepStrictEqual(ports[0].sent, [{ address: '/sonacue/status/refresh', args: [] }])

	const i = (value) => ({ type: 'i', value })
	inst.handleOscMessage({ address: '/sonacue/status/ready', args: [i(1), i(2), { type: 's', value: 'yellow' }] })
	inst.handleOscMessage({ address: '/sonacue/status/ready/3', args: [i(1), { type: 's', value: 'Video' }] })
	assert.strictEqual(values.ready_light, 'yellow')
	assert.strictEqual(values.ready_3, 'Yes')
	assert.strictEqual(values.ready_3_name, 'Video')
	assert(checked.includes('readyLightIs') && checked.includes('readyStation'))

	inst.handleOscMessage({ address: '/sonacue/status/pads/bank', args: [i(2), { type: 's', value: 'Act 2' }] })
	inst.handleOscMessage({ address: '/sonacue/status/pad/2/5', args: [i(1), { type: 's', value: 'Rain' }] })
	assert.strictEqual(values.pad_5_name, 'Rain')
	assert.strictEqual(values.pads_playing, 1)
	assert(checked.includes('padPlaying') && checked.includes('padBankIs'))

	checked.length = 0
	inst.configUpdated({ ...config, host: '10.0.0.2' })
	assert.deepStrictEqual(inst.readyStations, {})
	assert.strictEqual(values.ready_3, 'No')
	assert.strictEqual(values.ready_3_name, '')
	assert.strictEqual(values.pad_5_name, '')
	assert.deepStrictEqual([inst.pads, inst.padBank], [{}, 0])
	assert(checked.includes('readyStation'))
	ports[1].emit('ready')
	assert.deepStrictEqual(ports[1].sent, [{ address: '/sonacue/status/refresh', args: [] }])
	console.log('main.js OK')
}

Promise.all([setlistTest, padsTest]).then(
	() => console.log('\nAll module smoke tests passed.'),
	(e) => {
		console.error(e)
		process.exit(1)
	},
)
