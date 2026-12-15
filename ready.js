// SonaCue's Ready Light: stations (lights, video, the stage manager…) report
// ready over OSC, and the light goes red → yellow → green. Kept apart from
// main.js so the status parsing can be tested without Companion's runtime.

/** The most stations a SonaCue show has — `/sonacue/ready/<n>` takes no more. */
const READY_MAX_STATIONS = 32

/** Stations that get variables (name and state) and a preset of their own. The
 * "Ready Station" feedback and the actions reach all 32. */
const READY_VARIABLE_STATIONS = 8

/** What `/sonacue/status/ready i i s` reports as the light. */
const READY_LIGHTS = [
	{ id: 'off', label: 'Off (switched off, or no stations)' },
	{ id: 'red', label: 'Red (no station ready)' },
	{ id: 'yellow', label: 'Yellow (some stations ready)' },
	{ id: 'green', label: 'Green (every station ready)' },
]

const STATUS = '/sonacue/status/ready'

/** The variable values for station n (1-based). */
function readyStationVariables(self, n) {
	const station = self.readyStations[n]
	return {
		[`ready_${n}`]: station?.ready ? 'Yes' : 'No',
		[`ready_${n}_name`]: station?.name ?? '',
	}
}

/** Every Ready Light variable value, as `self` holds it now. */
function readyVariables(self) {
	const values = {
		ready_count: self.readyCount,
		ready_station_count: self.readyStationCount,
		ready_light: self.readyLight,
	}
	for (let n = 1; n <= READY_VARIABLE_STATIONS; n++) Object.assign(values, readyStationVariables(self, n))
	return values
}

/** Applies `/sonacue/status/ready i i s` (ready count, station count, light)
 * or `/sonacue/status/ready/<n> i s` (station n ready 1/0, its name) to
 * `self`. Returns the feedbacks to check and the variable values to set, or
 * null for any other address. A station that is gone is sent "not ready" with
 * no name, once. */
function applyReadyStatus(self, address, args) {
	if (address === STATUS) {
		self.readyCount = args[0]?.value ?? 0
		self.readyStationCount = args[1]?.value ?? 0
		self.readyLight = READY_LIGHTS.some((l) => l.id === args[2]?.value) ? args[2].value : 'off'
		return {
			feedbacks: ['readyLightIs'],
			variables: {
				ready_count: self.readyCount,
				ready_station_count: self.readyStationCount,
				ready_light: self.readyLight,
			},
		}
	}
	if (!address.startsWith(STATUS + '/')) return null
	const rest = address.slice(STATUS.length + 1)
	const n = Number(rest)
	if (String(n) !== rest || !Number.isInteger(n) || !(n >= 1 && n <= READY_MAX_STATIONS)) return null
	self.readyStations[n] = { ready: !!args[0]?.value, name: String(args[1]?.value ?? '') }
	return {
		feedbacks: ['readyStation'],
		variables: n <= READY_VARIABLE_STATIONS ? readyStationVariables(self, n) : {},
	}
}

module.exports = {
	READY_MAX_STATIONS,
	READY_VARIABLE_STATIONS,
	READY_LIGHTS,
	readyVariables,
	applyReadyStatus,
}
