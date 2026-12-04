// LAT US approved airport list (THB Appendix A, updated 07 APR 2026) + FAA field elevation (FAA ADDS, ft).
// Keyed by FAA ident. Flags: solo, dual, day VFR, day IFR, night VFR, night IFR. dist: NM from GYR.
// tz: IANA time zone (AZ has no DST). wx: see NOAW below. rw / mv: see RWY below.
// lim: SR20 limits parsed from the notes. tw: max tailwind (kt) per runway end, '*' = all runways.
// noTO: runway ends not authorized for takeoff; noUse: not authorized at all. Runway ids without leading zero.
// Used by app.js (autocomplete, info, checks) and Wx.latChecks (tested). Verify against the current THB.
(function (root) {
'use strict';
const FIN = 'Payment: UAA fuel card or personal CC.';
const HI = (mtom, temp) => [`MTOM ${mtom} lb · max temp for T/O & T/G ${temp} °C`, 'Air conditioning off till 1000 ft AGL', 'Apply leaning procedures. Only static T/O.'];
const A = {
  A39: ['Ak Chin Regional, AZ', 'NYYNNN', 34.4, 1307, {}, ['TPA not published. Use 2300 ft MSL.', 'AWOS-3 126.9 (phone 520-568-7704). If unavailable, use KCGZ AWOS 132.17.', 'Fuel 24 hrs, self-service only outside business hours. ' + FIN]],
  '1AZ0': ['Bishop Pvt Airfield, AZ', 'YYYNNN', 19, 1261, {}, ['CAUTION: joint use airport, extensive military parachuting 17,999 MSL and below.', 'LAT aircraft only during "Bishop GREEN" status. "Bishop RED": operations and overhead transitions PROHIBITED.', 'Student must be trained on Bishop Ops before going solo.', 'Bishop status: ForeFlight > 4. Flight Planning and Navigation > 5. Bishop & E63 Procedures.']],
  BLH: ['Blythe, CA', 'YYYYNY', 117.8, 399.6, {}, ['DO NOT OVERFLY THE AIRPORT (parachute activity on airport).', 'Heavy military parachute activity at times, check NOTAMs.', "Drop zones on airport and west of runways. Call sign 'Sky Fall' on 131.50.", 'Rwy 26 preferred if winds within dual / solo limits.', 'Departing Rwy 17: complete Line Up Checklist before entering Rwy 17 for back taxi.', 'Night IFR: approaches on 08/26 only. No circling. Follow ODP. Check fuel timings.']],
  BXK: ['Buckeye, AZ', 'YYYNYN', 15.3, 1033, {}, ['DO NOT OVERFLY THE AIRPORT (parachute activity on east side).', 'Glider operations may be using opposite direction runway.', 'Avoid the Palo Verde Power Plant ~8 NM SW of the airport.', 'Self-service fueling only. ' + FIN]],
  IFP: ['Bullhead City, AZ', 'YYYYNN', 150, 707.1, {}, ['Avoid the Mohave Power Generating station ~1.5 NM west (thermal turbulence).', 'Park as far south as A4. Fuel at FBO on east side. ' + FIN]],
  CGZ: ['Casa Grande, AZ', 'NYYYYY', 42, 1464.4, {}, ['LOCAL PROCEDURES: arrivals Rwy 5 when parachute jumping active, enter pattern from the wash / HWY 387 intersection east of I-10. Departures Rwy 5: passing 400 ft AGL turn right heading 060 until I-10.', 'Landing Rwy 23: extend downwind and overshoot final over the green tank. Avoid the trailer park NE of the field.', 'Rwy 05 used with up to 10 kt tailwind for instrument approaches; priority to IFR traffic.', 'IFR approaches: commence circling at TPA (2502 ft MSL).', 'Aircraft holding over TFD VOR 7 NM SW. Apply AFTW procedures.', 'Fuel at FBO. ' + FIN]],
  CHD: ['Chandler, AZ', 'YYYYYY', 29.6, 1243.4, {}, ['High amount of student training (fixed wing and rotorcraft).', 'Rwy 04R/22L: fly wider downwind (~1.5 NM) for helicopter patterns on taxiway C.', 'Aerobatic area 5 NM SE (PXR R133 / 19 DME) 1800-5000 ft MSL, daily.', 'Instrument approaches authorized if Rwy 4 in use; missed approach min 2500 MSL.', 'Park at Chandler Air Service FBO, north ramp, first two rows. UNICOM 122.95 for fuel. ' + FIN]],
  P08: ['Coolidge, AZ', 'NYYYNY', 56, 1576.1, { noUse: ['17', '35'] }, ['DO NOT OVERFLY THE AIRPORT. Parachute jumping 17,000 MSL and below. Jump aeroplanes use ALL runways!', 'Rwy 17/35 not authorized for LAT.', 'Aerobatic box ENE of the airport, surface to 4500 MSL.', 'Apply AFTW procedures for IFR operations.', 'Self-service fueling only. ' + FIN]],
  DVT: ['Deer Valley, AZ', 'NYYYNY', 21.6, 1478.1, {}, ['Hot air balloon ops N of the airport.', 'Be aware of hot spots while taxiing, review airport diagram.', 'Park on the south ramp, fuel at Cutter FBO. ' + FIN]],
  FLG: ['Flagstaff, AZ', 'NYYYNN', 107.9, 7014.7, { mtom: 2900, maxTemp: 25, tw: { '*': 5 }, hi: true }, [...HI(2900, 25), 'Max tailwind 5 kt.', 'Noise abatement area 3 NM south. Avoid overflight.', 'Possible windshear & turbulence when surface wind exceeds 10 kt.', 'Park and fuel at Wiseman Aviation. ' + FIN]],
  E63: ['Gila Bend, AZ', 'YYYNNN', 32.4, 788.7, {}, ['Advise Gila Bend AF Tower on 127.75 of intentions. Monitor GXF tower while in the pattern.', 'DO NOT CROSS THE I-8 AT ANY TIME!', 'Departures Rwy 22: extend upwind to TPA before crosswind unless this overflies I-8 or KGXF Class D.', 'Use WX from GXF; if closed, BXK AWOS (119.625).', 'Park on ramp. Self-service fueling only. ' + FIN]],
  SEE: ['Gillespie, CA', 'NYYYNN', 234.1, 387.5, {}, ['LAHSO operations in effect.', 'Noise abatement in all quadrants. Review Chart Supplement.', 'Dissimilar TPAs depending on runway and time of day.', 'High volume of helicopter training.', 'Park at transient parking. Fuel from FBO. ' + FIN]],
  GEU: ['Glendale, AZ', 'YYYYYY', 7.4, 1071.3, {}, ['Park in front of terminal building.', 'Fuel at Glendale Aviation FBO. ' + FIN]],
  IPL: ['Imperial, CA', 'NYYNNN', 164.8, -53.6, {}, ['Caution: do not confuse El Centro NAS with Imperial County Airport.', 'Rwy 32 designated calm wind runway.', 'Park and fuel at FBO on east ramp. ' + FIN]],
  TRM: ['Jacqueline Cochran Regional / Palm Springs, CA', 'NYYYNN', 189.7, -114.4, {}, ['Within the Palm Springs TRSA.', 'Rwy 35 VGSI unusable beyond 8 NM due to terrain.', 'Park and fuel at FBO. ' + FIN]],
  IGM: ['Kingman, AZ', 'YYYYNN', 134.6, 3448.8, { mtom: 3000, maxTemp: 25, tw: { '*': 5 }, hi: true }, [...HI(3000, 25), 'Max tailwind 5 kt on all runways.', 'Rwy 2 preferred for calm winds.', 'Ultralight & model airplane activity NW of airport.', 'Park and fuel at FBO. ' + FIN]],
  HII: ['Lake Havasu, AZ', 'YYYYNN', 119.9, 782.8, {}, ['Rwy 32 designated calm wind runway.', 'Noise abatement, avoid residential areas.', 'Rwy 32: climb runway heading 1 NM then turn 290 until 2500 ft MSL.', 'Park and fuel at FBO. ' + FIN]],
  AVQ: ['Marana NW Regional (Tucson), AZ', 'YYYYNY', 85, 2031.5, { noTO: ['3', '21'] }, ['DO NOT OVERFLY AIRPORT!', 'Acrobatic box 2 NM SE, surface to 7000 ft MSL.', 'Stay east of I-10 while maneuvering for 45 deg entry.', 'Rwy 12 preferred calm wind runway.', 'Rwy 03/21 not authorized for SOLO; DUAL ONLY, FULL STOP LANDING ONLY, no takeoffs.', 'Park and fuel at FBO. ' + FIN, 'Night IFR: RNAV 12 only; full stop only. No circling. Follow ODP. Check fuel timings.']],
  EED: ['Needles, CA', 'YYYYNN', 137.9, 983.1, { noUse: ['2', '20'] }, ['Rwy 02/20 not authorized.', 'Rwy 11/29: loose gravel and pavement cracks, use caution.', 'Fuel during business hours, self-service 24/7. ' + FIN]],
  OLS: ['Nogales, AZ', 'NYYYNN', 143, 3955.3, {}, ['CAUTION: close to ADIZ & USA / Mexico border.', 'Restricted airspace ~5 NM east of the field.', 'Rwy 22 preferred calm wind. Straight-in approaches not authorized.', 'Rwy 04: touch and go not authorized (upslope).', 'Park and fuel at FBO. ' + FIN]],
  VGT: ['North Las Vegas, NV', 'NYYYNN', 217.6, 2205, { noTO: ['12L', '30R'] }, ['LAHSO operations.', 'Several hot spots, use caution when taxiing.', 'Rwy 12L/30R: no takeoffs. DUAL ONLY, FULL STOP LANDING ONLY.', 'Park at the terminal. Fuel from FBO. ' + FIN]],
  PSP: ['Palm Springs, CA', 'NYYYNN', 207.7, 476.6, {}, ['Do not mistake center taxiway C for Rwy 13R/31L.', 'Noise sensitive areas in all quadrants.', 'Avoid lengthy idle on ramp; run-ups on ramp prohibited.', 'Several hot spots, review airport diagram.', 'Park and fuel at Atlantic Aviation (fuel purchase waives ramp fee). ' + FIN]],
  P20: ['Parker, AZ', 'YYYYNY', 104.1, 458.4, {}, ['Intermittent high altitude military parachute jumping in the vicinity.', 'Park on west ramp, fuel from FBO. ' + FIN, 'Night IFR: RNAV 2 only. No circling. Follow ODP. Check fuel timings.']],
  PAN: ['Payson, AZ', 'NYYYNN', 71.9, 5160.4, { mtom: 3000, maxTemp: 25, tw: { 24: 5, 6: 0 }, hi: true }, [...HI(3000, 25), 'Max tailwind Rwy 24 5 kt, Rwy 06 no tailwind.', 'Rwy 24 calm wind runway.', 'Noise abatement in effect, multiple patterns prohibited.', 'Do not fly below 1000 ft AGL over the town. Rwy 24 departure: turn 30 deg north (~274) for 2 NM.', 'Park on south ramp, fuel from FBO. ' + FIN]],
  GYR: ['Phoenix-Goodyear, AZ', 'YYYYYY', null, 969.1, {}, ['Calm wind Rwy 21.', 'Use GEU ASOS 119.425 when GYR tower is closed.', 'See LAT published VFR / IFR departure & arrival procedures; request them by name.', 'Noise abatement: maintain 1000 ft AGL till south of I-10.', 'Park and fuel according to local procedures. ' + FIN]],
  IWA: ['Phoenix-Mesa Gateway, AZ', 'YYYYYY', 36, 1384.1, {}, ['Intersection takeoffs shall not be requested; may be accepted if performance allows.', 'Solo arrivals from SW-W: 10 NM SW R-210 IWA at 3000 ft MSL; call tower as "10 NM SW".', 'Solo departures SW-W: R-210 climbing 3500 ft MSL until 10 DME.', 'Dual flights may plan other arrivals & departures for training.', 'Non-standard TPA.', 'Avoid PHX Class B on departure and climb out.', 'Park and fuel at Gateway Aviation Services FBO. ' + FIN]],
  MZJ: ['Pinal Airpark, AZ', 'YYYNNN', 75.8, 1893.3, {}, ['DO NOT OVERFLY AIRPORT! Military parachute training FL250 & below. Jump area SW of Rwy 12/30.', 'High volume of military helicopter training.', 'Numerous controlled vehicles crossing Rwy 12/30.', 'Rwy 12 calm wind.', 'Fuel at FBO. ' + FIN]],
  PRC: ['Prescott, AZ', 'NYYYNY', 72.9, 5045.2, { mtom: 3000, maxTemp: 30, tw: { '3R': 5, '21L': 5 }, noTO: ['3L', '21R', '12', '30'], hi: true }, [...HI(3000, 30), 'Max tailwind Rwy 3R/21L 5 kt.', 'Rwy 3L/21R & 12/30 NOT authorized for takeoff. FULL STOP LANDING ONLY.', 'LAHSO operations in effect.', 'Hot spots on the field, review airport diagram.', 'Winch tow up to 2500 AGL ~6 NM E at Goodwin Memorial Field.', 'Park and fuel at FBO (self-service for wingspan 50 ft or less). ' + FIN, 'Night IFR: circling NA when tower closed. Check density altitude. Follow ODP. Check fuel timings.']],
  RNM: ['Ramona, CA', 'NYYYNN', 228.9, 1394.9, {}, ['Calm wind Rwy 27.', 'Noise sensitive area NE-SE, noise abatement in effect.', 'Fire fighting aircraft and air tankers year round.', 'Extensive helicopter training.', 'Park and fuel at FBO. ' + FIN]],
  RYN: ['Ryan, AZ', 'YYYYNY', 97.9, 2418.9, { noTO: ['15', '33'] }, ['Rwy 15/33 not authorized for SOLO, not for takeoff. FULL STOP LANDING ONLY.', 'Rwy 06L/24R not authorized when tower is closed.', 'Park and fuel at FBO, full-service 0800-1700 local, self-service 24/7. ' + FIN]],
  SAD: ['Safford, AZ', 'YYYYNN', 143, 3178.4, {}, ['Military aircraft in vicinity of airport.', 'Use caution, crossing runways.', 'Park and fuel at FBO, self-service 24/7. ' + FIN]],
  SDL: ['Scottsdale, AZ', 'NYYYNN', 26.2, 1510.1, {}, ['One touch and go and depart, or full stop only. Touch and goes NA 0430-1300Z.', 'Noise sensitive areas in all quadrants.', 'Parking at Atlantic or Signature, fee waived with fuel purchase. ' + FIN]],
  SOW: ['Show Low, AZ', 'NYYYNN', 128.5, 6415.5, { mtom: 3000, maxTemp: 25, tw: { 7: 5, 25: 5 }, noUse: ['4', '22'], hi: true }, ['Rwy 4/22 not authorized.', ...HI(3000, 25), 'Max tailwind Rwy 07/25 5 kt.', 'Park at the terminal. Fuel from FBO via line service. ' + FIN]],
  TUS: ['Tucson, AZ', 'NYYYYY', 106.7, 2643, {}, ['Do not mistake Davis Monthan AFB for TUS.', 'Intersection takeoffs authorized if performance calculated for the intersection TOR/TOD.', 'Wake turbulence from large and military jet departures.', 'Fuel via Atlantic or Million Air; call ahead with ETA and fuel request. ' + FIN]],
  E25: ['Wickenburg, AZ', 'NYYNNN', 38.3, 2378.6, {}, ['Rising terrain SW of the airport.', 'Avoid noise sensitive areas south of the field.', 'Private airpark 4 NM north of the field.', 'Self-service fueling available. ' + FIN]],
  INW: ['Winslow, AZ', 'NYYYNN', 126.1, 4941.1, { mtom: 3000, maxTemp: 30, tw: { 4: 5, 22: 5 }, noUse: ['11', '29'], hi: true }, ['Rwy 4/22 primary. Do not use 11/29 (poor runway condition).', ...HI(3000, 30), 'Max tailwind Rwy 04/22 5 kt.', 'Fuel at Wiseman Aviation. ' + FIN]],
  NYL: ['Yuma, AZ', 'NYYYNY', 121.2, 213.3, {}, ["Caution: Rwy 3/21 have arresting cables.", 'Military airplanes. LAHSO operations.', 'Park and fuel at Million Air. ' + FIN]],
};
// Fields aviationweather.gov has no record for: nearby METAR stations [id, NM] (from the LAT notes / nearest).
const NOAW = {
  E63: { wx: [['KGXF', 5], ['KBXK', 27]] },
  '1AZ0': { wx: [['KA39', 19], ['KGYR', 20]] },
  P20: { wx: [['KHII', 25]] },
  E25: { wx: [] },
};
// Runways as published in ForeFlight (copied 03 DEC 2026): [magnetic variation °E,
//   [length ft, width ft, surface, [end, magnetic heading, TORA ft, LDA ft], [other end …]], …more runways].
// These are the headings on the charts; the autofill uses them instead of the online sources. Re-check each AIRAC cycle.
const RWY = {
  '1AZ0': [10, [4500, 75, 'paved', ['09', 90, 4500, 4500], ['27', 270, 4500, 4500]]],
  A39: [12, [4751, 50, 'paved', ['04', 36, 4751, 4751], ['22', 216, 4751, 4461]]],
  AVQ: [12, [3892, 75, 'paved', ['03', 33, 3892, 3398], ['21', 213, 3892, 3892]], [6901, 100, 'paved', ['12', 123, 6901, 6901], ['30', 303, 6901, 6901]]],
  BLH: [13, [6543, 150, 'paved', ['08', 77, 6543, 6543], ['26', 257, 6543, 6543]], [5800, 100, 'paved', ['17', 167, 5800, 5800], ['35', 347, 5800, 5800]]],
  BXK: [13, [5500, 75, 'paved', ['17', 169, 5500, 5500], ['35', 349, 5500, 5500]]],
  CGZ: [12, [5200, 100, 'paved', ['05', 48, 5200, 5200], ['23', 228, 5200, 5200]]],
  CHD: [12, [4401, 75, 'paved', ['04L', 38, 4401, 4401], ['22R', 218, 4401, 4401]], [4870, 75, 'paved', ['04R', 38, 4870, 4870], ['22L', 218, 4870, 4870]]],
  DVT: [12, [4500, 75, 'paved', ['07L', 74, 4500, 4500], ['25R', 254, 4500, 4500]], [8196, 100, 'paved', ['07R', 74, 8196, 7299], ['25L', 254, 8196, 7281]]],
  E25: [13, [6101, 75, 'paved', ['05', 47, 6101, 6101], ['23', 227, 6101, 6101]]],
  E63: [13, [5200, 75, 'paved', ['04', 45, 5200, 5200], ['22', 225, 5200, 5200]]],
  EED: [14, [4235, 100, 'paved', ['02', 16, 4235, 4235], ['20', 196, 4235, 4235]], [5005, 100, 'paved', ['11', 105, 5005, 5005], ['29', 285, 5005, 5005]]],
  FLG: [10, [8800, 150, 'paved', ['03', 31, 8800, 8800], ['21', 211, 8800, 7000]]],
  GEU: [12, [7150, 100, 'paved', ['01', 14, 7150, 6279], ['19', 194, 7150, 6115]]],
  GYR: [10, [8500, 150, 'paved', ['03', 28, 8500, 8500], ['21', 208, 8500, 8500]]],
  HII: [13, [8000, 100, 'paved', ['14', 137, 8000, 8000], ['32', 317, 8000, 8000]]],
  IFP: [12, [8501, 150, 'paved', ['16', 164, 8500, 8500], ['34', 344, 8500, 8500]]],
  IGM: [12, [6827, 150, 'paved', ['03', 33, 6827, 6827], ['21', 213, 6827, 6827]], [6725, 75, 'paved', ['17', 168, 6725, 6725], ['35', 348, 6725, 6725]]],
  INW: [14, [7499, 150, 'paved', ['04', 45, 7499, 7499], ['22', 225, 7499, 6236]], [7100, 150, 'paved', ['11', 106, 7100, 7100], ['29', 286, 7100, 6756]]],
  IPL: [10, [4501, 75, 'paved', ['08', 80, 4501, 4501], ['26', 260, 4501, 4501]], [5308, 100, 'paved', ['14', 143, 5308, 5308], ['32', 323, 5308, 5308]]],
  IWA: [13, [10201, 150, 'paved', ['12C', 123, 10201, 10201], ['30C', 303, 10201, 10201]], [9300, 150, 'paved', ['12L', 123, 9300, 9300], ['30R', 303, 9300, 9300]], [10401, 150, 'paved', ['12R', 123, 10401, 10401], ['30L', 303, 10401, 10401]]],
  MZJ: [12, [6850, 150, 'paved', ['12', 123, 6850, 6849], ['30', 303, 6850, 6849]]],
  NYL: [13, [13300, 200, 'paved', ['03L', 31, 13300, 13300], ['21R', 211, 13300, 13300]], [9240, 150, 'paved', ['03R', 31, 9240, 9239], ['21L', 211, 9240, 9239]], [6146, 150, 'paved', ['08', 76, 6146, 6146], ['26', 256, 6146, 6146]]],
  OLS: [9, [7200, 100, 'paved', ['04', 37, 7200, 7200], ['22', 217, 7200, 6301]]],
  P08: [12, [5564, 150, 'paved', ['05', 48, 5564, 5564], ['23', 228, 5564, 5564]], [3872, 75, 'paved', ['17', 168, 3872, 3872], ['35', 348, 3872, 3872]]],
  P20: [10, [6250, 100, 'paved', ['02', 16, 6250, 6250], ['20', 196, 6250, 6250]]],
  PAN: [12, [5504, 75, 'paved', ['06', 64, 5504, 5504], ['24', 244, 5504, 5504]]],
  PRC: [13, [4395, 60, 'paved', ['03L', 28, 4395, 4035], ['21R', 208, 4395, 4396]], [7619, 150, 'paved', ['03R', 28, 7619, 7240], ['21L', 208, 7619, 7619]], [4408, 75, 'paved', ['12', 124, 4408, 4258], ['30', 304, 4408, 4308]]],
  PSP: [13, [4953, 75, 'paved', ['13L', 130, 4953, 4953], ['31R', 310, 4953, 4953]], [10000, 150, 'paved', ['13R', 130, 10000, 6857], ['31L', 310, 10000, 8500]]],
  RNM: [12, [5001, 150, 'paved', ['09', 88, 5001, 5001], ['27', 268, 5001, 5001]]],
  RYN: [12, [4900, 75, 'paved', ['06L', 58, 4900, 4900], ['24R', 238, 4900, 4900]], [5500, 75, 'paved', ['06R', 58, 5500, 5500], ['24L', 238, 5500, 5500]], [4010, 75, 'paved', ['15', 156, 4010, 4010], ['33', 336, 4010, 4010]]],
  SAD: [12, [4802, 60, 'paved', ['08', 78, 4802, 4802], ['26', 258, 4802, 4802]], [6007, 100, 'paved', ['12', 123, 6007, 6007], ['30', 303, 6007, 6007]]],
  SDL: [12, [8249, 100, 'paved', ['03', 32, 8249, 7110], ['21', 212, 8249, 7669]]],
  SEE: [13, [5342, 100, 'paved', ['09L', 89, 5342, 5342], ['27R', 269, 5342, 4636]], [2738, 60, 'paved', ['09R', 89, 2738, 2738], ['27L', 269, 2738, 2738]], [4145, 100, 'paved', ['17', 167, 4145, 3695], ['35', 347, 4145, 3460]]],
  SOW: [10, [3938, 60, 'paved', ['04', 38, 3938, 3938], ['22', 218, 3938, 3938]], [7202, 100, 'paved', ['07', 66, 7200, 6500], ['25', 246, 7200, 7200]]],
  TRM: [13, [4995, 100, 'paved', ['12', 122, 4995, 4995], ['30', 302, 4995, 4995]], [8500, 150, 'paved', ['17', 167, 8500, 8500], ['35', 347, 8500, 8500]]],
  TUS: [9, [7000, 150, 'paved', ['04', 36, 7000, 6150], ['22', 216, 6000, 6000]], [10996, 150, 'paved', ['12', 126, 10996, 10996], ['30', 306, 10996, 10996]]],
  VGT: [14, [5005, 75, 'paved', ['07', 75, 5005, 5005], ['25', 255, 5005, 5005]], [4199, 75, 'paved', ['12L', 120, 4199, 4199], ['30R', 300, 4199, 4000]], [5000, 75, 'paved', ['12R', 120, 5000, 5000], ['30L', 300, 5000, 5000]]],
};
const FLAGS = ['solo', 'dual', 'dayVfr', 'dayIfr', 'nightVfr', 'nightIfr'];
const LAT = {};
Object.entries(A).forEach(([id, [name, f, dist, elev, lim, notes]]) => {
  const o = { id, icao: /^[A-Z]{3}$/.test(id) ? 'K' + id : id, name, dist, elev, lim, notes, tz: /, AZ$/.test(name) ? 'America/Phoenix' : 'America/Los_Angeles' };
  if (NOAW[id]) Object.assign(o, NOAW[id]);
  if (RWY[id]) { o.mv = -RWY[id][0]; o.rw = RWY[id].slice(1); } // mv: west positive, like the rest of the code
  FLAGS.forEach((k, i) => { o[k] = f[i] === 'Y'; });
  LAT[id] = o;
});
// 'KGYR', 'gyr', 'GYR' -> LAT entry (or undefined)
LAT.find = (code) => {
  const c = String(code || '').trim().toUpperCase();
  return LAT[c] || (/^K[A-Z]{3}$/.test(c) ? LAT[c.slice(1)] : undefined);
};
Object.defineProperty(LAT, 'find', { enumerable: false });
if (typeof module !== 'undefined' && module.exports) module.exports = LAT; else root.LAT_AIRPORTS = LAT;
})(this);
