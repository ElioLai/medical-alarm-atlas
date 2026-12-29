/* English teaching copy. Keys and component order match the seven labs.
   Edition-specific instructions are composed in editions.js. */
const englishTitles = [
  'Visual alarms',
  'Auditory bursts',
  'Priority',
  'Alarm delays',
  'Inactivation',
  'Latch & reset',
  'Sound levels'
]
const enCourses = [
  {
    room: 'Visual inspection',
    parts: [
      [
        'Alarm light',
        'Locate the unit that needs attention and read its highest priority. Change priority to compare colour, rate and on-time.'
      ],
      ['Photodetector', 'The detector converts light intensity to voltage. Verify colour separately.'],
      [
        'Oscilloscope',
        'Use two edges of the same slope to measure a period. Measure the illuminated interval within it.'
      ],
      [
        'Observer',
        'Choose Observer, then switch between 1 m and 4 m. The field of view stays fixed. At a distance, locate the unit. Up close, identify the event. Confirm visibility on the real device.'
      ]
    ],
    setup: [
      'Establish whether visual location is needed. At 4 m check the highest priority and visibility. Review the low-only exception and any special conditions for body-worn devices.',
      'At 1 m check each condition and its priority. Distinguish information signals from high and medium alarms. Verify acuity of logMAR 0 or 6/6, corrected if needed, the specified 30° viewing range and 100–1,500 lx illumination.',
      'Aim a detector at the indicator and feed its output to the scope. Check ambient light and saturation before capturing several periods. Document timing if using video. Observation distance does not set detector spacing.'
    ],
    why: [
      'Flash rate and time on are independent. Hold the rate steady and vary the duty cycle.',
      'Frequency is 1/T. Duty cycle is the time on divided by T. Compare several cycles to distinguish the alarm envelope from display refresh or PWM.',
      'Table 2 covers indicator lights and simulations. High uses red at 1.4–2.8 Hz. Medium uses yellow at 0.4–0.8 Hz. Both use a 20–60% duty cycle. Low is steady cyan or yellow.'
    ],
    fault: [
      'The indicator looks steady on video, but the detector sees a pattern.',
      'What should you check first?',
      ['Replace the lamp', 'Check frame rate, exposure and detector range'],
      1,
      'Sampling can miss dark periods. Saturation can flatten peaks.',
      'Keep the illumination and event fixed. Check several cycles, colour, location at 4 m and identification at 1 m.'
    ],
    fields: [
      'Viewing distance / m',
      'Viewing angle / °',
      'Acuity and correction',
      'Illuminance / lx',
      'Condition and priority',
      'Colour',
      'Period T / ms',
      'Time on / ms',
      'Flash rate / Hz',
      'Duty cycle / %',
      'Location, identification and information signals',
      'Trace ID'
    ]
  },
  {
    room: 'Time and spectrum',
    parts: [
      ['Transducer', 'Keep separate evidence of electrical drive and acoustic output.'],
      [
        'Acquisition',
        'Capture either the voltage across the transducer or an acoustic waveform from the microphone.'
      ],
      [
        'Scope / FFT',
        'Start with a whole burst, then inspect one pulse and its spectrum. A single overall dB value cannot show timing or frequency components.'
      ]
    ],
    setup: [
      'Identify the signal set and verification route. For the Tables 3 and 4 route, capture adjacent bursts for each applicable priority.',
      'For electrical acquisition, have qualified staff verify isolation, common-mode limits and input ratings. Use a suitable differential measurement system and scope. Connections shown are illustrative.',
      'For acoustic capture, verify usable waveform output or use a measurement microphone and recorder. Check bandwidth, sample rate, time base and dynamic range.',
      'At 1 m or the intended operator position, verify the acoustic fundamental and additional harmonics. Save the burst, individual pulse and spectrum.'
    ],
    why: [
      'Read the rhythm, the pulse envelope and then the frequency content. Measure the interburst interval from the end of one burst to the start of the next.',
      'High priority uses 10 pulses. Gaps after 3 and 8 are 2x + td. After 5 allow 0.35–1.30 s. Medium has 3 pulses, low 1 or 2. x is 50–125 ms and y is 125–250 ms. Check ±5% variation and medium td+y ≥ high td+x. Check that interburst intervals do not decrease from high to low priority.',
      'Table 4 covers a 150–1,000 Hz fundamental and at least four harmonic components in 300–4,000 Hz. Separately verify the fundamental and at least three additional harmonics in 150–4,000 Hz. Check rise at 10–40% of td and avoid overlap. Relative level within ±15 dB is guidance.'
    ],
    fault: [
      'Timing looks correct on the scope, but the microphone shows only one strong peak.',
      'What comes first?',
      ['Check the acoustic chain and FFT window', 'Reject the electrical timing'],
      0,
      'Speaker response, the enclosure, bandwidth and the observation window affect the spectrum.',
      'Keep level, position and signal type fixed. Check noise and clipping and capture a stable segment again.'
    ],
    fields: [
      'Signal set and acquisition',
      'Sample rate, bandwidth and window',
      'Pulses per burst',
      'Spacing ts / ms',
      'x or y and variation',
      'Interburst interval tb / s',
      'Maximum pulse difference / dB',
      'Fundamental f₀ / Hz',
      'Frequencies and relative levels / Hz, dB',
      'Components in 300–4,000 Hz',
      'Additional harmonics in 150–4,000 Hz',
      'td / ms',
      'tr / ms',
      'tf / ms',
      'Trace and spectrum IDs'
    ]
  },
  {
    room: 'Priority review',
    parts: [
      ['Priority indication', 'Compare the assigned priority with what the device displays.'],
      ['Simulator', 'Reproduce a defined event and observe the indications.'],
      [
        'Risk file',
        'Check the potential consequence of failing to respond, its onset and the applicable particular standard.'
      ]
    ],
    setup: [
      'List physiological and technical conditions from the instructions and link each to its risk record.',
      'Trigger a defined event. Document the displayed and stated priority. Loudness alone cannot establish priority.'
    ],
    why: [
      'The same harm can call for a faster response if it develops sooner.',
      'Immediate onset usually leaves insufficient time for manual correction. Prompt onset allows intervention. Delayed onset gives more time.',
      'Apply Table 1 with the risk file and particular standard. For delayed minor harm consider low priority, an information signal or no alarm condition.'
    ],
    fault: [
      'Two signals sound equally loud and have been given the same priority.',
      'What determines priority?',
      ['Measured dB', 'Harm from no response and time to onset'],
      1,
      'Level varies with settings and distance.',
      'Return to the risk analysis. Repeat the event, compare Table 1, device behaviour and instructions.'
    ],
    fields: [
      'Alarm and category',
      'Potential harm',
      'Onset class',
      'Risk record ID',
      'Applicable particular clause',
      'Expected priority',
      'Observed indications'
    ]
  },
  {
    room: 'Synchronized timing',
    parts: [
      ['Source', 'Distinguish condition detection from signal generation.'],
      ['Event simulator', 'Create a reproducible start marker.'],
      ['Common time base', 'Align the marker, device log, light and sound.'],
      [
        'Remote display',
        'Record departure, arrival and remote indication separately. State synchronization uncertainty.'
      ]
    ],
    setup: [
      'Capture the simulator marker and local display together. Record frame rate and synchronized audio or acquisition channels.',
      'Use verified logs or a test interface for the internal decision. If only the event and output are visible, report their total delay.',
      'For distributed systems record source detection, transmission, receipt and remote output. Define endpoints and verify the applicable maximum remote or technical alarm delays.'
    ],
    why: [
      'Detection takes time. Turning a decision into a signal takes additional time.',
      'Record t₀, t₁ and t₂ for every run. Condition delay is t₁−t₀. Signal generation delay is t₂−t₁. Divide frame difference by frame rate for seconds. Include synchronization uncertainty.',
      'Compare the sum of maxima with 10 s and the sum of means with 5 s. Exceeding either threshold triggers the relevant disclosure check.'
    ],
    fault: [
      'The entire 7 s seen on video was recorded as condition delay.',
      'What evidence is missing?',
      ['Internal detection time', 'A louder alarm'],
      0,
      'The recording may only contain the start and the screen response.',
      'Add a synchronized log. Measure both delays over multiple runs. Document why a split is unavailable, if applicable.'
    ],
    fields: [
      'Event and run',
      'Frame rate and synchronization',
      'Event t₀',
      'Detection t₁',
      'Signal t₂',
      'Sent / received',
      'Remote output',
      'Delays / s',
      'Maxima and means / s',
      'Disclosure location'
    ]
  },
  {
    room: 'Control checks',
    parts: [
      ['Current condition A', 'Observe the required close visual indication as audio changes.'],
      ['New event B', 'After taking action, trigger a different condition that was previously absent.'],
      ['Control', 'Check state indicators, control markings and termination criteria.']
    ],
    setup: [
      'Record scope and timer settings. Trigger A and test audio paused, audio off and acknowledged separately.',
      'Keep A active and trigger B. Compare both outputs. Clear A or let the timeout expire and repeat. Check all applicable states in Table 5, including both acknowledge modes.'
    ],
    why: [
      'Acknowledging one event does not acknowledge future events.',
      'Acknowledge applies to affected active conditions and ends when they clear. A timed acknowledgement also expires. Confirm the actual scope of each audio control.',
      'Table 5 separates visual state indication and control marking. Check Annex C. Preserve the required 1 m visual indication during audio pause, audio off and acknowledgement.'
    ],
    fault: [
      'After A is acknowledged, new B is also silent.',
      'What should you check first?',
      ['System-wide audio pause or off', 'Flash duty cycle'],
      0,
      'A system-wide operation and acknowledgement can have different scopes.',
      'Clear other inactivation states. Acknowledge A, trigger an independent audible B, capture the indicators and check recovery.'
    ],
    fields: [
      'Inactivation state',
      'Scope',
      'End condition and time limit',
      'Table C.1 indicator',
      'Control marking C.1 / C.2',
      'A output',
      'New B output',
      'Recovery evidence'
    ]
  },
  {
    room: 'Control checks',
    parts: [
      ['Signal output', 'Compare sound and light before and after the event clears.'],
      ['Simulator', 'Apply and remove the trigger with verifiable time markers.'],
      ['Reset control', 'Operate reset. Note residual indications and repeat the event.']
    ],
    setup: [
      'Wait for stable alarm output. Remove the cause without resetting.',
      'Record sound, light and text separately, with times of event clearance, signal end and operator action. Reset and trigger the event again.'
    ],
    why: [
      'A signal can remain after the event clears.',
      'Non-latching signals stop automatically. Latching signals continue. Real systems can mix policies across channels. The example uses the same policy for both.',
      'Check the short-event provisions in 6.10. Unless inactivated, medium priority completes at least one burst and high priority at least half a burst. Check the applicable signal set too.'
    ],
    fault: [
      'A few pulses continue after a brief event ends.',
      'Does that prove latching?',
      ['Yes', 'Check minimum burst completion first'],
      1,
      'Finishing a minimum sequence may extend the sound.',
      'Trigger a longer event, allow a full burst and remove the cause. Compare output stop times with the reset action.'
    ],
    fields: [
      'Channel and policy',
      'Trigger and clearance times',
      'Pulses completed',
      'Reset time',
      'Output end times',
      'Reset marking',
      'Retrigger result'
    ]
  }
]
const enRules = [
  [
    'Scope and references',
    'Establish whether an alarm system is provided. Check the applicable particular standard and modifications.'
  ],
  [
    'Terms and general requirements',
    'Distinguish a detected alarm condition from the signal presented to the operator. Separate physiological and technical conditions.'
  ],
  [
    'Marking and documents',
    'Compare indicators, control markings and accompanying documents. Review Annexes B and C.'
  ],
  [
    'Conditions and priorities',
    'Use Table 1 with the potential harm from no response and the onset of harm. Check the risk file and instructions.'
  ],
  ['Intelligent alarms', 'Review the stated algorithm, simultaneous conditions and any changes in priority.'],
  [
    'Signal generation',
    'Identify the visual indications for each condition. Determine additional signals from the use environment, risk and particular requirements.'
  ],
  [
    'Visual indicators',
    'At 4 m check location and highest priority where applicable. At 1 m identify the condition and priority. Check the low-only exception.'
  ],
  [
    'Auditory bursts',
    'Identify the applicable signal set. Inspect timing, pulse count, spacing, spectrum and supporting evidence.'
  ],
  [
    'Sound levels and information signals',
    'Check the high and medium sound level range and distinguish information signals. Choose the geometry by edition and log the applicable volume settings.'
  ],
  [
    'Volume adjustment',
    'Review user controls, low-volume hazards and limits available to the responsible organization.'
  ],
  ['Verbal alarms', 'Review risk management evidence and Annex E.'],
  [
    'Disclosure of delays',
    'Compare sums of maxima and means with 10 s and 5 s. Review 6.4.2 separately for distributed systems.'
  ],
  [
    'Alarm presets',
    'Check start-up, selection, recovery and restoration of settings after brief supply interruptions.'
  ],
  [
    'Alarm limits',
    'Compare fixed, adjustable and automatic limits. Observe indication and behaviour during changes.'
  ],
  [
    'Security',
    'Identify the settings the operator and responsible organization may each change. Verify access restrictions.'
  ],
  [
    'Inactivation',
    'Distinguish audio paused, audio off and acknowledged. Preserve required close visual indications and check scope.'
  ],
  ['Reset', 'Verify method and marking. Reset alone cannot establish that the cause has cleared.'],
  ['Latching', 'Remove the trigger and check which outputs persist, stop automatically or require action.'],
  [
    'Distributed alarms',
    'Check transmission paths, delivery confirmation where applicable, communication failures and affected technical alarms.'
  ],
  [
    'Logging',
    'Check entries, time base, power interruptions, capacity handling and the accompanying documents.'
  ],
  ['Guidance and rationale', 'Informative background to the clauses and timing model.'],
  ['Marking guide', 'Use the document-type index to trace required information.'],
  ['Symbols', 'Review the symbol, its meaning and conditions of use.'],
  ['Auditory guidance', 'Consider the environment and signal discrimination.'],
  ['Verbal guidance', 'Review language, context of use and intended users.'],
  ['Reserved melodies', 'Check the categories, meanings and restrictions in the applicable edition.']
]
function modelTerm(text) {
  if (!isEn) return text
  return (
    {
      台车式超声仪: 'Ultrasound cart',
      便携监护仪: 'Portable monitor',
      示波器: 'Oscilloscope',
      测量话筒: 'Microphone',
      换能器: 'Transducer',
      光电探测器: 'Photodetector',
      观察位置: 'Observer',
      差分采集: 'Differential input',
      远端显示: 'Remote display',
      同步采集: 'Common time base',
      风险资料: 'Risk file'
    }[text] || text
  )
}
