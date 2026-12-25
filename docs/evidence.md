# Evidence base

Compiled 2026-12-25. Scope: road, gravel, triathlon/TT. Tyre pressure is out of scope.

## How to read this file

- Text in curly quotes “…” is verbatim from a source that was opened. Everything else is paraphrase, or marked **Derived** (our own arithmetic or inference, not a published finding).
- Keys such as [BINI22] refer to the source list near the end. *abs* = only the abstract was read, *full* = full text was opened and the relevant sections read, *web* = web page. Statements quoted from an *abs* source have not been checked against the full paper.
- Angles are in degrees. Knee and elbow flexion: 0 = straight limb. BDC/TDC = bottom/top dead centre.

| Grade | Meaning |
|---|---|
| A | Systematic review or several consistent studies |
| B | Single or limited studies |
| C | Practitioner consensus or textbook/fitter value |
| D | Contested, weak, or only an assumption |

The grade describes the *stated range*, not whether the parameter matters.

**The state of the field.** A 2024 systematic review of bike position and performance rated none of its studies "good", 5 "fair" and 33 "poor", and concludes: “There are no clear recommendations for crank length, handlebar height, Q factor or cleat position.” [HUSBAND24]. Saddle height is the only parameter with strong support. The app must not present the other ranges with the same confidence.

**Bike fitting and injury.** Self-reported comfort and absence of pain are associated with having had a bike fit (cross-sectional, odds ratio 2.35 for no pain), but “No associations were found between bike fitting and injury within the last 12 months” [PRIEGO19]. Do not promise injury prevention.

---

## 1. Saddle height

### Ranges: three scales that must not be mixed

| Measurement | Range | Grade | Sources |
|---|---|---|---|
| Dynamic knee flexion **at BDC**, low intensity | 33-43 | A | [SWART19], [MILLOUR19] |
| Dynamic knee flexion **at BDC**, high intensity | 30-40 | A | [SWART19] |
| Dynamic knee flexion at **maximum extension** (the smallest flexion in the stroke) | 30-40 | B | [MILLOUR19] |
| **Static** knee flexion at BDC (Holmes method) | 25-35 | A | [PEVELER11], [HOLL21] |

- “Optimal KFA using dynamic measurements should range from 33° to 43° at low intensity to 30° to 40° at high intensity when measured at the bottom dead center crank position.” [SWART19]
- “Dynamic knee angle was 8° significantly greater than static knee angle when the pedal was at bottom dead centre. Moreover, dynamic knee angle with the pedal at bottom dead centre was 3° significantly greater than dynamic knee angle during maximum knee extension.” [MILLOUR19]
- “Strong evidence suggests that saddle height should be configured using dynamic measurements of the knee angle, and limb kinematics is influenced by changes in saddle height.” [BINI22]
- Fitter range for comparison (C): 34-48 dynamic at BDC, ideal about 42 [BFA].

**By discipline.** No source gives different knee targets for road endurance, road performance, gravel or triathlon. The published split is by *intensity*. **Derived:** use 33-43 as default, 30-40 for a high-intensity recording, the same for all disciplines (grade D for transfer to gravel and TT).

### Measuring

- Landmarks: greater trochanter, lateral femoral condyle/epicondyle, lateral malleolus [FERRER11], [BINI23b].
- The Delphi consensus asks for dynamic measurement after a warm-up, once the rider has “pedalled for at least 2 min at the intended intensity and cadence”, reports the number of cycles averaged, and accepts 2D video if its limits are stated [DELPHI24].
- Film at the intensity the rider really uses: “Cyclists' ankle dorsiflexion and knee extension increased between 6% and 9% with higher intensities.” [HOLL23]
- Static and dynamic values differ mostly because the foot moves: “Changes in knee flexion angle from static to dynamic are attributable to changes in the positioning of the foot.” [HOLL17]

### Starting value from body measurements

Reference points differ between formulas. A mix-up shifts the saddle by a whole crank length.

| Method | Formula | Measured from | Source |
|---|---|---|---|
| LeMond | 0.883 x inseam | Bottom bracket centre to saddle top, crank length ignored | [CW-SH] |
| Hamley | 1.09 x inseam | Pedal to saddle top, includes crank | [CW-SH] |
| Ferrer-Roca | SH = 22.1 + 0.896 x inseam - 0.15 x knee flexion (cm, degrees) | Pedal axle to saddle top, crank parallel to seat tube | [FERRER11] |
| Trochanteric | saddle height + crank = 95-99% of trochanteric leg length (mean 97%) | Bottom bracket centre to saddle top, plus crank | [HOLL21] |

**Accuracy is poor, so a formula is a first guess only:**

- “Saddle height set using 109% of inseam fell outside the recommended 25 to 35 degrees knee angle 63% of the time.” [PEVELER07]; a later study found 73% [PEVELER11].
- “adjusting saddle height to 106-109% of inseam length may not ensure an optimal knee flexion (30-40°)”; the authors recommend “(108.6-110.4% of inseam length)” [FERRER12].
- “Hamley method was more suitable for short ILs, while Genzling method was more suitable for long ILs.” (IL = inseam length; Genzling = 0.885 x IL) [MILLOUR21]
- Women: “Only 20-33% of the women had a knee extension while pedaling within the recommended range for each of the different protocols except for the preferred adjustment (73% were within).” [ENCARN21]

**Warning on the Ferrer-Roca equation.** It comes from 23 elite men with inseams of 78.4-91.7 cm. **Derived:** at 85 cm inseam, 35 degrees, 172.5 mm crank it gives 758 mm from the bottom bracket (LeMond 751, Hamley 754). At 70 cm inseam it gives 33 mm more than Hamley, because of the constant term. Do not extrapolate outside about 78-92 cm. The paper reports the fit inconsistently (R² 0.963 in the abstract, 0.937 in the results).

### Too high / too low

| | Signs and effects | Sources |
|---|---|---|
| Too high | Pelvis tilts side to side, “dead spot” at the bottom, more plantarflexion and knee extension at BDC; pain behind the knee, ITB symptoms, saddle sores, low back pain | [CW-SH], [LER], [CW-KNEE] |
| Too low | More knee and hip flexion at TDC and BDC; more discomfort at the front of thigh and knee | [LER], [PRIEGO17] |

- “Patellofemoral compressive force seems to be inversely related to saddle height but the effects on tibiofemoral forces are uncertain.” [BINI11]
- Sensitivity: “a 5% change in saddle height affected knee joint kinematics by 35% and moments by 16%” [BINI11].
- Tolerance: “moderate evidence suggests that changes in saddle height less than 4% of the leg length results in trivial to small changes in lower limb loads, and no effect on oxygen uptake and efficiency.” [BINI22]
- Injury: only “limited evidence on the effects from changes in saddle height on supramaximal cycling performance or injury risk.” [BINI22]
- Efficiency was better at 25 than at 35 degrees static [PEVELER11], so the performance side favours the upper half of the height range (B).

---

## 2. Saddle setback and effective seat angle

| Discipline | Range | Grade | Sources |
|---|---|---|---|
| Road, gravel | No evidence-based target. KOPS (knee over pedal spindle at 3 o'clock) is a starting convention only | D | [HOLL21], [KOPS] |
| Gravel, relative to own road bike | About 10 mm further back at unchanged saddle height (one fitter's DIY tip) | D | [CW-GRAVEL] |
| Triathlon/TT, effective seat angle | About 76-80 | B/C | [HEIL95], [GARSIDE00], [ST-HIP], [ROADMAN] |

Descriptive only: 50 well-trained men on road bikes had a setback of 10.3 ± 2.3% of saddle height (saddle front to crank axle, corrected to a standard saddle) [HOLL21].

**Against KOPS**

- “This method has not been validated scientifically and although it has been suggested that this prevents knee injury, there is no data to support this.” [HOLL21]
- “The KOPS rule of thumb has no biomechanical basis at all. It is, at best, a coincidental relationship that puts the rider somewhere near his or her correct position.” [KOPS]
- Moving the saddle forward does not measurably overload the kneecap: “Changes to forward/backward saddle positions did not substantially affect compressive forces for patellofemoral (1-4%) or tibiofemoral (1-3%) joints.” [BINI13]. A second study agrees: “moving the saddle forwards was not associated with an increase of patellofemoral joint forces.” [MENARD20]

**Too far back:** more tibiofemoral shear (19% vs preferred, 26% vs forward) [BINI13]; “A greater saddle setback increases knee and ankle joint extension and reduces hip flexion-extension, especially at higher intensities, while also decreasing comfort” [ENCARN25]; more saddle pressure and discomfort [RIZO23].
**Too far forward:** more weight on the hands is a common fitter argument; no study for it was opened (D).

**Triathlon/TT**

- “only the 69 degrees STA appeared to be a detriment to steady-state cardiorespiratory responses during cycling, whereas the 76 degrees, 83 degrees, and 90 degrees STAs elicited similar cardio-respiratory responses.” (n = 25; preferred 76.2 ± 1.5) [HEIL95]
- “Modifying frame geometry from a seat tube angle of 73 degrees to 81 degrees improves 10-km running and combined cycle plus run performance.” (n = 8) [GARSIDE00]
- Fitter: “76-78° effective seat angle” [ROADMAN]. Slowtwitch discusses riding at 76, 78 or 80 degrees as typical cases [ST-HIP].
- Not all studies show a benefit: a comparison of seat angles found no significant effect [BISI12].

**Measuring.** Effective seat angle = line from bottom bracket to the point where the rider actually sits, versus horizontal; it is not the frame's seat tube angle [COUZENS], [DELPHI24]. Setback and height are coupled: “moving the saddle up by 10mm will also move the saddle back by about 3mm” [CW-SH]. Re-check knee angle after every setback change.

---

## 3. Top of the stroke: knee, hip, crank length

| Measure | Discipline | Range | Grade | Sources |
|---|---|---|---|---|
| Knee flexion at TDC | All | Up to about 110-115 | C | [BFA], [FERRER11] |
| Hip angle at TDC, line femur - trochanter - **shoulder** | Road | 55-65 (static) | C | [HOLL21] Table 2, citing Burt |
| Hip angle at TDC, line knee - hip - **best-fit spine** | Recreational / less flexible | 52-58 | C | [BFA] |
| Same | Fit and mobile riders | 44-50 | C | [BFA] |
| Hip angle at **BDC** | Triathlon/TT | 95-105 | C | [ST-HIP] |
| Crank length | All | No target; choose the shorter one when in doubt | B | [FERRER17], [HUSBAND24] |

- Knee at TDC: “What are we shooting for? ~65°. This equates to ~115° of knee flexion” [BFA]. The static limit of 115 at TDC is also attributed to de Vey Mestdagh in [FERRER11].
- **Hip numbers are not interchangeable.** The TT value is taken at BDC; its author notes that at TDC the same position “ought to be 25 degrees, instead of "my" 100 degees at BDC” [ST-HIP]. In 50 trained men the true anatomical hip angle (against the lumbar spine/sacrum) was 77 ± 5 at TDC [HOLL21], far from the 55-65 measured to the shoulder.
- No TDC hip range for TT with a stated landmark definition was found. One coach states power drops below about 90 without defining the landmarks [ROADMAN]; do not use it.

**Too closed at the top:** can cause “a shift on the saddle, excessive vertical hip rocking, saddle discomfort, back pain, and more” [BFA]. A low saddle, a low torso and long cranks all close the hip.

**Crank length**

- Power is not a reason: “crank length per se is not an important determinant of maximum cycling power production” (150-190 mm) [BARRATT11]. “use of the standard 170-mm length cranks should not substantially compromise maximum power in most adults” [MARTIN01]. Changes of ±5 and ±10 mm “had no effect on the mean power output” [REYNOLDS26].
- Joint room is a reason: “Minor reductions in crank length can decrease hip and knee flexion” [REYNOLDS26]; “in case of doubt between two lengths, the shorter one might be recommended” [FERRER17].
- Fatigue: “using a 165 mm or 170 mm crank reduces subjective fatigue compared to a 175 mm crank” (28 trained men) [LI25].
- The “20% of leg length” formula in [MARTIN01] refers to maximal sprint power, where crank ratios explained only about 21% of the variability. Do not use it as a recommendation.
- Decision rule (C): if saddle height and foot angle are right at the bottom but the knee still flexes too much at the top, look at crank length [BFA].
- **Derived:** if the crank gets shorter by x mm, raise the saddle by x mm to keep the BDC leg extension; the pedal at TDC is then 2x mm further from the saddle.

---

## 4. Trunk angle and handlebar drop

Trunk angle is measured from horizontal, hands on the hoods unless stated.

| Discipline | Trunk angle | Grade | Sources |
|---|---|---|---|
| Road endurance / recreational | 45-55 (Burt); 40-50 fitness (Pruitt) | C | [HOLL21] Table 2 |
| Road performance | 30-45 (Burt "fast road", Pruitt "racing") | C | [HOLL21] Table 2 |
| Gravel | No published value. Assumption: road endurance range | D | [CW-GRAVEL] |
| TT, specialist pro cyclists | 15-20 (trochanter to acromion) | C | [COUZENS] |
| Triathlon, elite long course | 20-25 | C | [COUZENS] |
| Triathlon, age group | About 30, sometimes more | C | [COUZENS] |

| Discipline | Drop | Grade | Sources |
|---|---|---|---|
| Road | 25-50 mm (small riders), 100 mm (tall riders) | C | [HOLL21] Table 1, citing Burke |
| Road, observed | 13.0 ± 3.6% of saddle height, range 1.7-21.5% | B (descriptive) | [HOLL21] |
| Gravel, relative to own road bike | Bars about 10 mm higher, or reach about 10 mm shorter | D | [CW-GRAVEL] |
| Triathlon/TT, saddle to arm pads | 100-200 mm age group | D | [ROADMAN] |

The textbook ranges are described by [HOLL21] as “Personal experience and recommendations”. One TT fitter gives a much lower torso, “like 5-10 degrees higher, than completely flat” [TRIATHLETE], so TT values conflict.

**Trade-offs**

- TT: “The aerodynamic losses outweigh the power losses at cycling speeds above 46km/h. However, a fully horizontal torso is not optimal. For speeds below 30km/h, it is beneficial to ride in a more upright TT position.” [FINTEL14]. For most age groupers the lowest position is therefore not automatically the fastest.
- Comfort: “Upright trunk was found to be the most comfortable position for recreational cyclists” [PRIEGO17].
- Gravel: a more upright position is not automatically right; the article heading itself reads “Opt for an Agile Position (Not Necessarily an Upright One)” [CW-GRAVEL].

**Too low / too far:** neck extension, back or neck pain, saddle discomfort [LER]; “There is evidence that cyclists with lower handlebar heights displayed increased lumbosacral flexion angles during cycling.” [STREIS17] (systematic review); more perineal pressure in women [PARTIN12].
**Too high / too close:** slower at the same power [COUZENS]; wrist, elbow or shoulder load [LER].

**Flexibility and drop: weak link, no usable formula**

- For: “Handlebar drop was predicted to increase 0.09% for every degree of KEA achieved” (KEA = active knee extension angle), adjusted R² 0.25 [HOLL21].
- Against: hamstring extensibility influences posture in a maximal forward bend “but not when cyclists are seated on their bicycles” [MUYOR11]. In a pelvic motion study, differences “could not be independently explained by measures of ischial tuberosity width or hamstring flexibility” [SAUER07].
- **Derived:** 10 degrees more hamstring mobility corresponds to only 0.9% of saddle height, about 7 mm. Use mobility to choose between the upright and the low half of a range, never to compute millimetres.

---

## 5. Shoulder, elbow, reach, TT pads

| Measure | Discipline | Range | Landmarks | Grade | Sources |
|---|---|---|---|---|---|
| Shoulder angle | Road, gravel | About 90 | Hip - acromion - elbow | C | [LER], [BIKEFIT] |
| Shoulder angle | Triathlon/TT | 80-85 | Trochanter - **clavicle** line | C | [ST-COCKPIT] |
| Same, other landmarks | Triathlon/TT | About 90 | Acromion | C | [BIKEFIT] |
| Elbow flexion | Road | 20-30, hoods, static | | C | [HOLL21] Table 2, citing Burt |
| Elbow flexion, observed | Road | 19 ± 8 (3-45) | | B (descriptive) | [HOLL21] |
| Elbow angle | Triathlon/TT | None verified | | - | |

- “The shoulders should be at approximately 90° of flexion and in neutral horizontal abduction/adduction, elbows in mid-range flexion” [LER].
- 80 and 90 for TT describe the same posture with different landmarks: “the protocols of F.I.S.T use different landmarks when measuring shoulder angle” [BIKEFIT].
- There is no scientific shoulder target. [HOLL21] lists “None to date” and reports 112 ± 7 against the thoracic spine, again a different convention.
- Elbow flexion rises with effort, by 39% from 60% to 90% intensity [HOLL23]. Judge it only at the intended intensity.
- Reach: observed 35.9 ± 1.2% of body height in 50 trained men, bar clamp to a 74 degree reference line [HOLL21]. The authors advise setting reach by stature and comfort. Not validated as a target.

**TT pad position.** The upper arm should act as a vertical support: “Your aero bars should be placed such that your forearms represent a column perpendicular to the weight they're supporting.” [ST-COCKPIT]. Pads too far forward: discomfort at the front of the deltoids and the mid trapezius, and low back pain later in the ride [ST-COCKPIT]. Fix a stretched position by moving pads closer, not only down [ST-PRO].

**Pad position relative to the frame** (maker data, not a fit target). Speedmax CF: pads 113 to 144 mm above frame stack and 32 mm behind to 89 mm ahead of frame reach. Speedmax CFR, size S, short post: 93 to 205 mm above, 52 mm behind to 14 mm ahead [CANYON-PADS]. **Derived:** a size counts as usable when the pads land 90 to 205 mm above and between 50 mm behind and 90 mm ahead (grade D, one maker).

**Model note.** With the shoulder joint as landmark the target is 90 degrees. A trunk of 30 degrees then puts the pads nearly level with the saddle, which conflicts with the 100-200 mm of [ROADMAN]. The app therefore starts age groupers at 25 degrees, the low end of the range.

**Too long:** shoulder above 90 or straight elbows “may indicate that the handlebar reach or drop is too large” [LER].
**Too short:** shoulder, elbow or wrist pain, or nerve tingling in the hand [LER].

---

## 6. Ankle

| Position | Range | Grade | Sources |
|---|---|---|---|
| Foot to ground at BDC (toe down) | 5-20 | C | [BFA] |
| Foot to ground at 3 o'clock | 0-12 | C | [BFA] |
| Foot to ground at TDC | 20 to low 30s | C | [BFA] |
| Joint plantarflexion at BDC | 5-15 (Burt), 13 (de Vey Mestdagh) | C | [HOLL21] Table 2 |

No discipline-specific ranges were found. Foot-to-ground angle and ankle joint angle are different quantities. The observed ankle joint value was 116 ± 7 (97-133) [HOLL21], more plantarflexed than the textbook range.

- Too much toe-down at the bottom: saddle too high, cleat too far forward, or habit [BFA].
- **Camera limit:** pose models track the foot poorly (section 12). Show ankle values as an observation, and never as the sole reason for a change.

---

## 7. Handlebar width and stem

| Discipline | Range | Grade | Sources |
|---|---|---|---|
| Road endurance | Shoulder width | B | [LIN25] |
| Road performance | Narrower than shoulder width is an aero trade-off; no lower limit from evidence | D | [BR-BAR] |
| Gravel | Within 20 mm of shoulder width | C | [CW-GRAVEL] |
| UCI mass-start events | At least 400 mm outside to outside, 280 mm between hoods, flare at most 65 mm | Rule | [UCI-CN] |
| Triathlon/TT pad width | No verified number | - | |

- “Cyclists are advised to use a handlebar width that matches their shoulder width” (10 women only) [LIN25].
- Aero saving, from a tester quoted by a magazine: “0.5w per 10mm narrower at 30kph, or 2w per 10mm at 45kph” [BR-BAR]. Not a peer-reviewed number.
- Narrow bars steer quicker but are “more prone to small variations” [BR-BAR].
- Too narrow: internally rotated shoulders, wrist extension, hand tingling [LER]. Too wide or strongly flared: wrist pain [CW-GRAVEL].
- The UCI limit changed more than once and was under further review during 2026. Check it before a release.

**Stem length and handling (C, contested).** No study was found. Framebuilders: “Short stems steer more like a steering wheel while long stems steer more like a tiller.” The article adds that steering “is dictated by its head angle and trail —not stem length—but the stem can enhance or dull it to some degree” [VELO-STEM]. Usual road range: “stem lengths on road bikes vary from 80 to 140mm, with 100mm and 110mm the most common sizes” [ROADCC-STEM]. **Derived:** if the fit needs a stem outside about 80-140 mm, the frame size is the problem.

---

## 8. Cleats, stance width, rotation

| Parameter | Recommendation | Grade | Sources |
|---|---|---|---|
| Fore-aft | Start with the ball of the foot over the pedal axle; no evidence-based optimum in mm | C | [CW-SH], [HUSBAND24] |
| Fore-aft, gravel | About 2 mm further back than on the road shoe, or fully back | D | [CW-GRAVEL] |
| Fore-aft, forefoot pain | Further back | B | [BONFATTI24] |
| Rotation | No numeric target. Natural foot angle, centred in the float | C | [CW-KNEE] |
| Stance width / Q factor | No general target | D | [HUSBAND24] |

- Performance does not depend on it: “cleat position does not affect sprint performance, physiological variables, pedalling kinetics, muscle activity, and perceived exertion” (±15 mm) [CHARTOGNE23]. Joint angles do change (smaller with the cleat further forward), so re-check saddle height after a cleat move.
- Moving the cleat back under the metatarsal heads gave a “significant improvement of 5 points on the Numeric Pain Rating Scale” [BONFATTI24]. This was an uncontrolled series of 21 riders with metatarsal pain whose cleats had been far forward. A 20 mm posterior shift also reduced Achilles tendon strain [FIRMINGER26].
- Rotation: the foot should not work “against the edge of the cleat float in either direction” [CW-KNEE].
- Q factor evidence conflicts by outcome. A narrow Q was slightly more efficient (19.38% at 90/120 mm versus 19.09/19.05% at 150/180 mm) [DISLEY14a]. The self-selected width “provided the best combination of GME and knee stability” [DISLEY14b]. A very wide stance raises frontal knee load: “suggesting increased medial compartment loading of the knee” (15.0 to 27.6 cm) [THORSEN20].
- Fitter rule (C): knees outward, widen the stance; knees inward, narrow it [LER].

---

## 9. Front and rear view

> **There is no accepted numeric threshold** for sideways knee travel, knee valgus on the bike, or pelvic drop/rock. None of the reviews opened gives one. The millimetre limits circulating online and in open-source tools (including the 15/18 mm hip-rock values in OpenVelo) could not be traced to a source. Report left/right values and change over time; do not colour them good or bad.

- Normal pattern: “There should be minimal frontal plane motion of the knee; however, slight medial knee movement begins at TDC and reaches its peak around a 90° crank angle.” [LER]
- For relevance: “cyclists with knee pain present larger knee adduction and larger ankle dorsiflexion” [BINIFB18], but “this limited evidence is based on retrospective studies comparing cyclists with and without pain” [BINIFB18]. The original study is less clear than the review suggests: its abstract reports a difference of only 1.9 degrees at maximum adduction and describes “greater abduction on the part of the symptomatic cyclists” [BAILEY03]. A difference that small is below what a phone camera can resolve.
- Against: frontal alignment “showed no association with occurrence of AKP” (anterior knee pain) [BRANCO23].
- Pelvis: some motion is normal. In 26 experienced, custom-fitted riders the pelvis rotated “internally (approximately 3 degrees ) and rolling laterally ( approximately 2 degrees ) toward the downstroke” [SAUER07]. This is a reference value, not a limit.
- Clear side-to-side rocking “may indicate the saddle is too high” [CW-SH] or that the saddle is too narrow [LER] (C).

---

## 10. Home mobility tests

No test has a validated cut-off for handlebar drop or crank length. The cut-offs below classify mobility only.

| Test | Cut-off or reference | Grade as mobility test | Link to fit | Grade of link | Sources |
|---|---|---|---|---|---|
| Passive straight leg raise | Below 80 / 80-90 / above 90 (study groups) | B | Low value: start in the upright half of the trunk range. Fitter statement: at 40, no bars below the saddle | C | [MUYOR11], [LER] |
| Sit-and-reach / toe touch | No reliable cut-off | D | Rough hint only | D | [MAYORGA14], [AYALA12], [LOPEZ10] |
| Active straight leg raise (FMS score) | Score not adequate | D | None | D | [MEDEIROS19] |
| Passive hip flexion | No verified cut-off for cycling | D | Restricted: higher bars, shorter crank | C | [BFA], [BURNEL26] |
| Knee-to-wall | Below 10 cm = restricted | C | Explains toe-down pedalling; no fit formula | D | [HK-KTW], [POWDEN15] |
| Shoulder / thoracic | No verified cut-off | - | None found | - | |

- Sit-and-reach has “moderate mean criterion-related validity for estimating hamstring extensibility (rp = 0.46-0.67)” [MAYORGA14]. In stiff people it is worst: “the SR and TT tests are not valid measures of hamstring extensibility for subjects with reduced hamstring muscle extensibility” [LOPEZ10].
- “the SRT cut-off scores should not be used for TT test for the detection of short hamstring muscles” [AYALA12].
- “The score obtained in the FMS™ ASLR test does not satisfactorily stratify the level of hamstring flexibility in soccer players.” [MEDEIROS19]
- “a patient with a 40° passive straight leg raise bilaterally will not tolerate a cycling position in which the handlebars are lower than the saddle.” [LER] (one clinician's statement)
- Knee-to-wall: “A result of <10 cm (<3.9 in.) is indicative of restricted DROM in most people” [HK-KTW]; tall people can pass despite restriction. Repeat measurements differ by up to 1.6-1.9 cm without real change [POWDEN15].
- Hip flexion measurements need a change of 12-18 degrees to be real [BURNEL26], so a self-test is coarse.
- Injury prediction: “Flexibility, strength, and bike fit measures did not predict injury.” [DAHLQUIST15]. FMS and Y-balance are “not recommended for injury risk screening in cyclists” [ZAJAC22].

**Derived:** ask for three coarse levels (low, normal, high), and let the rider's comfort override them.

---

## 11. Pain location and likely fit causes

These are hypotheses to test one change at a time, not diagnoses. A group comparison found no significant position differences between cyclists with and without pain [BINIH23]. How common (518 recreational cyclists, by mail survey): neck 48.8%, knees 41.7%, groin/buttocks 36.1%, hands 31.1%, back 30.3% [WILBER95].

| Location | Check first | Grade | Sources |
|---|---|---|---|
| Front of knee | Saddle too low; then too long a crank, training load. Also possible with a saddle too high | C, contested | [RBR], [PRIEGO17], [CW-KNEE], [LER] |
| Back of knee | Saddle too high or too far back | C | [CW-KNEE], [RBR], [LER] |
| Outside of knee / ITB | Saddle too high; stance width; cleat rotation | B/C | [FARRELL03], [CW-KNEE] |
| Inside of knee | Stance width, cleat rotation, knee dropping inwards | C | [CW-KNEE] |
| Low back | Reach/drop too large; saddle too high or too low; nose tilt | B/C | [SALAI99], [STREIS17], [LER], [RBR] |
| Neck, shoulders | Reach or drop too large | C | [LER] |
| Hands (tingling) | Change hand position, padded gloves; bars too low, too narrow | B/C | [SLANE11], [LER] |
| Saddle numbness | Saddle shape and width, tilt, standing breaks; bar height (contradictory) | B, contested | [LOWE04], [SOMMER01], [PARTIN12], [DETTORI04] |
| Feet (burning forefoot) | Cleat further back | B | [BONFATTI24] |

**Knee.** Classic front-of-knee logic is contested. In 50 mountain bikers, larger knee flexion went with *less* anterior knee pain and more forward trunk lean with *more* [BRANCO23]. Also: “an excessively low saddle can certainly increase the load through the patellofemoral joint, a saddle that is too high is just as likely to cause issues” [CW-KNEE]; and “cyclists with overuse-related pain did not present lower saddle heights or increased patellofemoral forces” [BINIFB18]. Behind the knee: “the culprit is very often a saddle that is too high” [CW-KNEE]. ITB: “ITBFS may be further aggravated by improper seat position (seat too high), anatomical differences, and training errors” [FARRELL03].

**Low back.** Tilting the saddle nose down led to “major improvement in the incidence and magnitude of their back pain” in over 70% of riders in an uncontrolled intervention [SALAI99]; the angle was 10-15 degrees according to [BARRAJON26]. A 2026 systematic review found only three intervention studies, one of them randomised, all with improvement and short follow-up [BARRAJON26]. **Derived:** 10-15 degrees is far beyond normal practice and moves load to the hands; suggest small steps only.

**Hands.** “Wearing padded gloves and changing hand position can reduce the magnitude and duration of loading patterns” [SLANE11].

**Saddle numbness.** The bar height evidence contradicts itself, so do not give one automatic answer:

- Women: “Handlebars positioned lower than the saddle were significantly associated with increased perineum saddle pressures and decreased genital sensation in female cyclists.” [PARTIN12]
- “Higher handlebar height was associated with less numbness” [LUI21].
- Men, opposite direction for erectile dysfunction after a 320 km event: risk ratio 3.0 for bars level with or higher than the saddle, compared with lower bars [DETTORI04]. (Confidence interval 1.1-9.3, so imprecise.) The same study links numbness itself with erectile dysfunction (risk ratio 4.4).
- A larger cross-sectional study: “numbness is not associated with worse sexual function in this cohort” [BARAD19].
- More consistent: a traditional racing saddle produced “more than two times the pressure in the perineal region than the saddles without a protruding nose” [LOWE04], without extra load on the hands. Standing restores blood supply, and the authors advise “taking sufficient pauses” [SOMMER01].

---

## 12. Accuracy of 2D markerless pose estimation

**This is the most important limit of the app.** A video error of 5-10 degrees is as large as the whole knee target range.

| Study | Setup | Finding |
|---|---|---|
| [BINI23b] full preprint, later published | **MediaPipe BlazePose Heavy, 26 cyclists**, side view, 30 fps, 640x480, camera 4 m away at saddle height | Typical error hip 3-6, knee 3-6, ankle 5-9. Correlation hip 0.91, knee 0.96, ankle 0.25 |
| [BINI23c] abs | OpenPose, 26 cyclists | “OpenPose differing from the criterion by 4-8° for the hip and knee joints. Larger errors were observed for the ankle joint (15-22°)” |
| [BINI23a] abs | OpenPose, 14 cyclists | “Mean bias for OpenPose ranged between 0.03° and 1.81°”; correlation torso 0.94, hip 0.69, knee 0.80, ankle 0.23 |
| [YUE26] full | MediaPipe BlazePose Heavy, 15 people, **not cycling**, phone 2 m away at knee height | “BlazePose overestimated clinical flexion at 30° (+11.11°) and 60° (+10.18°) and underestimated it at 90° (−4.64°) and 120° (−10.60°)” |
| [STENUM21] full | OpenPose, walking | Mean absolute error hip 4.0, knee 5.6, ankle 7.4 |
| [FONDA14] abs | 2D **markers** vs 3D, 11 cyclists | “2D kinematics is a valid tool for knee angle assessment during bike fitting. However, for higher precision, one should use correction factor by adding 2.2° to the measured value.” |

**What this means for the rules**

1. **The MediaPipe error is systematic and points in one direction near BDC.** In cyclists, “The knee was also more flexed for MediaPipe between 147-272° of the crank cycle” [BINI23b], a window that contains BDC (180). The non-cycling study found the same sign at 30 degrees [YUE26]. **Derived:** an uncorrected app reads the leg as too bent and would wrongly advise *raising* the saddle. A "saddle too low" result from video needs a larger margin and a second sign.
2. **Do not hard-code a correction.** The errors “did not support a single fixed correction across the tested angles” [YUE26]. The +2.2 degrees of [FONDA14] applies to skin markers and has the opposite direction; do not add it to pose output.
3. **At TDC the error may flip.** At 120 degrees flexion was underestimated by about 10 degrees [YUE26], so a too long crank could be missed.
4. **Ankle is not usable for decisions.** “Poor correlation though was observed for the ankle joint for both marker-less methods, which limits their accuracy in tracking this joint.” [BINI23b]
5. **Before/after comparisons with the same setup** should be more reliable than absolute values, because a constant bias cancels (**Derived**, not tested in the sources).

**Camera placement**

- Side view, perpendicular to the bike. Published setups in cycling: 4 m away at saddle height [BINI23b]; 10 m away [FERRER11]. **Derived:** as far away as the room allows, then zoom, lens between hip and knee height.
- Keep the rider in the middle of the frame: hip and ankle errors were lowest at the centre of the walkway, which “suggests that the perspective of the participant relative to the camera affected hip and ankle angle accuracy when calculated with OpenPose” [STENUM21].
- Film each side separately. The leg away from the camera is less accurate (2.3-3.1 near side, 3.1-4.1 far side) [INO23].
- Use bright light and a short shutter time: “An increased shutter speed and higher quality image sensor should improve the accuracy of these methods in future application.” [BINI23b]
- Average several strokes; both [BINI23b] and the example in [DELPHI24] use ten.
- Discard low-confidence frames; 15.7% of observations failed in [YUE26] at a confidence limit of 0.3.

---

## 13. Red flags and size of a change

### Stop fitting and refer

| Sign | Action | Source |
|---|---|---|
| Back pain with “pain, tingling, weakness or numbness in both legs”, “a loss of feeling around your genitals or anus”, bladder/bowel changes, or loss of sexual function | Emergency (UK: 999 or A&E) | [NHS-BACK] |
| Back pain after a serious accident, or with chest pain | Emergency | [NHS-BACK] |
| Sudden chest pain that does not go away, spreads, or comes with sweating, sickness, light-headedness or shortness of breath | Emergency | [NHS-CHEST] |
| Pain and swelling in one leg, usually calf or thigh | Urgent medical advice; emergency if also short of breath or chest pain | [NHS-DVT] |
| Knee very painful, cannot be moved or loaded, badly swollen or changed shape, locks or gives way, or red and hot with fever | Urgent medical advice (UK: 111) | [NHS-KNEE] |
| Knee pain that “does not improve within a few weeks” | See a doctor | [NHS-KNEE] |
| Genital tingling or numbness after rides | “stop riding for a week or two. These are warning signs that your cycling could lead to erectile problems.” See a doctor if it persists (**Derived**) | [HARVARD] |
| Hand numbness or weakness that persists or progresses | Medical examination | [BRUBACHER17] |

Emergency numbers must be localised (112 in the EU). Saddle numbness and the cauda equina sign overlap: numbness *with* back pain, leg symptoms or bladder/bowel changes is an emergency, not a saddle problem.

### Size of a single change

- Saddle height, fine tuning: “getting the correct saddle height requires making small adjustments (2mm at a time) based on feedback and awareness.” [CW-SH] (C)
- No source gives a validated maximum per step. **Derived safety rule:** change one thing at a time, 2-5 mm per step for a rider without a gross error, then ride and measure again.
- Millimetres per degree, **Derived** from leg geometry (thigh and shank 430 mm each, foot fixed): 1.9 mm per degree at 30 degrees, 2.6 mm at 40. This matches the unsourced "2.5 mm per degree" rule in other tools. In reality the ankle compensates, so re-measure instead of trusting the number.
- Follow-up checks: after a saddle height change check setback; after setback, cleat or crank changes check the knee angle.

---

## 14. Summary table

Knee and elbow = flexion. Trunk = from horizontal. mm unless stated. "All" = no discipline-specific source.

| Parameter | Discipline | Range | Grade | Sources |
|---|---|---|---|---|
| Knee at BDC, dynamic, easy | All | 33-43 | A | SWART19, MILLOUR19 |
| Knee at BDC, dynamic, hard | All | 30-40 | A | SWART19 |
| Knee at max extension, dynamic | All | 30-40 | B | MILLOUR19 |
| Knee at BDC, static | All | 25-35 | A | PEVELER11, HOLL21 |
| Saddle height start, BB to top | All | 0.883 x inseam | C | CW-SH, PEVELER07 |
| Saddle height start, pedal to top | All | 1.086-1.104 x inseam | B | FERRER12 |
| Saddle setback | Road, gravel | No target; KOPS as start only | D | HOLL21, KOPS |
| Effective seat angle | Tri/TT | 76-80 | B/C | HEIL95, GARSIDE00, ROADMAN |
| Knee at TDC | All | Up to 110-115 | C | BFA, FERRER11 |
| Hip at TDC (to shoulder) | Road | 55-65 | C | HOLL21 (Burt) |
| Hip at TDC (to spine line) | Recreational / fit | 52-58 / 44-50 | C | BFA |
| Hip at BDC | Tri/TT | 95-105 | C | ST-HIP |
| Crank length | All | No target; shorter if in doubt | B | FERRER17, REYNOLDS26, HUSBAND24 |
| Trunk, hoods | Road endurance | 45-55 | C | HOLL21 (Burt) |
| Trunk, hoods | Road performance | 30-45 | C | HOLL21 (Burt, Pruitt) |
| Trunk, hoods | Gravel | 45-55 assumed | D | CW-GRAVEL |
| Trunk, aero | Tri age group / elite / TT pro | about 30 / 20-25 / 15-20 | C | COUZENS |
| Bar drop | Road | 25-50 small, 100 tall riders | C | HOLL21 (Burke) |
| Bar drop | Gravel | About 10 less than own road bike | D | CW-GRAVEL |
| Pad drop | Tri/TT | 100-200 | D | ROADMAN |
| Shoulder | Road, gravel | About 90 | C | LER, BIKEFIT |
| Shoulder (to clavicle) | Tri/TT | 80-85 | C | ST-COCKPIT |
| Elbow | Road; gravel assumed | 20-30 (observed 19 ± 8) | C | HOLL21 |
| Foot to ground at BDC | All | 5-20 toe down | C | BFA |
| Bar width | Road | Shoulder width | B | LIN25 |
| Bar width | Gravel | Shoulder width ± 20 | C | CW-GRAVEL |
| Stem length | Road | 80-140, mostly 100-110 | C | ROADCC-STEM |
| Cleat fore-aft | All | Ball of foot over axle; back if forefoot hurts | C/B | CW-SH, BONFATTI24 |
| Cleat rotation, Q factor | All | No target | D | HUSBAND24, CW-KNEE |
| Knee travel, pelvic drop | All | **No accepted threshold** | - | BINIFB18, BRANCO23, SAUER07 |
| Passive straight leg raise | All | Below 80 / 80-90 / above 90 | B | MUYOR11 |
| Knee-to-wall | All | Below 10 cm = restricted | C | HK-KTW |
| MediaPipe typical error in cycling | All | Hip 3-6, knee 3-6, ankle 5-9 | B | BINI23b |
| Saddle height step | All | 2 per step | C | CW-SH |

---

## 15. Could not be verified

**No source found**

1. Any threshold for sideways knee travel, valgus on the bike, pelvic drop or hip rock.
2. Any study of gravel-specific joint angles, trunk angle or drop. All gravel values are fitter tips or assumptions.
3. TT elbow angle, pad width, pad stack in mm from research. Pad drop rests on a single coaching blog.
4. A validated conversion from any mobility test to handlebar drop or crank length.
5. A cut-off for passive hip flexion, shoulder or thoracic mobility for cyclists.
6. A validated maximum size for one saddle adjustment.
7. A controlled study of stem length and handling.
8. A numeric target for cleat rotation.
9. Any trial showing that a bike fit within these ranges prevents injury.

**Known only second-hand**

10. The books of Burt, Pruitt and Matheny, Burke, and the papers of Silberman, de Vey Mestdagh, Holmes, and Hamley and Thomas were read only as cited in [HOLL21], [FERRER11] or [CW-SH].
11. The published version of [BINI23b] was not opened; the values come from the authors' preprint. Exact MediaPipe bias at BDC is shown there only in figures, so no number in degrees is given here.
12. All *abs* sources: methods and limits in the full papers were not checked.

**Pages that could not be opened** and were therefore not used: CDC normal joint range of motion, Shimano and Physiopedia (access refused), BikeDynamics (certificate expired), 220 Triathlon (access refused), and a paper on handlebar position in track cycling, 10.1007/s12283-013-0111-5 (server error).

**Biases of the evidence**

13. Samples are small and mostly trained men. Results transfer poorly to women, older, very small or very tall riders.
14. Several fitter sources sell fitting services or software.

**Claims checked and rejected:** 2.5 mm per degree with a 15 mm cap, and 15/18 mm hip-rock limits, as used in OpenVelo (no source given).

---

## 16. Sources

### Studies and reviews

| Key | Reference | Read |
|---|---|---|
| AYALA12 | Ayala F et al. (2012). Reproducibility and criterion-related validity of the sit and reach test and toe touch test for estimating hamstring flexibility in recreationally active young adults. *Physical therapy in sport*. https://doi.org/10.1016/j.ptsp.2011.11.001 ; https://pubmed.ncbi.nlm.nih.gov/23068896/ | abs |
| BAILEY03 | Bailey MP et al. (2003). Kinematics of cycling in relation to anterior knee pain and patellar tendinitis. *Journal of sports sciences*. https://doi.org/10.1080/0264041031000102015 ; https://pubmed.ncbi.nlm.nih.gov/12875315/ | abs |
| BARAD19 | Baradaran N et al. (2019). The association of bicycle-related genital numbness and Sexual Health Inventory for Men (SHIM) score: results from a large, multinational, cross-sectional study. *BJU international*. https://doi.org/10.1111/bju.14396 ; https://pubmed.ncbi.nlm.nih.gov/29790643/ | abs |
| BARRAJON26 | Barrajón C et al. (2026). Effects of Bike-Fitting on Lower Back Pain in Cyclists: A Systematic Review. *Cureus*. https://doi.org/10.7759/cureus.101718 ; https://pubmed.ncbi.nlm.nih.gov/41705012/ | full |
| BARRATT11 | Barratt PR et al. (2011). Effect of crank length on joint-specific power during maximal cycling. *Medicine and science in sports and exercise*. https://doi.org/10.1249/mss.0b013e3182125e96 ; https://pubmed.ncbi.nlm.nih.gov/21311357/ | abs |
| BINI11 | Bini R et al. (2011). Effects of bicycle saddle height on knee injury risk and cycling performance. *Sports medicine (Auckland, N.Z.)*. https://doi.org/10.2165/11588740-000000000-00000 ; https://pubmed.ncbi.nlm.nih.gov/21615188/ | abs |
| BINI13 | Bini RR et al. (2013). Effects of moving forward or backward on the saddle on knee joint forces during cycling. *Physical therapy in sport*. https://doi.org/10.1016/j.ptsp.2012.02.003 ; https://pubmed.ncbi.nlm.nih.gov/23312729/ | abs |
| BINI22 | Bini R & Priego-Quesada J (2022). Methods to determine saddle height in cycling and implications of changes in saddle height in performance and injury risk: A systematic review. *Journal of sports sciences*. https://doi.org/10.1080/02640414.2021.1994727 ; https://pubmed.ncbi.nlm.nih.gov/34706617/ | abs |
| BINI23a | Bini RR et al. (2023). Validity of Neural Networks to Determine Body Position on the Bicycle. *Research quarterly for exercise and sport*. https://doi.org/10.1080/02701367.2022.2070103 ; https://pubmed.ncbi.nlm.nih.gov/35575754/ | abs |
| BINI23b | Bini, Nascimento & Nibali (2023). Validity of neural networks in determining lower limb kinematics in stationary cycling. *Sport Sciences for Health* 20:127-136. https://doi.org/10.1007/s11332-023-01075-7 ; preprint read: https://doi.org/10.21203/rs.3.rs-2774614/v1 | full (preprint) |
| BINI23c | Bini RR et al. (2023). Criterion validity of neural networks to assess lower limb motion during cycling. *Journal of sports sciences*. https://doi.org/10.1080/02640414.2023.2194725 ; https://pubmed.ncbi.nlm.nih.gov/36975046/ | abs |
| BINIFB18 | Bini RR & Flores Bini A (2018). Potential factors associated with knee pain in cyclists: a systematic review. *Open access journal of sports medicine*. https://doi.org/10.2147/oajsm.s136653 ; https://pubmed.ncbi.nlm.nih.gov/29872355/ | full |
| BINIH23 | Bini RR & Hunter JR (2023). Pain and body position on the bicycle in competitive and recreational road cyclists: A retrospective study. *Sports biomechanics*. https://doi.org/10.1080/14763141.2021.1942967 ; https://pubmed.ncbi.nlm.nih.gov/34142644/ | abs |
| BISI12 | Bisi MC et al. (2012). Biomechanical and metabolic responses to seat-tube angle variation during cycling in tri-athletes. *Journal of electromyography and kinesiology*. https://doi.org/10.1016/j.jelekin.2012.04.013 ; https://pubmed.ncbi.nlm.nih.gov/22595701/ | abs |
| BONFATTI24 | Bonfatti M et al. (2024). The effect of cleat position on foot pain in cyclists. *The Journal of sports medicine and physical fitness*. https://doi.org/10.23736/s0022-4707.24.15232-2 ; https://pubmed.ncbi.nlm.nih.gov/38512304/ | abs |
| BRANCO23 | Branco GR et al. (2023). Association of Cycling Kinematics With Anterior Knee Pain in Mountain Bike Cyclists. *Journal of sport rehabilitation*. https://doi.org/10.1123/jsr.2021-0233 ; https://pubmed.ncbi.nlm.nih.gov/35961646/ | abs |
| BRUBACHER17 | Brubacher JW & Leversedge FJ (2017). Ulnar Neuropathy in Cyclists. *Hand clinics*. https://doi.org/10.1016/j.hcl.2016.08.015 ; https://pubmed.ncbi.nlm.nih.gov/27886836/ | abs |
| BURNEL26 | Burnel J et al. (2026). A hip test battery for clinical practice: reliability, reference values, and the pitfalls of the Limb Symmetry Index. *BMC musculoskeletal disorders*. https://doi.org/10.1186/s12891-026-10248-7 ; https://pubmed.ncbi.nlm.nih.gov/42823693/ | full |
| CHARTOGNE23 | Chartogne M et al. (2023). Acute effects of small changes in antero-posterior shoe-cleat position on physiological and biomechanical variables in road cycling. *Sports biomechanics*. https://doi.org/10.1080/14763141.2022.2034927 ; https://pubmed.ncbi.nlm.nih.gov/35129429/ | abs |
| DAHLQUIST15 | Dahlquist M et al. (2015). The club-level road cyclist: injury, pain, and performance. *Clinical journal of sport medicine*. https://doi.org/10.1097/jsm.0000000000000111 ; https://pubmed.ncbi.nlm.nih.gov/24915174/ | abs |
| DELPHI24 | Priego-Quesada JI et al. (2024). Bicycle Set-Up Dimensions and Cycling Kinematics: A Consensus Statement Using Delphi Methodology. *Sports medicine (Auckland, N.Z.)*. https://doi.org/10.1007/s40279-024-02100-6 ; https://pubmed.ncbi.nlm.nih.gov/39304615/ | full |
| DETTORI04 | Dettori JR et al. (2004). Erectile dysfunction after a long-distance cycling event: associations with bicycle characteristics. *The Journal of urology*. https://doi.org/10.1097/01.ju.0000130749.37731.9f ; https://pubmed.ncbi.nlm.nih.gov/15247750/ | abs |
| DISLEY14a | Disley BX & Li FX (2014). The effect of Q factor on gross mechanical efficiency and muscular activation in cycling. *Scandinavian journal of medicine & science in sports*. https://doi.org/10.1111/j.1600-0838.2012.01479.x ; https://pubmed.ncbi.nlm.nih.gov/22612455/ | abs |
| DISLEY14b | Disley BX & Li FX (2014). Metabolic and kinematic effects of self-selected Q Factor during bike fit. *Research in sports medicine (Print)*. https://doi.org/10.1080/15438627.2013.852093 ; https://pubmed.ncbi.nlm.nih.gov/24392768/ | abs |
| ENCARN21 | Encarnación-Martínez A et al. (2021). Influence of Sex on Current Methods of Adjusting Saddle Height in Indoor Cycling. *Journal of strength and conditioning research*. https://doi.org/10.1519/jsc.0000000000002689 ; https://pubmed.ncbi.nlm.nih.gov/29912071/ | abs |
| ENCARN25 | Encarnación-Martínez A et al. (2025). Changes in saddle setback and intensity affect comfort and lower limb kinematics in recreational cyclists. *Scientific reports*. https://doi.org/10.1038/s41598-025-09649-w ; https://pubmed.ncbi.nlm.nih.gov/40628903/ | abs |
| FARRELL03 | Farrell KC et al. (2003). Force and repetition in cycling: possible implications for iliotibial band friction syndrome. *The Knee*. https://doi.org/10.1016/s0968-0160(02)00090-x ; https://pubmed.ncbi.nlm.nih.gov/12649036/ | abs |
| FERRER11 | Ferrer-Roca et al. (2011). Static versus dynamic evaluation in bike fitting: influence of saddle height on lower limb kinematics. *Portuguese Journal of Sport Sciences* 11 (Suppl. 2), ISBS conference. https://ojs.ub.uni-konstanz.de/cpa/article/view/4814 | full |
| FERRER12 | Ferrer-Roca V et al. (2012). Influence of saddle height on lower limb kinematics in well-trained cyclists: static vs. dynamic evaluation in bike fitting. *Journal of strength and conditioning research*. https://doi.org/10.1519/jsc.0b013e318245c09d ; https://pubmed.ncbi.nlm.nih.gov/22190163/ | abs |
| FERRER17 | Ferrer-Roca V et al. (2017). Acute effects of small changes in crank length on gross efficiency and pedalling technique during submaximal cycling. *Journal of sports sciences*. https://doi.org/10.1080/02640414.2016.1215490 ; https://pubmed.ncbi.nlm.nih.gov/27484153/ | abs |
| FINTEL14 | Fintelman DM et al. (2014). Optimal cycling time trial position models: aerodynamics versus power output and metabolic energy. *Journal of biomechanics*. https://doi.org/10.1016/j.jbiomech.2014.02.029 ; https://pubmed.ncbi.nlm.nih.gov/24726654/ | abs |
| FIRMINGER26 | Firminger CR & Asmussen MJ (2026). Cycling Cleat Positioning Influences Achilles Tendon Strains, but at What Energetic Cost?. *Medicine and science in sports and exercise*. https://doi.org/10.1249/mss.0000000000004005 ; https://pubmed.ncbi.nlm.nih.gov/41975639/ | abs |
| FONDA14 | Fonda B et al. (2014). Validity and reliability of different kinematics methods used for bike fitting. *Journal of sports sciences*. https://doi.org/10.1080/02640414.2013.868919 ; https://pubmed.ncbi.nlm.nih.gov/24499342/ | abs |
| GARSIDE00 | Garside I & Doran DA (2000). Effects of bicycle frame ergonomics on triathlon 10-km running performance. *Journal of sports sciences*. https://doi.org/10.1080/026404100419883 ; https://pubmed.ncbi.nlm.nih.gov/11055818/ | abs |
| HEIL95 | Heil DP et al. (1995). Cardiorespiratory responses to seat-tube angle variation during steady-state cycling. *Medicine and science in sports and exercise*. https://doi.org/10.1249/00005768-199505000-00016 ; https://pubmed.ncbi.nlm.nih.gov/7674878/ | abs |
| HOLL17 | Holliday W et al. (2017). Static versus dynamic kinematics in cyclists: A comparison of goniometer, inclinometer and 3D motion capture. *European journal of sport science*. https://doi.org/10.1080/17461391.2017.1351580 ; https://pubmed.ncbi.nlm.nih.gov/28749730/ | abs |
| HOLL21 | Holliday W & Swart J (2021). Anthropometrics, flexibility and training history as determinants for bicycle configuration. *Sports medicine and health science*. https://doi.org/10.1016/j.smhs.2021.02.007 ; https://pubmed.ncbi.nlm.nih.gov/35782160/ | full |
| HOLL23 | Holliday W et al. (2023). Cycling: joint kinematics and muscle activity during differing intensities. *Sports biomechanics*. https://doi.org/10.1080/14763141.2019.1640279 ; https://pubmed.ncbi.nlm.nih.gov/31475880/ | abs |
| HUSBAND24 | Husband SP et al. (2024). Cycling position optimisation - a systematic review of the impact of positional changes on biomechanical and physiological factors in cycling. *Journal of sports sciences*. https://doi.org/10.1080/02640414.2024.2394752 ; https://pubmed.ncbi.nlm.nih.gov/39285616/ | abs |
| INO23 | Ino T et al. (2023). Validity of AI-Based Gait Analysis for Simultaneous Measurement of Bilateral Lower Limb Kinematics Using a Single Video Camera. *Sensors (Basel, Switzerland)*. https://doi.org/10.3390/s23249799 ; https://pubmed.ncbi.nlm.nih.gov/38139644/ | abs |
| LI25 | Li J et al. (2025). Effects of crank length on cycling efficiency, sprint performance, and perceived fatigue in high-level amateur road cyclists. *Journal of exercise science and fitness*. https://doi.org/10.1016/j.jesf.2025.100384 ; https://pubmed.ncbi.nlm.nih.gov/40342376/ | abs |
| LIN25 | Lin ZJ et al. (2025). Handlebar Width Choices Must Be Considered for Female Cyclists. *Journal of functional morphology and kinesiology*. https://doi.org/10.3390/jfmk10010028 ; https://pubmed.ncbi.nlm.nih.gov/39846669/ | abs |
| LOPEZ10 | López-Miñarro PA & Rodríguez-García PL (2010). Hamstring muscle extensibility influences the criterion-related validity of sit-and-reach and toe-touch tests. *Journal of strength and conditioning research*. https://doi.org/10.1519/jsc.0b013e3181c7c60d ; https://pubmed.ncbi.nlm.nih.gov/20300025/ | abs |
| LOWE04 | Lowe BD et al. (2004). Effect of bicycle saddle designs on the pressure to the perineum of the bicyclist. *Medicine and science in sports and exercise*. https://doi.org/10.1249/01.mss.0000128248.40501.73 ; https://pubmed.ncbi.nlm.nih.gov/15179177/ | abs |
| LUI21 | Lui H et al. (2021). Association of Bicycle-Related Genital Numbness and Female Sexual Dysfunction: Results From a Large, Multinational, Cross-Sectional Study. *Sexual medicine*. https://doi.org/10.1016/j.esxm.2021.100365 ; https://pubmed.ncbi.nlm.nih.gov/34049264/ | abs |
| MARTIN01 | Martin JC & Spirduso WW (2001). Determinants of maximal cycling power: crank length, pedaling rate and pedal speed. *European journal of applied physiology*. https://doi.org/10.1007/s004210100400 ; https://pubmed.ncbi.nlm.nih.gov/11417428/ | abs |
| MAYORGA14 | Mayorga-Vega D et al. (2014). Criterion-Related Validity of Sit-and-Reach Tests for Estimating Hamstring and Lumbar Extensibility: a Meta-Analysis. *Journal of sports science & medicine*. https://pubmed.ncbi.nlm.nih.gov/24570599/ | abs |
| MEDEIROS19 | Medeiros DM et al. (2019). ACCURACY OF THE FUNCTIONAL MOVEMENT SCREEN (FMSTM) ACTIVE STRAIGHT LEG RAISE TEST TO EVALUATE HAMSTRING FLEXIBILITY IN SOCCER PLAYERS. *International journal of sports physical therapy*. https://doi.org/10.26603/ijspt20190877 ; https://pubmed.ncbi.nlm.nih.gov/31803520/ | abs |
| MENARD20 | Menard M et al. (2020). Influence of saddle setback on knee joint forces in cycling. *Sports biomechanics*. https://doi.org/10.1080/14763141.2018.1466906 ; https://pubmed.ncbi.nlm.nih.gov/29920153/ | abs |
| MILLOUR19 | Millour G et al. (2019). Comparison of static and dynamic methods based on knee kinematics to determine optimal saddle height in cycling. *Acta of bioengineering and biomechanics*. https://doi.org/10.37190/abb-01428-2019-02 ; https://pubmed.ncbi.nlm.nih.gov/32022807/ | abs |
| MILLOUR21 | Millour G et al. (2021). Comparison of two static methods of saddle height adjustment for cyclists of different morphologies. *Sports biomechanics*. https://doi.org/10.1080/14763141.2018.1556324 ; https://pubmed.ncbi.nlm.nih.gov/30689526/ | abs |
| MUYOR11 | Muyor JM et al. (2011). Influence of hamstring muscles extensibility on spinal curvatures and pelvic tilt in highly trained cyclists. *Journal of human kinetics*. https://doi.org/10.2478/v10078-011-0035-8 ; https://pubmed.ncbi.nlm.nih.gov/23486997/ | full |
| PARTIN12 | Partin SN et al. (2012). The bar sinister: does handlebar level damage the pelvic floor in female cyclists?. *The journal of sexual medicine*. https://doi.org/10.1111/j.1743-6109.2012.02680.x ; https://pubmed.ncbi.nlm.nih.gov/22390173/ | abs |
| PEVELER07 | Peveler WW et al. (2007). Effects of saddle height on anaerobic power production in cycling. *Journal of strength and conditioning research*. https://doi.org/10.1519/r-20316.1 ; https://pubmed.ncbi.nlm.nih.gov/18076230/ | abs |
| PEVELER11 | Peveler WW & Green JM (2011). Effects of saddle height on economy and anaerobic power in well-trained cyclists. *Journal of strength and conditioning research*. https://doi.org/10.1519/jsc.0b013e3181d09e60 ; https://pubmed.ncbi.nlm.nih.gov/20581695/ | abs |
| POWDEN15 | Powden CJ et al. (2015). Reliability and minimal detectable change of the weight-bearing lunge test: A systematic review. *Manual therapy*. https://doi.org/10.1016/j.math.2015.01.004 ; https://pubmed.ncbi.nlm.nih.gov/25704110/ | abs |
| PRIEGO17 | Priego Quesada JI et al. (2017). Effect of bike-fit in the perception of comfort, fatigue and pain. *Journal of sports sciences*. https://doi.org/10.1080/02640414.2016.1215496 ; https://pubmed.ncbi.nlm.nih.gov/27490817/ | abs |
| PRIEGO19 | Priego Quesada JI et al. (2019). The association of bike fitting with injury, comfort, and pain during cycling: An international retrospective survey. *European journal of sport science*. https://doi.org/10.1080/17461391.2018.1556738 ; https://pubmed.ncbi.nlm.nih.gov/30556469/ | abs |
| REYNOLDS26 | Reynolds S et al. (2026). The impact of minor crank length adjustments on lower body cycling kinematics. *Sports biomechanics*. https://doi.org/10.1080/14763141.2025.2511755 ; https://pubmed.ncbi.nlm.nih.gov/40464620/ | abs |
| RIZO23 | Rizo Albero J et al. (2023). The effect of saddle setback and cycling intensity on saddle pressures and comfort in male and female recreational cyclists. *Journal of sports sciences*. https://doi.org/10.1080/02640414.2023.2259200 ; https://pubmed.ncbi.nlm.nih.gov/37729580/ | abs |
| SALAI99 | Salai M et al. (1999). Effect of changing the saddle angle on the incidence of low back pain in recreational bicyclists. *British journal of sports medicine*. https://doi.org/10.1136/bjsm.33.6.398 ; https://pubmed.ncbi.nlm.nih.gov/10597848/ | abs |
| SAUER07 | Sauer JL et al. (2007). Biodynamics. Influence of gender, power, and hand position on pelvic motion during seated cycling. *Medicine and science in sports and exercise*. https://doi.org/10.1249/mss.0b013e3181568b66 ; https://pubmed.ncbi.nlm.nih.gov/18046192/ | abs |
| SLANE11 | Slane J et al. (2011). The influence of glove and hand position on pressure over the ulnar nerve during cycling. *Clinical biomechanics (Bristol, Avon)*. https://doi.org/10.1016/j.clinbiomech.2011.03.003 ; https://pubmed.ncbi.nlm.nih.gov/21458120/ | abs |
| SOMMER01 | Sommer F et al. (2001). Impotence and genital numbness in cyclists. *International journal of sports medicine*. https://doi.org/10.1055/s-2001-16248 ; https://pubmed.ncbi.nlm.nih.gov/11531032/ | abs |
| STENUM21 | Stenum J et al. (2021). Two-dimensional video-based analysis of human gait using pose estimation. *PLoS computational biology*. https://doi.org/10.1371/journal.pcbi.1008935 ; https://pubmed.ncbi.nlm.nih.gov/33891585/ | full |
| STREIS17 | Streisfeld GM et al. (2017). Relationship Between Body Positioning, Muscle Activity, and Spinal Kinematics in Cyclists With and Without Low Back Pain: A Systematic Review. *Sports health*. https://doi.org/10.1177/1941738116676260 ; https://pubmed.ncbi.nlm.nih.gov/27784817/ | abs |
| SWART19 | Swart J & Holliday W (2019). Cycling Biomechanics Optimization-the (R) Evolution of Bicycle Fitting. *Current sports medicine reports*. https://doi.org/10.1249/jsr.0000000000000665 ; https://pubmed.ncbi.nlm.nih.gov/31834181/ | abs |
| THORSEN20 | Thorsen T et al. (2020). Increased Q-Factor increases frontal-plane knee joint loading in stationary cycling. *Journal of sport and health science*. https://doi.org/10.1016/j.jshs.2019.07.011 ; https://pubmed.ncbi.nlm.nih.gov/32444150/ | abs |
| WILBER95 | Wilber CA et al. (1995). An epidemiological analysis of overuse injuries among recreational cyclists. *International journal of sports medicine*. https://doi.org/10.1055/s-2007-972992 ; https://pubmed.ncbi.nlm.nih.gov/7649713/ | abs |
| YUE26 | Yue X et al. (2026). Validation of Single-Camera MediaPipe BlazePose for Knee Joint Angle Measurement Across Multiple Functional Tasks: Concurrent Validity, Interrater Reliability, and Exploratory Test-Retest Reliability Study. *JMIR rehabilitation and assistive technologies*. https://doi.org/10.2196/102399 ; https://pubmed.ncbi.nlm.nih.gov/42976294/ | full |
| ZAJAC22 | Zając B et al. (2022). Does Cycling Training Reduce Quality of Functional Movement Motor Patterns and Dynamic Postural Control in Adolescent Cyclists? A Pilot Study. *International journal of environmental research and public health*. https://doi.org/10.3390/ijerph191912109 ; https://pubmed.ncbi.nlm.nih.gov/36231409/ | abs |

### Practitioner, medical guidance and trade press (all *web*)

| Key | Page | URL |
|---|---|---|
| BFA | BikeFitAdviser, Bike fit joint angles (part 3) | https://www.bikefitadviser.com/blog/not-basic-bike-fit-part-3-bike-fit-joint-angles |
| BIKEFIT | BikeFit, How to fit a triathlon or TT bike, part 3 | https://bikefit.com/blogs/bikefit-blog/how-to-fit-a-triathlon-or-tt-bike-part-3-upper-body-positioning |
| BR-BAR | BikeRadar, Narrow handlebars (quotes Dr Xavier Disley and Jos Koop, PRO) | https://www.bikeradar.com/advice/sizing-and-fit/narrow-handlebars |
| COUZENS | Alan Couzens, coaching blog on bike fit and trunk angle | https://alancouzens.com/blog/bikefit.html |
| CW-GRAVEL | Cycling Weekly, Do I need a gravel-specific bike fit? (fitters Collins and Balser) | https://cyclingweekly.com/fitness/do-i-need-a-gravel-specific-bike-fit |
| CW-KNEE | Cycling Weekly, Cycling knee pain (Nicole Oh, physiotherapist and fitter) | https://www.cyclingweekly.com/fitness/cycling-knee-pain-everything-you-need-to-know-329957 |
| CW-SH | Cycling Weekly, How to set saddle height (Nicole Oh) | https://cyclingweekly.com/fitness/bike-fit/set-saddle-height-how-to-25379 |
| HARVARD | Harvard Health, Can cycling cause erectile dysfunction? | https://www.health.harvard.edu/healthy-aging-and-longevity/can-cycling-cause-erectile-dysfunction |
| HK-KTW | Human Kinetics, Ankle flexibility test (book excerpt) | https://us.humankinetics.com/blogs/excerpt/ankle-flexibility-test |
| KOPS | Keith Bontrager, The myth of KOPS (hosted by Sheldon Brown) | https://www.sheldonbrown.com/kops.html |
| LER | Lower Extremity Review, clinical article on bike fitting (Andrea Myers, PT, DPT) | https://lermagazine.com/?p=34961 |
| NHS-BACK | NHS, Back pain | https://www.nhs.uk/conditions/back-pain/ |
| NHS-CHEST | NHS, Chest pain | https://www.nhs.uk/conditions/chest-pain/ |
| NHS-DVT | NHS, Deep vein thrombosis | https://www.nhs.uk/conditions/deep-vein-thrombosis-dvt/ |
| NHS-KNEE | NHS, Knee pain | https://www.nhs.uk/symptoms/knee-pain/ |
| RBR | RoadBikeRider, Common fitting problems | https://www.roadbikerider.com/common-fitting-problems-and-how-to-address-them-d3/ |
| ROADCC-STEM | road.cc, How to choose the best stem length | https://road.cc/content/feature/how-choose-best-stem-length-231879 |
| ROADMAN | Roadman Cycling, Triathlon aero position guide | https://roadmancycling.com/blog/triathlon-aero-position-guide |
| ST-COCKPIT | Slowtwitch, Cockpit length | https://slowtwitch.com/industry/cockpit-length/ |
| CANYON-PADS | Canyon, Speedmax CF and CFR geometry with arm pad ranges | https://www.canyon.com/en-de/productpdf/geometry/?pid=4137&isComplexCustomization=false |
| ST-HIP | Slowtwitch, Hip angle | https://slowtwitch.com/industry/hip-angle/ |
| ST-PRO | Slowtwitch, Bike position of pro men | https://slowtwitch.com/industry/bike-position-pro-men-conform/ |
| TRIATHLETE | Triathlete, The 5 key elements of a perfect bike fit | https://www.triathlete.com/gear/bike/the-5-key-elements-of-a-perfect-bike-fit/ |
| UCI-CN | Cyclingnews, UCI issues new narrower minimum limit | https://www.cyclingnews.com/news/uci-backtracks-on-handlebar-width-rule-issues-new-narrower-minimum-limit |
| VELO-STEM | Velo, How does stem length affect a bike's steering and handling? (Matt Wikstrom) | https://velo.outsideonline.com/road/road-gear/how-does-stem-length-affect-a-bikes-steering-and-handling |
