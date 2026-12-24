// SonaCue's pads: a grid of sounds in banks, played beside the cue. Kept apart
// from main.js, like ready.js, so it can be tested without Companion's runtime.

/** A SonaCue show has up to 16 banks of up to 100 pads (10 columns × 10 rows). */
const MAX_BANKS = 16
const MAX_PADS = 100

/** Pads of the bank on screen that get a name variable and a preset: a Stream
 * Deck XL full. The actions and the feedback reach every pad. */
const PAD_VARIABLES = 32

/** What the Bank option says for "whichever bank SonaCue shows". */
const SHOWN_BANK = 0

const STATUS = '/sonacue/status/pad/'

const key = (bank, pad) => `${bank}/${pad}`
const whole = (value, max) => {
	const n = Number(value)
	return Number.isInteger(n) && n >= 1 && n <= max ? n : null
}

/** The bank an option means: its number, or the one on screen — null until
 * SonaCue has said which that is. */
function resolveBank(self, value) {
	return Number(value) === SHOWN_BANK ? whole(self.padBank, MAX_BANKS) : whole(value, MAX_BANKS)
}

/** The pad an action or a feedback means, null for none. */
function resolvePad(self, options) {
	const bank = resolveBank(self, options.bank)
	const pad = whole(options.pad, MAX_PADS)
	return bank && pad ? key(bank, pad) : null
}

/** The names of the pads on screen, by their place. */
function padNameVariables(self) {
	const values = {}
	for (let n = 1; n <= PAD_VARIABLES; n++) values[`pad_${n}_name`] = self.pads[key(self.padBank, n)]?.name ?? ''
	return values
}

/** Every pad variable value, as `self` holds it now. */
function padVariables(self) {
	return {
		pad_bank: self.padBank,
		pad_bank_name: self.padBankName,
		pads_playing: Object.values(self.pads).filter((pad) => pad.on).length,
		...padNameVariables(self),
	}
}

/** Applies `/sonacue/status/pad/<bank>/<pad> i s` (1 while it sounds, its
 * name; 0 and "" once for a pad that is gone) or `/sonacue/status/pads/bank
 * i s` (the bank on screen) to `self`. Returns the feedbacks to check and the
 * variable values to set, or null for any other address. */
function applyPadStatus(self, address, args) {
	if (address === '/sonacue/status/pads/bank') {
		self.padBank = args[0]?.value ?? 0
		self.padBankName = String(args[1]?.value ?? '')
		// Every button of the bank on screen stands for another pad now.
		return { feedbacks: ['padPlaying', 'padBankIs'], variables: padVariables(self) }
	}
	if (!address.startsWith(STATUS)) return null
	const parts = address.slice(STATUS.length).split('/')
	const bank = whole(parts[0], MAX_BANKS)
	const pad = whole(parts[1], MAX_PADS)
	if (parts.length !== 2 || !bank || !pad || key(bank, pad) !== parts.join('/')) return null
	const name = String(args[1]?.value ?? '')
	const on = !!args[0]?.value
	if (name === '' && !on) delete self.pads[key(bank, pad)]
	else self.pads[key(bank, pad)] = { on, name }
	const { pads_playing } = padVariables(self)
	const variables = { pads_playing }
	if (bank === self.padBank && pad <= PAD_VARIABLES) variables[`pad_${pad}_name`] = name
	return { feedbacks: ['padPlaying', 'padsPlaying'], variables }
}

module.exports = {
	MAX_BANKS,
	MAX_PADS,
	PAD_VARIABLES,
	SHOWN_BANK,
	resolveBank,
	resolvePad,
	padVariables,
	applyPadStatus,
}
