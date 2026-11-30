# Product


## Platform

web

## Users

Patients and caregivers reviewing selected health-record text or documents before speaking with a clinician.

## Product Purpose

Carez Care explains patient-provided records, reviews documents, and helps prepare questions for a clinician. Users must compare every generated result against the original source before saving.

## Positioning

Firebase AI Logic prefers on-device inference and uses a cloud fallback when the local model cannot complete the request. Results disclose whether they came from the device or cloud.

## Operating Context

A user selects one of three patient-review workflows, provides source text or a supported document, reviews a structured result, confirms comparison with the source, and saves the reviewed result. The reviewed result is saved in browser storage on that device; no workspace data is stored on a server.

## Capabilities and Constraints

The application accepts selected text or PDF, JPEG, PNG, and WebP documents up to 15 MB for the document-review workflow. It does not diagnose, change medication directions, interpret medical images, perform emergency triage, calculate clinical eligibility, or make healthcare decisions. It never substitutes canned AI output.

## Brand Commitments

Preserve all existing functionality, content, and safety language. The user selected a calmer, reassuring experience for patients reviewing records.

## Evidence on Hand

Real product behavior and safety boundaries are documented in README.md and implemented in the three existing workflows. No customer data, testimonials, statistics, or external trust claims are available.

## Product Principles

- Keep the original source central to every review.
- State processing and safety boundaries plainly.
- Make each workflow understandable before asking for input.
- Require a source comparison before saving generated results.

## Accessibility & Inclusion

Use the existing Atkinson Hyperlegible typeface, keyboard-operable native controls, visible focus states, and mobile layouts with 44px minimum target height.
