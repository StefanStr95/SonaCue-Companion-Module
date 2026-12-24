const { InstanceBase, Regex, runEntrypoint, InstanceStatus } = require('@companion-module/base')
const osc = require('osc')
const UpdateActions = require('./actions')
const UpdateFeedbacks = require('./feedbacks')
const UpdateVariables = require('./variables')
const UpdatePresets = require('./presets')
const { formatTime } = require('./variables')
const { applyReadyStatus, readyVariables } = require('./ready')
const { applyPadStatus, padVariables } = require('./pads')

class SonaCueInstance extends InstanceBase {
	constructor(internal) {
		super(internal)

		// Mirrors SonaCue's `/sonacue/status/*` feedback — updated as OSC
		// messages arrive, read by feedbacks/variables/presets.
		this.playing = false
		this.currentTrackIndex = 0
		this.currentTrackName = ''
		this.mode = 'edit'
		this.trackCount = 0
		this.currentSectionIndex = 0
		this.currentSectionName = ''
		this.chaseEnabled = false
		this.chaseStatus = 'off'
		this.linkRole = 'off'
		this.linkStatus = 'off'
		this.nextTrackIndex = 0
		this.nextTrackName = ''
		this.titleIndex = 0
		this.titleCount = 0
		this.titleName = ''
		this.setlistIndex = 0
		this.setlistName = 'All Cues'
		this.clickOn = false
		this.clickAvailable = false
		this.elapsed = 0
		this.remaining = 0
		this.looping = false
		// The Ready Light: stations ready, stations in all, the light (off, red,
		// yellow, green) and each station by number → { ready, name }.
		this.readyCount = 0
		this.readyStationCount = 0
		this.readyLight = 'off'
		this.readyStations = {}
		// The pads: the bank on screen (0 until SonaCue says), every pad by
		// "bank/place" → { on, name }, and which pad each held button pressed.
		this.padBank = 0
		this.padBankName = ''
		this.pads = {}
		this.padsDown = {}
	}

	async init(config) {
		this.config = config
		this.updateStatus(InstanceStatus.Connecting)

		this.initOsc()
		this.updateActions()
		this.updateFeedbacks()
		this.updateVariables()
		this.updatePresets()
	}

	async destroy() {
		if (this.oscPort) {
			this.oscPort.close()
			delete this.oscPort
		}
	}

	async configUpdated(config) {
		this.config = config
		// Maybe another SonaCue now: the refresh on connecting resends every
		// value, but only the Ready Light stations and the pads that SonaCue
		// has — one the last SonaCue reported must not stay lit.
		this.readyStations = {}
		this.padBank = 0
		this.padBankName = ''
		this.pads = {}
		this.padsDown = {}
		this.setVariableValues({ ...readyVariables(this), ...padVariables(this) })
		this.checkFeedbacks('readyStation', 'padPlaying', 'padsPlaying', 'padBankIs')
		this.initOsc()
	}

	getConfigFields() {
		return [
			{
				type: 'textinput',
				id: 'host',
				label: 'SonaCue Host',
				width: 8,
				regex: Regex.IP,
				default: '127.0.0.1',
			},
			{
				type: 'number',
				id: 'port',
				label: 'Command Port (SonaCue Settings → OSC → Listen Port)',
				width: 6,
				min: 1,
				max: 65535,
				default: 53000,
			},
			{
				type: 'number',
				id: 'receivePort',
				label: 'Feedback Port (SonaCue Settings → OSC → Feedback Port)',
				width: 6,
				min: 1,
				max: 65535,
				default: 53001,
			},
		]
	}

	updateActions() {
		UpdateActions(this)
	}

	updateFeedbacks() {
		UpdateFeedbacks(this)
	}

	updateVariables() {
		UpdateVariables(this)
	}

	updatePresets() {
		UpdatePresets(this)
	}

	initOsc() {
		if (this.oscPort) {
			this.oscPort.close()
			delete this.oscPort
		}

		this.updateStatus(InstanceStatus.Connecting)

		if (!this.config.host || !this.config.port) {
			this.updateStatus(InstanceStatus.BadConfig)
			return
		}

		this.oscPort = new osc.UDPPort({
			localAddress: '0.0.0.0',
			localPort: this.config.receivePort,
			remoteAddress: this.config.host,
			remotePort: this.config.port,
			metadata: true,
		})

		this.oscPort.on('ready', () => {
			this.updateStatus(InstanceStatus.Ok)
			this.log('info', 'OSC ready')
			// Ask for the whole state at once (SonaCue 2.0+) rather than wait up
			// to 10 s for SonaCue's own resend: names, cue, mode, Ready Light.
			this.sendOsc('/sonacue/status/refresh')
		})

		this.oscPort.on('error', (err) => {
			this.updateStatus(InstanceStatus.ConnectionFailure, err.message)
			this.log('error', 'OSC error: ' + err.message)
		})

		this.oscPort.on('message', (oscMsg) => {
			this.handleOscMessage(oscMsg)
		})

		this.oscPort.open()
	}

	/** Sends a command to SonaCue's OSC listener. `args` follow the `osc` package's
	 * `{ type, value }` shape (e.g. `{ type: 'i', value: 3 }`). */
	sendOsc(address, args = []) {
		if (!this.oscPort) return
		this.oscPort.send({ address, args })
	}

	/** Applies an incoming `/sonacue/status/*` feedback message to local state,
	 * then refreshes the feedbacks/variables/presets that depend on it. */
	handleOscMessage(oscMsg) {
		const args = oscMsg.args || []
		this.log('debug', `OSC in: ${oscMsg.address} ${JSON.stringify(args)}`)
		switch (oscMsg.address) {
			case '/sonacue/status/playing':
				this.playing = !!args[0]?.value
				// The countdown warning reads `playing` too: a cue stopped in its
				// last seconds sends no more time, so this is its only update.
				this.checkFeedbacks('isPlaying', 'remainingBelow')
				this.setVariableValues({ playing: this.playing ? 'Yes' : 'No' })
				break
			case '/sonacue/status/track':
				this.currentTrackIndex = args[0]?.value ?? 0
				this.currentTrackName = args[1]?.value ?? ''
				this.checkFeedbacks('currentTrackIs')
				this.setVariableValues({
					current_track_index: this.currentTrackIndex,
					current_track_name: this.currentTrackName,
				})
				break
			case '/sonacue/status/mode':
				this.mode = args[0]?.value ?? 'edit'
				this.checkFeedbacks('modeIs')
				this.setVariableValues({ mode: this.mode })
				break
			case '/sonacue/status/trackCount':
				this.trackCount = args[0]?.value ?? 0
				this.setVariableValues({ track_count: this.trackCount })
				this.updatePresets() // the per-track "Song" preset range depends on this
				break
			case '/sonacue/status/section':
				this.currentSectionIndex = args[0]?.value ?? 0
				this.currentSectionName = args[1]?.value ?? ''
				this.checkFeedbacks('currentSectionIs')
				this.setVariableValues({
					section_index: this.currentSectionIndex,
					section_name: this.currentSectionName,
				})
				break
			case '/sonacue/status/chase':
				this.chaseEnabled = !!args[0]?.value
				this.chaseStatus = args[1]?.value ?? (this.chaseEnabled ? 'no signal' : 'off')
				this.checkFeedbacks('chaseEnabled', 'chaseStatusIs')
				this.setVariableValues({
					chase: this.chaseEnabled ? 'On' : 'Off',
					chase_status: this.chaseStatus,
				})
				break
			case '/sonacue/status/link':
				this.linkRole = args[0]?.value ?? 'off'
				this.linkStatus = args[1]?.value ?? 'off'
				this.checkFeedbacks('linkMainLost', 'linkFollowing')
				this.setVariableValues({ link_role: this.linkRole, link_status: this.linkStatus })
				break
			case '/sonacue/status/next':
				this.nextTrackIndex = args[0]?.value ?? 0
				this.nextTrackName = args[1]?.value ?? ''
				this.setVariableValues({
					next_track_index: this.nextTrackIndex,
					next_track_name: this.nextTrackName,
				})
				break
			case '/sonacue/status/title':
				// A playlist cue's title in the graph: its number in the list, the
				// list's length, its name — 0, 0 and "" for any other cue.
				this.titleIndex = args[0]?.value ?? 0
				this.titleCount = args[1]?.value ?? 0
				this.titleName = args[2]?.value ?? ''
				this.checkFeedbacks('playlistLoaded')
				this.setVariableValues({
					title_index: this.titleIndex,
					title_count: this.titleCount,
					title_name: this.titleName,
				})
				break
			case '/sonacue/status/setlist':
				this.setlistIndex = args[0]?.value ?? 0
				this.setlistName = args[1]?.value ?? 'All Cues'
				this.checkFeedbacks('setlistIs')
				this.setVariableValues({ setlist_index: this.setlistIndex, setlist_name: this.setlistName })
				break
			case '/sonacue/status/click':
				this.clickOn = !!args[0]?.value
				this.clickAvailable = !!args[1]?.value
				this.checkFeedbacks('clickOn')
				this.setVariableValues({ click: !this.clickAvailable ? 'No grid' : this.clickOn ? 'On' : 'Off' })
				break
			case '/sonacue/status/time':
				// Sent up to four times a second while a cue plays, nothing while
				// it stands still. The third argument is 1 while the cue will loop
				// rather than reach its end.
				this.elapsed = args[0]?.value ?? 0
				this.remaining = args[1]?.value ?? 0
				this.looping = !!args[2]?.value
				this.checkFeedbacks('remainingBelow')
				this.setVariableValues({
					elapsed: formatTime(this.elapsed),
					remaining: formatTime(this.remaining, Math.ceil),
					elapsed_seconds: Math.floor(this.elapsed),
					remaining_seconds: Math.ceil(this.remaining),
				})
				break
			default: {
				// `/sonacue/status/ready…`, `/sonacue/status/pad…`.
				const change = applyReadyStatus(this, oscMsg.address, args) ?? applyPadStatus(this, oscMsg.address, args)
				if (change) {
					this.checkFeedbacks(...change.feedbacks)
					this.setVariableValues(change.variables)
				}
				break
			}
		}
	}
}

runEntrypoint(SonaCueInstance, [])
