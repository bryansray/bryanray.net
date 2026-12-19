---
title: "Syncify Privacy Policy"
date: 2026-12-18
draft: false
description: "How Syncify handles your data."
url: "/syncify/privacy/"
---

# Syncify Privacy Policy

**Effective date:** December 18, 2026

Syncify is an iPhone app for saving posts, recipes, threads, and articles from the iOS share sheet and turning them into structured, searchable cards. This page explains what data Syncify handles, why, which services process it, and how to delete it.

If you have questions or concerns, you can reach me at **bryan@bryanray.net**.

## What information the app handles

When you use Syncify, the app handles the following information:

- **Sign in with Apple identifier** — a stable, app-specific user ID that Apple provides when you sign in, used to identify your account across sessions.
- **Your email address** — only if Apple shares one during Sign in with Apple (which may be a private relay address such as `@privaterelay.appleid.com`). It is used only to identify your account in Settings and for support if you contact me; it is never used for marketing or newsletters.
- **Captures you share** — the URLs you share to Syncify, any accompanying text or kind hint, page metadata and publicly available text or subtitles fetched from those URLs, the AI-generated card/summary, and your own titles, notes, tags, and progress statuses.
- **Preview images** — when a shared page includes a preview image, Syncify stores a small copy in a private bucket so it loads reliably inside the app.
- **Optional "About you" profile** — any personal details you choose to enter in **Settings → About you** (such as dietary preferences, goals, or interests). Every field is optional and is used only to personalize AI chat responses about your captures.
- **Chat conversations** — messages you send and replies generated when you chat about a capture.
- **App settings** — your chat preferences (such as whether to include related capture titles in chat).

The app **does not** collect:

- Advertising identifiers or cross-app tracking data
- Third-party analytics or telemetry
- Crash reporting SDKs
- Location, contacts, photos, calendar, or microphone data

## AI processing and hosting

- **AI processing (Anthropic):** To classify your captures, extract structured cards (such as recipes, summaries, or takeaways), and power capture chat, Syncify sends the captured post's text and metadata — and, for chat only, your optional "About you" profile and up to five titles of related captures if that setting is enabled — to Anthropic's commercial API (Claude). Anthropic does not train its models on commercial API inputs.
- **Hosting and storage:** Your account data, captures, chat conversations, and private preview images are stored using cloud hosting and database providers in the United States, operated solely to run Syncify.

I do not sell, rent, or share your data with advertisers or data brokers.

## Where your data is stored on your device

- **iOS Keychain** — stores your Syncify session token securely (shared with the Syncify Share Extension via the app's App Group).
- **Offline queue** — if you share a link while offline or signed out, it is saved temporarily as a file inside the app's App Group container on your iPhone until it is uploaded.
- **Local preferences** — stores lightweight UI state (such as your last-used kind filter) in standard `UserDefaults`.

## Who can see your data

Your captures, notes, tags, profile, and chat conversations are private to your account. No other user can view or search your captures.

## How long your data is kept and how to delete it

- **Deleting a capture:** Deleting a capture in the app permanently removes the capture, its chat conversations, and its stored preview image.
- **Deleting your account:** Open **Settings → Account → Delete Account** and confirm. Syncify immediately and permanently deletes your account, sign-in identity, active sessions, captures, notes, tags, chat conversations, "About you" profile, settings, and preview images. There is no soft-delete or recovery period.
- **Signing out:** **Settings → Account → Sign Out** ends your session on the device without deleting your account or captures.

## Children's privacy

Syncify is not directed to children under 13 and does not knowingly collect personal information from children under 13. If you believe a child under 13 has created an account, please email **bryan@bryanray.net** and I will delete it promptly.

## International users

Syncify's servers and database are located in the United States. By using the app from outside the United States, you consent to your data being transferred to and processed in the United States.

## Changes to this policy

If Syncify's data practices change, I will update this page and revise the effective date above. The current version is always available at **https://www.bryanray.net/syncify/privacy/**.

## Contact

Bryan Ray  
**bryan@bryanray.net**
