# HANDOFF — Madden 27 Draft Class Research & Scouting Sheet

Owner: Adam (plays in a multi-season Madden 27 franchise league with friends)
Last updated: 2026-12-20

---

## 1. Project overview

Two connected pieces of work:

1. **Draft class research.** Reverse-engineered Madden 27's exported draft class files (`CAREERDRAFT-*`) to learn how the game generates prospects: what the position-strength settings do, how OVR is calculated, and what predicts a hidden Star+ dev trait.
2. **Scouting spreadsheet.** Adam's own Excel draft board (`M27 Scouting Sheet`). He fills it in during league drafts, when the game shows only **word tiers for physicals** (Elite / Great / Good / Solid / Decent / Marginal / Poor) and **letter grades (A–F) for skills**. True ratings, OVR and dev trait stay hidden until after the draft. The research findings were built into the sheet.

**Important framing:** the sheet's GRADE column is **Adam's custom value score for a 5-season franchise, not an OVR prediction.** It deliberately rewards youth, elite physicals (which barely progress in Madden) and positional value. Only the skill-grade weights are tied to the game's OVR formula.

---

## 2. Architecture / folder structure

Everything lives in a cloud workspace. Another developer won't have these files unless they're packaged and sent.

```
/home/claude/raw/                 23 source files from Adam (unzipped MaddenDraftData.zip)
    CAREERDRAFT-NORMAL01..10
    CAREERDRAFT-ALLVERYSTRONG01..05
    CAREERDRAFT-ALLVERYWEAK01..05
    CAREERDRAFT-QBVERYSTRONG01..03
/home/claude/work/
    load.py        binary reader: header + fixed 5,876-byte records
    build.py       decodes all records -> prospects.csv (field map lives here)
    prospects.csv  8,947 prospects x ~70 fields (master table)
    xl.py / phys.py  build the analysis workbook
    Madden 27 Draft Class Analysis.xlsx   delivered analysis workbook
/home/claude/t2/
    orig.xlsx      Adam's blank template, as uploaded
    weights.json   per-position skill weights (derived from regression)
    build.py       adds Skill Weights tab, weighted grades, elite curves
    shift.py       deleted GM Tool columns B-L with reference shifting
    M27 Scouting Sheet - Weighted.xlsx    CURRENT delivered sheet
```

### Draft class file format (Madden 27, `Madden-27-RL6-*` build)

- Uncompressed. Magic/header is 0x46 bytes (includes an export timestamp). **Prospect count is a u32 at 0x42** (always 389).
- Then **fixed 5,876-byte records**. The file is padded to a capacity of 455 records.
- Each record starts with a JSON blob (body type / gear loadout). Key fields by offset within the record:

| Offset | Field | Notes |
|---|---|---|
| 0x1600 | First name | null-terminated |
| 0x1615 | Last name | null-terminated |
| 0x162A | Home state ID | 0–51 |
| 0x1646 | College ID | u16, names not mapped |
| 0x164A | Age | 21–24 |
| 0x164B | Height (inches) | |
| 0x164C | Weight | stored as lbs − 160 |
| 0x164E | Position | 0 QB, 1 HB, 2 FB, 3 WR, 4 TE, 5 LT, 6 LG, 7 C, 8 RG, 9 RT, 10 LE, 11 RE, 12 DT, 13 LOLB, 14 MLB, 15 ROLB, 16 CB, 17 FS, 18 SS, 19 K, 20 P, 21 likely LS |
| 0x164F | Archetype ID | 0–66; names not mapped |
| 0x1650 | Probably jersey number | |
| 0x1652 | Projected board rank | u16 |
| 0x1654 | Projected round | 1–7, 63 = UDFA |
| 0x1655 | **True OVR** | |
| 0x1656–0x168E | ~55 single-byte ratings | full map in `work/build.py` (`LAB`) |
| 0x1690 | **Dev trait** | 0 Normal, 1 Star, 2 Superstar, 3 X-Factor |

Rating label confidence: SPD, ACC, AGI, COD, JMP, STR, AWR, THP, KPW, KAC, CAR, CTH, TAK, PRC, PUR, RLS, route running, RBK, PBK, MCV and ZCV are solid. Labels ending in `?` are best guesses from position patterns.

### Current spreadsheet layout (`M27 Scouting Sheet - Weighted.xlsx`)

- **GM Tool**: the draft board only, rows 5–234. Key columns:
  - B / D: Rank (empty)
  - C: Drafted (N/A / Yes / Me)
  - E: Position
  - F: Position Grade
  - G: Name
  - P–AB: physical tiers
  - AC: THP points
  - AG: 40-yard points
  - AI: bench STR
  - AP, AS, AV, AY, BB, BE, BH: skill letter grades
  - AR, AU, AX, BA, BD, BG, BJ: auto-filled attribute labels
  - **BN: SCORE**
  - **BO: GRADE** (normalized 0–100)
- **Skill Weights**: input settings, all blue cells:
  - C3: AWR boost (default 1.00 = off)
  - C4–C6: elite curve (start at 90, +15 per point, +1 × (points above start)²)
  - THP tier bonuses
  - Per-position table of 7 attributes and weights. Each row sums to 7, so totals stay on Adam's original scale.
- **Lookup** (hidden): Adam's original lookups. The positional value table was moved here to **AP1:AR19**.
- **Changes**: a plain-English list of every change made to Adam's template.

---

## 3. Key decisions & constraints

- **Hidden info drives the design.** During a draft Adam sees only tiers, letter grades, age, size and projected round. All advice assumes that.
- **His valuation choices are his.** Age, height/weight, physical tiers, the position bonus (EDGE 2.5 … S 1.0) and his A=100 / B=60 / C=0 / D=−20 / F=−40 grade values are **intentionally kept as-is**. Don't "correct" them toward OVR.
- **Skill weights come from data.** They were recovered by regressing true OVR on all ratings per position. The fit explains 96–99.8% of OVR, so the weights approximate the game's formula. Low-confidence splits are **averaged within their group**: the five QB accuracy/touch grades, and OL pass-block vs run-block types.
- **AWR is left at the data-based weight** (boost cell set to 1.00). Adam accepted this: AWR improves with playing time, so extra weight would overvalue it for a 5-season horizon.
- **Elite-trait curve** on 40-yard speed, bench STR and QB THP. Adam wants elite physicals rewarded because they're nearly impossible to raise in Madden. The curve replaces his old 40-yard formula, which gave 91 speed 50 points and 99 speed 450.
- **Calibrating letter grades to exact ratings was deprioritized.** A simulation showed tier/letter spacing barely matters; per-position weights matter much more.
- **Spreadsheet editing constraints (learned the hard way):**
  - openpyxl silently drops `x14` data-validation extensions; they must be re-injected into the sheet XML.
  - After deleting columns, stale `<sortState>` ranges and duplicate pane `<selection>` entries in the sheet XML make Excel show a "We found a problem with some content" repair prompt. The current file is fixed and confirmed by Adam to open cleanly.
  - Verify any structural edit by filling random prospects into old and new versions and diffing every computed cell. This was done for the column deletion: 2,760 cells, 0 differences.

---

## 4. What's currently working

**Research findings** (all in `Madden 27 Draft Class Analysis.xlsx`):

- Position counts are **fixed at 389 per class** regardless of strength settings: 21 QB, 34 HB, 7 FB, 42 WR, 22 TE, 20 LT, 15 LG, 12 C, 15 RG, 18 RT, 18 LE, 18 RE, 18 DT, 12 LOLB, 18 MLB, 16 ROLB, 30 CB, 15 FS, 15 SS, 5 K, 6 P, 12 pos21.
- Strength changes quality, not quantity:
  - Very Strong: about +3.7 OVR on average, and roughly 4× the Superstar/X-Factor rate.
  - Very Weak: about −1.9 OVR.
  - Settings work per position (the QB-only test confirmed it).
- The projected round is a loose guide. Only about 17 of the top-32 true-OVR prospects per class are projected in Round 1, and the projection leans heavily on dev trait.
- Star+ odds rise sharply with quality: about 16% at OVR ≤70, 54% at 71–75, 70% at 76–80, 100% at 81+. Age, college and height don't predict dev trait.
- Position timing:
  - Get early: QB, OT, OLB, SS.
  - Can wait: CB, DT, FS, MIKE.
  - K/P: undrafted.

**Spreadsheet:** the weighted skill scoring, auto-filled attribute labels, elite curves and layout cleanup all work. Recalculation shows 0 formula errors, and the file opens in Excel without a repair prompt.

---

## 5. Known bugs / open issues

- Three rating bytes are unidentified: 0x1663, 0x1670 (tracks OVR closely) and 0x1687.
- Several rating labels are uncertain (marked `?`), mainly the QB accuracy split, OL pass/run subtypes, CB POW vs PRS, and DL PMV vs FMV.
- Position 21 is assumed to be the long snapper. Archetype, college and home-state IDs aren't mapped to names.
- The mapping from tiers/letters to rating ranges is unknown. It's also unknown whether the grades are position-relative and whether scouting adds "fog" (inaccurate grades).
- Fixed position counts are only confirmed for Madden 27 **generated** classes. Downloaded or custom classes may differ.
- The **Lookup** tab is hidden. Adam must unhide it to edit positional values.
- The GRADE normalization range covers rows 5–234; extend it if rows are added.
- The SCORE column (BN) contains multi-line formulas whose indentation was lost during the column shift. Results are unaffected.

---

## 6. Environment variables needed

**None.** There are no services, APIs or secrets.

Tooling used:

- Python 3 with `pandas`, `numpy` and `openpyxl`
- LibreOffice (headless) to recalculate formulas for verification
- Excel on Adam's side as the final check

---

## 7. Immediate next steps

1. **Rank columns (B and D):** add formulas, which Adam has been offered but hasn't confirmed yet.
   - B, overall rank: `=IF($G5="","",RANK($BO5,$BO$5:$BO$234))`
   - D, position rank: `=IF($G5="","",COUNTIFS($E$5:$E$234,$E5,$BO$5:$BO$234,">"&$BO5)+1)`
2. **Drafted-row highlighting:** conditional formatting on `B5:BQ234`, with `=$C5="Yes"` → gray and `=$C5="Me"` → green, moved to the top of the rule order. Adam was given manual steps; offer to add it.
3. **Post-draft validation:** once a league draft reveals true ratings, compare Adam's GRADE against what he values (dev trait, starting OVR, progression after 1–2 seasons) and tune the weights.
4. *Optional:* a calibration run. Record tiers/letters for 30–40 prospects in an offline franchise, export that class, and map each grade to its true rating range. This also detects scouting fog and position-relative grading.
5. *Optional:* name the archetypes, and check position counts against one of the actual league classes.
